# OMRE — Organizational Memory & Reasoning Engine

## Problem

Organizations lose the **reasoning** behind decisions. Slack threads, emails, and meeting notes contain critical context — *why* a technology was chosen, *what* alternatives were weighed, *which* risks were accepted. This knowledge is buried, unsearchable, and forgotten within weeks.

When a new engineer asks "Why did we pick Chroma over Pinecone?", no one remembers — the original Slack thread is lost in noise. Teams repeat debates, reverse good decisions, and waste cycles rediscovering context that already existed.

## Solution

**OMRE** is a multi-agent system that passively ingests decision discussions from Slack, Gmail, and meetings — then extracts, stores, and reasons over the decision logic so anyone can query it in plain English.

### How It Works

1. **Ingest** — Passive stalkers monitor Slack (Socket Mode), Gmail (OAuth polling), and manual uploads for decision-relevant content.
2. **Extract** — A Groq-powered LLM agent (LLaMA 3.1 8B) parses raw text into structured reasoning: problem → alternatives → tradeoffs → justification → selected path.
3. **Store** — A triple-layer memory architecture persists every decision:
   - **MongoDB** — Full documents with keyword search
   - **ChromaDB** — Vector embeddings for semantic search
   - **Neo4j** — Knowledge graph linking decisions to reasoning steps and sources
4. **Query** — A hybrid search agent runs all three stores in parallel, merges context, and generates plain English answers with provenance (confidence scores, source links, reasoning chains).

### Tech Stack

| Layer       | Technology                         |
|-------------|------------------------------------|
| Frontend    | React + TypeScript + Vite          |
| Backend     | Express + TypeScript               |
| LLM         | Groq (LLaMA 3.1 8B via LangChain) |
| Document DB | MongoDB Atlas                      |
| Vector DB   | ChromaDB Cloud                     |
| Graph DB    | Neo4j Aura                         |
| Integrations| Slack Socket Mode, Gmail OAuth     |
