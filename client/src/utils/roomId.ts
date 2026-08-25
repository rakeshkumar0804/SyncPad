import { nanoid } from 'nanoid';

/**
 * Generates a random 8-character room ID.
 * Uses nanoid for URL-safe, unique identifiers.
 */
export function generateRoomId(): string {
  return nanoid(8);
}
