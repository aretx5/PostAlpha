'use client';
import Link from 'next/link';
import { Send, ArrowRight } from 'lucide-react';
import { useMe } from './ui';
import { TOOL_COUNT } from '@/lib/tools';

export function Logo() {
  return <Link href="/" className="logo"><span className="logo-mark"><Send size={18} /></span>PostAlpha</Link>;
}
export function Header() {
  const me = useMe();
  return (
    <header className="topbar">
      <div className="wrap topbar-in">
        <Logo />
        <nav className="nav">
          <Link href="/tools">Tools</Link>
          <Link href="/app/community">Community</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/about">About</Link>
        </nav>
        <div className="top-actions">
          {me?.user ? (
            <Link href="/app" className="btn accent small">Open app <ArrowRight size={16} /></Link>
          ) : (
            <>
              <Link href="/login" className="btn ghost small">Log in</Link>
              <Link href="/signup" className="btn accent small">Start free</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Logo />
            <p style={{ marginTop: 14, maxWidth: 320 }}>One account. Every tool. And people who answer. Free tools and a community for people who publish online.</p>
          </div>
          <div>
            <h4>Tools</h4>
            <Link href="/tools">All {TOOL_COUNT} tools</Link>
            <Link href="/app/ai-studio">AI Studio</Link>
            <Link href="/app/composer">Composer</Link>
            <Link href="/app/automations">Automations</Link>
          </div>
          <div>
            <h4>Platform</h4>
            <Link href="/app/community">Community</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/about">About</Link>
            <Link href="/signup">Create account</Link>
          </div>
          <div>
            <h4>Account</h4>
            <Link href="/login">Log in</Link>
            <Link href="/app/settings">Settings</Link>
            <Link href="/app/accounts">Connected accounts</Link>
          </div>
        </div>
        <p style={{ marginTop: 36 }}>PostAlpha — free forever, powered by your own free Gemini key. Your keys are encrypted and never shared.</p>
      </div>
    </footer>
  );
}
