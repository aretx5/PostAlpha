'use client';
import { TOOL_COUNT } from '@/lib/tools';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Header } from './chrome';
import { api } from './ui';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api(signup ? '/api/auth/signup' : '/api/auth/login', { method: 'POST', body: JSON.stringify(form) });
      router.push('/app');
      router.refresh();
    } catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <>
      <Header />
      <main className="auth-wrap">
        <form className="auth-card" onSubmit={submit}>
          <span className="badge">{signup ? 'Free forever, no card' : 'Welcome back'}</span>
          <h1 style={{ margin: '14px 0 6px' }}>{signup ? 'Create your account' : 'Log in to PostAlpha'}</h1>
          <p className="muted small" style={{ marginBottom: 24 }}>{signup ? `One account opens all ${TOOL_COUNT} tools and the community.` : 'The same login opens every tool and the community.'}</p>
          {error && <div className="form-error">{error}</div>}
          {signup && (
            <div className="field">
              <label>Your name</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Anas" autoComplete="name" required />
            </div>
          )}
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={signup ? 'At least 6 characters' : 'Your password'} autoComplete={signup ? 'new-password' : 'current-password'} required />
          </div>
          <button className="btn accent" style={{ width: '100%' }} disabled={busy}>
            {busy ? <span className="spinner" /> : null}{signup ? 'Create free account' : 'Log in'} <ArrowRight size={17} />
          </button>
          <p className="small muted" style={{ textAlign: 'center', marginTop: 18 }}>
            {signup ? <>Already have an account? <Link href="/login" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Log in</Link></>
              : <>New to PostAlpha? <Link href="/signup" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Create free account</Link></>}
          </p>
        </form>
      </main>
    </>
  );
}
