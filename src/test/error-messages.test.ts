import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { getErrorMessageKey } from '@/lib/error-messages';

const FALLBACK_KEY = 'common.error';

describe('getErrorMessageKey', () => {
  it('maps an owner leaving a household to the transfer instruction', () => {
    const error = {
      message:
        'owner must transfer ownership or delete household before leaving',
      code: '42501',
    };

    expect(getErrorMessageKey(error, FALLBACK_KEY)).toBe(
      'errors.ownerMustTransfer',
    );
  });

  it('maps owner-only actions before the general permission rule', () => {
    const ownerOnlyMessages = [
      'only owner can manage admin roles',
      'only owner can create admin invites',
      'owner role can only be changed by ownership transfer',
    ];

    for (const message of ownerOnlyMessages) {
      const key = getErrorMessageKey({ message, code: '42501' }, FALLBACK_KEY);
      expect(key).toBe('errors.ownerOnly');
    }
  });

  it('maps a missing or expired session before the permission rule', () => {
    const sessionErrors = [
      { message: 'authentication required', code: '42501' },
      { message: 'JWT expired', code: 'PGRST301' },
      new Error('Authentication required'),
    ];

    for (const error of sessionErrors) {
      expect(getErrorMessageKey(error, FALLBACK_KEY)).toBe(
        'errors.sessionExpired',
      );
    }
  });

  it('maps role, grant, and RLS denials to the permission message', () => {
    const permissionErrors = [
      { message: 'insufficient privileges', code: '42501' },
      { message: 'insufficient role', code: '42501' },
      { message: 'insufficient_privilege' },
      {
        message: 'new row violates row-level security policy for table "items"',
        code: '42501',
      },
      { message: 'permission denied for table items', code: '42501' },
      new Error('new row violates row-level security policy'),
    ];

    for (const error of permissionErrors) {
      expect(getErrorMessageKey(error, FALLBACK_KEY)).toBe(
        'errors.noPermission',
      );
    }
  });

  it('maps fetch failures and timeouts to the network message', () => {
    const networkErrors = [
      new TypeError('Failed to fetch'),
      { message: 'TypeError: Load failed', code: '' },
      { message: 'network error' },
      { message: 'Request timed out' },
      'NetworkError when attempting to fetch resource.',
    ];

    for (const error of networkErrors) {
      expect(getErrorMessageKey(error, FALLBACK_KEY)).toBe('errors.network');
    }
  });

  it('maps an expired or wrong OTP to the resend instruction', () => {
    const otpErrors = [
      { message: 'Token has expired or is invalid', code: 'otp_expired' },
      { message: 'Token has expired or is invalid', status: 403 },
    ];

    for (const error of otpErrors) {
      expect(getErrorMessageKey(error, 'auth.errors.generic')).toBe(
        'auth.errors.otpExpiredOrInvalid',
      );
    }
  });

  it('maps Supabase Auth rate limits to the wait message', () => {
    const rateLimitErrors = [
      {
        message: 'email rate limit exceeded',
        code: 'over_email_send_rate_limit',
      },
      {
        message: 'Request rate limit reached',
        code: 'over_request_rate_limit',
      },
      {
        message:
          'For security purposes, you can only request this after 42 seconds.',
        status: 429,
      },
    ];

    for (const error of rateLimitErrors) {
      expect(getErrorMessageKey(error, 'auth.errors.generic')).toBe(
        'auth.errors.rateLimited',
      );
    }
  });

  it('keeps a network failure during OTP check as a network message', () => {
    expect(
      getErrorMessageKey(
        new TypeError('Failed to fetch'),
        'auth.errors.otpExpiredOrInvalid',
      ),
    ).toBe('errors.network');
  });

  it('returns the fallback key for errors it does not recognize', () => {
    const unknownErrors = [
      new Error('duplicate key value violates unique constraint'),
      new TypeError("Cannot read properties of undefined (reading 'id')"),
      { message: 'item not found', code: 'P0002' },
      { code: 42501 },
      { message: 'Too many requests', status: 429 },
      null,
      undefined,
      404,
    ];

    for (const error of unknownErrors) {
      expect(getErrorMessageKey(error, 'inventory.form.saveError')).toBe(
        'inventory.form.saveError',
      );
    }
  });

  it('only returns keys that have Vietnamese copy', () => {
    const keys = [
      'errors.network',
      'errors.sessionExpired',
      'errors.noPermission',
      'errors.ownerMustTransfer',
      'errors.ownerOnly',
      'auth.errors.otpExpiredOrInvalid',
      'auth.errors.rateLimited',
    ];

    for (const key of keys) {
      const text = i18n.t(key);
      expect(text).not.toBe(key);
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });
});
