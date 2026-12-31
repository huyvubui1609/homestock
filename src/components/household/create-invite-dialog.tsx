import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useHousehold } from '@/hooks/use-household';
import { getErrorMessageKey } from '@/lib/error-messages';
import {
  buildInviteUrl,
  generateInviteToken,
  hashInviteToken,
} from '@/lib/invite-crypto';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { HouseholdRole, InviteRole } from '@/types/database';

export interface CreateInviteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
  householdId?: string;
  className?: string;
}

export function CreateInviteDialog({
  isOpen,
  onClose,
  onCreated,
  householdId,
  className,
}: CreateInviteDialogProps) {
  const { t } = useTranslation();
  const { currentHousehold, currentHouseholdId } = useHousehold();

  const activeHouseholdId = householdId ?? currentHouseholdId;
  const userRole: HouseholdRole = currentHousehold?.role ?? 'member';
  const isOwner = userRole === 'owner';

  const [role, setRole] = useState<InviteRole>('member');
  const [expiryOption, setExpiryOption] = useState<'1day' | '7days' | '30days'>(
    '7days',
  );
  const [maxUsesOption, setMaxUsesOption] = useState<
    '1' | '5' | '10' | 'unlimited'
  >('1');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generated invite state
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Reset dialog state when opened
  useEffect(() => {
    if (isOpen) {
      setRole('member');
      setExpiryOption('7days');
      setMaxUsesOption('1');
      setIsSubmitting(false);
      setError(null);
      setGeneratedUrl(null);
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen || !activeHouseholdId) {
    return null;
  }

  const handleCopyLink = async () => {
    if (!generatedUrl) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } else {
        // Fallback for older/restricted WebKit webviews
        const textArea = document.createElement('textarea');
        textArea.value = generatedUrl;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      setError(t('household.invites.copyFailed'));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const token = generateInviteToken();
      const tokenHash = await hashInviteToken(token);

      // Calculate expiry timestamp
      const daysMap = {
        '1day': 1,
        '7days': 7,
        '30days': 30,
      };
      const days = daysMap[expiryOption];
      const expiresAt = new Date(
        Date.now() + days * 24 * 60 * 60 * 1000,
      ).toISOString();

      // Parse max uses
      const maxUses =
        maxUsesOption === 'unlimited' ? null : parseInt(maxUsesOption, 10);

      const { error: rpcError } = await supabase.rpc('create_invite', {
        p_household_id: activeHouseholdId,
        p_role: role,
        p_token_hash: tokenHash,
        p_expires_at: expiresAt,
        p_max_uses: maxUses,
      });

      if (rpcError) {
        setError(
          t(
            getErrorMessageKey(
              rpcError,
              'household.invites.errors.genericCreate',
            ),
          ),
        );
        setIsSubmitting(false);
        return;
      }

      const inviteUrl = buildInviteUrl(token);
      setGeneratedUrl(inviteUrl);
      setIsSubmitting(false);
      onCreated?.();
    } catch (err) {
      setError(
        t(getErrorMessageKey(err, 'household.invites.errors.genericCreate')),
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-invite-title"
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4',
        className,
      )}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      {/* Dialog container */}
      <div className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-card border border-line bg-surface shadow-fab">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent">
              <Link2 className="size-5" aria-hidden="true" />
            </div>
            <h2
              id="create-invite-title"
              className="text-base font-semibold text-ink"
            >
              {generatedUrl
                ? t('household.invites.readyTitle')
                : t('household.invites.createTitle')}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t('common.dismiss')}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink active:bg-line disabled:opacity-50"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {generatedUrl ? (
            /* Success / Link display state */
            <div className="space-y-4">
              <p className="text-sm text-ink-secondary">
                {t('household.invites.readyDescription')}
              </p>

              {/* URL card with Copy action */}
              <div className="space-y-2 rounded-control border border-line bg-surface-subtle p-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedUrl}
                    className="w-full bg-transparent font-mono text-xs text-ink outline-none select-all sm:text-sm"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    aria-label={t('household.invites.copyLink')}
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-accent px-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
                  >
                    {copied ? (
                      <>
                        <Check
                          className="size-4 text-emerald-100"
                          aria-hidden="true"
                        />
                        <span>{t('household.invites.copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" aria-hidden="true" />
                        <span>{t('household.invites.copyLink')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-control border border-info-border bg-info-soft p-3 text-xs leading-relaxed text-info-text">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-info"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium">
                    {t('household.invites.linkDetails', {
                      expiry: t(
                        `household.invites.expiryOptions.${expiryOption}`,
                      ),
                      uses:
                        maxUsesOption === 'unlimited'
                          ? t('household.invites.unlimitedUses')
                          : t('household.invites.multipleUses', {
                              count: Number(maxUsesOption),
                            }),
                    })}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active"
                >
                  {t('household.invites.done')}
                </button>
              </div>
            </div>
          ) : (
            /* Creation Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-ink-secondary">
                {t('household.invites.createDescription')}
              </p>

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-control border border-danger-border bg-danger-soft p-3 text-sm text-danger-text"
                >
                  <AlertCircle
                    className="size-4 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              )}

              {/* Role selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-role-select"
                  className="block text-sm font-medium text-ink"
                >
                  {t('household.invites.roleLabel')}
                </label>
                <select
                  id="invite-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as InviteRole)}
                  className="block w-full rounded-control border border-line bg-surface px-3 py-2.5 text-base text-ink transition-colors focus:border-accent focus:ring-accent"
                >
                  <option value="member">
                    {t('household.roles.member')} —{' '}
                    {t('household.invites.roleDescriptions.member')}
                  </option>
                  <option value="viewer">
                    {t('household.roles.viewer')} —{' '}
                    {t('household.invites.roleDescriptions.viewer')}
                  </option>
                  {isOwner && (
                    <option value="admin">
                      {t('household.roles.admin')} —{' '}
                      {t('household.invites.roleDescriptions.admin')}
                    </option>
                  )}
                </select>
                {!isOwner && (
                  <p className="text-xs text-ink-muted">
                    {t('household.invites.roleHelper')}
                  </p>
                )}
              </div>

              {/* Expiry selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-expiry-select"
                  className="block text-sm font-medium text-ink"
                >
                  {t('household.invites.expiryLabel')}
                </label>
                <select
                  id="invite-expiry-select"
                  value={expiryOption}
                  onChange={(e) =>
                    setExpiryOption(
                      e.target.value as '1day' | '7days' | '30days',
                    )
                  }
                  className="block w-full rounded-control border border-line bg-surface px-3 py-2.5 text-base text-ink transition-colors focus:border-accent focus:ring-accent"
                >
                  <option value="1day">
                    {t('household.invites.expiryOptions.1day')}
                  </option>
                  <option value="7days">
                    {t('household.invites.expiryOptions.7days')}
                  </option>
                  <option value="30days">
                    {t('household.invites.expiryOptions.30days')}
                  </option>
                </select>
              </div>

              {/* Max uses selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-max-uses-select"
                  className="block text-sm font-medium text-ink"
                >
                  {t('household.invites.maxUsesLabel')}
                </label>
                <select
                  id="invite-max-uses-select"
                  value={maxUsesOption}
                  onChange={(e) =>
                    setMaxUsesOption(
                      e.target.value as '1' | '5' | '10' | 'unlimited',
                    )
                  }
                  className="block w-full rounded-control border border-line bg-surface px-3 py-2.5 text-base text-ink transition-colors focus:border-accent focus:ring-accent"
                >
                  <option value="1">
                    {t('household.invites.maxUsesOptions.1')}
                  </option>
                  <option value="5">
                    {t('household.invites.maxUsesOptions.5')}
                  </option>
                  <option value="10">
                    {t('household.invites.maxUsesOptions.10')}
                  </option>
                  <option value="unlimited">
                    {t('household.invites.maxUsesOptions.unlimited')}
                  </option>
                </select>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-line disabled:opacity-50"
                >
                  {t('common.dismiss')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover active:bg-accent-active disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>{t('household.invites.generatingButton')}</span>
                    </>
                  ) : (
                    <span>{t('household.invites.generateButton')}</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
