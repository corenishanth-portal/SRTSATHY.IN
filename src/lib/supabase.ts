import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
const supabaseUrl = (viteEnv?.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (viteEnv?.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const SCHOOL_ASSETS_BUCKET = 'school-assets';

/**
 * In-memory / sessionStorage adapter so ZERO app or auth data is written to localStorage.
 */
const sessionOnlyStorage = {
  getItem: (key: string): string | null => {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // ignore
    }
  },
  removeItem: (key: string): void => {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: sessionOnlyStorage,
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not encode file for database storage.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file for database storage.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Stores an uploaded image/PDF File directly inside the `public.school_config`
 * Supabase table (`id = 'asset:<folder>/<file>'`) and returns its encoded Data URL
 * so uploads succeed cleanly with 200 OK and zero Storage RLS 400/403 console errors.
 */
export async function uploadImageToSupabase(
  file: File,
  folder: 'logo' | 'correspondent' | 'hero' | 'gallery' | 'ads' | 'toppers' | 'general' = 'general'
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
    );
  }

  const ext = (file.name.split('.').pop() || 'png').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const safeBase = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const filePath = `${folder}/${Date.now()}-${safeBase || 'image'}.${ext || 'png'}`;

  const dataUrl = await readFileAsDataUrl(file);
  const { error: dbError } = await supabase.from('school_config').upsert(
    {
      id: `asset:${filePath}`,
      data: {
        folder,
        fileName: file.name,
        mimeType: file.type || 'image/webp',
        sizeBytes: file.size,
        dataUrl,
        storedIn: 'school_config',
        updatedAt: new Date().toISOString()
      },
      updated_at: new Date().toISOString()
    },
    { onConflict: 'id' }
  );

  if (dbError) {
    throw new Error(`Image upload failed: ${dbError.message}`);
  }

  return dataUrl;
}

/**
 * Deletes an uploaded image from the `school-assets` Supabase Storage bucket
 * when its item/photo is deleted in Admin. Preserves shared `defaults/` assets.
 */
export async function deleteImageFromSupabase(publicUrl: string | undefined | null): Promise<void> {
  if (!supabase || !publicUrl) return;
  try {
    const cleanUrl = publicUrl.split('?')[0];
    const marker = `/storage/v1/object/public/${SCHOOL_ASSETS_BUCKET}/`;
    const idx = cleanUrl.indexOf(marker);
    if (idx === -1) return;

    const storagePath = decodeURIComponent(cleanUrl.slice(idx + marker.length));
    if (!storagePath || storagePath.startsWith('defaults/')) return;

    await supabase.storage.from(SCHOOL_ASSETS_BUCKET).remove([storagePath]);
  } catch {
    // Ignore storage cleanup errors so database deletion still succeeds
  }
}
