// ============================================================
// MongoDB Models — Mongoose schemas for raw document storage
// ============================================================

import mongoose, { Schema, Document } from 'mongoose';

/**
 * Decision document stored in MongoDB.
 * This is the persistent, verbose JSON store for frontend hydration.
 */
export interface IDecisionDoc extends Document {
  decisionId: string;
  title: string;
  status: string;
  timestamp: string;
  confidenceScore: number;
  tags: string[];
  problemStatement: string;
  alternativesConsidered: string[];
  tradeoffsIdentified: string[];
  selectedPath: string;
  justification: string;
  sourceType: string;
  rawText: string;
  reasoningSteps: {
    stepType: string;
    content: string;
    confidence: number;
  }[];
  provenance: {
    type: string;
    link: string;
    snippet: string;
    timestamp: string;
  }[];
}

const DecisionSchema = new Schema<IDecisionDoc>(
  {
    decisionId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['PROPOSED', 'DEBATED', 'RESOLVED', 'REVERTED'],
      default: 'RESOLVED',
    },
    timestamp: { type: String, required: true },
    confidenceScore: { type: Number, required: true, min: 0, max: 1 },
    tags: [{ type: String }],
    problemStatement: { type: String, required: true },
    alternativesConsidered: [{ type: String }],
    tradeoffsIdentified: [{ type: String }],
    selectedPath: { type: String, required: true },
    justification: { type: String, required: true },
    sourceType: { type: String, enum: ['slack', 'gmail', 'meeting'], required: true },
    rawText: { type: String, required: true },
    reasoningSteps: [
      {
        stepType: { type: String, enum: ['pro', 'con', 'fact', 'risk', 'tradeoff', 'context'] },
        content: { type: String },
        confidence: { type: Number },
      },
    ],
    provenance: [
      {
        type: { type: String, enum: ['slack', 'gmail', 'meeting'] },
        link: { type: String },
        snippet: { type: String },
        timestamp: { type: String },
      },
    ],
  },
  { timestamps: true }
);

export const DecisionModel = mongoose.model<IDecisionDoc>('Decision', DecisionSchema);
