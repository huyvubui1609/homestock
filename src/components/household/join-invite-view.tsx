import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoginView } from '@/components/auth/login-view';
import { useAuth } from '@/hooks/use-auth';
import { useHousehold } from '@/hooks/use-household';
import { getErrorMessageKey } from '@/lib/error-messages';
import { hashInviteToken } from '@/lib/invite-crypto';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type {
  HouseholdRole,
  InviteAcceptErrorCode,
  InviteAcceptResult,
} from '@/types/database';

export interface JoinInviteViewProps {
  token: string;
  className?: string;
}

type JoinState =
  | { status: 'idle' }
  | { status: 'checking' }
  | {
      status: 'success';
      householdId: string;
      householdName: string;
      role: HouseholdRole;
      alreadyMember: boolean;
    }
  | {
      status: 'error';
      code: InviteAcceptErrorCode | 'generic';
      message: string;
    };

export function JoinInviteView({ token, className }: JoinInviteViewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { switchHousehold, refreshHouseholds } = useHousehold();

  const [state, setState] = useState<JoinState>({ status: 'idle' });
  const hasAttemptedRef = useRef(false);

  const handleAcceptInvite = useCallback(async () => {
    if (!token || !isAuthenticated) return;

    setState({ status: 'checking' });

    try {
      const tokenHash = await hashInviteToken(token);
      const { data, error } = await supabase.rpc('invite_accept', {
        p_token_hash: tokenHash,
      });

      if (error) {
        setState({
          status: 'error',
          code: 'generic',
          message: t(
            getErrorMessageKey(error, 'household.join.errors.generic'),
          ),
        });
        return;
      }

      const result = data as InviteAcceptResult;

      if (!result.ok) {
        const errorKey = mapErrorCodeToKey(result.error);
        setState({
          status: 'error',
          code: result.error,
          message: t(errorKey),
        });
        return;
      }

      // Query household name to display in success feedback
      let householdName = t('common.appName');
      try {
        const { data: household } = await supabase
          .from('households')
          .select('name')
          .eq('id', result.household_id)
          .maybeSingle();

        if (household?.name) {
          householdName = household.name;
        }
      } catch {
        // Fallback to app name if query fails
      }

      // Activate the household in user context
      await switchHousehold(result.household_id);
      await refreshHouseholds();

      setState({
        status: 'success',
        householdId: result.household_id,
        householdName,
        role: result.role,
        alreadyMember: result.already_member,
      });
    } catch (err) {
      setState({
        status: 'error',
        code: 'generic',
        message: t(getErrorMessageKey(err, 'household.join.errors.generic')),
      });
    }
  }, [token, isAuthenticated, switchHousehold, refreshHouseholds, t]);

  // When authenticated, trigger acceptance automatically
  useEffect(() => {
    if (isAuthenticated && !isAuthLoading && !hasAttemptedRef.current) {
      hasAttemptedRef.current = true;
      void handleAcceptInvite();
    }
  }, [isAuthenticated, isAuthLoading, handleAcceptInvite]);

  const handleRetry = () => {
    hasAttemptedRef.current = false;
    void handleAcceptInvite();
  };

  const handleEnterApp = () => {
    void navigate({ to: '/' });
  };

  // 1. Loading authentication state
  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="flex items-center gap-3 text-ink-muted">
          <Loader2 className="size-6 animate-spin" aria-hidden="true" />
          <span className="text-sm font-medium">{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated state: prompt to login/sign up
  if (!isAuthenticated) {
    return (
      <div
        className={cn(
          'flex min-h-screen flex-col items-center justify-center p-4 sm:p-6',
          className,
        )}
      >
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2 text-center">
            <div className="inline-flex size-14 items-center justify-center rounded-pill bg-accent-soft text-accent shadow-xs">
              <Home className="size-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {t('household.join.signInPromptTitle')}
            </h1>
            <p className="text-sm text-ink-secondary">
              {t('household.join.signInPromptDescription')}
            </p>
          </div>

          <div className="rounded-card border border-line bg-surface p-6 shadow-fab">
            <LoginView
              onSuccess={() => {
                // When login succeeds, useEffect will trigger handleAcceptInvite
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // 3. Checking / Loading acceptance
  if (state.status === 'checking') {
    return (
      <div
        className={cn(
          'flex min-h-screen items-center justify-center p-4 sm:p-6',
          className,
        )}
      >
        <div className="w-full max-w-md space-y-4 rounded-card border border-line bg-surface p-8 text-center shadow-fab">
          <div className="mx-auto flex size-14 items-center justify-center rounded-pill bg-accent-soft text-accent">
            <Loader2 className="size-7 animate-spin" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-ink">
            {t('household.join.checking')}
          </h2>
        </div>
      </div>
    );
  }

  // 4. Success state
  if (state.status === 'success') {
    return (
      <div
        className={cn(
          'flex min-h-screen items-center justify-center p-4 sm:p-6',
          className,
        )}
      >
        <div className="w-full max-w-md space-y-5 rounded-card border border-line bg-surface p-6 text-center shadow-fab sm:p-8">
          <div className="mx-auto flex size-14 items-center justify-center rounded-pill bg-success-soft text-success shadow-xs">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-ink">
              {state.alreadyMember
                ? t('household.join.alreadyMemberTitle')
                : t('household.join.successTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {state.alreadyMember
                ? t('household.join.alreadyMemberDescription', {
                    name: state.householdName,
                    role: t(`household.roles.${state.role}`),
                  })
                : t('household.join.successDescription', {
                    name: state.householdName,
                    role: t(`household.roles.${state.role}`),
                  })}
            </p>
          </div>

          <button
            type="button"
            onClick={handleEnterApp}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
          >
            <span>{t('household.join.enterApp')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // 5. Error state
  if (state.status === 'error') {
    const isRateLimited = state.code === 'rate_limited';

    return (
      <div
        className={cn(
          'flex min-h-screen items-center justify-center p-4 sm:p-6',
          className,
        )}
      >
        <div className="w-full max-w-md space-y-5 rounded-card border border-line bg-surface p-6 text-center shadow-fab sm:p-8">
          <div className="mx-auto flex size-14 items-center justify-center rounded-pill bg-danger-soft text-danger shadow-xs">
            {isRateLimited ? (
              <Clock className="size-8" aria-hidden="true" />
            ) : (
              <ShieldAlert className="size-8" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-ink">
              {t('household.join.pageTitle')}
            </h2>
            <p className="text-sm leading-relaxed font-medium text-danger">
              {state.message}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            {!isRateLimited && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active sm:w-auto"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>{t('household.join.retry')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleEnterApp}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line sm:w-auto"
            >
              <span>{t('household.join.backHome')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

function mapErrorCodeToKey(code: InviteAcceptErrorCode): string {
  switch (code) {
    case 'rate_limited':
      return 'household.join.errors.rateLimited';
    case 'invalid_token':
      return 'household.join.errors.invalidToken';
    case 'revoked':
      return 'household.join.errors.revoked';
    case 'expired':
      return 'household.join.errors.expired';
    case 'max_uses_reached':
      return 'household.join.errors.maxUsesReached';
    default:
      return 'household.join.errors.generic';
  }
}
