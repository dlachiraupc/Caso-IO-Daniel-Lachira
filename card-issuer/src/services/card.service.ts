import { v4 as uuidv4 } from 'uuid';
import pino from 'pino';
import { CardIssueSchema } from './validation.service';
import { publishEvent } from '../kafka/producer';
import * as store from '../db/memory.store';
import { CloudEvent, CardRequestData, nextEventId } from '../types/events.types';

const logger = pino({ name: 'card-service' });

export class ConflictError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = 'ConflictError';
  }
}

export async function issueCard(rawPayload: unknown): Promise<{ requestId: string; status: string }> {
  const payload = CardIssueSchema.parse(rawPayload);

  if (store.findByDocumentNumber(payload.documentNumber)) {
    logger.warn({ event: 'conflict_error', documentNumber: payload.documentNumber });
    throw new ConflictError('Client already has a card');
  }

  const requestId = uuidv4();
  const source = uuidv4();
  const topic = process.env.KAFKA_TOPIC_REQUEST ?? 'io.card.requested.v1';

  store.save(payload.documentNumber, { requestId, status: 'pending', createdAt: new Date() });

  const data: CardRequestData = {
    requestId,
    documentType: payload.documentType,
    documentNumber: payload.documentNumber,
    email: payload.email,
    age: payload.age,
    cardType: payload.cardType,
    currency: payload.currency,
    forceError: payload.forceError,
  };

  const event: CloudEvent = { id: nextEventId(), source, type: topic, data };
  await publishEvent(topic, event);

  logger.info({ event: 'card_request_received', requestId, documentNumber: payload.documentNumber, status: 'pending' });

  return { requestId, status: 'pending' };
}
