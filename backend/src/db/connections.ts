// ============================================================
// Database Connection Manager
// Handles MongoDB, Neo4j, and ChromaDB connections
// ============================================================

import mongoose from 'mongoose';
import neo4j, { Driver } from 'neo4j-driver';
import { CloudClient, CollectionHandle } from 'chromadb';
import { DefaultEmbeddingFunction } from '@chroma-core/default-embed';

let neo4jDriver: Driver | null = null;
let chromaClient: CloudClient | null = null;
let chromaCollection: CollectionHandle | null = null;
const embeddingFunction = new DefaultEmbeddingFunction();

/**
 * Connect to MongoDB using Mongoose.
 */
export async function connectMongo(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/omre';
  try {
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err);
    throw err;
  }
}

/**
 * Connect to Neo4j and return the driver instance.
 */
export function connectNeo4j(): Driver {
  const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
  const user = process.env.NEO4J_USER || 'neo4j';
  const password = process.env.NEO4J_PASSWORD || 'password123';

  try {
    neo4jDriver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    console.log('✅ Neo4j driver created');
    return neo4jDriver;
  } catch (err) {
    console.error('❌ Neo4j connection error:', err);
    throw err;
  }
}

/**
 * Initialize Neo4j constraints and indexes.
 */
export async function initNeo4jSchema(): Promise<void> {
  if (!neo4jDriver) throw new Error('Neo4j driver not initialized');
  const session = neo4jDriver.session();
  try {
    // Create uniqueness constraints
    await session.run(
      'CREATE CONSTRAINT decision_id IF NOT EXISTS FOR (d:Decision) REQUIRE d.decisionId IS UNIQUE'
    );
    await session.run(
      'CREATE CONSTRAINT reason_id IF NOT EXISTS FOR (r:ReasoningStep) REQUIRE r.id IS UNIQUE'
    );
    await session.run(
      'CREATE CONSTRAINT source_id IF NOT EXISTS FOR (s:Source) REQUIRE s.id IS UNIQUE'
    );
    console.log('✅ Neo4j schema initialized');
  } catch (err) {
    console.error('⚠️ Neo4j schema init (may already exist):', (err as Error).message);
  } finally {
    await session.close();
  }
}

/**
 * Get the Neo4j driver instance.
 */
export function getNeo4jDriver(): Driver {
  if (!neo4jDriver) throw new Error('Neo4j driver not initialized');
  return neo4jDriver;
}

/**
 * Connect to ChromaDB and get/create the decisions collection.
 */
export async function connectChroma(): Promise<CollectionHandle> {
  const apiKey = process.env.CHROMA_API_KEY || 'ck-YnJQvc6hxM2DK7u5tMMZYpk3PTHirH72vbPeng5zHdu';
  const tenant = process.env.CHROMA_TENANT || 'e9862145-f1b6-48b0-aca8-c311e9f3b8ae';
  const database = process.env.CHROMA_DATABASE || 'SunHacks';
  
  try {
    chromaClient = new CloudClient({
      apiKey,
      tenant,
      database
    });
    chromaCollection = await chromaClient.getOrCreateCollection({
      name: 'omre_decisions',
      metadata: { description: 'OMRE decision embeddings for semantic search' },
      embeddingFunction,
    });
    console.log('✅ ChromaDB connected — collection: omre_decisions');
    return chromaCollection;
  } catch (err) {
    console.error('❌ ChromaDB connection error:', err);
    throw err;
  }
}

/**
 * Get the ChromaDB collection instance.
 */
export function getChromaCollection(): CollectionHandle {
  if (!chromaCollection) throw new Error('ChromaDB collection not initialized');
  return chromaCollection;
}

/**
 * Gracefully close all database connections.
 */
export async function closeAll(): Promise<void> {
  if (neo4jDriver) {
    await neo4jDriver.close();
    console.log('Neo4j driver closed');
  }
  await mongoose.disconnect();
  console.log('MongoDB disconnected');
}
