import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn(
        'flex flex-1 flex-col items-center justify-center px-4 py-12 text-center',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="bg-surface-subtle text-ink-secondary mb-4 flex size-14 items-center justify-center rounded-full"
      >
        <Icon className="size-7" strokeWidth={1.75} />
      </div>
      <h2 className="text-ink text-xl font-semibold break-words">{title}</h2>
      <p className="text-ink-secondary mt-2 max-w-md text-base leading-relaxed">
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="rounded-control bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active mt-6 inline-flex min-h-11 min-w-11 items-center justify-center px-5 text-base font-medium transition-colors duration-150 ease-out"
      >
        {actionLabel}
      </button>
    </section>
  );
}
