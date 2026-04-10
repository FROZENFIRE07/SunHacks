"""
github_reasoning_ingestor.py
OMRE Ingestion Module: GraphQL V4 Extractor for GitHub Architectural Decisions

Uses a single powerful GraphQL query to extract full issue/PR discussions
from high-value open-source repos. Targets issues labeled "RFC", "architecture",
"design", or those with substantial comment threads indicating real debates.

POSTs extracted transcripts to the OMRE backend for Groq extraction.
"""

import os
import json
import logging
import time
from typing import List, Dict, Any, Optional
import requests
from dotenv import load_dotenv

load_dotenv()

# ── Logging ─────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [GITHUB] %(levelname)s %(message)s",
)
log = logging.getLogger(__name__)

# ── Configuration ───────────────────────────────────────────────
GITHUB_TOKEN = os.getenv("GITHUB_PAT", "")
BACKEND_URL = os.getenv("OMRE_BACKEND_URL", "http://localhost:3001")
OUTPUT_DIR = os.getenv("GITHUB_OUTPUT_DIR", "./data/github")
MIN_COMMENTS = int(os.getenv("MIN_GITHUB_COMMENTS", "2"))
MAX_ISSUES_PER_REPO = int(os.getenv("MAX_ISSUES_PER_REPO", "50"))

GRAPHQL_ENDPOINT = "https://api.github.com/graphql"

# Target repos with rich architectural discussions
DEFAULT_REPOS = [
    ("langchain-ai", "langchain"),
    ("crewAIInc", "crewAI"),
    ("langflow-ai", "langflow"),
    ("ollama", "ollama"),
    ("n8n-io", "n8n"),
]

# ── GraphQL Query ───────────────────────────────────────────────
# Fetches issues with their full timeline of comments.
# Uses timelineItems with ISSUE_COMMENT to get the chronological debate.
# Also fetches labels to identify RFCs/architecture discussions.
ISSUES_QUERY = """
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    issues(
      first: 25,
      after: $cursor,
      states: [OPEN, CLOSED],
      orderBy: {field: COMMENTS, direction: DESC}
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        number
        title
        body
        url
        createdAt
        state
        labels(first: 10) {
          nodes { name }
        }
        comments(first: 60) {
          totalCount
          nodes {
            author { login }
            body
            createdAt
          }
        }
      }
    }
  }
}
"""

# Separate query for Pull Requests with review threads
PR_QUERY = """
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(
      first: 20,
      after: $cursor,
      states: [OPEN, CLOSED, MERGED],
      orderBy: {field: COMMENTS, direction: DESC}
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        number
        title
        body
        url
        createdAt
        state
        labels(first: 10) {
          nodes { name }
        }
        comments(first: 40) {
          totalCount
          nodes {
            author { login }
            body
            createdAt
          }
        }
        reviews(first: 20) {
          nodes {
            author { login }
            body
            state
            createdAt
          }
        }
      }
    }
  }
}
"""


