/**
 * Keeps Supabase Free Tier database active by running a lightweight read query
 * (default every 4 days) and triggers the 20-day expired message cleanup.
 *
 * Usage (one-off):
 *   node scripts/supabase-keep-alive.mjs --once
 * Usage (daemon):
 *   node scripts/supabase-keep-alive.mjs
 */

import fs from 'fs';

function loadEnvLocal() {
  try {
    if (!fs.existsSync('.env.local')) return {};
    return Object.fromEntries(
      fs
        .readFileSync('.env.local', 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
        .map((l) => {
          const i = l.indexOf('=');
          return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
        })
    );
  } catch {
    return {};
  }
}

const fileEnv = loadEnvLocal();
const supabaseUrl = (process.env.VITE_SUPABASE_URL || fileEnv.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || fileEnv.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.');
  process.exit(1);
}

const runOnce = process.argv.includes('--once');
const intervalDays = Math.max(1, Number(process.env.KEEP_ALIVE_DAYS) || 4);
const intervalMs = intervalDays * 24 * 60 * 60 * 1000;

async function pingSupabase() {
  const ts = new Date().toISOString();
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/school_config?select=id&limit=1`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`
      }
    });
    const body = await res.text();
    console.log(`[${ts}] Supabase ping -> HTTP ${res.status} ${body}`);

    // Run 20-day message expiry cleanup
    await fetch(`${supabaseUrl}/rest/v1/rpc/delete_expired_enquiries`, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error(`[${ts}] Supabase keep-alive error:`, err instanceof Error ? err.message : err);
  }
}

await pingSupabase();
if (!runOnce) {
  console.log(`Supabase keep-alive active. Next ping in ${intervalDays} day(s).`);
  setInterval(pingSupabase, intervalMs);
}
