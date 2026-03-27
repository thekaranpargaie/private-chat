/**
 * roomService — Room creation, invite URL generation, and key extraction.
 *
 * Security:
 *  - roomId and key are generated with cryptographic randomness.
 *  - The key is placed in the URL fragment (#) and NEVER sent to the server.
 *  - All fetch calls use referrerPolicy: 'no-referrer' and credentials: 'omit'.
 */

import { generateRoomKey, importRoomKey } from './cryptoService.ts';
import { RoomInfo } from '../types/index.ts';

const ROOM_ID_BYTES = 16; // 128 bits

/** Generate a cryptographically random base64url room ID (22 chars, 128 bits). */
export function generateRoomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_ID_BYTES));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Generate a random peer alias such as "User4f2a".
 * Purely cosmetic — contains no identifying information.
 */
export function generatePeerAlias(): string {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(2)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `User${suffix}`;
}

/**
 * Create a new room:
 *  1. Generate a CSPRNG room ID and AES-GCM key.
 *  2. Register the room with the signaling server (POST /api/rooms).
 *  3. Return the invite URL with the key in the fragment.
 */
export async function createRoom(): Promise<RoomInfo> {
  const roomId = generateRoomId();
  const keyB64 = await generateRoomKey();

  const response = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomId }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to create room: ${text}`);
  }

  const inviteUrl = `${location.origin}/room/${roomId}#${keyB64}`;
  return { roomId, inviteUrl };
}

/**
 * Extract the AES-GCM CryptoKey from the current page's URL fragment.
 * Returns null if the fragment is absent or invalid.
 *
 * IMPORTANT: window.location.hash is NEVER sent to the server by the browser.
 */
export async function extractKeyFromFragment(): Promise<CryptoKey | null> {
  const hash = window.location.hash.slice(1); // remove leading '#'
  if (!hash) return null;

  try {
    return await importRoomKey(hash);
  } catch {
    return null;
  }
}
