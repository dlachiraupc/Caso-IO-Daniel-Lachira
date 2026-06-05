import { Router } from 'express';
import { ZodError } from 'zod';
import pino from 'pino';
import { issueCard, ConflictError } from '../services/card.service';

const logger = pino({ name: 'cards-route' });
const router = Router();

router.post('/issue', async (req, res) => {
  try {
    const result = await issueCard(req.body);
    res.status(202).json(result);
  } catch (e) {
    if (e instanceof ZodError) {
      logger.warn({ event: 'validation_failed', errors: e.errors });
      res.status(400).json({ error: 'Validation failed', details: e.errors });
      return;
    }
    if (e instanceof ConflictError) {
      res.status(409).json({ error: e.message });
      return;
    }
    const error = e instanceof Error ? e.message : 'Unknown error';
    logger.error({ event: 'unexpected_error', error });
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
