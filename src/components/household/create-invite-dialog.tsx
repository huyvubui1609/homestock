import {
  useEffect,
  useState,
  type FormEvent,
} from 'react';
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
  const [expiryOption, setExpiryOption] = useState<'1day' | '7days' | '30days'>('7days');
  const [maxUsesOption, setMaxUsesOption] = useState<'1' | '5' | '10' | 'unlimited'>('1');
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
      const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

      // Parse max uses
      const maxUses = maxUsesOption === 'unlimited' ? null : parseInt(maxUsesOption, 10);

      const { error: rpcError } = await supabase.rpc('create_invite', {
        p_household_id: activeHouseholdId,
        p_role: role,
        p_token_hash: tokenHash,
        p_expires_at: expiresAt,
        p_max_uses: maxUses,
      });

      if (rpcError) {
        setError(rpcError.message ?? t('household.invites.errors.genericCreate'));
        setIsSubmitting(false);
        return;
      }

      const inviteUrl = buildInviteUrl(token);
      setGeneratedUrl(inviteUrl);
      setIsSubmitting(false);
      onCreated?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('household.invites.errors.genericCreate'),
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
      <div className="rounded-card border-line bg-surface shadow-fab relative z-10 flex w-full max-w-lg flex-col overflow-hidden border">
        {/* Header */}
        <div className="border-line flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-accent-soft text-accent rounded-control flex size-9 items-center justify-center shrink-0">
              <Link2 className="size-5" aria-hidden="true" />
            </div>
            <h2
              id="create-invite-title"
              className="text-ink text-base font-semibold"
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
            className="rounded-control text-ink-muted hover:bg-surface-subtle hover:text-ink active:bg-line inline-flex min-h-11 min-w-11 items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {generatedUrl ? (
            /* Success / Link display state */
            <div className="space-y-4">
              <p className="text-ink-secondary text-sm">
                {t('household.invites.readyDescription')}
              </p>

              {/* URL card with Copy action */}
              <div className="rounded-control border-line bg-surface-subtle p-3 space-y-2 border">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedUrl}
                    className="text-ink font-mono text-xs sm:text-sm w-full bg-transparent outline-none select-all"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    aria-label={t('household.invites.copyLink')}
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 px-3 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="size-4 text-emerald-100" aria-hidden="true" />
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

              <div className="bg-info-soft text-info-text border-info-border rounded-control flex items-start gap-2.5 border p-3 text-xs leading-relaxed">
                <ShieldCheck className="size-4 shrink-0 mt-0.5 text-info" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    {t('household.invites.linkDetails', {
                      expiry: t(`household.invites.expiryOptions.${expiryOption}`),
                      uses:
                        maxUsesOption === 'unlimited'
                          ? t('household.invites.unlimitedUses')
                          : t('household.invites.multipleUses', { count: Number(maxUsesOption) }),
                    })}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center justify-center px-5 text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t('household.invites.done')}
                </button>
              </div>
            </div>
          ) : (
            /* Creation Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-ink-secondary text-sm">
                {t('household.invites.createDescription')}
              </p>

              {error && (
                <div
                  role="alert"
                  className="bg-danger-soft text-danger-text border-danger-border rounded-control flex items-center gap-2 border p-3 text-sm"
                >
                  <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {/* Role selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-role-select"
                  className="text-ink text-sm font-medium block"
                >
                  {t('household.invites.roleLabel')}
                </label>
                <select
                  id="invite-role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as InviteRole)}
                  className="rounded-control border-line bg-surface text-ink focus:border-accent focus:ring-accent block w-full border px-3 py-2.5 text-base transition-colors"
                >
                  <option value="member">
                    {t('household.roles.member')} — {t('household.invites.roleDescriptions.member')}
                  </option>
                  <option value="viewer">
                    {t('household.roles.viewer')} — {t('household.invites.roleDescriptions.viewer')}
                  </option>
                  {isOwner && (
                    <option value="admin">
                      {t('household.roles.admin')} — {t('household.invites.roleDescriptions.admin')}
                    </option>
                  )}
                </select>
                {!isOwner && (
                  <p className="text-ink-muted text-xs">
                    {t('household.invites.roleHelper')}
                  </p>
                )}
              </div>

              {/* Expiry selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-expiry-select"
                  className="text-ink text-sm font-medium block"
                >
                  {t('household.invites.expiryLabel')}
                </label>
                <select
                  id="invite-expiry-select"
                  value={expiryOption}
                  onChange={(e) =>
                    setExpiryOption(e.target.value as '1day' | '7days' | '30days')
                  }
                  className="rounded-control border-line bg-surface text-ink focus:border-accent focus:ring-accent block w-full border px-3 py-2.5 text-base transition-colors"
                >
                  <option value="1day">{t('household.invites.expiryOptions.1day')}</option>
                  <option value="7days">{t('household.invites.expiryOptions.7days')}</option>
                  <option value="30days">{t('household.invites.expiryOptions.30days')}</option>
                </select>
              </div>

              {/* Max uses selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-max-uses-select"
                  className="text-ink text-sm font-medium block"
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
                  className="rounded-control border-line bg-surface text-ink focus:border-accent focus:ring-accent block w-full border px-3 py-2.5 text-base transition-colors"
                >
                  <option value="1">{t('household.invites.maxUsesOptions.1')}</option>
                  <option value="5">{t('household.invites.maxUsesOptions.5')}</option>
                  <option value="10">{t('household.invites.maxUsesOptions.10')}</option>
                  <option value="unlimited">{t('household.invites.maxUsesOptions.unlimited')}</option>
                </select>
              </div>

              {/* Actions */}
              <div className="border-line flex items-center justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="rounded-control border-line bg-surface text-ink hover:bg-surface-subtle active:bg-line inline-flex min-h-11 items-center justify-center border px-4 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t('common.dismiss')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active rounded-control inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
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
