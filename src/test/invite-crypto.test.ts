import { describe, expect, it } from 'vitest';
import {
  buildInviteUrl,
  generateInviteToken,
  hashInviteToken,
} from '@/lib/invite-crypto';

describe('invite-crypto helpers', () => {
  describe('generateInviteToken', () => {
    it('generates a 64-character lowercase hex string (32 bytes of entropy)', () => {
      const token = generateInviteToken();
      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[0-9a-f]{64}$/);
    });

    it('generates distinct random tokens on successive calls', () => {
      const tokenA = generateInviteToken();
      const tokenB = generateInviteToken();
      expect(tokenA).not.toBe(tokenB);
    });
  });

  describe('hashInviteToken', () => {
    it('produces known SHA-256 digest for empty string', async () => {
      const hash = await hashInviteToken('');
      expect(hash).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      );
    });

    it('produces known SHA-256 digest for "hello"', async () => {
      const hash = await hashInviteToken('hello');
      expect(hash).toBe(
        '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
      );
    });

    it('produces a 64-character lowercase hex digest for random tokens', async () => {
      const token = generateInviteToken();
      const hash = await hashInviteToken(token);
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('trims leading and trailing whitespace before hashing', async () => {
      const hashPadded = await hashInviteToken('   hello   ');
      const hashClean = await hashInviteToken('hello');
      expect(hashPadded).toBe(hashClean);
    });
  });

  describe('buildInviteUrl', () => {
    it('constructs an invite link with the /join/ path', () => {
      const token =
        'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';
      const url = buildInviteUrl(token);
      expect(url).toContain(`/join/${token}`);
    });
  });
});
