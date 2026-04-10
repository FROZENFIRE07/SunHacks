// ============================================================
// GitHub Repo Ingestion Route
// POST /api/ingest/github — accepts a public repo URL,
// fetches issues with comments via REST API, and stores
// directly in MongoDB + ChromaDB + Neo4j. NO LLM calls.
// ============================================================

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { DecisionModel } from '../models/Decision';
import { getNeo4jDriver, getChromaCollection } from '../db/connections';

const router = Router();

// ── Parse "owner/repo" from various URL formats ─────────────
function parseRepoUrl(input: string): { owner: string; repo: string } | null {
    // Handle: https://github.com/owner/repo, github.com/owner/repo, owner/repo
    const cleaned = input.trim().replace(/\/+$/, '');
    const match = cleaned.match(/(?:github\.com\/)?([^\/\s]+)\/([^\/\s]+)/);
    if (!match) return null;
    return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
}

// ── Fetch from GitHub REST API (no token needed for public repos) ──
async function githubFetch(url: string): Promise<any> {
    const headers: Record<string, string> = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'OMRE-Ingestion/1.0',
    };
    // Use PAT if available for higher rate limits
    if (process.env.GITHUB_PAT) {
        headers['Authorization'] = `Bearer ${process.env.GITHUB_PAT}`;
    }

    const res = await fetch(url, { headers });
    if (!res.ok) {
        throw new Error(`GitHub API ${res.status}: ${await res.text().then(t => t.slice(0, 200))}`);
    }
    return res.json();
}

// ── Store a single issue thread into all three DBs ──────────
async function storeIssueThread(
    owner: string,
    repo: string,
    issue: any,
    comments: any[]
): Promise<{ decisionId: string; title: string }> {
    const decisionId = uuidv4();
    const timestamp = issue.created_at || new Date().toISOString();

    // Build the full thread transcript
    const commentTexts = comments
        .filter((c: any) => c.body && c.body.trim())
        .map((c: any) => `@${c.user?.login || 'unknown'} (${new Date(c.created_at).toLocaleDateString()}): ${c.body.trim()}`)
        .join('\n\n');

    const rawText = `ISSUE #${issue.number}: ${issue.title}\nRepo: ${owner}/${repo}\nState: ${issue.state}\nLabels: ${(issue.labels || []).map((l: any) => l.name).join(', ') || 'none'}\nComments: ${comments.length}\n\n${issue.body || '(no description)'}\n\n---\nDISCUSSION:\n${commentTexts}`;

    // Extract labels as tags
    const tags = [
        `repo:${owner}/${repo}`,
        ...(issue.labels || []).map((l: any) => l.name),
    ];

    // Build deterministic reasoning steps from comments
    const reasoningSteps = comments
        .filter((c: any) => c.body && c.body.trim().length > 20)
        .slice(0, 8)
        .map((c: any) => ({
            stepType: 'context' as const,
            content: `@${c.user?.login || 'unknown'}: ${c.body.trim().slice(0, 300)}`,
            confidence: 0.7,
        }));

    // ── 1. MongoDB ──────────────────────────────────────────
    await DecisionModel.create({
        decisionId,
        title: issue.title,
        status: issue.state === 'closed' ? 'RESOLVED' : 'DEBATED',
        timestamp,
        confidenceScore: 0.75,
        tags,
        problemStatement: (issue.body || issue.title).slice(0, 500),
        alternativesConsidered: [],
        tradeoffsIdentified: [],
        selectedPath: issue.state === 'closed' ? 'Issue resolved' : 'Under discussion',
        justification: `Discussion with ${comments.length} participants on ${owner}/${repo}`,
        sourceType: 'meeting',
        rawText,
        reasoningSteps,
        provenance: [{
            type: 'meeting',
            link: issue.html_url,
            snippet: rawText.slice(0, 200),
            timestamp,
        }],
    });

    // ── 2. ChromaDB (auto-embeds, no LLM needed) ───────────
    try {
        const collection = getChromaCollection();
        const documents = [
            `Issue: ${issue.title}. ${(issue.body || '').slice(0, 500)}`,
            ...comments
                .filter((c: any) => c.body && c.body.trim().length > 20)
                .slice(0, 10)
                .map((c: any) => `@${c.user?.login || 'unknown'}: ${c.body.trim().slice(0, 400)}`),
        ];
        const ids = documents.map((_, i) => `${decisionId}-chunk-${i}`);
        const metadatas = documents.map(() => ({
            decisionId,
            sourceType: 'meeting',
            repo: `${owner}/${repo}`,
            timestamp: Date.now(),
        }));

        await collection.add({ ids, documents, metadatas });
        console.log(`  🔍 ChromaDB: Stored ${documents.length} chunks`);
    } catch (err) {
        console.error('  ⚠️ ChromaDB error (non-fatal):', (err as Error).message);
    }

    // ── 3. Neo4j (deterministic graph) ─────────────────────
    try {
        const driver = getNeo4jDriver();
        const session = driver.session();
        try {
            // Create Decision node
            await session.run(
                `MERGE (d:Decision {decisionId: $decisionId})
         SET d.title = $title,
             d.problemStatement = $problemStatement,
             d.selectedPath = $selectedPath,
             d.justification = $justification,
             d.confidence = 0.75,
             d.timestamp = $timestamp,
             d.status = $status,
             d.tags = $tags`,
                {
                    decisionId,
                    title: issue.title,
                    problemStatement: (issue.body || issue.title).slice(0, 500),
                    selectedPath: issue.state === 'closed' ? 'Issue resolved' : 'Under discussion',
                    justification: `Discussion on ${owner}/${repo}`,
                    timestamp,
                    status: issue.state === 'closed' ? 'RESOLVED' : 'DEBATED',
                    tags,
                }
            );

            // Create comment nodes as reasoning steps
            for (let i = 0; i < Math.min(comments.length, 8); i++) {
                const c = comments[i];
                if (!c.body || c.body.trim().length < 20) continue;
                const stepId = `${decisionId}-step-${i}`;
                await session.run(
                    `MATCH (d:Decision {decisionId: $decisionId})
           MERGE (r:ReasoningStep {id: $stepId})
           SET r.stepType = 'context',
               r.content = $content,
               r.confidence = 0.7,
               r.orderIndex = $orderIndex,
               r.author = $author
           MERGE (d)-[:HAS_REASON]->(r)`,
                    {
                        decisionId,
                        stepId,
                        content: c.body.trim().slice(0, 300),
                        orderIndex: i,
                        author: c.user?.login || 'unknown',
                    }
                );
            }

            // Create Source node
            await session.run(
                `MATCH (d:Decision {decisionId: $decisionId})
         MERGE (s:Source {id: $sourceId})
         SET s.type = 'meeting',
             s.snippet = $snippet,
             s.timestamp = $timestamp,
             s.url = $url
         MERGE (d)-[:SOURCED_FROM]->(s)`,
                {
                    decisionId,
                    sourceId: uuidv4(),
                    snippet: rawText.slice(0, 500),
                    timestamp,
                    url: issue.html_url,
                }
            );
            console.log(`  🕸️ Neo4j: Created graph`);
        } finally {
            await session.close();
        }
    } catch (err) {
        console.error('  ⚠️ Neo4j error (non-fatal):', (err as Error).message);
    }

    return { decisionId, title: issue.title };
}

