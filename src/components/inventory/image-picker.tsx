import { useEffect, useRef, useState } from 'react';
import { Camera, GalleryHorizontal, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useItemImage } from '@/hooks/use-item-image';

export interface ImagePickerProps {
  householdId: string;
  itemId: string;
  imagePath: string | null;
  onChange: (imagePath: string | null) => void;
  disabled?: boolean;
}

export function ImagePicker({
  householdId,
  itemId,
  imagePath,
  onChange,
  disabled = false,
}: ImagePickerProps) {
  const { t } = useTranslation();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const { uploadItemImage, getItemImageUrl, deleteItemImage } = useItemImage();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!imagePath) {
      setPreviewUrl(null);
      return;
    }
    void getItemImageUrl(imagePath)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError(t('inventory.image.loadError'));
      });
    return () => {
      cancelled = true;
    };
  }, [getItemImageUrl, imagePath, t]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const nextPath = await uploadItemImage(householdId, itemId, file);
      onChange(nextPath);
      const signedUrl = await getItemImageUrl(nextPath);
      setPreviewUrl(signedUrl);
    } catch {
      setError(t('inventory.image.uploadError'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!imagePath) return;
    setIsUploading(true);
    setError(null);
    try {
      await deleteItemImage(imagePath);
      onChange(null);
      setPreviewUrl(null);
    } catch {
      setError(t('inventory.image.removeError'));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="sm:col-span-2">
      <span className="text-ink mb-1 block text-sm font-medium">
        {t('inventory.image.label')}
      </span>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      {previewUrl ? (
        <div className="border-line relative w-fit rounded-card border p-2">
          <img
            src={previewUrl}
            alt={t('inventory.image.preview')}
            className="size-24 rounded-control object-cover"
          />
          <button
            type="button"
            onClick={() => void handleRemove()}
            disabled={isUploading || disabled}
            aria-label={t('inventory.image.remove')}
            className="bg-surface text-danger-text absolute -right-2 -top-2 inline-flex size-11 items-center justify-center rounded-full border border-line shadow-sm"
          >
            <Trash2 className="size-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={isUploading || disabled}
            className="border-line-strong text-ink inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-sm font-semibold"
          >
            {isUploading ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="size-5" aria-hidden="true" />
            )}
            {t('inventory.image.camera')}
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={isUploading || disabled}
            className="border-line-strong text-ink inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-sm font-semibold"
          >
            <GalleryHorizontal className="size-5" aria-hidden="true" />
            {t('inventory.image.gallery')}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger-text mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
