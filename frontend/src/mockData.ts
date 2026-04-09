import type { DecisionSummary, QueryResponse, DecisionDetail, GraphData } from './types';

// ─── Mock Decisions (sidebar + decisions view) ─────────────
export const MOCK_DECISIONS: DecisionSummary[] = [
  { id: 'dec-001', title: 'AWS Migration vs On-Premise Datacenter', confidence: 98, primarySource: 'slack', lastUpdated: 'Oct 12' },
  { id: 'dec-002', title: 'Cloudflare CDN Vendor Selection', confidence: 92, primarySource: 'gmail', lastUpdated: 'Oct 8' },
  { id: 'dec-003', title: 'Auth0 vs Cognito for Authentication', confidence: 74, primarySource: 'slack', lastUpdated: 'Sep 28' },
  { id: 'dec-004', title: 'React Native for Mobile App', confidence: 65, primarySource: 'slack', lastUpdated: 'Oct 14' },
  { id: 'dec-005', title: 'Post-Quantum Encryption Deployment', confidence: 94, primarySource: 'gmail', lastUpdated: 'Nov 1' },
  { id: 'dec-006', title: 'Kubernetes vs ECS for Orchestration', confidence: 88, primarySource: 'slack', lastUpdated: 'Sep 15' },
];

// ─── Mock Query Response ───────────────────────────────────
export const MOCK_QUERY_RESPONSE: QueryResponse = {
  answer:
    'The migration to AWS was ratified on August 14th to solve critical scaling bottlenecks identified during the Q3 traffic surge. The decision was primarily driven by the inability of the existing on-premise hardware to handle concurrent user spikes without a 40% increase in latency. AWS provided the necessary elastic scaling and managed RDS services required for our next growth phase.',
  confidence: 98,
  reasoningSteps: [
    { stepType: 'pro', confidence: 92, content: 'Immediate access to Auto-scaling groups reduced deployment time for new regions from weeks to minutes.' },
    { stepType: 'con', confidence: 85, content: 'Projected 15% increase in monthly OpEx compared to amortized hardware costs over 3 years.' },
    { stepType: 'fact', confidence: 90, content: 'Current on-premise RAID controller is end-of-life and would require $200k in immediate replacement parts.' },
    { stepType: 'risk', confidence: 78, content: 'Compliance team noted potential GDPR concerns for the Frankfurt cluster; mitigation plan in place.' },
    { stepType: 'pro', confidence: 88, content: 'Team expertise ratio is 4:1 in favor of AWS, reducing ramp-up time significantly.' },
  ],
  provenance: [
    {
      type: 'slack', link: '#', timestamp: 'Aug 12, 14:22',
      snippet: '...if we don\'t move to RDS by next month, the database clusters will fail during the Labor Day sale. The current latency is already at 300ms.',
      author: '@sarah_cto',
    },
    {
      type: 'gmail', link: '#', timestamp: 'Aug 14, 09:15',
      snippet: 'The cost-benefit analysis favors the move. Attached is the 18-month projection showing a 22% ROI through reduced maintenance hours.',
      author: 'finance-ops@orgmemory.com',
    },
    {
      type: 'slack', link: '#', timestamp: 'Aug 11, 18:45',
      snippet: 'The on-premise RAID controller is EOL. Replacement parts alone would cost $200k. Migration is the fiscally responsible path.',
      author: '@mike_infra',
    },
    {
      type: 'gmail', link: '#', timestamp: 'Aug 13, 10:30',
      snippet: 'GDPR compliance for Frankfurt cluster has been addressed in the updated DPA. Legal has signed off.',
      author: 'legal@orgmemory.com',
    },
  ],
};

// ─── Mock Decision Detail ──────────────────────────────────
export const MOCK_DECISION_DETAIL: DecisionDetail = {
  id: 'dec-001',
  title: 'AWS Migration vs On-Premise Datacenter',
  confidence: 98,
  response: MOCK_QUERY_RESPONSE,
  timeline: [
    { date: 'AUG 14, 2024 • 14:20', title: 'Final Decision Reached', description: 'CTO announced AWS migration as the selected path.', source: 'slack' },
    { date: 'AUG 12, 2024 • 09:15', title: 'Cost Analysis Shared', description: 'Finance ops shared the 18-month cost-benefit projection via email.', source: 'gmail' },
    { date: 'AUG 11, 2024 • 18:45', title: 'Technical Debate', description: 'Live discussion with 8 participants weighing scaling vs cost tradeoffs.', source: 'slack' },
    { date: 'AUG 10, 2024 • 11:00', title: 'Initial Query Raised', description: '"Can our on-premise hardware handle the Q3 surge?" — @mike_infra', source: 'slack' },
  ],
};

