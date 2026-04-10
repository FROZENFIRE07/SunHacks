// ============================================================
// OMRE Backend — Express Server Entry Point
// Organizational Memory & Reasoning Engine
// ============================================================

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api';
import githubRoutes from './routes/github';
import stalkerRoutes from './routes/stalkerRoutes';
import { triggerPassiveStalking } from './agents/passiveStalker';
import { startSlackStalker } from './slack/stalker';
import { startGmailPolling } from './gmail/stalker';
import {
  connectMongo,
  connectNeo4j,
  initNeo4jSchema,
  connectChroma,
  closeAll,
} from './db/connections';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ─────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// ─── Health Check ──────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    service: 'OMRE Backend',
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ────────────────────────────────────────────────
app.use('/api', apiRoutes);
app.use('/api/ingest', githubRoutes);
app.use('/api/stalker', stalkerRoutes);

// ─── Start Server ──────────────────────────────────────────────
async function start() {
  console.log('\n🚀 Starting OMRE Backend...\n');

  // Connect to databases (with graceful fallback)
  try {
    await connectMongo();
  } catch (err) {
    console.error('⚠️ MongoDB not available — some features will be limited');
  }

  try {
    connectNeo4j();
    await initNeo4jSchema();
  } catch (err) {
    console.error('⚠️ Neo4j not available — graph features will be limited');
  }

  try {
    await connectChroma();
  } catch (err) {
    console.error('⚠️ ChromaDB not available — vector search will be limited');
  }

  // Validate Groq API key
  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
    console.warn('⚠️  GROQ_API_KEY not set — LLM features will fail');
  } else {
    console.log('✅ Groq API key configured');
  }

  // Auto-trigger passive stalking (non-blocking)
  setTimeout(() => {
    triggerPassiveStalking().catch((err) =>
      console.error('Passive stalker startup error:', err)
    );
  }, 2000);

  // Start Slack live stalker (non-blocking)
  setTimeout(() => {
    startSlackStalker().catch((err) =>
      console.error('Slack stalker startup error:', err)
    );
  }, 4000);

  // Start Gmail polling stalker (non-blocking)
  setTimeout(() => {
    startGmailPolling().catch((err) =>
      console.error('Gmail stalker startup error:', err)
    );
  }, 6000);

  app.listen(PORT, () => {
    console.log(`\n🌐 OMRE Backend running at http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/health`);
    console.log(`   Ingest: POST http://localhost:${PORT}/api/ingest`);
    console.log(`   Query:  POST http://localhost:${PORT}/api/query`);
    console.log(`   List:   GET  http://localhost:${PORT}/api/decisions\n`);
  });
}

// ─── Graceful Shutdown ─────────────────────────────────────────
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closeAll();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closeAll();
  process.exit(0);
});

start().catch(console.error);
