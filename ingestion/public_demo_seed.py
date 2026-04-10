"""
public_demo_seed.py
OMRE Master Orchestrator: Executes end-to-end data acquisition pipeline.

Runs Slack → GitHub ingestion sequentially, with env flags to skip phases.
Designed for hackathon "Public Demo Mode" — run once to flood the DB with
real engineering discussions, then demo queries on the frontend.

Usage:
  python public_demo_seed.py                    # Run everything
  SKIP_SLACK=1 python public_demo_seed.py       # GitHub only
  SKIP_GITHUB=1 python public_demo_seed.py      # Slack only
"""

import os
import sys
import time
import logging
import subprocess
from dotenv import load_dotenv

load_dotenv()

# ── Logging ─────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [ORCHESTRATOR] %(levelname)s %(message)s",
)
log = logging.getLogger(__name__)


def run_module(script_name: str, max_retries: int = 2) -> bool:
    """
    Executes a Python module as a subprocess with retry logic.
    Streams output to stdout for real-time Docker logging.
    """
    script_path = os.path.join(os.path.dirname(__file__), script_name)

    for attempt in range(1, max_retries + 1):
        log.info(f"{'='*50}")
        log.info(f"Starting: {script_name} (attempt {attempt}/{max_retries})")
        log.info(f"{'='*50}")

        try:
            result = subprocess.run(
                [sys.executable, script_path],
                check=True,
                timeout=1800,  # 30 min max per module
            )
            log.info(f"✅ {script_name} completed successfully")
            return True
        except subprocess.CalledProcessError as e:
            log.error(f"❌ {script_name} failed with exit code {e.returncode}")
            if attempt < max_retries:
                wait = 10 * attempt
                log.info(f"Retrying in {wait}s...")
                time.sleep(wait)
        except subprocess.TimeoutExpired:
            log.error(f"❌ {script_name} timed out after 30 minutes")
            return False

    return False


def check_backend_health() -> bool:
    """Verify the OMRE backend is running before starting ingestion."""
    import requests

    backend_url = os.getenv("OMRE_BACKEND_URL", "http://localhost:3001")
    try:
        resp = requests.get(f"{backend_url}/health", timeout=5)
        if resp.status_code == 200:
            log.info(f"✅ Backend is healthy at {backend_url}")
            return True
    except Exception:
        pass

    log.error(f"❌ Backend not reachable at {backend_url}")
    log.error("   Start the backend first: cd backend && npm run dev")
    return False


def main():
    """
    Orchestrate the full ingestion pipeline:
    1. Check backend health
    2. Run Slack ingestion (if not skipped)
    3. Run GitHub ingestion (if not skipped)
    4. Print summary
    """
    log.info("\n" + "=" * 60)
    log.info("  OMRE PUBLIC DEMO SEEDER — Real-World Data Pipeline")
    log.info("=" * 60 + "\n")

    # Pre-flight check
    if not check_backend_health():
        sys.exit(1)

    skip_slack = os.getenv("SKIP_SLACK", "").strip() == "1"
    skip_github = os.getenv("SKIP_GITHUB", "").strip() == "1"

    results = {}
    start_time = time.time()

    # ── Phase 1: Slack Ingestion ────────────────────────────────
    if skip_slack:
        log.info("⏭️ Skipping Slack ingestion (SKIP_SLACK=1)")
    elif not os.getenv("SLACK_USER_TOKEN") and not os.getenv("SLACK_BOT_TOKEN"):
        log.warning("⚠️ Skipping Slack: No SLACK_USER_TOKEN or SLACK_BOT_TOKEN set")
    else:
        results["slack"] = run_module("slack_public_listener.py")

    # ── Phase 2: GitHub Ingestion ───────────────────────────────
    if skip_github:
        log.info("⏭️ Skipping GitHub ingestion (SKIP_GITHUB=1)")
    elif not os.getenv("GITHUB_PAT"):
        log.warning("⚠️ Skipping GitHub: No GITHUB_PAT set")
    else:
        results["github"] = run_module("github_reasoning_ingestor.py")

    # ── Summary ─────────────────────────────────────────────────
    elapsed = time.time() - start_time
    log.info("\n" + "=" * 60)
    log.info("  PIPELINE COMPLETE")
    log.info(f"  Duration: {elapsed/60:.1f} minutes")
    for module, success in results.items():
        status = "✅ SUCCESS" if success else "❌ FAILED"
        log.info(f"  {module}: {status}")
    log.info("=" * 60)

    if not results:
        log.warning("\n⚠️ No ingestion modules ran. Set environment variables:")
        log.warning("  SLACK_USER_TOKEN=xoxp-...  (for Slack)")
        log.warning("  GITHUB_PAT=ghp_...         (for GitHub)")
        log.warning("  Then re-run this script.")


if __name__ == "__main__":
    main()
