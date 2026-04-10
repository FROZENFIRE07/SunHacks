// ============================================================
// Gmail Stalker — Polls Gmail for new emails, extracts decisions
// Uses OAuth2 with local auth for hackathon demo
// ============================================================

import { google } from 'googleapis';
import { authenticate } from '@google-cloud/local-auth';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { extractReasoning } from '../agents/extractionAgent';
import { storeDecision } from '../agents/storageAgent';
import { DecisionModel } from '../models/Decision';

const CREDENTIALS_PATH = path.join(process.cwd(), 'credentials.json');
const TOKEN_PATH = path.join(process.cwd(), 'token.json');
const SCOPES = ['https://www.googleapis.com/auth/gmail.modify'];

let isRunning = false;
let emailsProcessed = 0;
let pollingInterval: NodeJS.Timeout | null = null;

// Activity log
export const gmailActivityLog: {
  timestamp: string;
  subject: string;
  from: string;
  processed: boolean;
  decisionTitle?: string;
}[] = [];

/**
 * Ensure credentials are in "installed" format for @google-cloud/local-auth.
 * If the user has "web" type credentials, convert them to "installed" format.
 * Returns the path to the credentials file to use.
 */
async function getInstalledCredentialsPath(): Promise<string> {
  const credsContent = await fs.readFile(CREDENTIALS_PATH, 'utf-8');
  const creds = JSON.parse(credsContent);

  // Already in "installed" format — use as-is
  if (creds.installed) return CREDENTIALS_PATH;

  // Convert "web" format to "installed" format
  if (creds.web) {
    console.log('📧 Gmail: Converting "web" credentials to "installed" format for local OAuth');
    const installed = {
      installed: {
        client_id: creds.web.client_id,
        project_id: creds.web.project_id,
        auth_uri: creds.web.auth_uri,
        token_uri: creds.web.token_uri,
        auth_provider_x509_cert_url: creds.web.auth_provider_x509_cert_url,
        client_secret: creds.web.client_secret,
        redirect_uris: ['http://localhost'],
      },
    };
    const tmpPath = path.join(os.tmpdir(), 'gmail-stalker-creds.json');
    await fs.writeFile(tmpPath, JSON.stringify(installed));
    return tmpPath;
  }

  throw new Error('credentials.json must have either "web" or "installed" key');
}

/**
 * Authorize with Gmail API — loads saved token or runs local OAuth flow.
 */
async function getGmailClient() {
  // Try loading saved token first
  try {
    const tokenContent = await fs.readFile(TOKEN_PATH, 'utf-8');
    const credentials = JSON.parse(tokenContent);

    // Load client credentials
    const credsContent = await fs.readFile(CREDENTIALS_PATH, 'utf-8');
    const creds = JSON.parse(credsContent);
    const { client_id, client_secret } = creds.web || creds.installed || {};

    if (!client_id || !client_secret) {
      throw new Error('Invalid credentials.json format');
    }

    const oauth2Client = new google.auth.OAuth2(client_id, client_secret);
    oauth2Client.setCredentials(credentials);

    return google.gmail({ version: 'v1', auth: oauth2Client });
  } catch {
    // No saved token — run local auth (opens browser)
    console.log('📧 Gmail: No saved token — running OAuth flow...');
    console.log('   A browser window will open for Gmail authorization.');

    try {
      const keyfilePath = await getInstalledCredentialsPath();

      const auth = await authenticate({
        scopes: SCOPES,
        keyfilePath,
      });

      // Save token for future runs
      if (auth.credentials) {
        await fs.writeFile(TOKEN_PATH, JSON.stringify(auth.credentials));
        console.log('📧 Gmail: Token saved for future sessions');
      }

      return google.gmail({ version: 'v1', auth });
    } catch (authErr) {
      console.error('📧 Gmail: OAuth failed —', (authErr as Error).message);
      return null;
    }
  }
}

/**
 * Check if an email has already been processed (by Gmail message ID).
 */
