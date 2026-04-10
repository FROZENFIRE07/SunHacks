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
  confidence: z.number().min(0).max(1).default(0.7).describe('Confidence score 0.0-1.0'),
  tags: z.array(z.string()).describe('Category tags like infrastructure, vendor, security, architecture'),
  reasoningSteps: z.array(
    z.object({
      stepType: z.enum(['pro', 'con', 'fact', 'risk', 'tradeoff', 'context']).describe('Type: pro, con, fact, risk, tradeoff, or context'),
      content: z.string().describe('The content of this reasoning step'),
      confidence: z.number().min(0).max(1).default(0.7).describe('Confidence for this specific step'),
    })
  ).max(8).describe('Max 8 reasoning steps. stepType must be: pro, con, fact, risk, tradeoff, context'),
});

const SYSTEM_PROMPT = `You are an expert organizational knowledge analyst. Analyze the thread and extract the REASONING behind the decision.

Extract:
1. Decision title (concise)
2. Problem statement
3. Alternatives considered
4. Tradeoffs identified
5. Justification (WHY the choice was made)
6. Selected path (WHAT was chosen)
7. Tags for categorization
8. Reasoning steps (MAX 8, most important only)

CRITICAL RULES:
- stepType MUST be one of: "pro", "con", "fact", "risk", "tradeoff", "context"
- Maximum 8 reasoning steps — pick the most important arguments
- Always include the top-level "confidence" field (0.0-1.0)
- Keep content strings SHORT — one sentence each`;

/**
 * Extract decision reasoning from raw text using Groq LLM.
 * Includes retry logic for Groq function calling failures.
 */
export async function extractReasoning(
  rawText: string,
  sourceType: 'slack' | 'gmail' | 'meeting'
): Promise<ExtractionResult> {
  // Truncate very long inputs to prevent token overflow
  const truncatedText = rawText.length > 6000
    ? rawText.slice(0, 6000) + '\n\n[...truncated]'
    : rawText;

  // Try up to 2 times — retry with tighter constraints on failure
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const llm = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: 'llama-3.1-8b-instant',
        temperature: attempt === 1 ? 0.1 : 0.05,
        maxTokens: attempt === 1 ? 2500 : 1500,
      });

      const structuredLlm = llm.withStructuredOutput(ExtractionSchema);

      const userPrompt = attempt === 1
        ? `Analyze this ${sourceType} thread and extract the decision reasoning:\n\n${truncatedText}`
        : `Extract the key decision from this text. Keep it very brief — max 5 reasoning steps, short content:\n\n${truncatedText}`;

      const result = await structuredLlm.invoke([
        { role: 'system', content: `${SYSTEM_PROMPT}\n\nSource type: ${sourceType}` },
        { role: 'user', content: userPrompt },
      ]);

      return result as ExtractionResult;
    } catch (err) {
      if (attempt < 2) {
        console.log(`  ⚠️ Extraction attempt ${attempt} failed, retrying with tighter constraints...`);
        continue;
      }
      throw err;
    }
  }

  throw new Error('Extraction failed after 2 attempts');
}
