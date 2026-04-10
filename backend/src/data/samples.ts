// ============================================================
// Sample Data Mines — Real engineering discussions from public repos
// Sources: ollama/ollama, crewAIInc/crewAI, langchain-ai/langchain
// These are condensed versions of actual GitHub issue/PR threads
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
    id: "real-1",
    rawText: `ISSUE: K/V Context Quantisation — Should Ollama support quantized KV cache?
Source: github.com/ollama/ollama/pull/6279 (181 comments, 113 reactions)

@sammcj: This PR introduces optional K/V context cache quantisation. TLDR: Set your k/v cache to Q8_0 and use 50% less vRAM for no noticeable quality impact.

Ollama is arguably the only remaining popular model server to not support this. ExLlamav2, MistralRS, MLX, vLLM, and llama.cpp all support it already.

Impact analysis:
- With Q8_0: K/V cache consumes 1/2 the vRAM, very small quality loss
- With Q4_0: K/V cache consumes 1/4 the vRAM, small/medium quality loss
- Example: llama3.1 8b with 32K context drops from 4GB to 1.1GB cache usage

@jmorganca (Ollama maintainer): Assigned for review. Needs scheduler updates to account for quantised K/V estimates.

@user1: I've been running from this branch with q8_0 since July. It's been stable and unlocks models I couldn't otherwise run. Without this, a 7B model at q4_k_m with 40K token context needs 12GB. With q8 KV quant, that drops to 9.5GB.

@user2: Why is this taking so long? Every other inference server supports this. The PR has been open since July and rebased multiple times.

@sammcj: I've refactored many times to fix merge conflicts with the new runners/cgo implementation. The perplexity benchmarks from llama.cpp show minimal quality degradation.

@user3: The tradeoff is clear — q8_0 gives 50% vRAM savings with negligible quality loss. q4_0 gives 75% savings but with measurable quality impact. For most users q8_0 is the sweet spot.

Decision: PR merged after 4 months. Q8_0 recommended as default for most users. Q4_0 available for extreme memory-constrained setups. F16 remains the default for backward compatibility but users are encouraged to switch.

Risk accepted: Slight quality degradation in edge cases with very long contexts at q4_0 quantization.`,
    sourceType: "meeting",
    sourceId: "github-ollama-pr-6279",
    metadata: {
      title: "Ollama K/V Cache Quantisation Decision",
      participants: ["sammcj", "jmorganca", "dhiltgen", "community"],
      timestamp: "2024-12-03T23:57:19Z"
    }
  },

  {
    id: "real-2",
    rawText: `ISSUE: Add Google Gemini API Support to CrewAI
Source: github.com/crewAIInc/crewAI/issues/105 (63 comments, 4 reactions)

@mindwellsolutions: Since Google Gemini Pro API is currently free when using up to 60 API calls per minute, this would be an incredibly helpful integration. This will perform better than GPT 3.5 without any API fees. However, CrewAI must allow users to define an API call/Functions Limit so they can set it to 59 API processes per minute to avoid going over the free tier.

@user1: I've been trying to use Gemini with CrewAI and it's not straightforward. The current LiteLLM integration doesn't handle Gemini's function calling format correctly.

@user2: The main alternatives considered:
1. Direct Gemini SDK integration — most control, but adds a heavy dependency
2. LiteLLM proxy — already supported but Gemini-specific features break
3. LangChain ChatGoogleGenerativeAI wrapper — works but adds LangChain as dependency

@joaomdmoura (CrewAI creator): We should go through LiteLLM since it's already our LLM abstraction layer. The Gemini support in LiteLLM has improved significantly.

@user3: The tradeoff is cost vs. capability. Gemini Pro is free but has rate limits (60/min). GPT-4 is more capable but expensive. For multi-agent crews that make many LLM calls, the rate limit is a real constraint.

@user4: We tested Gemini 1.5 Pro with a 4-agent crew. Hit rate limits within 2 minutes. Need exponential backoff or a queue system. The free tier is misleading for agentic use cases.

@user5: The real debate is whether CrewAI should build rate-limiting into the core framework or leave it to the LLM provider layer. Building it in means every provider benefits. Leaving it out means simpler core code.

Decision: Gemini support added via LiteLLM integration. Users configure with model="gemini/gemini-pro". Rate limiting left to the user/LiteLLM layer rather than built into CrewAI core. Documentation updated with Gemini-specific caveats about rate limits for multi-agent setups.

Risk accepted: Multi-agent crews can easily exceed Gemini free tier limits. Users must implement their own backoff.`,
    sourceType: "meeting",
    sourceId: "github-crewai-issue-105",
    metadata: {
      title: "CrewAI Gemini Integration Decision",
      participants: ["mindwellsolutions", "joaomdmoura", "community"],
      timestamp: "2024-08-07T10:16:56Z"
    }
  },

  {
    id: "real-3",
    rawText: `ISSUE: Agent fabricates tool outputs instead of actually invoking tools
Source: github.com/crewAIInc/crewAI/issues/3154 (62 comments)

@redvelvets: When using a custom LLM with WebSearchTool and Phoenix memory, the agent does NOT actually invoke the tool at runtime. Instead of executing the tool (calling tool.run()), the LLM generates a fake Observation output and continues to final answer.

The output includes a full Thought, Action, Action Input, Observation, and Final Answer — but the WebSearchTool is never actually invoked. The Observation is fully generated by the LLM without calling tool.run().

Evidence: No print/log statements from tool appear. Phoenix traces show no tool activity. Memory trace is missing tool interaction. Observation content is suspiciously clean and entirely LLM-generated.

@user1: I can reproduce this with GPT-4 as well, not just custom models. The agent sometimes "hallucinates" the tool execution instead of actually running it.

@user2: This is a fundamental architectural issue. The agent executor needs to intercept the Action/Action Input parsing and enforce real tool execution before allowing the Observation to be set. Currently there's a race where the LLM can generate the full Action→Observation→Final Answer in a single completion.

@lucasgomide (CrewAI maintainer): This is related to how different LLMs handle the ReAct prompting format. Some models (especially instruction-tuned ones) "complete" the entire chain without stopping at the Action step.

@user3: The alternatives discussed:
1. Stop-sequence enforcement — force the LLM to stop after Action Input, then execute tool, inject real output
2. Structured output mode — use tool_choice="required" to force actual function calling
3. Post-generation validation — after LLM response, check if tool was actually called, retry if not

@user4: Stop sequences are the cleanest solution but not all LLM providers support custom stop sequences reliably. Structured output/function calling is the future but breaks with some self-hosted models.

@user5: The tradeoff: enforcing real tool use adds latency (extra API calls) and complexity. But without it, agents produce plausible-looking but completely fabricated results — which is worse than a slow correct answer.

Decision: CrewAI v0.141+ added internal validation to detect when agents fabricate observations. The agent executor now checks whether tool.run() was actually called. If the LLM generates an Observation without tool execution, the system retries with an explicit instruction to actually use the tool. Function calling mode is recommended for models that support it.

Risk: Retry mechanism adds latency. Some models consistently fail to properly invoke tools and require function calling mode, which not all providers support.`,
    sourceType: "meeting",
    sourceId: "github-crewai-issue-3154",
    metadata: {
      title: "CrewAI Agent Tool Fabrication Bug Resolution",
      participants: ["redvelvets", "lucasgomide", "community"],
      timestamp: "2026-01-04T12:18:01Z"
    }
  },

  {
    id: "real-4",
    rawText: `ISSUE: AMD GPU & ROCm Support for Ollama
Source: github.com/ollama/ollama/issues/738 (323 comments, 61 reactions)

@deadmeu: I have a 7900XT and would love to have ROCm support. Couldn't find a dedicated issue so creating one to track it.

@dhiltgen (Ollama maintainer): We're actively working on this. The main challenge is that ROCm support in llama.cpp is less mature than CUDA. We need to decide between:
1. Full ROCm SDK integration — best performance but massive binary size and complex build
2. HIP runtime only — lighter but missing some optimizations
3. Vulkan as a cross-platform alternative — works on AMD/Intel/NVIDIA but slower

@user1: Full ROCm is a must. HIP-only misses hipBLAS which is critical for matrix operations. Without hipBLAS, performance is 3-5x worse than CUDA equivalent.

@user2: But ROCm only supports a limited set of AMD GPUs. My RX 6700 XT isn't officially supported. Vulkan would cover more hardware.

@user3: The real issue is binary distribution. ROCm adds ~2GB to the binary. That's unacceptable for a tool that prides itself on simplicity. We need runtime detection and separate downloads.

@dhiltgen: After extensive testing, we're going with ROCm for supported GPUs with runtime detection. The binary will detect AMD GPUs and download the ROCm runner on first use, similar to how we handle CUDA.

@user4: What about APUs? AMD integrated graphics (780M, 680M) use shared system memory. The current memory detection assumes discrete GPUs with dedicated VRAM.

@dhiltgen: APU support is tricky. Linux kernel 6.9.9+ changed how GTT memory works for APUs. We'll add APU detection but mark it as experimental. Users need HSA_OVERRIDE_GFX_VERSION for unsupported GPU IDs.

Decision: ROCm support shipped in Ollama v0.1.29. Runtime detection + on-demand ROCm runner download. Officially supported: RX 7900 XTX/XT/GRE, RX 7800/7700, PRO W7900/W7800, MI250/MI300. APU support experimental with manual env var overrides. Vulkan deferred to a future PR.

Tradeoffs accepted:
- Limited GPU support list (only GFX 10.3+ and 11.0+)
- APU users need manual configuration
- Binary size increase mitigated by on-demand download
- Vulkan not included despite broader hardware support (performance gap too large)`,
    sourceType: "meeting",
    sourceId: "github-ollama-issue-738",
    metadata: {
      title: "Ollama AMD ROCm Support Architecture Decision",
      participants: ["deadmeu", "dhiltgen", "jmorganca", "community"],
      timestamp: "2024-03-07T18:51:02Z"
    }
  },

  {
    id: "real-5",
    rawText: `DISCUSSION: Vulkan Support as Cross-Platform GPU Backend for Ollama
Source: github.com/ollama/ollama/pull/5059 (186 comments, 307 reactions)

@ghost: This PR adds Vulkan support to Ollama with proper memory monitoring. This closes the long-standing request for cross-platform GPU acceleration beyond CUDA and ROCm.

Current state: Ollama only supports NVIDIA (CUDA) and AMD (ROCm). Intel GPU users and AMD users with unsupported ROCm cards have no GPU acceleration option.

Vulkan support means: Intel Arc GPUs, older AMD cards, and any GPU with Vulkan drivers can run models with GPU acceleration.

@user1: I tested on Intel Arc A770 — it works but inference is about 40% slower than CUDA on equivalent NVIDIA hardware. The memory monitoring implementation is solid though.

@user2: The tradeoff here is clear:
- CUDA: fastest, NVIDIA only
- ROCm: fast, limited AMD GPU support
- Vulkan: slowest of the three, but works on everything

For users with no other option, 40% slower GPU is still 3-4x faster than CPU.

@dhiltgen (Ollama maintainer): Main concerns with merging:
1. Vulkan on CPU devices (llvmpipe) would accidentally try to use CPU for "GPU" inference — need to filter these out
2. VkPhysicalDeviceMemoryBudgetPropertiesEXT is required for proper memory monitoring — not all drivers support it
3. Windows support isn't implemented yet in this PR
4. Maintenance burden of a third GPU backend

@user3: After 7 months of waiting, the PR author decided to maintain a separate fork. This signals a process problem — community PRs for major features shouldn't languish this long.

@sammcj: The community clearly wants this (307 reactions). The question isn't whether Vulkan support is valuable, it's whether the Ollama team has bandwidth to maintain three GPU backends.

Decision: PR was NOT merged after 15 months. Ollama team decided the maintenance burden of a third GPU backend was too high given team size. The fork exists as an alternative. Intel GPU support may come through a different approach (SYCL/oneAPI).

Risk: Community frustration. Users with Intel GPUs or unsupported AMD cards remain without GPU acceleration in official Ollama.`,
    sourceType: "meeting",
    sourceId: "github-ollama-pr-5059",
    metadata: {
      title: "Ollama Vulkan Cross-Platform GPU Support Decision",
      participants: ["ghost", "dhiltgen", "sammcj", "community"],
      timestamp: "2025-10-15T20:29:43Z"
    }
  },

  {
    id: "real-6",
    rawText: `THREAD: Choosing a Memory Backend for CrewAI — Bedrock AgentCore vs ChromaDB vs Mem0
Source: github.com/crewAIInc/crewAI/pull/3458 + related issues

@3coins: We need a production-grade external memory solution for CrewAI. Current options:
1. ChromaDB (current default) — open-source, self-hosted, good for dev
2. Mem0 — managed memory service, easy setup, but vendor lock-in
3. AWS Bedrock AgentCore Memory — enterprise-grade, AWS-native, complex setup

@GowriH-1: This PR adds Bedrock AgentCore as an External Memory option. Key features:
- save: Uses create_events API, batches up to 100 messages
- search: Uses retrieve_memories for long-term + list_events for short-term, with relevance score filtering (default threshold: 0.35)
- reset: Implemented as pass — AgentCore doesn't provide a reset API, and we won't call delete_memory (control plane operation) on behalf of the user

@greysonlalonde (CrewAI maintainer): The architecture concern is proliferating backends. Each new storage backend adds testing surface and maintenance. We need a clear abstraction.

@user1: The tradeoffs:
- ChromaDB: Free, self-hosted, but you manage the infrastructure. Good semantic search.
- Mem0: Zero-ops, but $$ and your data goes to a third party.
- Bedrock AgentCore: Enterprise-grade durability, but requires AWS account + IAM setup + boto3 dependency. The relevance score filtering is smart — short-term memories (list_events) are appended as fallback when long-term results are sparse.

@user2: The abstraction is the right call. ExternalMemory.external_supported_storages() should just be a registry. Users pick their backend via config. The core CrewAI code shouldn't know about boto3 or chroma internals.

Decision: Bedrock AgentCore added as an optional backend under the "agentcore" extra dependency (pip install crewai[agentcore]). ChromaDB remains the default. The ExternalMemory abstraction was formalized so future backends (Pinecone, Weaviate, etc.) can be added without touching core code.

Risk: boto3 is a heavy dependency (~60MB). Made optional via extras to avoid bloating the base install.`,
    sourceType: "slack",
    sourceId: "github-crewai-pr-3458",
    metadata: {
      channel: "#backend-architecture",
      participants: ["3coins", "GowriH-1", "greysonlalonde", "community"],
      timestamp: "2025-09-05T20:13:35Z"
    }
  }
];
