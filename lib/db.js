import { neon } from '@neondatabase/serverless';
import { uid, now } from './crypto';

const DB_URL = process.env.DATABASE_URL || process.env.POSTALPHA_DATABASE_URL;
export const hasNeon = !!DB_URL;
let sql = null;
let schemaReady = null;

const SEED_POSTS = [
  ['Welcome to the PostAlpha community', 'Assalam-o-Alaikum and welcome. This is the place to ask what is actually working: blogging, Facebook Pages, Pinterest, AI tools and earning online. Introduce yourself below — what do you publish, and where?', 'General'],
  ['How to add your free Gemini key', 'Every AI tool here runs on your own free Google Gemini key, so the platform stays free. Go to Google AI Studio, create an API key, then paste it in Settings > Gemini key. It is encrypted before it is saved and never shown again.', 'AI Tools'],
  ['Connect Telegram in two minutes', 'Create a bot with BotFather, add the bot as admin to your channel, then connect it in Accounts with the bot token and your channel username (like @mychannel). After that the Composer and Automations can post there for real.', 'General'],
  ['WordPress: use an Application Password', 'In WordPress go to Users > Profile > Application Passwords, create one for PostAlpha, and paste it in Accounts. Then Blog Article Writer can publish straight to your site with one click.', 'Blogging'],
  ['What is working on Facebook Pages right now?', 'Share your experience: reels or photo posts? How many posts a day? Which niche is getting reach this month? Real numbers help everyone here.', 'Facebook'],
  ['Pinterest pins that send blog traffic', 'Tall images, a clear hook written on the pin, and a description with your main keyword. Use the Pinterest Prompts tool in AI Studio to generate pin ideas for your niche.', 'Pinterest'],
];

function memStore() {
  if (!globalThis.__postalpha) {
    globalThis.__postalpha = { users: [], posts: [], comments: [], likes: [], accounts: [], queue: [], articles: [], automations: [], aiLogs: [], seeded: false };
  }
  return globalThis.__postalpha;
}

async function ensureSchema() {
  if (!hasNeon) { seedMemory(); return; }
  if (!sql) sql = neon(DB_URL);
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT DEFAULT 'user', gemini_key_enc TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS community_posts (id TEXT PRIMARY KEY, user_id TEXT, author_name TEXT, title TEXT, body TEXT, category TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS community_comments (id TEXT PRIMARY KEY, post_id TEXT, user_id TEXT, author_name TEXT, body TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS community_likes (id TEXT PRIMARY KEY, post_id TEXT, user_id TEXT, created_at TIMESTAMPTZ DEFAULT now(), UNIQUE(post_id, user_id))`;
      await sql`CREATE TABLE IF NOT EXISTS connected_accounts (id TEXT PRIMARY KEY, user_id TEXT, platform TEXT, label TEXT, config_enc TEXT, status TEXT DEFAULT 'connected', created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS queue_posts (id TEXT PRIMARY KEY, user_id TEXT, content TEXT, title TEXT, target_ids TEXT, status TEXT, scheduled_at TIMESTAMPTZ, result TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS articles (id TEXT PRIMARY KEY, user_id TEXT, title TEXT, body TEXT, status TEXT DEFAULT 'draft', created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS automations (id TEXT PRIMARY KEY, user_id TEXT, name TEXT, topic TEXT, language TEXT, target_account_id TEXT, posts_per_day INT DEFAULT 1, run_time TEXT, active BOOLEAN DEFAULT true, last_run TIMESTAMPTZ, last_result TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS gemini_keys_enc TEXT`;
      await sql`ALTER TABLE automations ADD COLUMN IF NOT EXISTS config TEXT`;
      await sql`CREATE TABLE IF NOT EXISTS ai_generations (id TEXT PRIMARY KEY, user_id TEXT, tool TEXT, created_at TIMESTAMPTZ DEFAULT now())`;
      const c = await sql`SELECT COUNT(*)::int AS n FROM community_posts`;
      if (c[0].n === 0) {
        for (const [title, body, category] of SEED_POSTS) {
          await sql`INSERT INTO community_posts (id, user_id, author_name, title, body, category) VALUES (${uid()}, 'team', 'PostAlpha Team', ${title}, ${body}, ${category})`;
        }
      }
    })();
  }
  await schemaReady;
}
function seedMemory() {
  const s = memStore();
  if (s.seeded) return;
  s.seeded = true;
  SEED_POSTS.forEach(([title, body, category], i) => {
    s.posts.push({ id: uid(), user_id: 'team', author_name: 'PostAlpha Team', title, body, category, created_at: new Date(Date.now() - (SEED_POSTS.length - i) * 3600e3).toISOString() });
  });
}
const iso = v => (v instanceof Date ? v.toISOString() : v);
function clean(rows) { return rows.map(r => { const o = {}; for (const k in r) o[k] = iso(r[k]); return o; }); }

// Generic table access: Neon when DATABASE_URL is set, in-memory otherwise.
const MEMKEY = { users: 'users', community_posts: 'posts', community_comments: 'comments', community_likes: 'likes', connected_accounts: 'accounts', queue_posts: 'queue', articles: 'articles', automations: 'automations', ai_generations: 'aiLogs' };

export async function all(table) {
  await ensureSchema();
  if (!hasNeon) return [...memStore()[MEMKEY[table]]].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  const rows = await sql.query(`SELECT * FROM ${table} ORDER BY created_at DESC LIMIT 1000`);
  return clean(rows);
}
export async function insert(table, row) {
  await ensureSchema();
  const r = { id: uid(), created_at: now(), ...row };
  if (!hasNeon) { memStore()[MEMKEY[table]].push(r); return r; }
  const cols = Object.keys(r).filter(k => r[k] !== undefined);
  const vals = cols.map(k => r[k]);
  const ph = cols.map((_, i) => `$${i + 1}`).join(',');
  const rows = await sql.query(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${ph}) RETURNING *`, vals);
  return clean(rows)[0];
}
export async function update(table, id, patch) {
  await ensureSchema();
  if (!hasNeon) {
    const arr = memStore()[MEMKEY[table]];
    const i = arr.findIndex(x => x.id === id);
    if (i >= 0) arr[i] = { ...arr[i], ...patch };
    return arr[i] || null;
  }
  const cols = Object.keys(patch);
  if (!cols.length) return null;
  const sets = cols.map((c, i) => `${c}=$${i + 1}`).join(',');
  const rows = await sql.query(`UPDATE ${table} SET ${sets} WHERE id=$${cols.length + 1} RETURNING *`, [...cols.map(c => patch[c]), id]);
  return clean(rows)[0] || null;
}
export async function remove(table, id) {
  await ensureSchema();
  if (!hasNeon) {
    const k = MEMKEY[table];
    memStore()[k] = memStore()[k].filter(x => x.id !== id);
    return true;
  }
  await sql.query(`DELETE FROM ${table} WHERE id=$1`, [id]);
  return true;
}
export async function removeWhere(table, field, value) {
  await ensureSchema();
  if (!hasNeon) {
    const k = MEMKEY[table];
    memStore()[k] = memStore()[k].filter(x => x[field] !== value);
    return true;
  }
  await sql.query(`DELETE FROM ${table} WHERE ${field}=$1`, [value]);
  return true;
}
export async function findUserByEmail(email) {
  const users = await all('users');
  return users.find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}
export async function findUserById(id) {
  const users = await all('users');
  return users.find(u => u.id === id) || null;
}
export function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role || 'user', hasGemini: !!u.gemini_key_enc, created_at: u.created_at };
}
