// ============================================================
// Passive Stalker — Auto-ingestion of sample data mines
// Simulates real-time monitoring of Slack/Gmail/Meetings
// ============================================================

import { decisionSamples, SampleData } from '../data/samples';
import { extractReasoning } from './extractionAgent';
import { storeDecision } from './storageAgent';
import { DecisionModel } from '../models/Decision';

export interface ActivityLogEntry {
  timestamp: string;
  source: string;
  action: string;
  detail: string;
  sampleId: string;
}

export interface StalkerStatus {
  isActive: boolean;
  processedCount: number;
  totalSamples: number;
  activityLog: ActivityLogEntry[];
  minedDecisions: {
    decisionId: string;
    title: string;
    sourceType: string;
    confidence: number;
    timestamp: string;
  }[];
}

// In-memory activity log (resets on server restart)
const activityLog: ActivityLogEntry[] = [];
let isProcessing = false;

const sourceIcons: Record<string, string> = {
  slack: '💬 Slack',
  gmail: '📧 Gmail',
  meeting: '🎙️ Meeting',
};

/**
 * Check if a sample has already been processed.
 */
async function isSampleProcessed(sampleId: string): Promise<boolean> {
  const existing = await DecisionModel.findOne({
    rawText: { $regex: sampleId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') },
  }).lean();
  // Check by matching unique source IDs in raw text or by tags
  if (existing) return true;

  // Also check by a tag we add during passive ingestion
  const taggedExisting = await DecisionModel.findOne({
    tags: `passive-stalker:${sampleId}`,
  }).lean();
  return !!taggedExisting;
}

/**
 * Trigger passive stalking — ingests unprocessed samples silently.
 * Idempotent: skips already-processed samples.
 */
export async function triggerPassiveStalking(): Promise<void> {
  if (isProcessing) {
    console.log('🔄 Passive stalker already running, skipping...');
    return;
  }

  isProcessing = true;
  console.log('\n🕵️ Passive Stalker: Scanning for new data mines...');

  for (const sample of decisionSamples) {
    try {
      // Check if already processed
      const processed = await isSampleProcessed(sample.id);
      if (processed) {
        console.log(`  ⏭️ Sample "${sample.id}" already mined, skipping.`);
        continue;
      }

      const sourceLabel = sourceIcons[sample.sourceType] || sample.sourceType;

      // Log: detected
      activityLog.unshift({
        timestamp: new Date().toISOString(),
        source: sample.sourceType,
        action: 'detected',
        detail: `[${sourceLabel}] New ${sample.sourceType} thread detected → analyzing...`,
        sampleId: sample.id,
      });

      // Step 1: Extract reasoning
      console.log(`  🧠 Extracting reasoning from ${sample.id}...`);
      const extraction = await extractReasoning(sample.rawText, sample.sourceType);

      // Add passive-stalker tag for idempotency
      extraction.tags = [...(extraction.tags || []), `passive-stalker:${sample.id}`];

      // Step 2: Store across all databases
      console.log(`  💾 Storing decision "${extraction.title}"...`);
      const { decisionId, title } = await storeDecision(extraction, sample.rawText, sample.sourceType);

      // Log: mined
      activityLog.unshift({
        timestamp: new Date().toISOString(),
        source: sample.sourceType,
        action: 'mined',
        detail: `[${sourceLabel}] "${title}" → Decision node created + ${extraction.reasoningSteps.length} reasoning steps linked`,
        sampleId: sample.id,
      });

      console.log(`  ✅ Mined: "${title}" (${decisionId})`);
    } catch (err) {
      console.error(`  ❌ Failed to process sample ${sample.id}:`, (err as Error).message);
      activityLog.unshift({
        timestamp: new Date().toISOString(),
        source: sample.sourceType,
        action: 'error',
        detail: `[${sourceIcons[sample.sourceType]}] Error processing ${sample.id}: ${(err as Error).message}`,
        sampleId: sample.id,
      });
    }
  }

  isProcessing = false;
  console.log('🕵️ Passive Stalker: Scan complete.\n');
}

/**
 * Get current stalker status including activity log and mined decisions.
 */
export async function getStalkerStatus(): Promise<StalkerStatus> {
  const decisions = await DecisionModel.find({
    tags: { $regex: /^passive-stalker:/ },
  })
    .sort({ timestamp: -1 })
    .select({
      decisionId: 1,
      title: 1,
      sourceType: 1,
      confidenceScore: 1,
      timestamp: 1,
      _id: 0,
    })
    .lean();

  return {
    isActive: isProcessing,
    processedCount: decisions.length,
    totalSamples: decisionSamples.length,
    activityLog: activityLog.slice(0, 50),
    minedDecisions: decisions.map((d) => ({
      decisionId: d.decisionId,
      title: d.title,
      sourceType: d.sourceType,
      confidence: d.confidenceScore,
      timestamp: d.timestamp,
    })),
  };
}
