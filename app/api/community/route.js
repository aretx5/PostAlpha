import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').toLowerCase();
  const cat = url.searchParams.get('cat') || '';
  const mine = url.searchParams.get('mine') === '1';
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
  const user = await currentUser(req);
  let [posts, comments, likes] = await Promise.all([all('community_posts'), all('community_comments'), all('community_likes')]);
  if (cat) posts = posts.filter(p => p.category === cat);
  if (q) posts = posts.filter(p => (p.title + ' ' + p.body).toLowerCase().includes(q));
  if (mine && user) posts = posts.filter(p => p.user_id === user.id);
  const total = posts.length;
  const pagePosts = posts.slice((page - 1) * 10, page * 10).map(p => ({
    ...p,
    commentCount: comments.filter(c => c.post_id === p.id).length,
    likeCount: likes.filter(l => l.post_id === p.id).length,
    likedByMe: user ? likes.some(l => l.post_id === p.id && l.user_id === user.id) : false,
  }));
  return json({ posts: pagePosts, total, page, pages: Math.max(1, Math.ceil(total / 10)) });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in to post in the community.', 401);
  const { title, body, category } = await req.json().catch(() => ({}));
  if (!title?.trim() || !body?.trim()) return err('Write a title and your post first.');
  const post = await insert('community_posts', {
    user_id: user.id, author_name: user.name, title: title.trim().slice(0, 160),
    body: body.trim().slice(0, 5000), category: category || 'General',
  });
  return json({ post });
}
