// ============================================================
// Sample Data Mines — Pre-built rich samples for passive stalking
// ============================================================

export interface SampleData {
  id: string;
  rawText: string;
  sourceType: 'slack' | 'gmail' | 'meeting';
  sourceId: string;
  metadata: {
    channel?: string;
    subject?: string;
    title?: string;
    participants: string[];
    timestamp: string;
  };
}

export const decisionSamples: SampleData[] = [
  {
    id: "sample-1",
    rawText: `Team, we need to pick a vector DB for our new RAG system. 
Options: Pinecone, Weaviate, Chroma.

@pm: Pinecone is expensive but super reliable and has great support.
@eng1: Chroma is free and open-source but we might hit scaling issues later.
@eng2: Weaviate has better hybrid search but setup is heavier.

After discussion we went with Chroma because cost was critical for MVP and we can self-host. 
Risk: scaling pain accepted for now.`,
    sourceType: "slack",
    sourceId: "C123456-thread-1744228800",
    metadata: {
      channel: "#backend-architecture",
      participants: ["pm@company.com", "eng1@company.com", "eng2@company.com"],
      timestamp: "2025-04-09T10:00:00Z"
    }
  },

  {
    id: "sample-2",
    rawText: `Subject: Should we drop the real-time notifications feature?

Hey team, product wants to cut real-time notifs to save infra cost. 
But last quarter we promised it to 3 enterprise clients.

@cto: Trade-off is high — losing those clients vs saving $8k/month.
@pm: The reasoning was that real-time was our differentiator.
Decision: Keep it for now, optimize instead of remove.

Full thread: https://mail.google.com/mail/u/0/#inbox/abc123`,
    sourceType: "gmail",
    sourceId: "gmail-msg-xyz789",
    metadata: {
      subject: "Re: Feature prioritization Q2",
      participants: ["cto@company.com", "pm@company.com"],
      timestamp: "2025-04-08T14:30:00Z"
    }
  },

  {
    id: "sample-3",
    rawText: `Weekly sync - Decision on auth provider migration.

Problem: Current Auth0 bill too high.
Alternatives: Supabase, Clerk, Firebase.
Pros Supabase: cheaper, open source.
Cons: migration effort 3 weeks.
Risk: downtime during cutover.
Final decision: Migrate to Supabase in May. 
Reasoning: long-term cost + control outweighs short-term pain.`,
    sourceType: "meeting",
    sourceId: "meeting-20250410",
    metadata: {
      title: "Auth Migration Decision",
      participants: ["cto", "eng-lead", "product"],
      timestamp: "2025-04-10T09:00:00Z"
    }
  }
];
