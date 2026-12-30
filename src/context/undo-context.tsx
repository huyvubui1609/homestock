import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { UndoSnackbar } from '@/components/inventory/undo-snackbar';
import type { StockMovement } from '@/hooks/use-stock-mutations';

interface UndoContextValue {
  movement: StockMovement | null;
  secondsRemaining: number;
  showUndo: (movement: StockMovement) => void;
  clearUndo: () => void;
}

const UndoContext = createContext<UndoContextValue | null>(null);

interface UndoProviderProps {
  householdId: string | null;
  children: ReactNode;
}

export function UndoProvider({ householdId, children }: UndoProviderProps) {
  const [movement, setMovement] = useState<StockMovement | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  const clearUndo = useCallback(() => {
    setMovement(null);
    setSecondsRemaining(0);
  }, []);

  const showUndo = useCallback((nextMovement: StockMovement) => {
    setMovement(nextMovement);
    setSecondsRemaining(5);
  }, []);

  useEffect(() => {
    if (!movement) return;
    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          setMovement(null);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [movement]);

  useEffect(() => {
    const handleUndoRequest = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const nextMovement = event.detail as StockMovement;
      if (
        nextMovement &&
        (nextMovement.type === 'purchase' || nextMovement.type === 'consume')
      ) {
        showUndo(nextMovement);
      }
    };
    window.addEventListener('homestock:undo', handleUndoRequest);
    return () =>
      window.removeEventListener('homestock:undo', handleUndoRequest);
  }, [showUndo]);

  const value = useMemo(
    () => ({ movement, secondsRemaining, showUndo, clearUndo }),
    [movement, secondsRemaining, showUndo, clearUndo],
  );

  return (
    <UndoContext.Provider value={value}>
      {children}
      {movement &&
      (movement.type === 'purchase' || movement.type === 'consume') ? (
        <UndoSnackbar
          householdId={householdId}
          movement={movement}
          secondsRemaining={secondsRemaining}
          onDone={clearUndo}
        />
      ) : null}
    </UndoContext.Provider>
  );
}

export function useUndo() {
  const context = useContext(UndoContext);
  if (!context) throw new Error('useUndo must be used within UndoProvider');
  return context;
}
