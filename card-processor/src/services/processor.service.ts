import { CardRequestData, CardIssuedData } from '../types/events.types';
import { generateCard } from './card.generator';

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export async function processCard(data: CardRequestData): Promise<CardIssuedData> {
  await sleep(Math.floor(Math.random() * 300) + 200);

  if (data.forceError) {
    throw new Error('Forced error for testing — forceError flag active');
  }

  if (Math.random() < 0.3) {
    throw new Error('Random processing failure — simulated external error');
  }

  return generateCard(data.requestId);
}
