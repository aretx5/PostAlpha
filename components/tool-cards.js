'use client';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Icon } from './ui';

export function ToolCard({ tool, showCat }) {
  return (
    <Link href={tool.href} className="card tool-card">
      <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span className="tool-ico"><Icon name={tool.icon} /></span>
        {tool.isNew && <span className="badge">NEW</span>}
        {showCat && <span className="badge grey">{tool.cat}</span>}
      </span>
      <h3>{tool.name}</h3>
      <p>{tool.desc}</p>
      <span className="small" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Open tool →</span>
    </Link>
  );
}

const PLANS = [
  ['Free', '$0 / forever', ['3 accounts on each platform', '4 blogs (WordPress + Blogger)', 'Every tool + community', 'AI on your free Gemini key'], true],
  ['Basic', 'Coming soon', ['10 accounts on each platform', '10 blogs', 'No ads', 'Everything in Free'], false],
  ['Pro', 'Coming soon', ['20 accounts on each platform', '20 blogs', 'No ads', 'Everything in Basic'], false],
];
export function PlanComparison() {
  return (
    <div className="grid c3" style={{ alignItems: 'stretch' }}>
      {PLANS.map(([name, price, feats, featured]) => (
        <div key={name} className={`card price-card ${featured ? 'featured' : ''}`}>
          {featured ? <span className="badge">Your plan</span> : <span className="badge grey">Plus</span>}
          <h3 style={{ marginTop: 12, fontSize: 20 }}>{name}</h3>
          <p className="price" style={{ fontSize: 26 }}>{price}</p>
          <ul className="check-list">
            {feats.map(f => <li key={f}><Check size={17} />{f}</li>)}
          </ul>
          {featured
            ? <Link href="/signup" className="btn accent" style={{ width: '100%' }}>Start free</Link>
            : <p className="muted small">Not sold yet — no fake payment button. Free stays free.</p>}
        </div>
      ))}
    </div>
  );
}
