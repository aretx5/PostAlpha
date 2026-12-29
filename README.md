# PostAlpha

A free toolbox + community for people who publish online — one account, 49 tools (complete official AlphaPost inside-dashboard toolset: 39 sidebar items + 34 home cards, deduped),
AI powered by each user's own free Google Gemini key.

**One account. Every tool. And people who answer.**

Built with Next.js (App Router), Neon Postgres and Lucide SVG icons.
Deploys cleanly on Vercel.

## What works

- **Auth** — real signup / login / logout, scrypt-hashed passwords, signed session cookie.
- **Community** — categories, search, posts, comments, likes, pagination (10/page), moderation for admin.
- **Complete toolbox** — Home, New post (gallery picker), Auto post, My website / Share from
  my website (real RSS/Atom fetch + share), Turn a link into posts, Trending (country + niche),
  Gemini (key page with real test call), Branding (saved brand bar), Posts, Accounts,
  Prompts Content, Faceless Studio (24 topics, Gemini scenes, canvas video), Shorts Generator,
  Threads Grow, Audio Maker, Music Scripts Maker, Video automation, Shorts Maker / Bee TikTok
  (long video to vertical clips on-device), Pin Affiliate, Pin Maker (1000x1500), Video Translator
  (SRT timestamps kept, .srt download), Insta/FB Carousel presets, Blogger (HTML export, honest
  OAuth note), News Maker, Quiz Maker (playable + embed HTML), Bilibili, Pin Blogger,
  Emulator Free (official downloads compared), Scripts Maker, Voice Maker (browser voices),
  Video Editor (trim + text + brand bar), WordPress, Traffic Gainer, Pinterest Prompts,
  Alpha Blogging (Gemini vision on the uploaded image), Keyword Research, AEO Checker, Community.
- **AI Studio** — Gemini tools incl. social posts, blog/news/picture articles, script + 5 hooks,
  carousel text, captions + hashtags, keyword research, Pinterest prompts/captions/board plan,
  trending, shorts ideas, translator, link posts, shorts generator, prompts content, Threads plan,
  audio story, music scripts, Bilibili, traffic reel, pin affiliate/blogger, Blogger article,
  faceless script. No key = clear message, never fake output.
- **Composer + Queue** — write once, post to all connected accounts, schedule, drafts,
  honest per-target results.
