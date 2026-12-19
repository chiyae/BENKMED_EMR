import { describe, expect, it } from 'vitest';
import zlib from 'zlib';
import crypto from 'crypto';
import { decryptAndVerifyBackupBuffer, encryptBackupBuffer } from '../backupService';

describe('backupService encryption and restore verification', () => {
  const key = crypto.createHash('sha256').update('test-backup-secret-key').digest();

  it('encrypts, decrypts, and verifies valid PostgreSQL dump payloads', () => {
    const sampleSql = '-- PostgreSQL database dump\nCREATE TABLE patients (id text PRIMARY KEY);\n';
    const gzipped = zlib.gzipSync(Buffer.from(sampleSql, 'utf8'));
    const encrypted = encryptBackupBuffer(gzipped, key);

    const verified = decryptAndVerifyBackupBuffer(encrypted, key);
    expect(verified.valid).toBe(true);
    expect(verified.sha256).toHaveLength(64);
    expect(verified.sqlPreview).toContain('CREATE TABLE patients');
  });

  it('rejects tampered ciphertext', () => {
    const sampleSql = '-- PostgreSQL database dump\nCREATE TABLE patients (id text PRIMARY KEY);\n';
    const encrypted = encryptBackupBuffer(zlib.gzipSync(Buffer.from(sampleSql, 'utf8')), key);
    encrypted[encrypted.length - 1] ^= 0xff;

    expect(() => decryptAndVerifyBackupBuffer(encrypted, key)).toThrow();
  });
});
