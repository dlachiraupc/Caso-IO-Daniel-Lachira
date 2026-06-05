import { Kafka } from 'kafkajs';
import pino from 'pino';
import { CloudEvent, CardRequestData, CardIssuedData, CardDLQData, nextEventId } from '../types/events.types';
import { processCard } from '../services/processor.service';
import { withRetry, RetryExhaustedError } from '../services/retry.service';
import { connectProducer, publishIssuedEvent, disconnectProducer } from '../kafka/producer';

const logger = pino({
  transport: { target: 'pino-pretty', options: { colorize: true } },
  name: 'card-consumer',
});

export async function startConsumer(): Promise<void> {
  const KAFKA_BROKER = process.env.KAFKA_BROKER ?? 'localhost:9092';
  const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID ?? 'card-processor';
  const KAFKA_GROUP_ID = process.env.KAFKA_GROUP_ID ?? 'card-processor-group';
  const KAFKA_TOPIC_REQUEST = process.env.KAFKA_TOPIC_REQUEST ?? 'io.card.requested.v1';
  const KAFKA_TOPIC_ISSUED = process.env.KAFKA_TOPIC_ISSUED ?? 'io.cards.issued.v1';
  const KAFKA_TOPIC_DLQ = process.env.KAFKA_TOPIC_DLQ ?? 'io.card.requested.v1.dlq';

  const kafka = new Kafka({ brokers: [KAFKA_BROKER], clientId: KAFKA_CLIENT_ID });
  const consumer = kafka.consumer({ groupId: KAFKA_GROUP_ID });

  await connectProducer();
  await consumer.connect();
  await consumer.subscribe({ topic: KAFKA_TOPIC_REQUEST, fromBeginning: false });

  logger.info({ event: 'processor_started', kafka_broker: KAFKA_BROKER, group_id: KAFKA_GROUP_ID });

  const shutdown = async (): Promise<void> => {
    logger.info({ event: 'processor_stopping' });
    await consumer.disconnect();
    await disconnectProducer();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;

      let event: CloudEvent;
      try {
        event = JSON.parse(message.value.toString()) as CloudEvent;
      } catch {
        logger.error({ event: 'parse_error' }, 'Failed to parse Kafka message — skipping');
        return;
      }

      const data = event.data as CardRequestData;
      const { requestId } = data;
      const source = event.source;

      logger.info({ event: 'event_consumed', requestId, topic: KAFKA_TOPIC_REQUEST });

      try {
        const cardData = await withRetry<CardIssuedData>(() => processCard(data), requestId, logger);

        const issuedEvent: CloudEvent = {
          id: nextEventId(),
          source,
          type: KAFKA_TOPIC_ISSUED,
          data: cardData,
        };

        await publishIssuedEvent(KAFKA_TOPIC_ISSUED, issuedEvent);

        logger.info({ event: 'card_issued', requestId, cardId: cardData.cardId, cardNumber: cardData.cardNumber });
      } catch (err) {
        if (err instanceof RetryExhaustedError) {
          const dlqData: CardDLQData = {
            requestId,
            error: { message: err.message, reason: err.lastError },
            attempts: err.attempts,
            originalPayload: data,
          };

          const dlqEvent: CloudEvent = {
            id: nextEventId(),
            source,
            type: KAFKA_TOPIC_DLQ,
            data: dlqData,
          };

          await publishIssuedEvent(KAFKA_TOPIC_DLQ, dlqEvent);

          logger.error({ event: 'dlq_published', requestId, attempts: err.attempts, reason: err.lastError });
        } else {
          const errorMsg = err instanceof Error ? err.message : String(err);
          logger.error({ event: 'unexpected_error', requestId, error: errorMsg });
        }
      }
    },
  });
}
