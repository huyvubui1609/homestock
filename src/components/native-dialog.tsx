import {
  useEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { cn } from '@/lib/utils';

interface NativeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  role?: 'dialog' | 'alertdialog';
  ariaLabelledby?: string;
  ariaLabel?: string;
  className?: string;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  initialFocusSelector?: string;
}

export function NativeDialog({
  open,
  onOpenChange,
  children,
  role = 'dialog',
  ariaLabelledby,
  ariaLabel,
  className,
  closeOnEscape = true,
  closeOnBackdrop = true,
  initialFocusSelector,
}: NativeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      const previousFocus =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }

      const frame = window.requestAnimationFrame(() => {
        const target = initialFocusSelector
          ? dialog.querySelector<HTMLElement>(initialFocusSelector)
          : dialog.querySelector<HTMLElement>(
              '[data-autofocus], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])',
            );
        target?.focus();
      });

      return () => {
        window.cancelAnimationFrame(frame);
        if (dialog.open) dialog.close();
        if (previousFocus?.isConnected) previousFocus.focus();
      };
    }

    if (dialog.open) dialog.close();
  }, [open, initialFocusSelector]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (closeOnEscape) onOpenChange(false);
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onOpenChange(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={ariaLabelledby}
      aria-label={ariaLabel}
      className={cn(
        'native-dialog m-0 h-[100dvh] max-h-none w-full max-w-none border-0 bg-transparent p-0 text-inherit',
        className,
      )}
      onCancel={handleCancel}
      onClose={() => onOpenChange(false)}
      // Native dialog cancellation provides the keyboard equivalent; the pointer
      // handler closes only when the backdrop itself receives the click.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
      onClick={handleBackdropClick}
    >
      {children}
    </dialog>
  );
}
