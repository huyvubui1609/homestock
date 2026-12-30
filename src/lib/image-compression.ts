export interface ImageCompressionOptions {
  maxDimension?: number;
  quality?: number;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export function calculateImageDimensions(
  width: number,
  height: number,
  maxDimension = 1200,
): ImageDimensions {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error('Invalid image dimensions');
  }

  const clampedMaxDimension = Math.max(1, Math.floor(maxDimension));
  const scale = Math.min(1, clampedMaxDimension / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function supportsWebpCanvas(
  canvas: HTMLCanvasElement,
): 'image/webp' | 'image/jpeg' {
  const probe = canvas.toDataURL('image/webp');
  return probe.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
}

export async function compressImageToWebp(
  file: File,
  options: ImageCompressionOptions = {},
): Promise<Blob> {
  const maxDimension = options.maxDimension ?? 1200;
  const quality = options.quality ?? 0.8;
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Unable to load image'));
      element.src = objectUrl;
    });

    const dimensions = calculateImageDimensions(
      image.naturalWidth,
      image.naturalHeight,
      maxDimension,
    );
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable');

    context.drawImage(image, 0, 0, dimensions.width, dimensions.height);
    const mimeType = supportsWebpCanvas(canvas);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Unable to compress image'));
            return;
          }
          resolve(blob);
        },
        mimeType,
        Math.min(1, Math.max(0, quality)),
      );
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
