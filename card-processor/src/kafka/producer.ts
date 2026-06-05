import { Kafka, Producer, Partitioners } from 'kafkajs';
import pino from 'pino';
import { CloudEvent } from '../types/events.types';

const logger = pino({ name: 'kafka-producer' });

let producer: Producer | null = null;

export async function connectProducer(): Promise<void> {
  if (producer) return;
  const kafka = new Kafka({
    brokers: [process.env.KAFKA_BROKER ?? 'localhost:9092'],
    clientId: process.env.KAFKA_CLIENT_ID ?? 'card-processor',
  });
  producer = kafka.producer({ createPartitioner: Partitioners.LegacyPartitioner });
  await producer.connect();
  logger.info({ event: 'producer_connected', broker: process.env.KAFKA_BROKER });
}

export async function publishIssuedEvent(topic: string, event: CloudEvent): Promise<void> {
  if (!producer) throw new Error('Producer not connected');
  await producer.send({ topic, messages: [{ value: JSON.stringify(event) }] });
  logger.info({ event: 'event_published', topic, eventId: event.id, type: event.type });
}

export async function disconnectProducer(): Promise<void> {
  if (producer) {
    await producer.disconnect();
    producer = null;
    logger.info({ event: 'producer_disconnected' });
  }
}