// ── POST /api/ingest/github ─────────────────────────────────
router.post('/github', async (req: Request, res: Response) => {
    try {
        const { repoUrl } = req.body;
        if (!repoUrl) {
            return res.status(400).json({ success: false, error: 'Missing repoUrl' });
        }

        const parsed = parseRepoUrl(repoUrl);
        if (!parsed) {
            return res.status(400).json({ success: false, error: 'Invalid GitHub URL. Use: https://github.com/owner/repo' });
        }

        const { owner, repo } = parsed;
        console.log(`\n📥 GitHub Ingestion: ${owner}/${repo}`);

        // Fetch top issues sorted by most comments (max 5)
        const issues = await githubFetch(
            `https://api.github.com/repos/${owner}/${repo}/issues?state=all&sort=comments&direction=desc&per_page=5`
        );

        if (!issues || issues.length === 0) {
            return res.status(404).json({ success: false, error: 'No issues found in this repo' });
        }

        // Filter to actual issues (not PRs) with real discussion
        const realIssues = issues.filter((i: any) => !i.pull_request && i.comments >= 2).slice(0, 5);

        if (realIssues.length === 0) {
            return res.status(404).json({ success: false, error: 'No issues with substantial discussions found' });
        }

        console.log(`  Found ${realIssues.length} issues with discussions`);

        const results: { decisionId: string; title: string }[] = [];

        for (const issue of realIssues) {
            try {
                // Fetch comments for this issue
                const comments = await githubFetch(
                    `https://api.github.com/repos/${owner}/${repo}/issues/${issue.number}/comments?per_page=30`
                );

                console.log(`  📄 Processing #${issue.number}: "${issue.title}" (${comments.length} comments)`);
                const result = await storeIssueThread(owner, repo, issue, comments);
                results.push(result);
                console.log(`  ✅ Stored: "${result.title}"`);
            } catch (err) {
                console.error(`  ❌ Failed #${issue.number}:`, (err as Error).message);
            }
        }

        return res.status(201).json({
            success: true,
            repo: `${owner}/${repo}`,
            ingested: results.length,
            decisions: results,
        });
    } catch (error) {
        console.error('❌ GitHub ingest error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to ingest GitHub repo',
            details: (error as Error).message,
        });
    }
});

export default router;
