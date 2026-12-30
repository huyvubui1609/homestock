export const BARCODE_FORMATS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'qr_code',
] as const;

export type BarcodeFormat = (typeof BARCODE_FORMATS)[number];

export function isBarcodeFormat(value: string): value is BarcodeFormat {
  return (BARCODE_FORMATS as readonly string[]).includes(value);
}

export function isBarcodeDetectorSupported(): boolean {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window;
}

interface NativeBarcodeDetector {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options: { formats: readonly BarcodeFormat[] }): NativeBarcodeDetector;
}

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

export interface BarcodeScanner {
  scan(video: HTMLVideoElement): Promise<string | null>;
  stop(): void;
}

export async function createBarcodeScanner(): Promise<BarcodeScanner> {
  if (isBarcodeDetectorSupported()) {
    const NativeDetector = window.BarcodeDetector;
    if (!NativeDetector) throw new Error('Barcode detector is unavailable');
    const detector = new NativeDetector({ formats: BARCODE_FORMATS });
    return {
      scan: async (video) => {
        if (video.readyState < 2) return null;
        const results = await detector.detect(video);
        return results[0]?.rawValue?.trim() || null;
      },
      stop: () => undefined,
    };
  }

  const module = (await import('barcode-detector/pure')) as unknown as {
    BarcodeDetector?: BarcodeDetectorConstructor;
    BarcodeDetectorPolyfill?: BarcodeDetectorConstructor;
    default?: BarcodeDetectorConstructor;
  };
  const Polyfill =
    module.BarcodeDetector ??
    module.BarcodeDetectorPolyfill ??
    module.default;
  if (!Polyfill) throw new Error('Barcode polyfill is unavailable');
  const detector = new Polyfill({ formats: BARCODE_FORMATS });
  return {
    scan: async (video) => {
      if (video.readyState < 2) return null;
      const results = await detector.detect(video);
      return results[0]?.rawValue?.trim() || null;
    },
    stop: () => undefined,
  };
}
