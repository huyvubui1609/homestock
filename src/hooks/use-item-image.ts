import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { compressImageToWebp } from '@/lib/image-compression';

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export function useItemImage() {
  const uploadItemImage = useCallback(
    async (
      householdId: string,
      itemId: string,
      file: File,
    ): Promise<string> => {
      const blob = await compressImageToWebp(file);
      const imagePath = `${householdId}/${itemId}.webp`;
      const { error } = await supabase.storage
        .from('item-images')
        .upload(imagePath, blob, {
          contentType: 'image/webp',
          cacheControl: '3600',
          upsert: true,
        });
      if (error) throw error;
      signedUrlCache.delete(imagePath);
      return imagePath;
    },
    [],
  );

  const getItemImageUrl = useCallback(
    async (imagePath: string | null): Promise<string | null> => {
      if (!imagePath) return null;
      const now = Date.now();
      const cached = signedUrlCache.get(imagePath);
      if (cached && cached.expiresAt > now) return cached.url;

      const { data, error } = await supabase.storage
        .from('item-images')
        .createSignedUrl(imagePath, 3600);
      if (error) throw error;
      if (!data?.signedUrl) return null;
      signedUrlCache.set(imagePath, {
        url: data.signedUrl,
        expiresAt: now + 55 * 60 * 1000,
      });
      return data.signedUrl;
    },
    [],
  );

  const deleteItemImage = useCallback(
    async (imagePath: string): Promise<void> => {
      const { error } = await supabase.storage
        .from('item-images')
        .remove([imagePath]);
      if (error) throw error;
      signedUrlCache.delete(imagePath);
    },
    [],
  );

  return { uploadItemImage, getItemImageUrl, deleteItemImage };
}
