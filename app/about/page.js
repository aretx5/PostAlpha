import Link from 'next/link';
import { ArrowRight, KeyRound, MonitorSmartphone, Users, ShieldCheck } from 'lucide-react';
import { Header, Footer } from '@/components/chrome';

export default function About() {
  return (
    <>
      <Header />
      <main className="wrap" style={{ padding: '56px 20px 80px', maxWidth: 900 }}>
        <span className="badge">About PostAlpha</span>
        <h1 style={{ fontSize: 40, letterSpacing: '-.025em', margin: '16px 0 14px', lineHeight: 1.15 }}>A free toolbox and community for people who publish online</h1>
        <p className="muted" style={{ fontSize: 17.5 }}>Posting online takes too long. You make one post, then upload it again and again to every account. You want a blog, but writing every day is hard. You want videos, but good tools charge monthly. PostAlpha puts all of that in one free place: connect your accounts once, post everywhere together, or set an automation and let AI write and post for you every day — and when you get stuck, the community is there to help.</p>
        <div className="grid c2" style={{ marginTop: 40 }}>
          {[
            [KeyRound, 'Your own free Gemini key', 'AI tools run on a free key you get from Google AI Studio in about a minute. Google gives it free, so PostAlpha does not have to charge you for AI.'],
            [MonitorSmartphone, 'Heavy work on your device', 'Reels and carousels are made in your own browser and downloaded straight to your phone or computer. Nothing is stored on a server.'],
            [Users, 'People who answer', 'The community uses the same login as every tool. Ask about reach, blogging, Pinterest or earning — people who publish every day answer.'],
            [ShieldCheck, 'Your data stays yours', 'Passwords are hashed. Keys and tokens are encrypted with AES-256 before saving and only used to post what you set up. Delete your account any time.'],
          ].map(([C, h, p]) => (
            <div className="card" key={h}>
              <span className="tool-ico"><C size={20} /></span>
              <h3 style={{ margin: '14px 0 8px' }}>{h}</h3>
              <p className="muted small">{p}</p>
            </div>
          ))}
        </div>
        <div className="card" style={{ marginTop: 36, textAlign: 'center', padding: 40 }}>
          <h2>One account. Every tool.</h2>
          <p className="muted" style={{ margin: '10px 0 22px' }}>And people who answer. Start free, no card.</p>
          <Link href="/signup" className="btn accent">Create free account <ArrowRight size={17} /></Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
