'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Send, Sparkles, Users, Settings, ShieldCheck, LogOut, AlertTriangle, Menu, X } from 'lucide-react';
import { api, Icon } from '@/components/ui';
import { Logo } from '@/components/chrome';
import { SIDEBAR_TOOLS, toolByName, TOOL_COUNT } from '@/lib/tools';

// Official sidebar order, grouped with small headings for usability.
const GROUPS = [
  ['Main', SIDEBAR_TOOLS.slice(0, 9)],
  ['Create', SIDEBAR_TOOLS.slice(9, 21)],
  ['Blogging & more', SIDEBAR_TOOLS.slice(21, 33)],
  ['Grow', SIDEBAR_TOOLS.slice(33)],
];
const BOTTOM = [
  ['/app', 'Home', LayoutDashboard],
  ['/app/composer', 'Post', Send],
  ['/app/ai-studio', 'AI', Sparkles],
  ['/app/community', 'Community', Users],
];

export default function AppLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState(undefined);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    api('/api/auth/me').then(d => {
      setMe(d);
      if (!d.user && pathname !== '/app/community') router.replace('/login');
    }).catch(() => router.replace('/login'));
  }, [pathname, router]);
  useEffect(() => { setMoreOpen(false); }, [pathname]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/');
    router.refresh();
  }
  const isActive = href => {
    const path = href.split('?')[0];
    return path === '/app' ? pathname === '/app' : pathname.startsWith(path);
  };

  if (me === undefined) {
    return <div style={{ padding: 40 }}><div className="skeleton" style={{ maxWidth: 720 }} /></div>;
  }
  const navList = (
    <>
      {GROUPS.map(([label, names]) => (
        <div key={label}>
          <div className="side-label">{label}</div>
          {names.map(name => {
            const tool = toolByName(name);
            if (!tool) return null;
            return (
              <Link key={name} href={tool.href} className={`side-link ${isActive(tool.href) ? 'active' : ''}`}>
                <Icon name={tool.icon} size={19} />{name}
                {tool.isNew && <span className="badge" style={{ marginLeft: 'auto', padding: '1px 7px', fontSize: 10 }}>NEW</span>}
              </Link>
            );
          })}
        </div>
      ))}
      <div className="side-label">Account</div>
      <Link href="/tools" className="side-link"><Menu size={19} />All {TOOL_COUNT} tools</Link>
      <Link href="/app/settings" className={`side-link ${isActive('/app/settings') ? 'active' : ''}`}><Settings size={19} />Settings</Link>
      {me.user?.role === 'admin' && (
        <Link href="/app/admin" className={`side-link ${isActive('/app/admin') ? 'active' : ''}`}><ShieldCheck size={19} />Admin</Link>
      )}
    </>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div style={{ padding: '2px 12px 14px' }}><Logo /></div>
        {navList}
        <div style={{ marginTop: 'auto', paddingTop: 20 }}>
          {me.user && (
            <div style={{ padding: '0 12px 10px' }}>
              <div style={{ fontWeight: 650, fontSize: 14.5 }}>{me.user.name}</div>
              <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.user.email}</div>
              <span className="badge" style={{ marginTop: 8 }}>{me.user.role === 'admin' ? 'Admin · Free plan' : 'Free plan'}</span>
            </div>
          )}
          {me.user
            ? <button className="side-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }} onClick={logout}><LogOut size={19} />Log out</button>
            : <Link href="/login" className="side-link"><LogOut size={19} />Log in</Link>}
        </div>
      </aside>
      <main className="app-main">
        {me.user && !me.neon && (
          <div className="banner">
            <AlertTriangle size={19} />
            <div><strong>Demo storage is on.</strong> Connect Neon by setting <code>DATABASE_URL</code> in Vercel env variables for permanent accounts and data. Until then, data lives in server memory and can reset.</div>
          </div>
        )}
        {children}
      </main>
      {moreOpen && (
        <div className="modal-bg" onClick={() => setMoreOpen(false)} style={{ alignItems: 'end', padding: 0 }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '100%', width: '100%', maxHeight: '86vh', overflowY: 'auto', borderRadius: '18px 18px 0 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>All tools</h3>
              <button className="btn ghost small" onClick={() => setMoreOpen(false)}><X size={16} /> Close</button>
            </div>
            {navList}
            {me.user
              ? <button className="side-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }} onClick={logout}><LogOut size={19} />Log out</button>
              : <Link href="/login" className="side-link"><LogOut size={19} />Log in</Link>}
          </div>
        </div>
      )}
      <nav className="bottom-nav">
        {BOTTOM.map(([href, name, C]) => (
          <Link key={href} href={href} className={isActive(href) ? 'active' : ''}><C size={21} />{name}</Link>
        ))}
        <button onClick={() => setMoreOpen(true)} className={moreOpen ? 'active' : ''} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: 10.5, fontWeight: 600, color: 'var(--muted)', padding: '6px 0', borderRadius: 8, background: 'none', border: 'none' }}>
          <Menu size={21} />More
        </button>
      </nav>
    </div>
  );
}
