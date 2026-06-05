let eventCounter = 0;
export const nextEventId = (): number => ++eventCounter;

export interface CloudEvent {
  id: number;
  source: string;
  type: string;
  data: CardRequestData | CardIssuedData | CardDLQData;
}

export interface CardRequestData {
  requestId: string;
  documentType: string;
  documentNumber: string;
  email: string;
  age: number;
  cardType: string;
  currency: string;
  forceError: boolean;
}

export interface CardIssuedData {
  requestId: string;
  cardId: string;
  cardNumber: string;
  expirationDate: string;
  cvv: string;
}

export interface CardDLQData {
  requestId: string;
  error: {
    message: string;
    reason: string;
  };
  attempts: number;
  originalPayload: CardRequestData;
}

export interface CardRecord {
  requestId: string;
  status: 'pending' | 'issued' | 'failed';
  createdAt: Date;
}
