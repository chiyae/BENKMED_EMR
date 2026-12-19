import { describe, expect, it } from 'vitest';
import { hashPassword, isBcryptHash, verifyPassword } from '../auth';

describe('auth password utilities', () => {
  it('hashes and verifies a valid password using bcrypt', async () => {
    const hash = await hashPassword('ClinicPass#2026');
    expect(isBcryptHash(hash)).toBe(true);
    expect(await verifyPassword('ClinicPass#2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass#2026', hash)).toBe(false);
  });

  it('rejects non-bcrypt plaintext strings', async () => {
    expect(isBcryptHash('plaintext123')).toBe(false);
    expect(await verifyPassword('plaintext123', 'plaintext123')).toBe(false);
    expect(await verifyPassword('', '')).toBe(false);
  });
});
