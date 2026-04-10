"""
slack_public_listener.py
OMRE Ingestion Module: Deep Historical Extractor for Public Slack Workspaces

Connects to any Slack workspace via User/Bot token, extracts threaded
engineering discussions, reconstructs full transcripts, and POSTs them
to the OMRE backend for Groq-powered reasoning extraction.

Rate-limit aware: exponential backoff on 429s, cursor pagination throughout.
"""

import os
import json
import logging
import time
from typing import List, Dict, Any, Optional
from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError
import requests
from dotenv import load_dotenv

load_dotenv()

# ── Logging ─────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [SLACK] %(levelname)s %(message)s",
)
log = logging.getLogger(__name__)

# ── Configuration ───────────────────────────────────────────────
SLACK_TOKEN = os.getenv("SLACK_USER_TOKEN") or os.getenv("SLACK_BOT_TOKEN", "")
BACKEND_URL = os.getenv("OMRE_BACKEND_URL", "http://localhost:3001")
OUTPUT_DIR = os.getenv("SLACK_OUTPUT_DIR", "./data/slack")
MIN_REPLY_COUNT = int(os.getenv("MIN_REPLY_COUNT", "3"))
MAX_MESSAGES_PER_CHANNEL = int(os.getenv("MAX_MESSAGES_PER_CHANNEL", "500"))

# Rate-limit backoff settings
BASE_SLEEP = 1.5      # seconds between API calls
MAX_BACKOFF = 60.0    # max sleep on repeated 429s
BACKOFF_FACTOR = 2.0  # exponential multiplier


