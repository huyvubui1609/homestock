import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  authReducer,
  emailFormSchema,
  emailSchema,
  initialAuthState,
  OTP_RESEND_COUNTDOWN_SECONDS,
  otpFormSchema,
  otpSchema,
  tickCountdown,
  type AuthState,
} from '@/lib/auth-validation';

describe('auth validation schemas', () => {
  describe('emailSchema', () => {
    it('accepts valid email addresses and trims whitespace', () => {
      const validCases = [
        { input: 'user@example.com', expected: 'user@example.com' },
        {
          input: '  household.member+tag@domain.com.vn  ',
          expected: 'household.member+tag@domain.com.vn',
        },
        { input: 'admin@homestock.app', expected: 'admin@homestock.app' },
      ];

      for (const { input, expected } of validCases) {
        const result = emailSchema.safeParse(input);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(expected);
        }
      }
    });

    it('rejects empty and whitespace-only email with required message key', () => {
      for (const emptyInput of ['', '   ', '\t\n']) {
        const result = emailSchema.safeParse(emptyInput);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            'auth.errors.emailRequired',
          );
        }
      }
    });

    it('rejects malformed email formats with invalid message key', () => {
      const invalidEmails = [
        'plainaddress',
        '#@%^%#$@#$@#.com',
        '@example.com',
        'Joe Smith <email@example.com>',
        'email.example.com',
        'email@example@example.com',
        'email@example',
      ];

      for (const invalid of invalidEmails) {
        const result = emailSchema.safeParse(invalid);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            'auth.errors.emailInvalid',
          );
        }
      }
    });

    it('validates emailFormSchema object correctly', () => {
      const valid = emailFormSchema.safeParse({ email: 'test@domain.com' });
      expect(valid.success).toBe(true);

      const invalid = emailFormSchema.safeParse({ email: 'invalid-email' });
      expect(invalid.success).toBe(false);
    });
  });

  describe('otpSchema', () => {
    it('accepts strictly 6-digit numeric codes and trims whitespace', () => {
      const validOtps = [
        { input: '123456', expected: '123456' },
        { input: '000000', expected: '000000' },
        { input: '987654', expected: '987654' },
        { input: '  654321  ', expected: '654321' },
      ];

      for (const { input, expected } of validOtps) {
        const result = otpSchema.safeParse(input);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toBe(expected);
        }
      }
    });

    it('rejects empty and whitespace-only OTP with required message key', () => {
      for (const emptyInput of ['', '   ', '\n\t']) {
        const result = otpSchema.safeParse(emptyInput);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe(
            'auth.errors.otpRequired',
          );
        }
      }
    });

    it('rejects OTPs with fewer or more than 6 digits', () => {
      const wrongLengths = [
        '1',
        '12',
        '123',
        '1234',
        '12345',
        '1234567',
        '12345678',
      ];

      for (const val of wrongLengths) {
        const result = otpSchema.safeParse(val);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe('auth.errors.otpInvalid');
        }
      }
    });

    it('rejects non-numeric characters inside OTP', () => {
      const nonNumeric = [
        '12345a',
        'abcdef',
        '12-345',
        '12 345',
        '123.45',
        '12345!',
      ];

      for (const val of nonNumeric) {
        const result = otpSchema.safeParse(val);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues[0].message).toBe('auth.errors.otpInvalid');
        }
      }
    });

    it('validates otpFormSchema object correctly', () => {
      const valid = otpFormSchema.safeParse({ otp: '888999' });
      expect(valid.success).toBe(true);

      const invalid = otpFormSchema.safeParse({ otp: 'not-an-otp' });
      expect(invalid.success).toBe(false);
    });
  });
});

describe('auth countdown logic', () => {
  it('defines 60-second OTP resend delay per D-045 and ADR 0012', () => {
    expect(OTP_RESEND_COUNTDOWN_SECONDS).toBe(60);
  });

  it('decrements countdown by 1 until reaching 0 floor', () => {
    expect(tickCountdown(60)).toBe(59);
    expect(tickCountdown(59)).toBe(58);
    expect(tickCountdown(1)).toBe(0);
    expect(tickCountdown(0)).toBe(0);
    expect(tickCountdown(-1)).toBe(0);
  });
});

