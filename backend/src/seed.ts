// ============================================================
// Seed Script — Hardcoded demo data for hackathon presentation
// 3 sample discussion threads (2 Slack, 1 Gmail)
// Run with: npm run seed
// ============================================================

import dotenv from 'dotenv';
dotenv.config();

import {
  connectMongo,
  connectNeo4j,
  initNeo4jSchema,
  connectChroma,
  closeAll,
} from './db/connections';
import { extractReasoning } from './agents/extractionAgent';
import { storeDecision } from './agents/storageAgent';

/**
 * Sample Slack/Gmail threads representing real organizational decisions.
 */
const SAMPLE_THREADS = [
  {
    sourceType: 'slack' as const,
    rawText: `#backend-architecture — Slack Thread

@sarah.chen (Tech Lead) — Oct 12, 2024 at 2:15 PM
Team, we need to make a final call on the database for the new microservice. We've been going back and forth for two sprints now. Let's lock this in today.

@mike.patel (Senior Backend) — Oct 12, 2024 at 2:18 PM
I'm still strongly in favor of MongoDB. The schema flexibility is critical for the MVP — we don't even know all the fields we'll need yet. With PostgreSQL, every schema change means a migration, and we're iterating daily.

@jessica.wright (DBA) — Oct 12, 2024 at 2:22 PM
I hear you Mike, but I want to flag the risks: MongoDB won't give us ACID transactions across collections without some serious gymnastics. If we ever need complex joins for reporting, we'll be in trouble. PostgreSQL with JSONB columns gives us the best of both worlds.

@sarah.chen — Oct 12, 2024 at 2:25 PM
Good point Jessica. But our analytics platform (Looker) already connects to our data warehouse, not the operational DB. So the joins argument is weaker for this specific service.

@alex.kumar (Product) — Oct 12, 2024 at 2:28 PM
From product side — we need to ship the MVP by end of November. Whatever gets us there fastest wins. We can always migrate later if needed (I know, I know, famous last words).

@mike.patel — Oct 12, 2024 at 2:30 PM
Exactly. Also, our team has 4 engineers with MongoDB experience vs 1 with deep PostgreSQL knowledge. Training cost matters at our current burn rate.

@jessica.wright — Oct 12, 2024 at 2:35 PM
Fair enough. I'll concede on the hiring argument — that's real. But I want it documented that we're accepting the tradeoff of limited relational querying. And we MUST set up proper indexing from day one, or Mongo will be painfully slow at scale.

@sarah.chen — Oct 12, 2024 at 2:40 PM
Decision: We go with MongoDB for the new microservice.
Rationale: Schema flexibility for rapid MVP iteration, team expertise weighted 4:1 in MongoDB's favor, and analytics handled separately via data warehouse. Accepted tradeoff: limited relational joins, need strict indexing discipline.
@jessica.wright please document the indexing requirements. @mike.patel own the Mongoose schema setup.`,
  },
  {
    sourceType: 'slack' as const,
    rawText: `#infra-decisions — Slack Thread

@david.torres (VP Engineering) — Nov 3, 2024 at 10:00 AM
We've received final pricing from all three CDN vendors. We need to decide by Friday to meet the Q1 performance targets. Vendors: Cloudflare Enterprise, AWS CloudFront, and Fastly.

@priya.sharma (SRE Lead) — Nov 3, 2024 at 10:15 AM
Here's my technical assessment:
- Cloudflare Enterprise: Best DDoS protection, excellent edge compute (Workers), $4,200/mo for our traffic. Has the most PoPs globally (310+).
- CloudFront: Tightest AWS integration (we're 90% AWS), $3,100/mo, but Workers equivalent (Lambda@Edge) is clunky and cold-start prone.
- Fastly: Best real-time cache purge (150ms vs 5-10s for others), $5,800/mo, VCL config language is powerful but steep learning curve.

@tom.Rodriguez (Security) — Nov 3, 2024 at 10:22 AM
From security perspective, Cloudflare's WAF is significantly ahead. Their managed ruleset caught 3x more attack patterns in our PoC testing. CloudFront's WAF (AWS WAF) requires way more manual rule writing. Fastly's security is decent but not their strength.

@david.torres — Nov 3, 2024 at 10:30 AM
Budget context: We're targeting $50K/year for CDN. Fastly is out at $69.6K. Down to Cloudflare ($50.4K) vs CloudFront ($37.2K).

@priya.sharma — Nov 3, 2024 at 10:35 AM
One more critical factor: we're planning edge-side rendering for the dashboard rewrite in Q2. Cloudflare Workers are production-proven for this. Lambda@Edge has a 5-second execution limit and no WebSocket support. If we go CloudFront now, we'll need to add Cloudflare anyway in 6 months.

@david.torres — Nov 3, 2024 at 10:45 AM
That's the clincher. Paying $13K/year more now vs. running two CDNs in 6 months is a no-brainer.

@david.torres — Nov 3, 2024 at 11:00 AM
DECISION: Cloudflare Enterprise.
Key reasons: Superior security (WAF), edge compute readiness for Q2 dashboard, avoids dual-CDN cost in 6 months. Accepted tradeoff: $13.2K/year premium over CloudFront.
@priya.sharma begin migration plan. @tom.Rodriguez set up WAF rules in staging.`,
  },
  {
    sourceType: 'gmail' as const,
    rawText: `Subject: RE: RE: RE: Authentication System Overhaul — Final Decision
Thread participants: CTO <cto@ourcompany.com>, Engineering Lead <eng.lead@ourcompany.com>, Security Team <security@ourcompany.com>, Product <product@ourcompany.com>

From: eng.lead@ourcompany.com — Dec 1, 2024
To: engineering-leadership@ourcompany.com

Following up on yesterday's architecture review. The auth system is a top priority — we've had 3 security incidents in Q3 related to our custom JWT implementation. We need to decide: build improved in-house auth, or migrate to Auth0/Clerk.

Options on the table:
1. Auth0 — Industry standard, $2,300/mo at our scale (12K MAU), excellent compliance certifications
2. Clerk — Modern DX, React components out of the box, $800/mo, but newer and fewer compliance certs
3. Rebuild in-house — Full control, ~3 engineer-months, risk of repeating security mistakes

---
From: security@ourcompany.com — Dec 1, 2024

Strong recommendation AGAINST option 3. Our Q3 incidents were directly caused by edge cases in our custom token refresh logic. Building in-house auth is a security liability unless we hire dedicated auth engineers — and that's a $400K/year investment.

Auth0 pros: SOC2 Type II, HIPAA BAA available (we'll need this for the healthcare vertical launch in Q2), battle-tested at 10x our scale.

Clerk concern: They don't yet offer HIPAA BAA. That's a hard blocker if we're serious about healthcare.

---
From: product@ourcompany.com — Dec 1, 2024

The healthcare vertical is projected to be 40% of Q2 revenue. HIPAA compliance is non-negotiable. That eliminates Clerk.

Between Auth0 and in-house: Auth0. The $2,300/mo is a rounding error compared to 3 engineer-months ($120K+ in opportunity cost) plus ongoing security maintenance.

---
From: cto@ourcompany.com — Dec 2, 2024

Agreed. Decision: Auth0 Enterprise.

Rationale:
- Security: Eliminates custom auth liability that caused Q3 incidents
- Compliance: HIPAA BAA required for healthcare launch (40% Q2 revenue)
- Cost: $27.6K/year vs $120K+ build cost + ongoing maintenance
- Speed: Integration estimated at 2 weeks vs 3 months for in-house

Accepted tradeoffs:
- Vendor lock-in on authentication (mitigated by OIDC standards)
- Less customization flexibility on login flows
- Monthly cost that scales with MAU

@eng.lead — Please begin Auth0 integration sprint planning.
@security — Schedule Auth0 security review and penetration test of the integration.`,
  },
];

