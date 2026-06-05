import { CardRecord } from '../types/events.types';

const store = new Map<string, CardRecord>();

export function findByDocumentNumber(documentNumber: string): CardRecord | undefined {
  return store.get(documentNumber);
}

export function save(documentNumber: string, record: CardRecord): void {
  store.set(documentNumber, record);
}
