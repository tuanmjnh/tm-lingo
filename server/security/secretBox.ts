import { openSecret, sealSecret } from '@tuanmjnh/tm-ai-client';
import {
  getCandidateMasterEncryptionKeys,
  getMasterEncryptionKey,
} from '@/server/config/env';

export interface OpenedSecretResult {
  plain: string;
  usedFallbackKey: boolean;
}

/**
 * Encrypts a secret string using the canonical server master encryption key.
 */
export async function sealStoredSecret(plain: string): Promise<string> {
  return sealSecret(getMasterEncryptionKey(), plain);
}

/**
 * Decrypts a stored ciphertext using the canonical master key first, then
 * falls back across legacy key derivations so existing records seamlessly
 * continue to work and can be transparently re-encrypted.
 */
export async function openStoredSecret(
  cipher: string
): Promise<OpenedSecretResult> {
  const keys = getCandidateMasterEncryptionKeys();
  let lastError: unknown;

  for (let i = 0; i < keys.length; i += 1) {
    try {
      const plain = await openSecret(keys[i], cipher);
      return { plain, usedFallbackKey: i > 0 };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('The configured master key cannot decrypt this value');
}
