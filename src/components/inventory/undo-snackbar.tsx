import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Undo2 } from 'lucide-react';
import { useStockUndo, type StockMovement } from '@/hooks/use-stock-mutations';

interface UndoSnackbarProps {
  householdId: string | null;
  movement: StockMovement;
  secondsRemaining: number;
  onDone: () => void;
}

export function UndoSnackbar({
  householdId,
  movement,
  secondsRemaining,
  onDone,
}: UndoSnackbarProps) {
  const { t } = useTranslation();
  const undoMutation = useStockUndo(householdId);

  useEffect(() => {
    if (undoMutation.isSuccess) onDone();
  }, [onDone, undoMutation.isSuccess]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex min-h-14 -translate-x-1/2 items-center gap-3 rounded-control border border-line bg-ink px-3 py-2 text-on-accent shadow-lg"
    >
      <span className="text-sm font-medium tabular-nums" aria-hidden="true">
        {secondsRemaining}s
      </span>
      <button
        type="button"
        onClick={() => undoMutation.mutate(movement.id)}
        disabled={undoMutation.isPending}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 text-sm font-bold text-accent-soft hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <Undo2 className="size-4" aria-hidden="true" />
        {t('inventory.undo')}
      </button>
      <span className="sr-only">
        {t('inventory.undoCountdown', { seconds: secondsRemaining })}
      </span>
    </div>
  );
}
