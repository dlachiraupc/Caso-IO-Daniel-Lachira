import 'dotenv/config';
import pino from 'pino';
import { startConsumer } from './consumer/card.consumer';

const logger = pino({ transport: { target: 'pino-pretty', options: { colorize: true } } });

startConsumer().catch((err) => {
  logger.error(err);
  process.exit(1);
});