- **Real publishing today** (user's own tokens, encrypted AES-256-GCM at rest):
  - **Telegram** — bot token + channel, tested with `getMe`, real `sendMessage`.
  - **WordPress** — site URL + username + Application Password, tested, real post publishing.
  - **Facebook Page** — Page ID + Page access token, real Graph API feed post.
  - **Webhook** — real JSON POST (Make / Zapier / n8n / your server).
  - Free limit: 3 accounts per platform, enforced.
- **Automations (AI writes for me)** — official-style fields: category/trending/own topic,
  37 languages, picture design, post length, your link + text before link, series parts,
  picture/carousel/hashtags, multiple target accounts, first comment, posts/day, wait hours,
  from/until window. Config is stored as JSON (`automations.config`); the runner uses
  topic/language/length/link/hashtags/series/carousel format and reports the first-comment
  text honestly (platforms here do not support posting a first comment). Picture generation
  is not attached to text posts yet. `/api/cron/run` runs due automations (wait + window
  respected, UTC) and scheduled queue posts.
- **Articles** — library, view, delete, one-click publish to WordPress.
- **Reel Maker** — vertical 1080×1920 canvas video recorded in the browser
  (MP4 where supported, otherwise WebM), device voice preview.
- **Carousel Maker** — 1080×1350 PNG slides, AI or manual text.
- **AEO / SEO Checker** — fetches the real page, checks title/meta/H1/H2/schema/OG/canonical/
  viewport/alt text/word count, score + fixes, optional Gemini suggestions.
- **Gemini keys** — up to 10 keys per user, paste several at once, each tested before saving,
  stored AES-256-GCM encrypted (`users.gemini_keys_enc`), only masked last-4 shown; generation
  rotates to the next key on quota/invalid-key errors.
- **Tool fields/preview** — every tool page follows the official pattern: heading + subtext,
  stat chips, numbered step cards, form fields, preview/output panel with empty state,
  "What it does" 3 steps + FAQ. Shared: Gemini-key warning banner disabling Generate,
  4 Text designs + preview languages, named voice picker (Puck/Charon/Fenrir/Kore/Aoede/
  Leda/Zephyr via device voices), 130+ subject picker with search, 50-country Trending,
  Branding design editor (20 styles, live preview, saved designs used by Pin/Carousel).
- **Settings** — profile, Gemini keys summary, plan, delete account + data.
- **Admin** — set `ADMIN_EMAIL`; that account gets `/app/admin` (users + post moderation).

## Honest platform limits

Instagram, TikTok, YouTube, X, Pinterest, Threads, Bluesky, Dailymotion and Blogger
**cannot** be connected with a simple token. Each platform requires its own OAuth app
registration and review/approval before any third-party tool may post for users
(e.g. Meta app review for `instagram_content_publish`, TikTok Content Posting API audit,
Google OAuth verification + YouTube quota). PostAlpha shows these as
"OAuth approval needed" cards with the exact requirement — nothing is fake-connected.
Once an app is approved, add its OAuth flow next to the four token integrations in
`lib/publish.js` + `app/app/accounts/page.js`.

## Database (Neon)

1. Create a free project at [neon.tech](https://neon.tech).
2. Copy the connection string (`postgresql://…?sslmode=require`).
3. Set it as `DATABASE_URL` in Vercel (see below). **Tables are created automatically**
   on first use, and starter community posts are seeded. `schema.sql` is included for reference.
4. Without `DATABASE_URL` the app runs on an in-memory store so it still opens and can be
   tested — a banner in the app says demo storage is on. Data will not persist.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes for real data | Neon Postgres connection string |
| `AUTH_SECRET` | Yes | Long random secret for sessions + key encryption. Generate: `openssl rand -hex 32` |
| `CRON_SECRET` | Recommended | Protects `/api/cron/run`. Generate the same way. Vercel Cron sends it automatically as a Bearer token. |
| `ADMIN_EMAIL` | Optional | Your email — that account becomes admin |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash` |

Never put these values in code or chat. Vercel env settings only.

> Important: user Gemini keys and account tokens are encrypted with a key derived from
> `AUTH_SECRET`. Set a strong `AUTH_SECRET` before real users join, and do not change it
> afterwards or saved keys become unreadable (users would re-add them).

## Deploy on Vercel

1. Push this project to GitHub.
2. Vercel → Add New → Project → import the repo. Framework preset: **Next.js** (auto-detected).
   Root directory: project root. No build settings to change.
3. Add the environment variables above, then Deploy.
4. Open the live URL, create your account (use `ADMIN_EMAIL` for admin), add your free
   Gemini key in Settings, connect an account, and post.

## Cron / scheduling notes

`vercel.json` registers a daily cron hitting `/api/cron/run` (06:00 UTC).
Vercel **Hobby** plans allow limited cron frequency (once per day), so scheduled posts and
automations run at that daily pass. For minute-level scheduling, point any external cron
service (e.g. cron-job.org) at `https://your-domain/api/cron/run?secret=YOUR_CRON_SECRET`
every 5–15 minutes, or upgrade the Vercel plan. "Run now" and "Post now" are always instant.

## How a user adds their Gemini key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) → **Create API key**.
2. In PostAlpha: **Settings → Gemini API key** → paste → Save.
3. The key is encrypted before saving; only the last 4 characters are ever shown.

## Local development

```bash
npm install
cp .env.example .env.local   # fill values (optional — demo mode works without)
npm run dev
```

## Project structure

```
app/            Pages (landing, tools, pricing, about, auth, /app/*) + API routes
components/     Header/footer, UI helpers (toast, confirm modal, pager)
lib/            db.js (Neon + in-memory), crypto.js, auth.js, gemini.js, publish.js, runner.js, tools.js
schema.sql      Full database schema (auto-created too)
vercel.json     Daily cron for scheduled posts + automations
```
