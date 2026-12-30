import { ArrowLeft, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface PrivacyPolicyViewProps {
  onBack?: () => void;
  className?: string;
}

export function PrivacyPolicyView({
  onBack,
  className,
}: PrivacyPolicyViewProps) {
  const { t } = useTranslation();

  const sectionIds = [
    'purpose',
    'data-collected',
    'device-permissions',
    'storage',
    'security',
    'user-rights',
    'contact',
  ] as const;

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    window.history.back();
  };

  return (
    <div className={className ?? 'min-h-dvh bg-canvas text-ink'}>
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex min-h-14 max-w-4xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            <span>{t('privacy.back')}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <article aria-labelledby="privacy-title">
          <header className="mb-8 border-b border-line pb-6">
            <h1
              id="privacy-title"
              className="text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            >
              {t('privacy.title')}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-ink-secondary">
              {t('privacy.introduction')}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {t('privacy.effectiveDate')}
            </p>
          </header>

          <nav
            aria-label={t('privacy.navigationLabel')}
            className="mb-8 rounded-card border border-line bg-surface-subtle p-4"
          >
            <h2 className="mb-3 text-sm font-semibold text-ink">
              {t('privacy.sectionsTitle')}
            </h2>
            <ol className="grid gap-1 sm:grid-cols-2">
              {sectionIds.map((sectionId, index) => (
                <li key={sectionId}>
                  <a
                    href={`#${sectionId}`}
                    className="inline-flex min-h-11 w-full items-center rounded-control px-3 py-2 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
                  >
                    {index + 1}. {t(`privacy.sections.${sectionId}.title`)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-10">
            <section id="purpose" aria-labelledby="purpose-heading">
              <h2
                id="purpose-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.purpose.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-secondary">
                {t('privacy.sections.purpose.body')}
              </p>
            </section>

            <section
              id="data-collected"
              aria-labelledby="data-collected-heading"
            >
              <h2
                id="data-collected-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.data-collected.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-secondary">
                {t('privacy.sections.data-collected.body')}
              </p>
            </section>

            <section
              id="device-permissions"
              aria-labelledby="device-permissions-heading"
            >
              <h2
                id="device-permissions-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.device-permissions.title')}
              </h2>
              <div className="mt-3 space-y-4 text-base leading-7 text-ink-secondary">
                <p>{t('privacy.sections.device-permissions.camera')}</p>
                <p>{t('privacy.sections.device-permissions.push')}</p>
              </div>
            </section>

            <section id="storage" aria-labelledby="storage-heading">
              <h2
                id="storage-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.storage.title')}
              </h2>
              <div className="mt-3 space-y-4 text-base leading-7 text-ink-secondary">
                <p>{t('privacy.sections.storage.supabase')}</p>
                <p>{t('privacy.sections.storage.cloudflare')}</p>
                <p>{t('privacy.sections.storage.local')}</p>
              </div>
            </section>

            <section id="security" aria-labelledby="security-heading">
              <h2
                id="security-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.security.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-secondary">
                {t('privacy.sections.security.body')}
              </p>
            </section>

            <section id="user-rights" aria-labelledby="user-rights-heading">
              <h2
                id="user-rights-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.user-rights.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-secondary">
                {t('privacy.sections.user-rights.body')}
              </p>
            </section>

            <section id="contact" aria-labelledby="contact-heading">
              <h2
                id="contact-heading"
                className="text-xl font-bold tracking-tight text-ink"
              >
                {t('privacy.sections.contact.title')}
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-secondary">
                {t('privacy.sections.contact.body')}
              </p>
              <a
                href="mailto:privacy@homestock.app"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
              >
                <Mail className="size-4" aria-hidden="true" />
                privacy@homestock.app
              </a>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
