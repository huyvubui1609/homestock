import {
  useEffect,
  useReducer,
  useState,
  type FormEvent,
  type SVGProps,
} from 'react';
import { AlertCircle, CheckCircle2, Loader2, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/use-auth';
import {
  authReducer,
  emailSchema,
  initialAuthState,
  otpSchema,
} from '@/lib/auth-validation';
import { getErrorMessageKey } from '@/lib/error-messages';
import { cn } from '@/lib/utils';
import {
  isIosDevice,
  isStandalonePwa,
  type InstallPromptEvent,
} from '@/lib/pwa';

function GoogleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      {...props}
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export interface LoginViewProps {
  onSuccess?: () => void;
  className?: string;
}

export function LoginView({ onSuccess, className }: LoginViewProps) {
  const { t } = useTranslation();
  const { signInWithOtp, verifyOtp, signInWithGoogle } = useAuth();
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [showResendSuccess, setShowResendSuccess] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<InstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    setIsStandalone(
      isStandalonePwa(
        window.navigator,
        typeof window.matchMedia === 'function'
          ? window.matchMedia.bind(window)
          : undefined,
      ),
    );

    if (isIosDevice(window.navigator.userAgent)) return;

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    return () =>
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  // 60-second countdown effect for OTP resend (ADR 0012, D-045)
  useEffect(() => {
    if (state.stage !== 'otp' || state.countdown <= 0) return;

    const timer = setInterval(() => {
      dispatch({ type: 'TICK_COUNTDOWN' });
    }, 1000);

    return () => clearInterval(timer);
  }, [state.stage, state.countdown]);

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldError(null);
    dispatch({ type: 'SET_ERROR', error: null });

    const parseResult = emailSchema.safeParse(emailInput);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setFieldError(issue ? t(issue.message) : t('auth.errors.emailInvalid'));
      return;
    }

    const validatedEmail = parseResult.data;
    setIsSubmitting(true);

    const { error } = await signInWithOtp(validatedEmail);
    setIsSubmitting(false);

    if (error) {
      dispatch({
        type: 'SET_ERROR',
        error: t(getErrorMessageKey(error, 'auth.errors.generic')),
      });
      return;
    }

    setShowResendSuccess(false);
    dispatch({ type: 'SUBMIT_EMAIL_SUCCESS', email: validatedEmail });
  };

  const handleOtpSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldError(null);
    dispatch({ type: 'SET_ERROR', error: null });

    const parseResult = otpSchema.safeParse(otpInput);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      setFieldError(issue ? t(issue.message) : t('auth.errors.otpInvalid'));
      return;
    }

    const validatedOtp = parseResult.data;
    setIsSubmitting(true);

    const { error } = await verifyOtp(state.email, validatedOtp);
    setIsSubmitting(false);

    if (error) {
      dispatch({
        type: 'SET_ERROR',
        error: t(getErrorMessageKey(error, 'auth.errors.otpExpiredOrInvalid')),
      });
      return;
    }

    onSuccess?.();
  };

  const handleResendOtp = async () => {
    if (state.countdown > 0 || isResending) return;

    setIsResending(true);
    dispatch({ type: 'SET_ERROR', error: null });
    setShowResendSuccess(false);

    const { error } = await signInWithOtp(state.email);
    setIsResending(false);

    if (error) {
      dispatch({
        type: 'SET_ERROR',
        error: t(getErrorMessageKey(error, 'auth.errors.generic')),
      });
      return;
    }

    setShowResendSuccess(true);
    dispatch({ type: 'RESEND_OTP_SUCCESS' });
  };

  const handleChangeEmail = () => {
    setOtpInput('');
    setFieldError(null);
    setShowResendSuccess(false);
    dispatch({ type: 'CHANGE_EMAIL' });
  };

  const handleGoogleSignIn = async () => {
    dispatch({ type: 'SET_ERROR', error: null });
    setIsGoogleLoading(true);

    const { error } = await signInWithGoogle();
    setIsGoogleLoading(false);

    if (error) {
      dispatch({
        type: 'SET_ERROR',
        error: t(getErrorMessageKey(error, 'auth.errors.generic')),
      });
    }
  };

  return (
    <div
      className={cn(
        'flex min-h-dvh flex-col items-center justify-center bg-canvas p-4 text-ink sm:p-6',
        className,
      )}
    >
      <div className="w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-sm sm:p-8">
        {/* Brand header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            aria-hidden="true"
            className="mb-3 flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-text"
          >
            <Package className="size-6" strokeWidth={2} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {t('common.appName')}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">{t('auth.tagline')}</p>
        </div>

        {!isStandalone &&
        isIosDevice(window.navigator.userAgent) ? (
          <div
            role="note"
            className="mb-5 rounded-control border border-accent/30 bg-accent-soft p-3 text-sm leading-relaxed text-accent-text"
          >
            <strong className="block font-semibold">
              {t('auth.install.iosTitle')}
            </strong>
            <span>{t('auth.install.iosGuide')}</span>
          </div>
        ) : null}

        {installPrompt ? (
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="mb-5 flex min-h-11 w-full items-center justify-center rounded-control border border-line-strong bg-surface px-4 text-base font-semibold text-ink hover:bg-surface-subtle"
          >
            {t('auth.install.installButton')}
          </button>
        ) : null}

        {/* Global error banner */}
        {state.error ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-control border border-danger-border bg-danger-soft p-3 text-sm leading-relaxed text-danger-text"
          >
            <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{state.error}</span>
          </div>
        ) : null}

        {/* Stage 1: Email + Google */}
        {state.stage === 'email' ? (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {t('auth.title')}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {t('auth.emailHint')}
              </p>
            </div>

            <form onSubmit={handleEmailSubmit} noValidate>
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-medium text-ink"
                >
                  {t('auth.emailLabel')}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (fieldError) setFieldError(null);
                  }}
                  placeholder={t('auth.emailPlaceholder')}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'auth-email-error' : undefined}
                  disabled={isSubmitting}
                  className={cn(
                    'mt-1.5 flex min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink transition-colors duration-150 ease-out placeholder:text-ink-muted focus-visible:outline-2',
                    fieldError && 'border-danger text-danger',
                  )}
                />
                {fieldError ? (
                  <p
                    id="auth-email-error"
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-danger"
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent transition-colors duration-150 ease-out hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="size-4 shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t('auth.sendingOtp')}</span>
                  </>
                ) : (
                  <span>{t('auth.sendOtp')}</span>
                )}
              </button>
            </form>

            <div className="relative my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center border-line">
                <div className="w-full border-t border-line" />
              </div>
              <span className="relative bg-surface px-3 text-xs tracking-wider text-ink-muted uppercase">
                {t('auth.orDivider')}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting || isGoogleLoading}
              className="flex min-h-11 w-full items-center justify-center gap-3 rounded-control border border-line-strong bg-surface px-4 text-base font-medium text-ink transition-colors duration-150 ease-out hover:bg-surface-subtle active:bg-line disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <>
                  <Loader2
                    className="size-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                  <span>{t('auth.signingInWithGoogle')}</span>
                </>
              ) : (
                <>
                  <GoogleIcon className="size-5 shrink-0" />
                  <span>{t('auth.signInWithGoogle')}</span>
                </>
              )}
            </button>
          </div>
        ) : null}

        {/* Stage 2: 6-digit OTP */}
        {state.stage === 'otp' ? (
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {t('auth.otpTitle')}
              </h2>
              <p className="mt-1 text-sm break-all text-ink-secondary">
                {t('auth.otpSubtitle', { email: state.email })}
              </p>
            </div>

            {showResendSuccess ? (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-control border border-success-border bg-success-soft p-3 text-sm text-success-text"
              >
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>{t('auth.otpSentSuccess')}</span>
              </div>
            ) : null}

            <form onSubmit={handleOtpSubmit} noValidate>
              <div>
                <label
                  htmlFor="auth-otp"
                  className="block text-sm font-medium text-ink"
                >
                  {t('auth.otpLabel')}
                </label>
                <input
                  id="auth-otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => {
                    const cleanNumeric = e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 6);
                    setOtpInput(cleanNumeric);
                    if (fieldError) setFieldError(null);
                  }}
                  placeholder={t('auth.otpPlaceholder')}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'auth-otp-error' : undefined}
                  disabled={isSubmitting}
                  className={cn(
                    'mt-1.5 flex min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-center font-mono text-xl tracking-[0.35em] text-ink tabular-nums transition-colors duration-150 ease-out placeholder:text-ink-muted focus-visible:outline-2',
                    fieldError && 'border-danger text-danger',
                  )}
                />
                {fieldError ? (
                  <p
                    id="auth-otp-error"
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-danger"
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otpInput.length < 6}
                className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent transition-colors duration-150 ease-out hover:bg-accent-hover active:bg-accent-active disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="size-4 shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t('auth.verifyingOtp')}</span>
                  </>
                ) : (
                  <span>{t('auth.verifyOtp')}</span>
                )}
              </button>
            </form>

            <div className="mt-5 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={state.countdown > 0 || isResending}
                className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm font-medium text-accent transition-colors duration-150 ease-out hover:text-accent-hover disabled:cursor-not-allowed disabled:text-ink-muted"
              >
                {isResending ? (
                  <span className="flex items-center gap-2">
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>{t('auth.resending')}</span>
                  </span>
                ) : state.countdown > 0 ? (
                  <span>
                    {t('auth.resendCountdown', { seconds: state.countdown })}
                  </span>
                ) : (
                  <span>{t('auth.resendCode')}</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleChangeEmail}
                className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-out hover:text-ink"
              >
                {t('auth.changeEmail')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
