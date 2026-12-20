import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
const supabaseUrl = (viteEnv?.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (viteEnv?.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const SCHOOL_ASSETS_BUCKET = 'school-assets';

export const CLOUDFLARE_MEDIA_WORKER_URL = (
  viteEnv?.VITE_CLOUDFLARE_MEDIA_WORKER_URL || 'https://srt-school-media.corenishanth.workers.dev'
)
  .trim()
  .replace(/\/+$/, '');

export const CLOUDFLARE_R2_PUBLIC_URL = (
  viteEnv?.VITE_CLOUDFLARE_R2_PUBLIC_URL || 'https://pub-e3123fee2bb44c4f970bfc92c8080534.r2.dev'
)
  .trim()
  .replace(/\/+$/, '');

export type MediaUploadFolder =
  | 'logo'
  | 'correspondent'
  | 'hero'
  | 'gallery'
  | 'ads'
  | 'toppers'
  | 'alumni'
  | 'campus-videos'
  | 'general';

const DB_ASSET_FALLBACK_MAX_BYTES = 3.5 * 1024 * 1024;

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

export function sanitizePathPart(rawName: string, fallbackBase: string, fallbackExt: string): {
  filePath: string;
  asciiFileName: string;
} {
  const ext = (rawName.split('.').pop() || fallbackExt)
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
  const safeBase = rawName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const safeExt = ext || fallbackExt;
  const baseName = safeBase || fallbackBase;
  return {
    filePath: `${Date.now()}-${baseName}.${safeExt}`,
    asciiFileName: `${baseName}.${safeExt}`
  };
}

export function isCloudflareR2MediaUrl(rawUrl: string): boolean {
  const cleanUrl = rawUrl.split('?')[0].trim();
  if (!cleanUrl) return false;
  return (
    cleanUrl.startsWith(`${CLOUDFLARE_R2_PUBLIC_URL}/srtsathy/`) ||
    cleanUrl.startsWith(`${CLOUDFLARE_MEDIA_WORKER_URL}/file/srtsathy/`) ||
    /^https:\/\/pub-[a-z0-9]+\.r2\.dev\/srtsathy\//i.test(cleanUrl)
  );
}

async function getValidSupabaseAccessToken(forceRefresh = false): Promise<string | null> {
  if (!supabase) return null;
  if (forceRefresh) {
    const { data } = await supabase.auth.refreshSession();
    return data.session?.access_token ?? null;
  }
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) {
    return data.session.access_token;
  }
  const refreshed = await supabase.auth.refreshSession();
  return refreshed.data.session?.access_token ?? null;
}

async function uploadFileToCloudflareR2(
  file: File,
  folder: MediaUploadFolder,
  fallbackExt: string
): Promise<string> {
  if (!CLOUDFLARE_MEDIA_WORKER_URL) {
    throw new Error('Cloudflare Media Worker URL is not configured.');
  }

  let token = await getValidSupabaseAccessToken(false);
  if (!token) {
    throw new Error('Signed-in Admin session is required to upload media to Cloudflare R2.');
  }

  const { asciiFileName } = sanitizePathPart(file.name || `media.${fallbackExt}`, 'media', fallbackExt);
  const endpoint = `${CLOUDFLARE_MEDIA_WORKER_URL}/upload?folder=${encodeURIComponent(folder)}&fileName=${encodeURIComponent(asciiFileName)}`;

  const sendUpload = async (bearerToken: string): Promise<Response> =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        'Content-Type': file.type || 'application/octet-stream',
        'X-Folder': folder,
        'X-File-Name': asciiFileName
      },
      body: file
    });

  let response = await sendUpload(token);
  if (response.status === 401) {
    const refreshedToken = await getValidSupabaseAccessToken(true);
    if (refreshedToken) {
      token = refreshedToken;
      response = await sendUpload(token);
    }
  }

  const payload = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    publicUrl?: string;
    error?: string;
  };
  if (!response.ok || !payload.publicUrl) {
    throw new Error(payload.error || `Cloudflare R2 upload failed (${response.status}).`);
  }

  return payload.publicUrl;
}

async function saveFileToSchoolConfigFallback(
  file: File,
  folder: string,
  fallbackExt: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { filePath } = sanitizePathPart(file.name || `media.${fallbackExt}`, 'image', fallbackExt);
  const fullPath = `${folder}/${filePath}`;
  const dataUrl = await readFileAsDataUrl(file);
  const { error: dbError } = await supabase.from('school_config').upsert(
    {
      id: `asset:${fullPath}`,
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
 * Uploads an optimized image/PDF File directly to Cloudflare R2 via the authenticated
 * `srt-school-media` Worker and returns its public R2 CDN URL. Falls back cleanly to
 * `public.school_config` (`<= 3.5 MB`) only if the Worker is unreachable so uploads never lose data.
 */
export async function uploadImageToSupabase(
  file: File,
  folder: 'logo' | 'correspondent' | 'hero' | 'gallery' | 'ads' | 'toppers' | 'alumni' | 'general' = 'general'
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.'
    );
  }

  try {
    return await uploadFileToCloudflareR2(file, folder, 'webp');
  } catch (r2Error) {
    if (file.size <= DB_ASSET_FALLBACK_MAX_BYTES) {
      console.warn('Cloudflare R2 upload unavailable; saving to school_config fallback:', r2Error);
      return saveFileToSchoolConfigFallback(file, folder, 'png');
    }
    throw r2Error instanceof Error ? r2Error : new Error('Image upload to Cloudflare R2 failed.');
  }
}

/**
 * Uploads an image or video File to Cloudflare R2 (streamable public CDN URL up to 100 MB),
 * falling back to Supabase Storage (`school-assets`) or `school_config` if needed.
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

  try {
    return await uploadFileToCloudflareR2(file, folder, 'mp4');
  } catch (r2Error) {
    const { filePath } = sanitizePathPart(file.name || 'media.mp4', 'media', 'mp4');
    const storagePath = `${folder}/${filePath}`;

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

    if (file.size <= DB_ASSET_FALLBACK_MAX_BYTES) {
      console.warn('Cloudflare R2 video upload unavailable; using school_config fallback:', r2Error);
      return saveFileToSchoolConfigFallback(file, 'general', 'mp4');
    }

    const r2Msg = r2Error instanceof Error ? r2Error.message : String(r2Error);
    throw new Error(
      `Video upload failed (${r2Msg || uploadError?.message || 'Storage policy required'}). Paste a YouTube link or retry upload.`
    );
  }
}

/**
 * Deletes an uploaded image/video from Cloudflare R2 (`srtsathy/...`), the legacy
 * `school-assets` Supabase Storage bucket, and any matching `asset:...` record in `public.school_config`.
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
    if (isCloudflareR2MediaUrl(cleanUrl)) {
      let token = await getValidSupabaseAccessToken(false);
      if (!token) return;

      const sendDelete = async (bearerToken: string): Promise<Response> =>
        fetch(`${CLOUDFLARE_MEDIA_WORKER_URL}/delete`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${bearerToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ url: cleanUrl })
        });

      const res = await sendDelete(token);
      if (res.status === 401) {
        const refreshed = await getValidSupabaseAccessToken(true);
        if (refreshed) {
          await sendDelete(refreshed);
        }
      }
      return;
    }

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
