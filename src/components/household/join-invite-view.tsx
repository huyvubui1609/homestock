import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  Lock,
  Package,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoginView } from '@/components/auth/login-view';
import { useAuth } from '@/hooks/use-auth';
import { useHousehold } from '@/hooks/use-household';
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
          message: error.message || t('household.join.errors.generic'),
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
        message:
          err instanceof Error
            ? err.message
            : t('household.join.errors.generic'),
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
          <div className="text-center space-y-2">
            <div className="bg-accent-soft text-accent rounded-pill inline-flex size-14 items-center justify-center shadow-xs">
              <Home className="size-7" aria-hidden="true" />
            </div>
            <h1 className="text-ink text-2xl font-bold tracking-tight">
              {t('household.join.signInPromptTitle')}
            </h1>
            <p className="text-ink-secondary text-sm">
              {t('household.join.signInPromptDescription')}
            </p>
          </div>

          <div className="rounded-card border-line bg-surface shadow-fab border p-6">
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
        <div className="rounded-card border-line bg-surface shadow-fab w-full max-w-md border p-8 text-center space-y-4">
          <div className="bg-accent-soft text-accent rounded-pill mx-auto flex size-14 items-center justify-center">
            <Loader2 className="size-7 animate-spin" aria-hidden="true" />
          </div>
          <h2 className="text-ink text-lg font-semibold">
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
        <div className="rounded-card border-line bg-surface shadow-fab w-full max-w-md border p-6 sm:p-8 text-center space-y-5">
          <div className="bg-success-soft text-success rounded-pill mx-auto flex size-14 items-center justify-center shadow-xs">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h2 className="text-ink text-xl font-bold">
              {state.alreadyMember
                ? t('household.join.alreadyMemberTitle')
                : t('household.join.successTitle')}
            </h2>
            <p className="text-ink-secondary text-sm leading-relaxed">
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
            className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 text-sm font-semibold transition-colors cursor-pointer"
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
        <div className="rounded-card border-line bg-surface shadow-fab w-full max-w-md border p-6 sm:p-8 text-center space-y-5">
          <div className="bg-danger-soft text-danger rounded-pill mx-auto flex size-14 items-center justify-center shadow-xs">
            {isRateLimited ? (
              <Clock className="size-8" aria-hidden="true" />
            ) : (
              <ShieldAlert className="size-8" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-ink text-xl font-bold">
              {t('household.join.pageTitle')}
            </h2>
            <p className="text-danger text-sm leading-relaxed font-medium">
              {state.message}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {!isRateLimited && (
              <button
                type="button"
                onClick={handleRetry}
                className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 px-5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>{t('household.join.retry')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleEnterApp}
              className="rounded-control border-line bg-surface text-ink hover:bg-surface-subtle active:bg-line inline-flex min-h-11 w-full sm:w-auto items-center justify-center border px-5 text-sm font-medium transition-colors cursor-pointer"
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
