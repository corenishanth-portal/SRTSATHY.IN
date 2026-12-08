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
 * Uploads an image or video File to Supabase Storage (`school-assets`) or `school_config`
 * so large campus videos (.mp4/.webm) get a streamable public CDN URL.
 */
export async function uploadMediaFileToSupabase(
  file: File,
  folder: 'campus-videos' | 'gallery' | 'general' = 'campus-videos'
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
    );
  }

  const ext = (file.name.split('.').pop() || 'mp4').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const safeBase = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const storagePath = `${folder}/${Date.now()}-${safeBase || 'media'}.${ext || 'mp4'}`;

  const { error: uploadError } = await supabase.storage
    .from(SCHOOL_ASSETS_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || undefined
    });

  if (!uploadError) {
    const { data: urlData } = supabase.storage.from(SCHOOL_ASSETS_BUCKET).getPublicUrl(storagePath);
    if (urlData?.publicUrl) {
      return urlData.publicUrl;
    }
  }

  if (file.size <= 3.5 * 1024 * 1024) {
    return uploadImageToSupabase(file, 'general');
  }

  throw new Error(
    `Video upload failed (${uploadError?.message || 'Storage policy required'}). Paste a YouTube link or upload via Storage bucket.`
  );
}

/**
 * Deletes an uploaded image/video from the `school-assets` Supabase Storage bucket
 * AND clears any matching `asset:...` record in `public.school_config`.
 */
export async function deleteImageFromSupabase(publicUrl: string | undefined | null): Promise<void> {
  if (!supabase || !publicUrl) return;
  try {
    if (publicUrl.startsWith('data:')) {
      // Never put a multi-KB data URL in the REST query string (prevents 414 URI Too Long / CORS block)
      const { data: assetRows } = await supabase
        .from('school_config')
        .select('id, data')
        .like('id', 'asset:%');
      if (Array.isArray(assetRows)) {
        const matchingIds = assetRows
          .filter((row) => (row as { data?: { dataUrl?: string } }).data?.dataUrl === publicUrl)
          .map((row) => String((row as { id: string }).id));
        if (matchingIds.length > 0) {
          await supabase.from('school_config').delete().in('id', matchingIds);
        }
      }
      return;
    }

    const cleanUrl = publicUrl.split('?')[0];
    const marker = `/storage/v1/object/public/${SCHOOL_ASSETS_BUCKET}/`;
    const idx = cleanUrl.indexOf(marker);
    if (idx === -1) return;

    const storagePath = decodeURIComponent(cleanUrl.slice(idx + marker.length));
    if (!storagePath || storagePath.startsWith('defaults/')) return;

    await Promise.all([
      supabase.storage.from(SCHOOL_ASSETS_BUCKET).remove([storagePath]),
      supabase.from('school_config').delete().eq('id', `asset:${storagePath}`)
    ]);
  } catch {
    // Ignore storage cleanup errors so database deletion still succeeds
  }
}