// ─── Mock Graph Data ───────────────────────────────────────
export const MOCK_GRAPH_DATA: GraphData = {
  nodes: [
    // Decisions
    { id: 'dec-001', label: 'AWS Migration', type: 'decision', description: 'Migrate production infrastructure from on-premise to AWS for scalability.' },
    { id: 'dec-002', label: 'CDN Selection', type: 'decision', description: 'Selected Cloudflare as primary CDN vendor for global edge delivery.' },
    { id: 'dec-003', label: 'Auth Provider', type: 'decision', description: 'Chose Auth0 over Cognito for authentication based on feature set.' },
    { id: 'dec-004', label: 'Mobile Stack', type: 'decision', description: 'Adopted React Native for cross-platform mobile development.' },
    { id: 'dec-005', label: 'PQC Encryption', type: 'decision', description: 'Implementing post-quantum encryption across Tier-1 infrastructure.' },
    { id: 'dec-006', label: 'Container Orchestration', type: 'decision', description: 'Kubernetes chosen over ECS for container orchestration.' },

    // People
    { id: 'per-001', label: 'Sarah Chen', type: 'person', description: 'CTO — Final decision authority on infrastructure.' },
    { id: 'per-002', label: 'Mike Patel', type: 'person', description: 'Lead Infrastructure Engineer — Technical analysis lead.' },
    { id: 'per-003', label: 'Jessica Wright', type: 'person', description: 'Security Architect — Compliance and encryption focus.' },
    { id: 'per-004', label: 'David Kim', type: 'person', description: 'Finance Operations — Cost-benefit analysis owner.' },
    { id: 'per-005', label: 'Alex Rivera', type: 'person', description: 'Mobile Engineering Lead — React Native champion.' },

    // Systems
    { id: 'sys-001', label: 'AWS', type: 'system', description: 'Amazon Web Services — Primary cloud provider.' },
    { id: 'sys-002', label: 'Cloudflare', type: 'system', description: 'CDN and edge computing platform.' },
    { id: 'sys-003', label: 'Auth0', type: 'system', description: 'Identity and access management platform.' },
    { id: 'sys-004', label: 'Kubernetes', type: 'system', description: 'Container orchestration platform.' },
    { id: 'sys-005', label: 'PostgreSQL', type: 'system', description: 'Primary relational database system.' },

    // Sources
    { id: 'src-001', label: 'Slack #eng-leads', type: 'source', description: 'Primary engineering leadership discussion channel.' },
    { id: 'src-002', label: 'Gmail Finance', type: 'source', description: 'Finance operations email threads.' },
    { id: 'src-003', label: 'Slack #infra', type: 'source', description: 'Infrastructure team discussions.' },
    { id: 'src-004', label: 'Gmail Legal', type: 'source', description: 'Legal compliance email threads.' },
    { id: 'src-005', label: 'Slack #security', type: 'source', description: 'Security team discussions.' },
  ],
  links: [
    // Decision → Person (who made/influenced)
    { source: 'dec-001', target: 'per-001', label: 'approved by' },
    { source: 'dec-001', target: 'per-002', label: 'analyzed by' },
    { source: 'dec-001', target: 'per-004', label: 'cost analysis' },
    { source: 'dec-002', target: 'per-002', label: 'benchmarked by' },
    { source: 'dec-003', target: 'per-001', label: 'approved by' },
    { source: 'dec-003', target: 'per-003', label: 'security review' },
    { source: 'dec-004', target: 'per-005', label: 'proposed by' },
    { source: 'dec-005', target: 'per-003', label: 'led by' },
    { source: 'dec-006', target: 'per-002', label: 'evaluated by' },

    // Decision → System (what system)
    { source: 'dec-001', target: 'sys-001', label: 'deploys to' },
    { source: 'dec-001', target: 'sys-005', label: 'migrates' },
    { source: 'dec-002', target: 'sys-002', label: 'selects' },
    { source: 'dec-003', target: 'sys-003', label: 'selects' },
    { source: 'dec-006', target: 'sys-004', label: 'selects' },
    { source: 'dec-006', target: 'sys-001', label: 'runs on' },

    // Decision → Source (evidence)
    { source: 'dec-001', target: 'src-001', label: 'discussed in' },
    { source: 'dec-001', target: 'src-002', label: 'analyzed in' },
    { source: 'dec-001', target: 'src-003', label: 'debated in' },
    { source: 'dec-002', target: 'src-003', label: 'discussed in' },
    { source: 'dec-003', target: 'src-005', label: 'reviewed in' },
    { source: 'dec-005', target: 'src-005', label: 'proposed in' },
    { source: 'dec-005', target: 'src-004', label: 'compliance check' },

    // Person → Source
    { source: 'per-001', target: 'src-001', label: 'active in' },
    { source: 'per-002', target: 'src-003', label: 'active in' },
    { source: 'per-003', target: 'src-005', label: 'active in' },
    { source: 'per-004', target: 'src-002', label: 'active in' },

    // Cross-decision relationships
    { source: 'dec-001', target: 'dec-006', label: 'depends on' },
    { source: 'dec-005', target: 'dec-001', label: 'secures' },
  ],
};

