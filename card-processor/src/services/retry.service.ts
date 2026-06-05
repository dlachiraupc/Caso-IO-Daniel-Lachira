import type { Logger } from 'pino';

const DELAYS = [1000, 2000, 4000];
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class RetryExhaustedError extends Error {
  attempts: number;
  lastError: string;

  constructor(attempts: number, lastError: string) {
    super(`Retry exhausted after ${attempts} attempts`);
    this.name = 'RetryExhaustedError';
    this.attempts = attempts;
    this.lastError = lastError;
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  requestId: string,
  logger: Logger
): Promise<T> {
  let lastError = '';

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
      logger.warn({ event: 'retry_attempt', attempt, delay: DELAYS[attempt - 1], requestId, error: lastError });
      if (attempt < 3) await sleep(DELAYS[attempt - 1]);
    }
  }

  throw new RetryExhaustedError(3, lastError);
}