async function seed() {
  console.log('🌱 OMRE Seed Script — Loading sample data...\n');

  // Connect to all databases
  await connectMongo();
  connectNeo4j();
  await initNeo4jSchema();
  await connectChroma();

  for (let i = 0; i < SAMPLE_THREADS.length; i++) {
    const thread = SAMPLE_THREADS[i];
    console.log(`\n━━━ Processing sample ${i + 1}/${SAMPLE_THREADS.length} (${thread.sourceType}) ━━━`);

    try {
      // Extract reasoning
      console.log('🧠 Extracting reasoning...');
      const extraction = await extractReasoning(thread.rawText, thread.sourceType);
      console.log(`   Title: "${extraction.title}"`);
      console.log(`   Confidence: ${extraction.confidence}`);
      console.log(`   Steps: ${extraction.reasoningSteps.length} reasoning steps`);

      // Store across all DBs
      console.log('💾 Storing across MongoDB + ChromaDB + Neo4j...');
      const result = await storeDecision(extraction, thread.rawText, thread.sourceType);
      console.log(`   ✅ Stored: ${result.decisionId}`);
    } catch (error) {
      console.error(`   ❌ Failed to process sample ${i + 1}:`, (error as Error).message);
    }
  }

  console.log('\n🎉 Seed complete!\n');
  await closeAll();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