// ─── Mock Provenance Feed ──────────────────────────────────
export const MOCK_PROVENANCE_FEED = [
  { id: 'prov-001', type: 'slack' as const, channel: '#engineering-leads', timestamp: 'Aug 12, 14:22', snippet: '...if we don\'t move to RDS by next month, the database clusters will fail during the Labor Day sale.', author: '@sarah_cto', decisionTitle: 'AWS Migration' },
  { id: 'prov-002', type: 'gmail' as const, subject: 'AWS Migration Proposal Final', timestamp: 'Aug 14, 09:15', snippet: 'The cost-benefit analysis favors the move. 18-month projection showing a 22% ROI.', author: 'finance-ops@orgmemory.com', decisionTitle: 'AWS Migration' },
  { id: 'prov-003', type: 'slack' as const, channel: '#infra-devops', timestamp: 'Oct 8, 16:30', snippet: 'Cloudflare edge nodes outperform Fastly by 23% on our P95 latency benchmarks.', author: '@mike_infra', decisionTitle: 'CDN Selection' },
  { id: 'prov-004', type: 'gmail' as const, subject: 'Re: Auth0 Enterprise Pricing', timestamp: 'Sep 28, 11:00', snippet: 'Auth0 quoted $45k/yr for enterprise. Cognito would be ~$12k but lacks SAML federation.', author: 'procurement@orgmemory.com', decisionTitle: 'Auth Provider' },
  { id: 'prov-005', type: 'slack' as const, channel: '#security', timestamp: 'Nov 1, 09:00', snippet: 'NIST FIPS 203 is finalized. We should begin Kyber-768 integration on Tier-1 endpoints.', author: '@jessica_sec', decisionTitle: 'PQC Encryption' },
  { id: 'prov-006', type: 'gmail' as const, subject: 'GDPR Compliance Update', timestamp: 'Aug 13, 10:30', snippet: 'Frankfurt cluster DPA has been updated and signed off by legal. Ready for migration.', author: 'legal@orgmemory.com', decisionTitle: 'AWS Migration' },
];

// ─── Mock Audit Trail ──────────────────────────────────────
export const MOCK_AUDIT_TRAIL = [
  { id: 'aud-001', action: 'DECISION_CREATED', decisionTitle: 'AWS Migration', actor: 'System', timestamp: '2024-08-14T14:20:00Z', detail: 'Decision record created from Slack thread analysis.' },
  { id: 'aud-002', action: 'PROVENANCE_LINKED', decisionTitle: 'AWS Migration', actor: 'OrgMemory AI', timestamp: '2024-08-14T14:21:00Z', detail: 'Linked 4 provenance sources (3 Slack, 1 Gmail).' },
  { id: 'aud-003', action: 'CONFIDENCE_UPDATED', decisionTitle: 'AWS Migration', actor: 'OrgMemory AI', timestamp: '2024-08-14T15:00:00Z', detail: 'Confidence score updated from 85% to 98% after cost analysis verification.' },
  { id: 'aud-004', action: 'DECISION_CREATED', decisionTitle: 'CDN Selection', actor: 'System', timestamp: '2024-10-08T16:30:00Z', detail: 'Decision record created from infrastructure benchmark thread.' },
  { id: 'aud-005', action: 'QUERY_EXECUTED', decisionTitle: 'Auth Provider', actor: 'demo@orgmemory.ai', timestamp: '2024-09-28T11:15:00Z', detail: 'User queried: "What were the tradeoffs with Auth0?"' },
  { id: 'aud-006', action: 'DECISION_CREATED', decisionTitle: 'PQC Encryption', actor: 'System', timestamp: '2024-11-01T09:05:00Z', detail: 'Decision record created from security channel analysis.' },
  { id: 'aud-007', action: 'PROVENANCE_LINKED', decisionTitle: 'PQC Encryption', actor: 'OrgMemory AI', timestamp: '2024-11-01T09:06:00Z', detail: 'Linked 2 provenance sources (1 Slack, 1 Gmail).' },
  { id: 'aud-008', action: 'GRAPH_UPDATED', decisionTitle: 'All', actor: 'OrgMemory AI', timestamp: '2024-11-02T02:00:00Z', detail: 'Knowledge graph rebuilt with 21 nodes and 28 relationships.' },
];