class GitHubReasoningIngestor:
    """Extracts architectural decision threads from GitHub via GraphQL."""

    def __init__(self):
        if not GITHUB_TOKEN:
            raise ValueError("GITHUB_PAT environment variable must be set")
        self.headers = {
            "Authorization": f"Bearer {GITHUB_TOKEN}",
            "Content-Type": "application/json",
        }
        os.makedirs(OUTPUT_DIR, exist_ok=True)

    # ── GraphQL Executor ────────────────────────────────────────
    def _graphql(self, query: str, variables: Dict[str, Any]) -> Optional[Dict]:
        """Execute a GraphQL query with error handling and rate-limit awareness."""
        for attempt in range(3):
            try:
                resp = requests.post(
                    GRAPHQL_ENDPOINT,
                    headers=self.headers,
                    json={"query": query, "variables": variables},
                    timeout=30,
                )

                if resp.status_code == 403:
                    # Rate limited — wait and retry
                    reset_at = resp.headers.get("X-RateLimit-Reset", "")
                    wait = 60
                    if reset_at:
                        wait = max(int(reset_at) - int(time.time()), 10)
                    log.warning(f"GitHub rate limited. Waiting {wait}s...")
                    time.sleep(wait)
                    continue

                if resp.status_code != 200:
                    log.error(f"GraphQL HTTP {resp.status_code}: {resp.text[:300]}")
                    return None

                data = resp.json()
                if "errors" in data:
                    log.error(f"GraphQL errors: {data['errors']}")
                    return None

                return data.get("data")
            except requests.RequestException as e:
                log.error(f"GraphQL request failed (attempt {attempt+1}): {e}")
                time.sleep(5 * (attempt + 1))

        return None

    # ── Issue Extraction ────────────────────────────────────────
    def extract_issues(self, owner: str, repo: str) -> List[Dict]:
        """Extract issue threads with rich discussions."""
        log.info(f"Extracting issues from {owner}/{repo}...")
        threads: List[Dict] = []
        cursor: Optional[str] = None
        total_fetched = 0

        while total_fetched < MAX_ISSUES_PER_REPO:
            variables = {"owner": owner, "name": repo, "cursor": cursor}
            data = self._graphql(ISSUES_QUERY, variables)

            if not data or "repository" not in data:
                break

            issues_data = data["repository"]["issues"]
            nodes = issues_data.get("nodes", [])

            for issue in nodes:
                comments = issue.get("comments", {}).get("nodes", [])
                comment_count = issue.get("comments", {}).get("totalCount", 0)

                # Only process issues with real discussion
                if comment_count < MIN_COMMENTS:
                    continue

                # Build transcript
                labels = [l["name"] for l in issue.get("labels", {}).get("nodes", [])]
                transcript = f"ISSUE #{issue['number']}: {issue['title']}\n"
                transcript += f"Labels: {', '.join(labels) if labels else 'none'}\n"
                transcript += f"State: {issue['state']}\n\n"
                transcript += f"ORIGINAL POST:\n{issue.get('body', '') or '(empty)'}\n\n"
                transcript += "DISCUSSION:\n"

                for comment in comments:
                    if not comment or not comment.get("body"):
                        continue
                    author = comment.get("author", {})
                    login = author.get("login", "unknown") if author else "unknown"
                    ts = comment.get("createdAt", "")
                    body = comment["body"].strip()
                    transcript += f"[{ts}] @{login}: {body}\n\n"

                threads.append({
                    "source": "github",
                    "repo": f"{owner}/{repo}",
                    "type": "issue",
                    "number": issue["number"],
                    "url": issue["url"],
                    "state": issue["state"],
                    "labels": labels,
                    "comment_count": comment_count,
                    "raw_context": transcript,
                    "timestamp": issue["createdAt"],
                })
                total_fetched += 1

            page_info = issues_data.get("pageInfo", {})
            if not page_info.get("hasNextPage"):
                break
            cursor = page_info.get("endCursor")
            time.sleep(1)  # Be kind to GitHub

        log.info(f"  Extracted {len(threads)} issue threads from {owner}/{repo}")
        return threads

    # ── PR Extraction ───────────────────────────────────────────
    def extract_pull_requests(self, owner: str, repo: str) -> List[Dict]:
        """Extract PR threads with review discussions."""
        log.info(f"Extracting PRs from {owner}/{repo}...")
        threads: List[Dict] = []
        cursor: Optional[str] = None
        total_fetched = 0

        while total_fetched < MAX_ISSUES_PER_REPO // 2:
            variables = {"owner": owner, "name": repo, "cursor": cursor}
            data = self._graphql(PR_QUERY, variables)

            if not data or "repository" not in data:
                break

            pr_data = data["repository"]["pullRequests"]
            nodes = pr_data.get("nodes", [])

            for pr in nodes:
                comments = pr.get("comments", {}).get("nodes", [])
                reviews = pr.get("reviews", {}).get("nodes", [])
                comment_count = pr.get("comments", {}).get("totalCount", 0)

                # Only process PRs with real discussion
                if comment_count + len(reviews) < MIN_COMMENTS:
                    continue

                labels = [l["name"] for l in pr.get("labels", {}).get("nodes", [])]
                transcript = f"PR #{pr['number']}: {pr['title']}\n"
                transcript += f"Labels: {', '.join(labels) if labels else 'none'}\n"
                transcript += f"State: {pr['state']}\n\n"
                transcript += f"DESCRIPTION:\n{pr.get('body', '') or '(empty)'}\n\n"

                # Add review comments
                if reviews:
                    transcript += "REVIEWS:\n"
                    for review in reviews:
                        if not review or not review.get("body"):
                            continue
                        author = review.get("author", {})
                        login = author.get("login", "unknown") if author else "unknown"
                        transcript += f"[{review.get('createdAt', '')}] @{login} ({review.get('state', '')}): {review['body'].strip()}\n\n"

                # Add regular comments
                if comments:
                    transcript += "DISCUSSION:\n"
                    for comment in comments:
                        if not comment or not comment.get("body"):
                            continue
                        author = comment.get("author", {})
                        login = author.get("login", "unknown") if author else "unknown"
                        transcript += f"[{comment.get('createdAt', '')}] @{login}: {comment['body'].strip()}\n\n"

                threads.append({
                    "source": "github",
                    "repo": f"{owner}/{repo}",
                    "type": "pull_request",
                    "number": pr["number"],
                    "url": pr["url"],
                    "state": pr["state"],
                    "labels": labels,
                    "comment_count": comment_count + len(reviews),
                    "raw_context": transcript,
                    "timestamp": pr["createdAt"],
                })
                total_fetched += 1

            page_info = pr_data.get("pageInfo", {})
            if not page_info.get("hasNextPage"):
                break
            cursor = page_info.get("endCursor")
            time.sleep(1)

        log.info(f"  Extracted {len(threads)} PR threads from {owner}/{repo}")
        return threads

    # ── POST to OMRE Backend ────────────────────────────────────
    def ingest_to_backend(self, raw_text: str) -> bool:
        """POSTs a thread transcript to the Express backend."""
        try:
            # Truncate extremely long threads to avoid token blowup
            if len(raw_text) > 15000:
                raw_text = raw_text[:15000] + "\n\n[...truncated for token efficiency]"

            resp = requests.post(
                f"{BACKEND_URL}/api/ingest",
                json={"rawText": raw_text, "sourceType": "meeting"},
                timeout=120,
            )
            if resp.status_code == 201:
                data = resp.json()
                log.info(f"  ✅ Ingested: \"{data.get('title', '?')}\"")
                return True
            else:
                log.warning(f"  ⚠️ Backend returned {resp.status_code}: {resp.text[:200]}")
                return False
        except requests.RequestException as e:
            log.error(f"  ❌ Backend POST failed: {e}")
            return False

    # ── Main Orchestration ──────────────────────────────────────
    def run(self, repos: Optional[List[tuple]] = None):
        """
        Full extraction pipeline for all target repos.
        Extracts issues + PRs, saves JSON, POSTs to backend.
        """
        target_repos = repos or DEFAULT_REPOS
        total_ingested = 0

        for owner, repo in target_repos:
            log.info(f"\n{'='*50}")
            log.info(f"Processing {owner}/{repo}")
            log.info(f"{'='*50}")

            all_threads: List[Dict] = []

            # Extract issues
            issues = self.extract_issues(owner, repo)
            all_threads.extend(issues)

            # Extract PRs
            prs = self.extract_pull_requests(owner, repo)
            all_threads.extend(prs)

            # POST each thread to backend
            for thread in all_threads:
                if self.ingest_to_backend(thread["raw_context"]):
                    total_ingested += 1
                time.sleep(3)  # Space out Groq calls

            # Save raw JSON for archival
            if all_threads:
                out_file = os.path.join(OUTPUT_DIR, f"{owner}_{repo}_threads.json")
                with open(out_file, "w", encoding="utf-8") as f:
                    json.dump(all_threads, f, indent=2, ensure_ascii=False)
                log.info(f"Saved {len(all_threads)} threads to {out_file}")

        log.info(f"\n{'='*50}")
        log.info(f"GitHub ingestion complete. {total_ingested} threads ingested to OMRE.")
        log.info(f"{'='*50}")


# ── CLI Entry Point ─────────────────────────────────────────────
if __name__ == "__main__":
    ingestor = GitHubReasoningIngestor()

    # Allow overriding repos via env
    custom_repos = os.getenv("GITHUB_TARGET_REPOS", "").strip()
    if custom_repos:
        # Format: "owner/repo,owner/repo"
        repos = [tuple(r.strip().split("/")) for r in custom_repos.split(",") if "/" in r]
    else:
        repos = None

    ingestor.run(repos=repos)
