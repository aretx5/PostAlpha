-- PostAlpha database schema (Neon Postgres)
-- The app also creates these tables automatically on first use,
-- so running this file is optional. It is here for reference/backup.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  gemini_key_enc TEXT,
  gemini_keys_enc TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS community_posts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  author_name TEXT,
  title TEXT,
  body TEXT,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS community_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  user_id TEXT,
  author_name TEXT,
  body TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS community_likes (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(post_id, user_id)
);

CREATE TABLE IF NOT EXISTS connected_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  platform TEXT,
  label TEXT,
  config_enc TEXT,
  status TEXT DEFAULT 'connected',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS queue_posts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  content TEXT,
  title TEXT,
  target_ids TEXT,
  status TEXT,
  scheduled_at TIMESTAMPTZ,
  result TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT,
  body TEXT,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automations (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT,
  topic TEXT,
  language TEXT,
  target_account_id TEXT,
  posts_per_day INT DEFAULT 1,
  run_time TEXT,
  active BOOLEAN DEFAULT true,
  last_run TIMESTAMPTZ,
  last_result TEXT,
  config TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_generations (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  tool TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
