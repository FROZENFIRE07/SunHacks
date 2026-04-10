// ============================================================
// Slack Stalker — Real-time Socket Mode listener
// Passively monitors Slack channels and ingests messages
// ============================================================

import { App } from '@slack/bolt';
import { extractReasoning } from '../agents/extractionAgent';
import { storeDecision } from '../agents/storageAgent';

let slackApp: App | null = null;
let isRunning = false;
let messagesProcessed = 0;

// Activity log shared with stalker status
export const slackActivityLog: {
  timestamp: string;
  channel: string;
  user: string;
  text: string;
  processed: boolean;
  decisionTitle?: string;
}[] = [];

/**
 * Start the Slack Socket Mode stalker.
 * Listens for all messages and feeds decision-worthy ones into the pipeline.
 */
export async function startSlackStalker(): Promise<void> {
  const token = process.env.SLACK_BOT_TOKEN;
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  const appToken = process.env.SLACK_APP_TOKEN;

  if (!token || !signingSecret || !appToken) {
    console.log('⚠️ Slack credentials not configured — Slack stalker disabled');
    return;
  }

  if (isRunning) {
    console.log('🔄 Slack stalker already running');
    return;
  }

  try {
    slackApp = new App({
      token,
      signingSecret,
      socketMode: true,
      appToken,
    });

    // Listen to ALL messages — the stalker heart
    slackApp.event('message', async ({ event, client }) => {
      // Ignore bot messages and subtypes
      if ((event as any).bot_id || (event as any).subtype) return;

      const messageEvent = event as any;
      const text = messageEvent.text || '';
      const channel = messageEvent.channel || '';
      const user = messageEvent.user || 'unknown';
      const ts = messageEvent.ts || '';

      console.log(`🔍 Slack Stalker: New message in ${channel} from ${user}`);

      // Log the activity
      slackActivityLog.unshift({
        timestamp: new Date().toISOString(),
        channel,
        user,
        text: text.substring(0, 200),
        processed: false,
      });

      // Only process messages that look like decisions/discussions (>50 chars)
      if (text.length < 50) {
        console.log('  ⏭️ Message too short, skipping');
        return;
      }

      try {
        // Try to get thread context if it's a threaded reply
        let fullText = text;
        if (messageEvent.thread_ts && messageEvent.thread_ts !== ts) {
          try {
            const threadResult = await client.conversations.replies({
              channel,
              ts: messageEvent.thread_ts,
              limit: 20,
            });
            if (threadResult.messages && threadResult.messages.length > 1) {
              fullText = threadResult.messages
                .map((m: any) => `@${m.user}: ${m.text}`)
                .join('\n\n');
            }
          } catch {
            // Use single message if thread fetch fails
          }
        }

        console.log(`  🧠 Extracting reasoning (${fullText.length} chars)...`);
        const extraction = await extractReasoning(fullText, 'slack');
        extraction.tags = [...(extraction.tags || []), `slack-stalker:${ts}`];

        console.log(`  💾 Storing: "${extraction.title}"`);
        const { decisionId, title } = await storeDecision(extraction, fullText, 'slack');

        messagesProcessed++;

        // Update activity log
        const logEntry = slackActivityLog.find((e) => e.text === text.substring(0, 200));
        if (logEntry) {
          logEntry.processed = true;
          logEntry.decisionTitle = title;
        }

        console.log(`  ✅ Slack Stalker: Mined "${title}" (${decisionId})`);
      } catch (err) {
        console.error('  ❌ Slack stalker processing error:', (err as Error).message);
      }
    });

    await slackApp.start();
    isRunning = true;
    console.log('🟢 Slack Stalker: Socket Mode active — passively watching all channels');
  } catch (err) {
    console.error('❌ Slack Stalker failed to start:', (err as Error).message);
  }
}

/**
 * Get Slack stalker status.
 */
export function getSlackStalkerStatus() {
  return {
    isRunning,
    messagesProcessed,
    recentActivity: slackActivityLog.slice(0, 20),
  };
}
