import { describe, expect, it, vi } from 'vitest';
import {
  calculateImageDimensions,
  supportsWebpCanvas,
} from '@/lib/image-compression';

describe('image compression', () => {
  it('maintains aspect ratio while clamping dimensions', () => {
    expect(calculateImageDimensions(2400, 1200)).toEqual({
      width: 1200,
      height: 600,
    });
    expect(calculateImageDimensions(800, 1600, 1200)).toEqual({
      width: 600,
      height: 1200,
    });
  });

  it('does not upscale small images', () => {
    expect(calculateImageDimensions(640, 480, 1200)).toEqual({
      width: 640,
      height: 480,
    });
  });

  it('falls back to JPEG when WebP canvas export is unsupported', () => {
    const canvas = {
      toDataURL: vi.fn(() => 'data:image/png;base64,AAAA'),
    } as unknown as HTMLCanvasElement;
    expect(supportsWebpCanvas(canvas)).toBe('image/jpeg');
  });

  it('uses WebP when canvas export is supported', () => {
    const canvas = {
      toDataURL: vi.fn(() => 'data:image/webp;base64,AAAA'),
    } as unknown as HTMLCanvasElement;
    expect(supportsWebpCanvas(canvas)).toBe('image/webp');
  });
});
