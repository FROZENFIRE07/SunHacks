// ============================================================
// Stalker Routes — /api/stalker/trigger, /api/stalker/status
// ============================================================

import { Router, Request, Response } from 'express';
import { triggerPassiveStalking, getStalkerStatus } from '../agents/passiveStalker';
import { getSlackStalkerStatus } from '../slack/stalker';
import { getGmailStalkerStatus } from '../gmail/stalker';

const router = Router();

// POST /api/stalker/trigger — silently trigger passive ingestion
router.post('/trigger', async (_req: Request, res: Response) => {
  try {
    triggerPassiveStalking().catch((err) =>
      console.error('Passive stalker error:', err)
    );
    return res.json({ triggered: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to trigger stalker' });
  }
});

// GET /api/stalker/status — get all stalking status
router.get('/status', async (_req: Request, res: Response) => {
  try {
    const status = await getStalkerStatus();
    const slackStatus = getSlackStalkerStatus();
    const gmailStatus = getGmailStalkerStatus();
    return res.json({
      ...status,
      slack: slackStatus,
      gmail: gmailStatus,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to get stalker status' });
  }
});

export default router;