class SlackPublicListener:
    """Extracts threaded engineering debates from public Slack channels."""

    def __init__(self):
        if not SLACK_TOKEN:
            raise ValueError("SLACK_USER_TOKEN or SLACK_BOT_TOKEN must be set")
        self.client = WebClient(token=SLACK_TOKEN)
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        self.sleep_time = BASE_SLEEP

    # ── Rate-limit aware API call wrapper ───────────────────────
    def _api_call(self, method: str, **kwargs) -> Dict[str, Any]:
        """
        Wraps any Slack API call with exponential backoff on 429 rate limits.
        Resets sleep timer on successful calls.
        """
        while True:
            try:
                fn = getattr(self.client, method)
                result = fn(**kwargs)
                self.sleep_time = BASE_SLEEP  # reset on success
                time.sleep(BASE_SLEEP)
                return result
            except SlackApiError as e:
                if e.response.status_code == 429:
                    retry_after = int(e.response.headers.get("Retry-After", self.sleep_time))
                    wait = max(retry_after, self.sleep_time)
                    log.warning(f"Rate limited (429). Waiting {wait:.1f}s...")
                    time.sleep(wait)
                    self.sleep_time = min(self.sleep_time * BACKOFF_FACTOR, MAX_BACKOFF)
                else:
                    log.error(f"Slack API error [{method}]: {e.response['error']}")
                    raise

    # ── Channel Discovery ───────────────────────────────────────
    def fetch_public_channels(self) -> List[Dict[str, str]]:
        """Discovers all accessible, non-archived public channels."""
        channels: List[Dict[str, str]] = []
        cursor: Optional[str] = None

        while True:
            kwargs: Dict[str, Any] = {"types": "public_channel", "limit": 200}
            if cursor:
                kwargs["cursor"] = cursor

            response = self._api_call("conversations_list", **kwargs)

            for ch in response.get("channels", []):
                if not ch.get("is_archived", False):
                    channels.append({"id": ch["id"], "name": ch["name"]})

            cursor = response.get("response_metadata", {}).get("next_cursor")
            if not cursor:
                break

        log.info(f"Mapped {len(channels)} active public channels")
        return channels

    # ── Channel History ─────────────────────────────────────────
    def fetch_channel_history(self, channel_id: str, channel_name: str) -> List[Dict]:
        """Pulls top-level messages with cursor pagination."""
        messages: List[Dict] = []
        cursor: Optional[str] = None

        log.info(f"Pulling history for #{channel_name} (max {MAX_MESSAGES_PER_CHANNEL})")

        while len(messages) < MAX_MESSAGES_PER_CHANNEL:
            kwargs: Dict[str, Any] = {"channel": channel_id, "limit": 200}
            if cursor:
                kwargs["cursor"] = cursor

            response = self._api_call("conversations_history", **kwargs)
            fetched = response.get("messages", [])
            messages.extend(fetched)

            if not response.get("has_more"):
                break
            cursor = response.get("response_metadata", {}).get("next_cursor")

        log.info(f"  Retrieved {len(messages)} messages from #{channel_name}")
        return messages

    # ── Thread Replies ──────────────────────────────────────────
    def fetch_thread_replies(self, channel_id: str, thread_ts: str) -> List[Dict]:
        """Fetches all chronological replies for a thread."""
        replies: List[Dict] = []
        cursor: Optional[str] = None

        while True:
            kwargs: Dict[str, Any] = {
                "channel": channel_id,
                "ts": thread_ts,
                "limit": 200,
            }
            if cursor:
                kwargs["cursor"] = cursor

            response = self._api_call("conversations_replies", **kwargs)
            replies.extend(response.get("messages", []))

            if not response.get("has_more"):
                break
            cursor = response.get("response_metadata", {}).get("next_cursor")

        return replies

    # ── POST to OMRE Backend ────────────────────────────────────
    def ingest_to_backend(self, raw_text: str, source_type: str = "slack") -> bool:
        """POSTs a thread transcript to the Express backend for extraction."""
        try:
            resp = requests.post(
                f"{BACKEND_URL}/api/ingest",
                json={"rawText": raw_text, "sourceType": source_type},
                timeout=120,  # Groq extraction can take a moment
            )
            if resp.status_code == 201:
                data = resp.json()
                log.info(f"  ✅ Ingested: \"{data.get('title', '?')}\" ({data.get('decisionId', '?')[:8]})")
                return True
            else:
                log.warning(f"  ⚠️ Backend returned {resp.status_code}: {resp.text[:200]}")
                return False
        except requests.RequestException as e:
            log.error(f"  ❌ Backend POST failed: {e}")
            return False

    # ── Main Orchestration ──────────────────────────────────────
    def run(self, target_channels: Optional[List[str]] = None):
        """
        Full extraction pipeline:
        1. Discover channels
        2. Pull history per channel
        3. Identify threads with real debates (reply_count > MIN_REPLY_COUNT)
        4. Reconstruct transcripts
        5. Save JSON + POST to backend
        """
        all_channels = self.fetch_public_channels()

        # Filter to target channels if specified
        if target_channels:
            channels = [c for c in all_channels if c["name"] in target_channels]
            log.info(f"Filtered to {len(channels)} target channels: {target_channels}")
        else:
            channels = all_channels

        total_ingested = 0

        for channel in channels:
            messages = self.fetch_channel_history(channel["id"], channel["name"])
            threads_extracted: List[Dict] = []

            for msg in messages:
                # Only pull threads with real debates
                if "thread_ts" not in msg or msg.get("reply_count", 0) < MIN_REPLY_COUNT:
                    continue

                replies = self.fetch_thread_replies(channel["id"], msg["thread_ts"])

                # Reconstruct transcript
                transcript_lines: List[str] = []
                participants: set = set()

                for reply in replies:
                    user = reply.get("user", reply.get("bot_id", "unknown"))
                    text = reply.get("text", "").strip()
                    if text:
                        transcript_lines.append(f"[{user}]: {text}")
                        participants.add(user)

                if len(transcript_lines) < 3:
                    continue  # skip trivially short threads

                raw_context = f"Channel: #{channel['name']}\n\n" + "\n\n".join(transcript_lines)

                thread_record = {
                    "source": "slack",
                    "channel": channel["name"],
                    "thread_ts": msg["thread_ts"],
                    "raw_context": raw_context,
                    "participant_count": len(participants),
                    "reply_count": msg.get("reply_count", 0),
                    "timestamp": msg["ts"],
                }
                threads_extracted.append(thread_record)

                # POST to backend immediately
                if self.ingest_to_backend(raw_context, "slack"):
                    total_ingested += 1

                # Small delay between ingestions to avoid overwhelming Groq
                time.sleep(2)

            # Save raw JSON for archival
            if threads_extracted:
                out_file = os.path.join(OUTPUT_DIR, f"{channel['name']}_threads.json")
                with open(out_file, "w", encoding="utf-8") as f:
                    json.dump(threads_extracted, f, indent=2, ensure_ascii=False)
                log.info(f"Saved {len(threads_extracted)} threads to {out_file}")

        log.info(f"\n{'='*50}")
        log.info(f"Slack ingestion complete. {total_ingested} threads ingested to OMRE.")
        log.info(f"{'='*50}")


# ── CLI Entry Point ─────────────────────────────────────────────
if __name__ == "__main__":
    # Target high-value engineering channels
    targets = os.getenv("SLACK_TARGET_CHANNELS", "").strip()
    target_list = [ch.strip() for ch in targets.split(",") if ch.strip()] if targets else None

    listener = SlackPublicListener()
    listener.run(target_channels=target_list)
