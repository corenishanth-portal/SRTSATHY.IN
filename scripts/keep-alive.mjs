/**
 * Local / VPS keep-alive script that pings the deployed Vercel /api/health endpoint
 * on a fixed interval (default: 5 minutes).
 *
 * Usage:
 *   APP_URL=https://your-app.vercel.app node scripts/keep-alive.mjs
 *   APP_URL=https://your-app.vercel.app INTERVAL_MINUTES=7 node scripts/keep-alive.mjs
 */

const rawUrl = process.env.APP_URL || process.argv[2] || '';
if (!rawUrl) {
  console.error('Missing APP_URL. Example: APP_URL=https://your-app.vercel.app node scripts/keep-alive.mjs');
  process.exit(1);
}

const baseUrl = rawUrl.replace(/\/+$/, '');
const healthUrl = `${baseUrl}/api/health`;
const intervalMinutes = Math.max(1, Number(process.env.INTERVAL_MINUTES) || 5);
const intervalMs = intervalMinutes * 60 * 1000;

async function ping() {
  const startedAt = new Date().toISOString();
  try {
    const res = await fetch(healthUrl, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache' },
    });
    const body = await res.text();
    console.log(`[${startedAt}] GET ${healthUrl} -> ${res.status} ${body}`);
  } catch (err) {
    console.error(`[${startedAt}] Ping failed:`, err instanceof Error ? err.message : err);
  }
}

console.log(`Starting keep-alive trigger for ${healthUrl} every ${intervalMinutes} minute(s)...`);
ping();
setInterval(ping, intervalMs);
