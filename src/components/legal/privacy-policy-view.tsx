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
      <header className="border-line bg-surface sticky top-0 z-20 border-b">
        <div className="mx-auto flex min-h-14 max-w-4xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={handleBack}
            className="text-ink-secondary hover:bg-surface-subtle hover:text-ink inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 transition-colors"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            <span>{t('privacy.back')}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <article aria-labelledby="privacy-title">
          <header className="border-line mb-8 border-b pb-6">
            <h1
              id="privacy-title"
              className="text-ink text-3xl font-bold tracking-tight sm:text-4xl"
            >
              {t('privacy.title')}
            </h1>
            <p className="text-ink-secondary mt-3 max-w-2xl text-base leading-7">
              {t('privacy.introduction')}
            </p>
            <p className="text-ink-muted mt-2 text-sm">
              {t('privacy.effectiveDate')}
            </p>
          </header>

          <nav
            aria-label={t('privacy.navigationLabel')}
            className="border-line bg-surface-subtle mb-8 rounded-card border p-4"
          >
            <h2 className="text-ink mb-3 text-sm font-semibold">
              {t('privacy.sectionsTitle')}
            </h2>
            <ol className="grid gap-1 sm:grid-cols-2">
              {sectionIds.map((sectionId, index) => (
                <li key={sectionId}>
                  <a
                    href={`#${sectionId}`}
                    className="text-accent hover:text-accent-hover inline-flex min-h-11 w-full items-center rounded-control px-3 py-2 text-sm font-medium transition-colors"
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
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.purpose.title')}
              </h2>
              <p className="text-ink-secondary mt-3 text-base leading-7">
                {t('privacy.sections.purpose.body')}
              </p>
            </section>

            <section
              id="data-collected"
              aria-labelledby="data-collected-heading"
            >
              <h2
                id="data-collected-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.data-collected.title')}
              </h2>
              <p className="text-ink-secondary mt-3 text-base leading-7">
                {t('privacy.sections.data-collected.body')}
              </p>
            </section>

            <section
              id="device-permissions"
              aria-labelledby="device-permissions-heading"
            >
              <h2
                id="device-permissions-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.device-permissions.title')}
              </h2>
              <div className="text-ink-secondary mt-3 space-y-4 text-base leading-7">
                <p>{t('privacy.sections.device-permissions.camera')}</p>
                <p>{t('privacy.sections.device-permissions.push')}</p>
              </div>
            </section>

            <section id="storage" aria-labelledby="storage-heading">
              <h2
                id="storage-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.storage.title')}
              </h2>
              <div className="text-ink-secondary mt-3 space-y-4 text-base leading-7">
                <p>{t('privacy.sections.storage.supabase')}</p>
                <p>{t('privacy.sections.storage.cloudflare')}</p>
                <p>{t('privacy.sections.storage.local')}</p>
              </div>
            </section>

            <section id="security" aria-labelledby="security-heading">
              <h2
                id="security-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.security.title')}
              </h2>
              <p className="text-ink-secondary mt-3 text-base leading-7">
                {t('privacy.sections.security.body')}
              </p>
            </section>

            <section id="user-rights" aria-labelledby="user-rights-heading">
              <h2
                id="user-rights-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.user-rights.title')}
              </h2>
              <p className="text-ink-secondary mt-3 text-base leading-7">
                {t('privacy.sections.user-rights.body')}
              </p>
            </section>

            <section id="contact" aria-labelledby="contact-heading">
              <h2
                id="contact-heading"
                className="text-ink text-xl font-bold tracking-tight"
              >
                {t('privacy.sections.contact.title')}
              </h2>
              <p className="text-ink-secondary mt-3 text-base leading-7">
                {t('privacy.sections.contact.body')}
              </p>
              <a
                href="mailto:privacy@homestock.app"
                className="border-line-strong bg-surface text-ink hover:bg-surface-subtle mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-sm font-semibold transition-colors"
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
