# 🌐 OMRE — Real-World Data Integration Guide

## How We Make the Graph Come Alive

OMRE doesn't rely on demo data. It connects to **real production APIs** — Slack, Gmail — and passively listens for organizational activity. Every message, every email becomes a potential decision node in a living knowledge graph.

---

## Architecture Overview

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  Slack API   │   │  Gmail API   │   │  Manual Drop │
│ (Socket Mode)│   │  (OAuth2)    │   │  (.md/.txt)  │
└──────┬───────┘   └──────┬───────┘   └──────┬───────┘
       │                  │                  │
       ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────┐
│              OMRE Passive Stalker Layer              │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │
│  │ Slack Stalker│  │Gmail Stalker│  │ Ingest API │  │
│  │ (real-time)  │  │ (45s poll)  │  │ (drag/drop)│  │
│  └──────┬──────┘  └──────┬──────┘  └─────┬──────┘  │
└─────────┼───────────────┼──────────────┼──────────┘
          └───────────────┼──────────────┘
                          ▼
┌─────────────────────────────────────────────────────┐
│           ReasoningExtractionAgent (Groq LLM)        │
│  Raw Text → Structured Decision + Reasoning Chain    │
└─────────────────────┬───────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────┐
│               StorageAgent (Triple Write)            │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐     │
│  │ MongoDB  │  │ ChromaDB │  │    Neo4j      │     │
│  │ (docs)   │  │ (vectors)│  │   (graph)     │     │
│  └──────────┘  └──────────┘  └───────────────┘     │
└─────────────────────────────────────────────────────┘
```

---

## 1. Slack Integration — Real-Time Socket Mode

### How It Works
We use **Slack's Socket Mode** via `@slack/bolt`. Unlike webhooks (which need a public URL), Socket Mode creates a **WebSocket connection** from our local machine directly to Slack's servers. No tunneling, no ngrok, no public endpoints.

### API Credentials Required
| Key | Where to Get | Purpose |
|-----|-------------|---------|
| `SLACK_BOT_TOKEN` | Slack App → OAuth & Permissions | `xoxb-*` token for reading messages |
| `SLACK_SIGNING_SECRET` | Slack App → Basic Information | Verifies requests are from Slack |
| `SLACK_APP_TOKEN` | Slack App → Basic Information → App-Level Tokens | `xapp-*` token for Socket Mode |

### Setup Steps (What We Did)
1. **Created Slack App** at [api.slack.com/apps](https://api.slack.com/apps)
2. **Enabled Socket Mode** in the app settings
3. **Added Bot Token Scopes**: `channels:history`, `channels:read`, `chat:write`
4. **Subscribed to Events**: `message.channels`, `message.groups`
5. **Generated App-Level Token** with `connections:write` scope
6. **Installed to Workspace** → got the `xoxb-` bot token

### Code Flow
```
Slack Message Event (WebSocket)
  → slackApp.event('message') fires
  → Filter: skip bots, skip short messages (<50 chars)
  → If threaded: fetch full thread context via conversations.replies
  → extractReasoning(fullText, 'slack')     ← Groq LLM
  → storeDecision(extraction, rawText, 'slack')
    → MongoDB (full document)
    → ChromaDB (vector embeddings)
    → Neo4j (Decision → ReasoningStep → Source graph)
  → Tag with `slack-stalker:{timestamp}` for idempotency
```

### Key File
```
backend/src/slack/stalker.ts
```

---

## 2. Gmail Integration — OAuth2 Polling

### How It Works
Gmail uses **OAuth2** for authentication. On first run, a browser window opens for Google login. After authorization, a `token.json` is saved for future runs. The stalker then **polls every 45 seconds** for new unread emails.

### API Credentials Required
| Key | Where to Get | Purpose |
|-----|-------------|---------|
| `credentials.json` | Google Cloud Console → APIs & Services → Credentials | OAuth2 client ID + secret |
| `token.json` | Auto-generated after first auth | Cached OAuth2 tokens |

### Setup Steps (What We Did)
1. **Created OAuth2 Client** in Google Cloud Console
2. **Enabled Gmail API** in the project
3. **Downloaded `credentials.json`** (client_secret file)
4. **Set Scopes**: `gmail.modify` (read + mark as read)
5. **First run**: Browser opens → user authorizes → `token.json` saved
6. **Subsequent runs**: Token auto-loaded, no browser needed

### Code Flow
```
Every 45 seconds:
  → gmail.users.messages.list({ q: 'is:unread', maxResults: 5 })
  → For each unread email:
    → Check idempotency: skip if tag `gmail-stalker:{messageId}` exists
    → gmail.users.messages.get({ format: 'full' })
    → Decode base64 body
    → Skip if body < 80 chars
    → extractReasoning(rawText, 'gmail')     ← Groq LLM
    → storeDecision(extraction, rawText, 'gmail')
    → Mark email as READ (remove UNREAD label)
