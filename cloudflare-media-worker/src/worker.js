const ALLOWED_FOLDERS = new Set([
  'logo',
  'correspondent',
  'hero',
  'gallery',
  'ads',
  'toppers',
  'alumni',
  'campus-videos',
  'general'
]);

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB ceiling for campus videos

function resolveCorsOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return '*';
  const configured = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (configured.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return origin;
  }
  return configured[0] || 'https://www.srtsathy.in';
}

function corsHeaders(request, env) {
  return {
    'Access-Control-Allow-Origin': resolveCorsOrigin(request, env),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Name, X-Folder',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function jsonResponse(payload, status, request, env) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request, env)
    }
  });
}

function sanitizeFolder(rawFolder) {
  const clean = String(rawFolder || 'general')
    .replace(/^srtsathy\/+/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .toLowerCase();
  return ALLOWED_FOLDERS.has(clean) ? clean : 'general';
}

function sanitizeFileName(rawName) {
  const stripped = String(rawName || 'file.webp').split('/').pop() || 'file.webp';
  const parts = stripped.split('.');
  const ext = parts.length > 1 ? parts.pop().replace(/[^a-zA-Z0-9]/g, '').toLowerCase() : 'webp';
  const base = parts
    .join('.')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 48);
  return `${base || 'media'}.${ext || 'webp'}`;
}

function extractSafeKeyFromUrlOrKey(rawInput, publicBaseUrl) {
  const val = String(rawInput || '').trim().split('?')[0];
  if (!val) return '';
  const normalizedBase = (publicBaseUrl || '').replace(/\/+$/, '');
  let key = val;
  if (normalizedBase && val.startsWith(`${normalizedBase}/`)) {
    key = val.slice(normalizedBase.length + 1);
  } else if (val.includes('/file/srtsathy/')) {
    key = val.slice(val.indexOf('/file/') + 6);
  }
  try {
    key = decodeURIComponent(key);
  } catch {
    // keep raw if malformed
  }
  if (!key.startsWith('srtsathy/') || key.includes('..')) {
    return '';
  }
  return key;
}

async function verifySupabaseAdmin(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { ok: false, status: 401, error: 'Missing Supabase access token.' };
  }

  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: env.SUPABASE_ANON_KEY
      }
    });
    if (!res.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired Supabase session.' };
    }
    const user = await res.json();
    if (!user || !user.id) {
      return { ok: false, status: 401, error: 'Authenticated Supabase user required.' };
    }
    return { ok: true, userId: user.id, email: user.email || '' };
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'auth_check_error',
        error: err instanceof Error ? err.message : String(err)
      })
    );
    return { ok: false, status: 502, error: 'Failed to verify authentication with Supabase.' };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (request.method === 'GET' && (pathname === '/' || pathname === '/health')) {
      return jsonResponse(
        {
          ok: true,
          service: 'srt-school-media',
          bucket: 'srt-portal-r2',
          publicBaseUrl: env.R2_PUBLIC_URL
        },
        200,
        request,
        env
      );
    }

    if (request.method === 'GET' && pathname.startsWith('/file/')) {
      const key = decodeURIComponent(pathname.slice('/file/'.length));
      if (!key.startsWith('srtsathy/') || key.includes('..')) {
        return jsonResponse({ error: 'Invalid media key.' }, 400, request, env);
      }
      const object = await env.MEDIA_BUCKET.get(key);
      if (!object) {
        return jsonResponse({ error: 'Media object not found.' }, 404, request, env);
      }
      const headers = new Headers(corsHeaders(request, env));
      object.writeHttpMetadata(headers);
      headers.set('ETag', object.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(object.body, { status: 200, headers });
    }

    if ((request.method === 'POST' || request.method === 'PUT') && pathname === '/upload') {
      const auth = await verifySupabaseAdmin(request, env);
      if (!auth.ok) {
        return jsonResponse({ error: auth.error }, auth.status, request, env);
      }

      const contentLengthHeader = request.headers.get('Content-Length');
      const contentLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : 0;
      if (contentLength > MAX_UPLOAD_BYTES) {
        return jsonResponse({ error: 'File exceeds 100 MB limit.' }, 413, request, env);
      }

      const folder = sanitizeFolder(
        url.searchParams.get('folder') || request.headers.get('X-Folder') || 'general'
      );
      const rawName =
        url.searchParams.get('fileName') || request.headers.get('X-File-Name') || 'media.webp';
      const safeName = sanitizeFileName(rawName);
      const contentType = request.headers.get('Content-Type') || 'application/octet-stream';

      if (!request.body) {
        return jsonResponse({ error: 'Missing file payload.' }, 400, request, env);
      }

      const uniqueId = crypto.randomUUID().slice(0, 8);
      const objectKey = `srtsathy/${folder}/${Date.now()}-${uniqueId}-${safeName}`;

      try {
        let putBody;
        if (Number.isFinite(contentLength) && contentLength > 15 * 1024 * 1024) {
          const fixed = new FixedLengthStream(contentLength);
          putBody = request.body.pipeThrough(fixed);
        } else {
          putBody = await request.arrayBuffer();
        }

        await env.MEDIA_BUCKET.put(objectKey, putBody, {
          httpMetadata: {
            contentType,
            cacheControl: 'public, max-age=31536000, immutable'
          },
          customMetadata: {
            uploadedBy: auth.email || auth.userId,
            folder
          }
        });

        const publicBase = (env.R2_PUBLIC_URL || '').replace(/\/+$/, '');
        const publicUrl = `${publicBase}/${objectKey}`;

        console.log(
          JSON.stringify({
            event: 'media_upload_success',
            key: objectKey,
            contentType,
            sizeBytes: contentLength || null,
            user: auth.email
          })
        );

        return jsonResponse(
          {
            ok: true,
            key: objectKey,
            publicUrl,
            workerUrl: `${url.origin}/file/${objectKey}`
          },
          200,
          request,
          env
        );
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'media_upload_failed',
            key: objectKey,
            error: err instanceof Error ? err.message : String(err)
          })
        );
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'R2 upload failed.' },
          500,
          request,
          env
        );
      }
    }

    if (request.method === 'POST' && pathname === '/delete') {
      const auth = await verifySupabaseAdmin(request, env);
      if (!auth.ok) {
        return jsonResponse({ error: auth.error }, auth.status, request, env);
      }

      let body = {};
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body.' }, 400, request, env);
      }

      const key = extractSafeKeyFromUrlOrKey(body.url || body.key, env.R2_PUBLIC_URL);
      if (!key) {
        return jsonResponse({ error: 'Invalid or non-SRT R2 key.' }, 400, request, env);
      }

      try {
        await env.MEDIA_BUCKET.delete(key);
        console.log(JSON.stringify({ event: 'media_delete_success', key, user: auth.email }));
        return jsonResponse({ ok: true, deletedKey: key }, 200, request, env);
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'media_delete_failed',
            key,
            error: err instanceof Error ? err.message : String(err)
          })
        );
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'R2 delete failed.' },
          500,
          request,
          env
        );
      }
    }

    return jsonResponse({ error: 'Not found.' }, 404, request, env);
  }
};