async function isEmailProcessed(messageId: string): Promise<boolean> {
  const existing = await DecisionModel.findOne({
    tags: `gmail-stalker:${messageId}`,
  }).lean();
  return !!existing;
}

/**
 * Start Gmail polling — checks for new unread emails every 45 seconds.
 */
export async function startGmailPolling(): Promise<void> {
  if (isRunning) {
    console.log('🔄 Gmail stalker already running');
    return;
  }

  const gmail = await getGmailClient();
  if (!gmail) {
    console.log('⚠️ Gmail stalker disabled — could not authenticate');
    console.log('   To enable: place credentials.json in backend/ and restart');
    return;
  }

  isRunning = true;
  console.log('🟢 Gmail Stalker: Polling active — checking every 45 seconds');

  // Initial poll
  await pollGmail(gmail);

  // Set up recurring poll
  pollingInterval = setInterval(() => pollGmail(gmail), 45000);
}

/**
 * Single poll cycle — fetch unread emails and process decision-worthy ones.
 */
async function pollGmail(gmail: any): Promise<void> {
  try {
    const res = await gmail.users.messages.list({
      userId: 'me',
      labelIds: ['INBOX'],
      q: 'is:unread',
      maxResults: 5,
    });

    const messages = res.data.messages || [];
    if (messages.length === 0) return;

    console.log(`📧 Gmail: Found ${messages.length} unread emails`);

    for (const msg of messages) {
      try {
        // Skip if already processed
        if (await isEmailProcessed(msg.id)) continue;

        const email = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id,
          format: 'full',
        });

        const payload = email.data.payload;
        const headers = payload?.headers || [];

        // Extract body text
        let bodyText = '';
        if (payload?.parts) {
          const textPart = payload.parts.find((p: any) => p.mimeType === 'text/plain');
          if (textPart?.body?.data) {
            bodyText = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
          }
        } else if (payload?.body?.data) {
          bodyText = Buffer.from(payload.body.data, 'base64').toString('utf-8');
        }

        const subject = headers.find((h: any) => h.name === 'Subject')?.value || '(no subject)';
        const from = headers.find((h: any) => h.name === 'From')?.value || 'unknown';
        const dateStr = headers.find((h: any) => h.name === 'Date')?.value || '';

        const rawText = `Subject: ${subject}\n\nFrom: ${from}\n\n${bodyText}`;

        // Only process emails with substantial content (>80 chars of body)
        if (bodyText.length < 80) {
          console.log(`  ⏭️ Email "${subject}" too short (${bodyText.length} chars), skipping`);
          continue;
        }

        // Log detection
        gmailActivityLog.unshift({
          timestamp: new Date().toISOString(),
          subject,
          from,
          processed: false,
        });

        console.log(`  🧠 Processing: "${subject}" from ${from}`);

        // Extract reasoning
        const extraction = await extractReasoning(rawText, 'gmail');
        extraction.tags = [...(extraction.tags || []), `gmail-stalker:${msg.id}`];

        // Store across all databases
        const { decisionId, title } = await storeDecision(extraction, rawText, 'gmail');

        emailsProcessed++;

        // Update activity log
        const logEntry = gmailActivityLog.find((e) => e.subject === subject && !e.processed);
        if (logEntry) {
          logEntry.processed = true;
          logEntry.decisionTitle = title;
        }

        console.log(`  ✅ Gmail Mined: "${title}" (${decisionId})`);

        // Mark as read so we don't process again
        try {
          await gmail.users.messages.modify({
            userId: 'me',
            id: msg.id,
            requestBody: { removeLabelIds: ['UNREAD'] },
          });
        } catch {
          // Non-critical — worst case we reprocess
        }
      } catch (err) {
        console.error(`  ❌ Gmail processing error for ${msg.id}:`, (err as Error).message);
      }
    }
  } catch (err) {
    console.error('📧 Gmail poll error:', (err as Error).message);
  }
}

/**
 * Get Gmail stalker status.
 */
export function getGmailStalkerStatus() {
  return {
    isRunning,
    emailsProcessed,
    recentActivity: gmailActivityLog.slice(0, 20),
  };
}
