import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Hash a plaintext password using bcrypt
 */
export async function hashPassword(plaintext: string): Promise<string> {
  return await bcrypt.hash(plaintext, SALT_ROUNDS);
}

/**
 * Verify a plaintext password against a hash or legacy plaintext
 */
export async function verifyPassword(plaintext: string, storedHashOrPlain: string): Promise<boolean> {
  if (!storedHashOrPlain || !plaintext) {
    return false;
  }

  // Check if stored string is a bcrypt hash
  const isBcrypt = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(storedHashOrPlain);
  if (isBcrypt) {
    try {
      return await bcrypt.compare(plaintext, storedHashOrPlain);
    } catch (err) {
      console.error('Bcrypt comparison error:', err);
      return false;
    }
  }

  // Legacy plaintext fallback check
  return plaintext === storedHashOrPlain;
}

/**
 * Check if a stored password string is already a valid bcrypt hash
 */
export function isBcryptHash(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value || '');
}
