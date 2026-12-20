import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOUDFLARE_MEDIA_WORKER_URL,
  CLOUDFLARE_R2_PUBLIC_URL,
  isCloudflareR2MediaUrl,
  sanitizePathPart
} from './supabase.ts';

test('Cloudflare R2 helpers detect srtsathy media URLs and strip cache-bust queries cleanly', () => {
  assert.ok(CLOUDFLARE_MEDIA_WORKER_URL.startsWith('https://'));
  assert.ok(CLOUDFLARE_R2_PUBLIC_URL.startsWith('https://'));

  assert.equal(
    isCloudflareR2MediaUrl(`${CLOUDFLARE_R2_PUBLIC_URL}/srtsathy/gallery/photo.webp?v=1797756066`),
    true
  );
  assert.equal(
    isCloudflareR2MediaUrl(`${CLOUDFLARE_MEDIA_WORKER_URL}/file/srtsathy/correspondent/portrait.webp`),
    true
  );
  assert.equal(
    isCloudflareR2MediaUrl(`${CLOUDFLARE_R2_PUBLIC_URL}/uploads/messages/other-app/logo.jpg`),
    false
  );
  assert.equal(
    isCloudflareR2MediaUrl('data:image/webp;base64,UklGRh4AAABXRUJQVlA4WAoAAAAg'),
    false
  );
});

test('sanitizePathPart normalizes unicode filenames to safe ASCII R2 paths', () => {
  const res = sanitizePathPart('srt bannar – (2026).WebP', 'media', 'webp');
  assert.match(res.asciiFileName, /^[a-zA-Z0-9_-]+\.webp$/);
  assert.match(res.filePath, /^\d+-[a-zA-Z0-9_-]+\.webp$/);
});
