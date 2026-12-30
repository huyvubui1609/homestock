import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .min(1, { message: 'auth.errors.emailRequired' })
  .email({ message: 'auth.errors.emailInvalid' });

export const otpSchema = z
  .string()
  .trim()
  .min(1, { message: 'auth.errors.otpRequired' })
  .regex(/^\d{6}$/, { message: 'auth.errors.otpInvalid' });

export const emailFormSchema = z.object({
  email: emailSchema,
});
export type EmailFormValues = z.infer<typeof emailFormSchema>;

export const otpFormSchema = z.object({
  otp: otpSchema,
});
export type OtpFormValues = z.infer<typeof otpFormSchema>;

export const OTP_RESEND_COUNTDOWN_SECONDS = 60;

export function tickCountdown(currentSeconds: number): number {
  return Math.max(0, currentSeconds - 1);
}

export type AuthStage = 'email' | 'otp';

export interface AuthState {
  stage: AuthStage;
  email: string;
  countdown: number;
  error: string | null;
}

export type AuthAction =
  | { type: 'SUBMIT_EMAIL_SUCCESS'; email: string }
  | { type: 'CHANGE_EMAIL' }
  | { type: 'RESEND_OTP_SUCCESS' }
  | { type: 'TICK_COUNTDOWN' }
  | { type: 'SET_ERROR'; error: string | null };

export const initialAuthState: AuthState = {
  stage: 'email',
  email: '',
  countdown: 0,
  error: null,
};

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SUBMIT_EMAIL_SUCCESS':
      return {
        stage: 'otp',
        email: action.email,
        countdown: OTP_RESEND_COUNTDOWN_SECONDS,
        error: null,
      };
    case 'CHANGE_EMAIL':
      return {
        stage: 'email',
        email: state.email,
        countdown: 0,
        error: null,
      };
    case 'RESEND_OTP_SUCCESS':
      return {
        ...state,
        countdown: OTP_RESEND_COUNTDOWN_SECONDS,
        error: null,
      };
    case 'TICK_COUNTDOWN':
      return {
        ...state,
        countdown: tickCountdown(state.countdown),
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.error,
      };
    default:
      return state;
  }
}
