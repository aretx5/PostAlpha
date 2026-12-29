'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { Header, Footer } from '@/components/chrome';
import { Icon } from '@/components/ui';
import { TOOLS, CATEGORIES } from '@/lib/tools';

export default function ToolsPage() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const list = TOOLS.filter(t => (cat === 'All' || t.cat === cat) && (t.name + t.desc).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Header />
      <main className="wrap" style={{ padding: '52px 20px 72px' }}>
        <span className="badge">28 free tools, one account</span>
        <h1 style={{ fontSize: 40, letterSpacing: '-.025em', margin: '16px 0 10px' }}>Every tool, in one place</h1>
        <p className="muted" style={{ maxWidth: 620, fontSize: 17 }}>Search the toolbox or filter by category. Every tool opens and works with your free account and your own free Gemini key.</p>
        <div style={{ position: 'relative', maxWidth: 520, margin: '28px 0 18px' }}>
          <Search size={18} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--muted)' }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search tools… e.g. article, reel, keyword" style={{ paddingLeft: 42 }} />
        </div>
        <div className="tabs">
          {['All', ...CATEGORIES].map(c => (
            <button key={c} className={`tab ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="card empty"><Search size={36} /><p>No tool matches “{q}”. Try another word.</p></div>
        ) : (
          <div className="grid c4">
            {list.map(tool => (
              <Link key={tool.name} href={tool.href} className="card tool-card">
                <span className="tool-ico"><Icon name={tool.icon} /></span>
                <span className="badge grey" style={{ alignSelf: 'flex-start' }}>{tool.cat}</span>
                <h3>{tool.name}</h3>
                <p>{tool.desc}</p>
                <span className="small" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Open tool →</span>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
