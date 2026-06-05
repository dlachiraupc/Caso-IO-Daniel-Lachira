import 'dotenv/config';
import express from 'express';
import pino from 'pino';
import { connectProducer, disconnectProducer } from './kafka/producer';
import router from './routes/cards.route';

const logger = pino({ transport: { target: 'pino-pretty', options: { colorize: true } } });
const app = express();

app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: Math.round(process.uptime()), service: 'card-issuer' });
});

app.use('/cards', router);

async function start(): Promise<void> {
  const PORT = parseInt(process.env.PORT ?? '3000', 10);
  const KAFKA_BROKER = process.env.KAFKA_BROKER ?? 'localhost:9092';

  const shutdown = async (): Promise<void> => {
    logger.info({ event: 'server_stopping', service: 'card-issuer' });
    await disconnectProducer();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  await connectProducer();

  app.listen(PORT, () => {
    logger.info({ event: 'server_started', port: PORT, kafka_broker: KAFKA_BROKER, service: 'card-issuer' });
  });
}

start().catch((err) => {
  logger.error(err);
  process.exit(1);
});
