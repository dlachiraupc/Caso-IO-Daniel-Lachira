import { v4 as uuidv4 } from 'uuid';
import { CardIssuedData } from '../types/events.types';

export function generateCard(requestId: string): CardIssuedData {
  const cardId = uuidv4();

  const g1 = Math.floor(Math.random() * 9000 + 1000);
  const g4 = Math.floor(Math.random() * 9000 + 1000);
  const cardNumber = `${g1} **** **** ${g4}`;

  const now = new Date();
  const expiry = new Date(now.getFullYear() + 3, now.getMonth());
  const mm = String(expiry.getMonth() + 1).padStart(2, '0');
  const yy = String(expiry.getFullYear()).slice(-2);
  const expirationDate = `${mm}/${yy}`;

  return { requestId, cardId, cardNumber, expirationDate, cvv: '***' };
}
