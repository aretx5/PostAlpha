'use client';
import { useState, useEffect, useCallback } from 'react';
import * as Icons from 'lucide-react';

export function Icon({ name, size = 20 }) {
  const C = Icons[name] || Icons.Sparkles;
  return <C size={size} strokeWidth={2} />;
}
export async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || `Request failed (${res.status})`);
  return data;
}
export function useToast() {
  const [toast, setToast] = useState('');
  const show = useCallback(msg => { setToast(msg); setTimeout(() => setToast(''), 4200); }, []);
  const node = toast ? <div className="toast">{toast}</div> : null;
  return [node, show];
}
export function ConfirmModal({ title, body, confirmLabel = 'Yes, continue', danger, onConfirm, onCancel, busy }) {
  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="modal-actions">
          <button className="btn ghost" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? '' : 'accent'}`} style={danger ? { background: 'var(--danger)', borderColor: 'var(--danger)' } : {}} onClick={onConfirm} disabled={busy}>
            {busy ? <span className="spinner" /> : null}{confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn ghost small" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="small muted">Page {page} of {pages}</span>
      <button className="btn ghost small" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}
export function timeAgo(iso) {
  if (!iso) return '';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString('en-GB');
}
export function useMe() {
  const [me, setMe] = useState(undefined);
  useEffect(() => { api('/api/auth/me').then(d => setMe(d)).catch(() => setMe({ user: null })); }, []);
  return me;
}