```

### Key File
```
backend/src/gmail/stalker.ts
```

---

## 3. Manual Ingestion — Drag & Drop

### How It Works
The frontend provides a drag-and-drop zone that accepts `.md`, `.txt`, `.json`, `.csv`, and `.log` files. Users can also paste raw text directly. The file is read client-side via `FileReader`, then sent to the `/api/ingest` endpoint.

### Code Flow
```
User drops file or pastes text
  → FileReader reads file as text
  → Auto-detects sourceType from filename (slack/gmail/meeting)
  → POST /api/ingest { rawText, sourceType }
  → extractReasoning(rawText, sourceType)
  → storeDecision(extraction, rawText, sourceType)
```

### Key File
```
frontend/src/components/IngestModal.tsx
```

---

## 4. Passive Sample Stalker — Auto-Seed

### How It Works
On server startup, 3 pre-built sample data mines are automatically ingested to seed the knowledge graph. This ensures the demo always has data and the system "feels alive" from the first load.

### Samples
| ID | Source | Topic |
|----|--------|-------|
| `sample-1` | Slack thread | Vector DB selection (Chroma vs Pinecone vs Weaviate) |
| `sample-2` | Gmail thread | Real-time notifications (WebSocket vs SSE vs polling) |
| `sample-3` | Meeting transcript | Auth provider migration (Auth0 → Supabase) |

### Idempotency
Each sample has a unique tag (`passive-stalker:sample-1`). Before processing, the stalker checks if a decision with that tag already exists in MongoDB. If yes, it skips — no duplicate processing.

### Key Files
```
backend/src/data/samples.ts          ← Sample data definitions
backend/src/agents/passiveStalker.ts ← Auto-ingestion logic
```

---

## 5. The Reasoning Pipeline

Every data source feeds into the same pipeline:

### Step 1: Extraction (Groq LLM)
```typescript
extractReasoning(rawText, sourceType) → {
  title,
  problemStatement,
  alternatives,
  tradeoffs,
  selectedPath,
  justification,
  reasoningSteps: [{ stepType, content, confidence }],
  tags,
  confidence
}
```
Uses **Zod structured output** to force the LLM into a strict schema.

### Step 2: Triple Storage
| Store | What's Stored | Why |
|-------|---------------|-----|
| **MongoDB** | Full document (all fields, raw text, provenance) | Persistence, querying, detail views |
| **ChromaDB** | Vector embeddings of decision chunks | Semantic search ("find decisions about databases") |
| **Neo4j** | `Decision → ReasoningStep`, `Decision → Source` graph | Causal reasoning, graph traversal |

### Step 3: Query (Hybrid Search)
When a user asks a plain English question:
1. **MongoDB keyword search** — catches exact matches
2. **ChromaDB semantic search** — catches conceptual matches
3. **Neo4j graph traversal** — pulls reasoning chains
4. **Groq LLM** — reasons through ALL context → plain English answer

---

## 6. Environment Variables

```env
# Groq (LLM)
GROQ_API_KEY=gsk_...

# MongoDB Atlas
MONGODB_URI=mongodb+srv://...

# Neo4j Aura
NEO4J_URI=neo4j+s://...
NEO4J_USER=neo4j
NEO4J_PASSWORD=...

# ChromaDB Cloud
CHROMA_API_KEY=ck-...
CHROMA_TENANT=...
CHROMA_DATABASE=...

# Slack (Socket Mode)
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...

# Gmail (OAuth2) — credentials.json in backend/
# token.json auto-generated after first auth
```

---

## 7. What Makes This Special

1. **No manual triggers** — The system passively watches Slack and Gmail. You don't push a button to "ingest." It just listens.
2. **Real API keys, real data** — Not mock data. Real Slack Socket Mode, real Gmail OAuth2.
3. **Triple-layer memory** — Documents (MongoDB) + Vectors (ChromaDB) + Graph (Neo4j) working together.
4. **Reasoning extraction, not just storage** — The LLM doesn't just summarize. It extracts the full dialectic: problem → alternatives → tradeoffs → selected path → justification.
5. **Drag & drop for anything else** — Export a chat as `.md`? Drop it in. Meeting transcript? Drop it in. The system extracts reasoning from any text.
