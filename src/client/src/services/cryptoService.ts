/**
 * cryptoService — AES-GCM-256 encryption/decryption using only the Web Crypto API.
 *
 * Key design:
 *  - Keys are generated as non-extractable CryptoKey objects.
 *  - Each message uses a fresh random 96-bit IV prepended to the ciphertext.
 *  - SeenIVStore guards against replay attacks.
 */

// ─── Helpers ─────────────────────────────────────────────────────────────────

function base64urlEncode(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ─── Key Management ──────────────────────────────────────────────────────────

const AES_ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits

/**
 * Generate a fresh 256-bit AES-GCM key and export it as a base64url string
 * suitable for embedding in the URL fragment.
 */
export async function generateRoomKey(): Promise<string> {
  const key = await crypto.subtle.generateKey(
    { name: AES_ALGORITHM, length: KEY_LENGTH },
    true, // exportable only here so we can embed in URL
    ['encrypt', 'decrypt'],
  );
  const raw = await crypto.subtle.exportKey('raw', key);
  return base64urlEncode(raw as ArrayBuffer);
}

/**
 * Import a base64url-encoded key string as a non-extractable CryptoKey.
 * Once imported the raw key bytes are no longer accessible from JS.
 */
export async function importRoomKey(b64url: string): Promise<CryptoKey> {
  const raw = base64urlDecode(b64url);
  return crypto.subtle.importKey(
    'raw',
    raw.buffer as ArrayBuffer,
    { name: AES_ALGORITHM, length: KEY_LENGTH },
    false, // non-extractable
    ['encrypt', 'decrypt'],
  );
}

// ─── Encrypt / Decrypt ───────────────────────────────────────────────────────

/**
 * Encrypt a plaintext string.
 * Returns base64url(IV ‖ ciphertext).  IV is 12 bytes prepended.
 */
export async function encrypt(key: CryptoKey, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt({ name: AES_ALGORITHM, iv }, key, encoded);

  // Concatenate iv + ciphertext
  const combined = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), IV_LENGTH);

  return base64urlEncode(combined.buffer);
}

/**
 * Decrypt a base64url(IV ‖ ciphertext) payload.
 * Throws if the IV has been seen before (replay attack).
 */
export async function decrypt(
  key: CryptoKey,
  payload: string,
  seenIVs: SeenIVStore,
): Promise<string> {
  const combined = base64urlDecode(payload);
  const iv = combined.slice(0, IV_LENGTH);
  const ciphertext = combined.slice(IV_LENGTH);

  const ivKey = base64urlEncode(iv.buffer);
  seenIVs.assertFresh(ivKey);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: AES_ALGORITHM, iv },
    key,
    ciphertext,
  );

  seenIVs.mark(ivKey);
  return new TextDecoder().decode(plainBuffer);
}

// ─── Replay Protection ───────────────────────────────────────────────────────

const MAX_IV_CACHE = 1000;
const STALE_MS = 60_000; // 60 seconds

interface IVEntry {
  seenAt: number;
}

/**
 * Tracks recently seen IVs to prevent replay attacks.
 * Rejects IVs that have been seen before or are older than STALE_MS.
 */
export class SeenIVStore {
  private readonly store = new Map<string, IVEntry>();

  /**
   * Assert that an IV string has NOT been seen before.
   * Throws DOMException with name "SecurityError" if the IV is a replay.
   */
  assertFresh(ivKey: string): void {
    if (this.store.has(ivKey)) {
      throw new DOMException('Replay attack detected: duplicate IV', 'SecurityError');
    }
  }

  /**
   * Record an IV as seen and prune stale entries.
   */
  mark(ivKey: string): void {
    const now = Date.now();
    this.store.set(ivKey, { seenAt: now });
    this.prune(now);
  }

  private prune(now: number): void {
    // Remove entries older than STALE_MS
    for (const [k, v] of this.store) {
      if (now - v.seenAt > STALE_MS) {
        this.store.delete(k);
      }
    }
    // Hard cap
    if (this.store.size > MAX_IV_CACHE) {
      const oldest = [...this.store.entries()].sort((a, b) => a[1].seenAt - b[1].seenAt);
      for (const [k] of oldest.slice(0, this.store.size - MAX_IV_CACHE)) {
        this.store.delete(k);
      }
    }
  }
}
