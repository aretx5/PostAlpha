import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { Header, Footer } from '@/components/chrome';
import { TOOL_COUNT } from '@/lib/tools';
import { PlanComparison } from '@/components/tool-cards';

export default function Pricing() {
  return (
    <>
      <Header />
      <main className="wrap" style={{ padding: '56px 20px 80px' }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 44px' }}>
          <span className="badge">Free forever</span>
          <h1 style={{ fontSize: 42, letterSpacing: '-.025em', margin: '16px 0 12px' }}>Simple pricing</h1>
          <p className="muted" style={{ fontSize: 17 }}>AI runs on your own free Gemini key, so the platform does not need to charge you for AI. Everything works on Free.</p>
        </div>
        <div className="grid c2" style={{ maxWidth: 880, margin: '0 auto', alignItems: 'stretch' }}>
          <div className="card price-card featured">
            <span className="badge">Most people</span>
            <h2 style={{ marginTop: 14 }}>Free</h2>
            <p className="price">$0 <span className="small muted" style={{ fontWeight: 500 }}>/ forever</span></p>
            <ul className="check-list">
              {[`All ${TOOL_COUNT} tools`, 'Full community access', 'Up to 3 accounts per platform + 4 blogs', 'Composer, scheduler and automations', 'AI Studio with your free Gemini key', 'Reel Maker and Carousel Maker', 'No card, no trial'].map(x => (
                <li key={x}><Check size={18} />{x}</li>
              ))}
            </ul>
            <Link href="/signup" className="btn accent" style={{ width: '100%' }}>Start free <ArrowRight size={17} /></Link>
          </div>
          <div className="card price-card">
            <span className="badge grey">Coming soon</span>
            <h2 style={{ marginTop: 14 }}>Plus</h2>
            <p className="price">Soon</p>
            <ul className="check-list">
              {['More accounts on each platform (10–20)', 'No ads', 'Priority support in the community', 'Everything in Free'].map(x => (
                <li key={x}><Check size={18} />{x}</li>
              ))}
            </ul>
            <p className="muted small">Plus is not sold yet — there is no payment button pretending otherwise. When it launches, Free stays free.</p>
            <Link href="/signup" className="btn ghost" style={{ width: '100%', marginTop: 18 }}>Join free today</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
