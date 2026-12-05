import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Authenticated encryption for transaction-room documents (AES-256-GCM).
 *
 * The key comes only from DOCUMENT_ENCRYPTION_KEY (64 hex characters = 32 bytes), supplied through the server
 * environment or a secret manager. If it is missing or malformed every operation fails closed; there is no
 * fallback key. The room and document ids are bound as additional authenticated data, so a ciphertext copied
 * to another document row fails authentication. `keyVersion` allows rotation by re-encrypting under a new key.
 */
export interface EncryptedBlob {
  ciphertext: Buffer;
  iv: Buffer;
  authTag: Buffer;
  keyVersion: number;
  sha256: string;
}

export class CryptoConfigError extends Error {}

export function loadKey(env: NodeJS.ProcessEnv = process.env): Buffer {
  const raw = env['DOCUMENT_ENCRYPTION_KEY'];
  if (!raw || !/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new CryptoConfigError('DOCUMENT_ENCRYPTION_KEY is not configured (expected 64 hex characters).');
  }
  return Buffer.from(raw, 'hex');
}

const aad = (roomId: string, docId: string) => Buffer.from(`altivelor-room:${roomId}:${docId}`, 'utf8');

export function encryptDocument(plain: Buffer, roomId: string, docId: string, key = loadKey(), keyVersion = 1): EncryptedBlob {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad(roomId, docId));
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag(), keyVersion, sha256: createHash('sha256').update(plain).digest('hex') };
}

export function decryptDocument(blob: Pick<EncryptedBlob, 'ciphertext' | 'iv' | 'authTag'>, roomId: string, docId: string, key = loadKey()): Buffer {
  const decipher = createDecipheriv('aes-256-gcm', key, blob.iv);
  decipher.setAAD(aad(roomId, docId));
  decipher.setAuthTag(blob.authTag);
  return Buffer.concat([decipher.update(blob.ciphertext), decipher.final()]);
}

/** Accept only real PDF/PNG/JPEG content; a client-declared type alone is never trusted. */
export function sniffMime(bytes: Buffer): 'application/pdf' | 'image/png' | 'image/jpeg' | null {
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  return null;
}
