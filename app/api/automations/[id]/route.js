import { all, remove, update } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

async function own(req, id) {
  const user = await currentUser(req);
  if (!user) return { error: err('Please log in first.', 401) };
  const item = (await all('automations')).find(a => a.id === id && a.user_id === user.id);
  if (!item) return { error: err('Automation not found.', 404) };
  return { user, item };
}
export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, item } = await own(req, id);
  if (error) return error;
  const { active } = await req.json().catch(() => ({}));
  const updated = await update('automations', id, { active: typeof active === 'boolean' ? active : !item.active });
  return json({ item: updated });
}
export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await own(req, id);
  if (error) return error;
  await remove('automations', id);
  return json({ ok: true });
}
