# ── OMRE Ingestion Pipeline ──────────────────────────────────
# Lightweight Python image for Slack + GitHub data extraction
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy ingestion scripts
COPY *.py ./

# Create data output directories
RUN mkdir -p /app/data/slack /app/data/github

# Default: run the orchestrator
CMD ["python", "public_demo_seed.py"]
