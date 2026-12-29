import { currentUser, json, err } from '@/lib/auth';
import { testAccount } from '@/lib/publish';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { platform, config } = await req.json().catch(() => ({}));
  if (!platform || !config) return err('Fill the connection fields first.');
  const result = await testAccount(platform, config);
  return json(result, result.ok ? 200 : 400);
}
