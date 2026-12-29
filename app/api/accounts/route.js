import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';
import { encryptText } from '@/lib/crypto';
import { testAccount, accountConfig } from '@/lib/publish';

const REAL = ['telegram', 'wordpress', 'facebook', 'webhook'];
function safe(a) {
  const cfg = accountConfig(a);
  const hint = a.platform === 'telegram' ? cfg.chatId : a.platform === 'wordpress' ? cfg.siteUrl : a.platform === 'facebook' ? `Page ${cfg.pageId}` : cfg.url;
  return { id: a.id, platform: a.platform, label: a.label, status: a.status, hint, created_at: a.created_at };
}
export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const accounts = (await all('connected_accounts')).filter(a => a.user_id === user.id).map(safe);
  return json({ accounts });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { platform, label, config } = await req.json().catch(() => ({}));
  if (!REAL.includes(platform)) return err('This platform needs OAuth app approval and cannot be connected with a token yet.');
  if (!label?.trim() || !config) return err('Give this account a name and fill the connection fields.');
  const mine = (await all('connected_accounts')).filter(a => a.user_id === user.id && a.platform === platform);
  if (mine.length >= 3) return err('Free plan allows up to 3 accounts per platform. Remove one first, or upgrade to Plus.');
  const test = await testAccount(platform, config);
  if (!test.ok) return err(test.message);
  const account = await insert('connected_accounts', {
    user_id: user.id, platform, label: label.trim(), config_enc: encryptText(JSON.stringify(config)), status: 'connected',
  });
  return json({ account: safe(account), message: test.message });
}
