import { useCallback, useEffect, useRef, useState } from 'react';
import { Flashlight, Loader2, ScanBarcode, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ItemRow } from '@/hooks/use-household-snapshot';
import {
  createBarcodeScanner,
  type BarcodeScanner,
} from '@/lib/barcode-scanner';
import { findExistingBarcodeItem } from '@/lib/barcode-validation';

export interface BarcodeScannerDialogProps {
  isOpen: boolean;
  householdId: string;
  items: ItemRow[];
  onClose: () => void;
  onScan: (barcode: string) => void;
  onOpenItem: (item: ItemRow) => void;
}

export function BarcodeScannerDialog({
  isOpen,
  items,
  onClose,
  onScan,
  onOpenItem,
}: BarcodeScannerDialogProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scannerRef = useRef<BarcodeScanner | null>(null);
  const frameRef = useRef<number | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [existingItem, setExistingItem] = useState<ItemRow | null>(null);
  const [restartKey, setRestartKey] = useState(0);

  const stopCamera = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    scannerRef.current?.stop();
    scannerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const handleBarcode = useCallback(
    (barcode: string) => {
      const normalized = barcode.trim();
      if (!normalized) return;
      navigator.vibrate?.(50);
      const match = findExistingBarcodeItem(items, normalized);
      if (match) {
        setExistingItem(match);
        stopCamera();
        return;
      }
      onScan(normalized);
    },
    [items, onScan, stopCamera],
  );

  useEffect(() => {
    if (!isOpen) return;
    setExistingItem(null);
    setManualBarcode('');
    setError(null);
    setIsStarting(true);

    let cancelled = false;
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera is unavailable');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities?.() as
          { torch?: boolean } | undefined;
        setTorchSupported(Boolean(capabilities?.torch));
        scannerRef.current = await createBarcodeScanner();
        setIsStarting(false);

        const scanFrame = async () => {
          if (cancelled || !videoRef.current || !scannerRef.current) return;
          try {
            const barcode = await scannerRef.current.scan(videoRef.current);
            if (barcode) {
              handleBarcode(barcode);
              return;
            }
          } catch {
            // Continue scanning; transient frame errors are not fatal.
          }
          frameRef.current = requestAnimationFrame(() => void scanFrame());
        };
        frameRef.current = requestAnimationFrame(() => void scanFrame());
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? t('barcode.errors.camera')
              : t('barcode.errors.camera'),
          );
          setIsStarting(false);
        }
      }
    };
    void start();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [handleBarcode, isOpen, restartKey, stopCamera, t]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    await track.applyConstraints({
      advanced: [{ torch: !torchEnabled } as MediaTrackConstraintSet],
    });
    setTorchEnabled((enabled) => !enabled);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-scanner-title"
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label={t('common.dismiss')}
        className="fixed inset-0 bg-neutral-950/70"
        onClick={() => {
          stopCamera();
          onClose();
        }}
      />
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-card bg-surface sm:rounded-card">
        <div className="flex min-h-14 items-center justify-between border-b border-line px-4">
          <h2 id="barcode-scanner-title" className="text-lg font-bold text-ink">
            {t('barcode.title')}
          </h2>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label={t('common.dismiss')}
            className="inline-flex size-11 items-center justify-center rounded-control text-ink-muted"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {existingItem ? (
          <div className="space-y-4 p-4">
            <div className="rounded-card border border-warning-border bg-warning-soft p-4">
              <p className="font-semibold text-ink">
                {t('barcode.existingTitle')}
              </p>
              <p className="mt-1 text-sm text-ink-secondary">
                {existingItem.name}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onOpenItem(existingItem)}
                className="min-h-11 flex-1 rounded-control bg-accent px-4 text-sm font-semibold text-on-accent"
              >
                {t('barcode.viewAndPurchase')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExistingItem(null);
                  setRestartKey((key) => key + 1);
                }}
                className="min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink"
              >
                {t('barcode.scanAgain')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-neutral-950">
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-[18%] rounded-lg border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,.35)]">
                <ScanBarcode
                  className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-white/70"
                  aria-hidden="true"
                />
              </div>
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-neutral-950/50">
                  <Loader2
                    className="size-7 animate-spin text-white"
                    aria-label={t('common.loading')}
                  />
                </div>
              )}
              {torchSupported && (
                <button
                  type="button"
                  onClick={() => void toggleTorch()}
                  aria-label={t(
                    torchEnabled ? 'barcode.torchOff' : 'barcode.torchOn',
                  )}
                  aria-pressed={torchEnabled}
                  className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-neutral-950/70 text-white"
                >
                  <Flashlight className="size-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-danger-text">
                {error}
              </p>
            )}

            <div className="rounded-card border border-line p-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-ink">
                  {t('barcode.manualLabel')}
                </span>
                <div className="flex gap-2">
                  <input
                    value={manualBarcode}
                    onChange={(event) => setManualBarcode(event.target.value)}
                    inputMode="numeric"
                    placeholder={t('barcode.manualPlaceholder')}
                    className="min-h-11 min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-3 text-base text-ink"
                  />
                  <button
                    type="button"
                    disabled={!manualBarcode.trim()}
                    onClick={() => handleBarcode(manualBarcode)}
                    className="min-h-11 rounded-control border border-line-strong px-4 text-sm font-semibold text-ink disabled:opacity-50"
                  >
                    {t('barcode.useCode')}
                  </button>
                </div>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
