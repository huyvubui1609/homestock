import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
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
}

// The backdrop button is the first button in the dialog, so it must never take initial focus.
const FIRST_CONTROL_SELECTOR =
  'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]):not([data-dialog-backdrop])';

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
}: NativeDialogProps) {
  const { t } = useTranslation();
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
        dialog.querySelector<HTMLElement>(FIRST_CONTROL_SELECTOR)?.focus();
      });

      return () => {
        window.cancelAnimationFrame(frame);
        if (dialog.open) dialog.close();
        if (previousFocus?.isConnected) previousFocus.focus();
      };
    }

    if (dialog.open) dialog.close();
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (closeOnEscape) onOpenChange(false);
  };

  // The close event is queued, so one from an earlier close can arrive after a reopen.
  const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    if (!open || event.currentTarget.open) return;
    if (!closeOnEscape) {
      if (typeof event.currentTarget.showModal === 'function') {
        event.currentTarget.showModal();
      }
      return;
    }
    onOpenChange(false);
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
      onClose={handleClose}
    >
      {closeOnBackdrop && (
        <button
          type="button"
          tabIndex={-1}
          data-dialog-backdrop=""
          aria-label={t('common.dismiss')}
          className="fixed inset-0 -z-10 cursor-default"
          onClick={() => onOpenChange(false)}
        />
      )}
      {children}
    </dialog>
  );
}