describe('auth state machine (authReducer)', () => {
  it('starts at initial email stage', () => {
    expect(initialAuthState).toEqual({
      stage: 'email',
      email: '',
      countdown: 0,
      error: null,
    });
  });

  it('transitions from email stage to otp stage with 60s countdown on SUBMIT_EMAIL_SUCCESS', () => {
    const prevState: AuthState = {
      stage: 'email',
      email: '',
      countdown: 0,
      error: 'Previous error',
    };

    const nextState = authReducer(prevState, {
      type: 'SUBMIT_EMAIL_SUCCESS',
      email: 'member@homestock.app',
    });

    expect(nextState).toEqual({
      stage: 'otp',
      email: 'member@homestock.app',
      countdown: 60,
      error: null,
    });
  });

  it('decrements countdown on TICK_COUNTDOWN', () => {
    const prevState: AuthState = {
      stage: 'otp',
      email: 'member@homestock.app',
      countdown: 60,
      error: null,
    };

    const state59 = authReducer(prevState, { type: 'TICK_COUNTDOWN' });
    expect(state59.countdown).toBe(59);

    const stateAt0: AuthState = { ...state59, countdown: 0 };
    const stateStill0 = authReducer(stateAt0, { type: 'TICK_COUNTDOWN' });
    expect(stateStill0.countdown).toBe(0);
  });

  it('resets countdown to 60s on RESEND_OTP_SUCCESS and clears errors', () => {
    const prevState: AuthState = {
      stage: 'otp',
      email: 'member@homestock.app',
      countdown: 0,
      error: 'Old error',
    };

    const nextState = authReducer(prevState, { type: 'RESEND_OTP_SUCCESS' });
    expect(nextState.countdown).toBe(60);
    expect(nextState.error).toBeNull();
  });

  it('returns to email stage on CHANGE_EMAIL and resets countdown', () => {
    const prevState: AuthState = {
      stage: 'otp',
      email: 'wrong@homestock.app',
      countdown: 45,
      error: 'Invalid OTP',
    };

    const nextState = authReducer(prevState, { type: 'CHANGE_EMAIL' });
    expect(nextState.stage).toBe('email');
    expect(nextState.countdown).toBe(0);
    expect(nextState.error).toBeNull();
    expect(nextState.email).toBe('wrong@homestock.app');
  });

  it('sets and clears error message on SET_ERROR', () => {
    const stateWithError = authReducer(initialAuthState, {
      type: 'SET_ERROR',
      error: 'Invalid code',
    });
    expect(stateWithError.error).toBe('Invalid code');

    const stateCleared = authReducer(stateWithError, {
      type: 'SET_ERROR',
      error: null,
    });
    expect(stateCleared.error).toBeNull();
  });
});

describe('auth i18n localization keys', () => {
  it('resolves all required Vietnamese auth translation strings', () => {
    expect(i18n.t('auth.title')).toBe('Đăng nhập');
    expect(i18n.t('auth.emailLabel')).toBe('Địa chỉ email');
    expect(i18n.t('auth.sendOtp')).toBe('Gửi mã đăng nhập');
    expect(i18n.t('auth.orDivider')).toBe('hoặc');
    expect(i18n.t('auth.signInWithGoogle')).toBe('Đăng nhập bằng Google');
    expect(i18n.t('auth.otpTitle')).toBe('Nhập mã xác nhận');
    expect(i18n.t('auth.otpSubtitle', { email: 'user@example.com' })).toBe(
      'Mã 6 chữ số đã được gửi đến user@example.com',
    );
    expect(i18n.t('auth.otpLabel')).toBe('Mã xác nhận 6 chữ số');
    expect(i18n.t('auth.verifyOtp')).toBe('Xác nhận');
    expect(i18n.t('auth.resendCountdown', { seconds: 45 })).toBe(
      'Gửi lại mã sau 45s',
    );
    expect(i18n.t('auth.resendCode')).toBe('Gửi lại mã');
    expect(i18n.t('auth.changeEmail')).toBe('Đổi email khác');
    expect(i18n.t('auth.errors.emailRequired')).toBeTruthy();
    expect(i18n.t('auth.errors.emailInvalid')).toBeTruthy();
    expect(i18n.t('auth.errors.otpRequired')).toBeTruthy();
    expect(i18n.t('auth.errors.otpInvalid')).toBeTruthy();
    expect(i18n.t('auth.errors.rateLimited')).toBeTruthy();
    expect(i18n.t('auth.errors.otpExpiredOrInvalid')).toBeTruthy();
  });
});
