// ============================================================
// ReasoningExtractionAgent
// Uses Groq + LangChain structured output to extract
// decision reasoning from raw Slack/Gmail text.
// ============================================================

import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';
import { ExtractionResult } from '../types';

/**
 * Zod schema for structured extraction output.
 * This forces the LLM to return well-typed reasoning data.
 */
const ExtractionSchema = z.object({
  title: z.string().describe('A concise title summarizing the decision made'),
  problemStatement: z.string().describe('The underlying problem or question that initiated the discussion'),
  alternatives: z.array(z.string()).describe('List of alternatives/options that were considered'),
  tradeoffs: z.array(z.string()).describe('Tradeoffs, risks, or downsides that were identified'),
  justification: z.string().describe('The core rationale explaining why the final choice was made'),
  selectedPath: z.string().describe('The final decision or chosen approach'),
  confidence: z.number().min(0).max(1).describe('Confidence score 0.0-1.0 in the accuracy of this extraction'),
  tags: z.array(z.string()).describe('Category tags like infrastructure, vendor, security, architecture'),
  reasoningSteps: z.array(
    z.object({
      stepType: z.enum(['pro', 'con', 'fact', 'risk']).describe('Type of reasoning step'),
      content: z.string().describe('The content of this reasoning step'),
      confidence: z.number().min(0).max(1).describe('Confidence for this specific step'),
    })
  ).describe('Ordered reasoning steps that led to the decision'),
});

/**
 * Extract decision reasoning from raw text using Groq LLM.
 * 
 * @param rawText - The raw Slack/Gmail thread text
 * @param sourceType - Whether this came from 'slack' or 'gmail'
 * @returns Structured extraction result
 */
export async function extractReasoning(
  rawText: string,
  sourceType: 'slack' | 'gmail' | 'meeting'
): Promise<ExtractionResult> {
  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: 'llama-3.1-8b-instant', // 8b-instant for token efficiency
    temperature: 0.1, // Low temp for deterministic extraction
    maxTokens: 1500, // Cap extraction output
  });

  // Use LangChain's withStructuredOutput for type-safe extraction
  const structuredLlm = llm.withStructuredOutput(ExtractionSchema);

  const systemPrompt = `You are an expert organizational knowledge analyst. Your job is to analyze team communication threads and extract the REASONING behind decisions — not just what was decided, but WHY.

You must extract:
1. The decision title (concise summary)
2. The problem statement (what issue triggered the discussion)
3. All alternatives that were considered (even briefly mentioned ones)
4. Tradeoffs that were identified (costs, risks, technical debt)
5. The justification (WHY the final choice was made)
6. The selected path (WHAT was chosen)
7. Tags for categorization
8. Detailed reasoning steps (pro/con/fact/risk) that show the logical chain

Be thorough with reasoning steps — extract every argument, counterargument, fact cited, and risk identified. Each step should be a distinct logical point.

Source type: ${sourceType}
Assign a confidence score based on how clear and explicit the reasoning is in the text.`;

  const result = await structuredLlm.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Analyze this ${sourceType} thread and extract the complete decision reasoning:\n\n${rawText}` },
  ]);

  return result as ExtractionResult;
}
