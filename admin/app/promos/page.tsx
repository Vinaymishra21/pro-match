'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Shell } from '../../components/Shell';
import { api, Promo, PromoRedemption } from '../../lib/api';
import { EmptyState, Spinner } from '../../lib/ui';

const BLANK = { code: '', kind: 'percent' as 'percent' | 'flat', value: '', appliesTo: 'pro' as 'pro' | 'credits' | 'all', expiresAt: '', maxRedemptions: '' };

function discountLabel(p: Promo) {
  return p.kind === 'percent' ? `${p.value}% off` : `₹${p.value} off`;
}

export default function PromosPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [redemptions, setRedemptions] = useState<PromoRedemption[]>([]);
  const [redLoading, setRedLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPromos((await api.promos()).promos || []);
    } catch {
      setPromos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    if (!form.code.trim() || !form.value) {
      alert('Code and value are required');
      return;
    }
    setBusy('create');
    try {
      await api.createPromo({
        code: form.code.trim(),
        kind: form.kind,
        value: Number(form.value),
        appliesTo: form.appliesTo,
        expiresAt: form.expiresAt || null,
        maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : null
      });
      setForm(BLANK);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Failed to create');
    } finally {
      setBusy('');
    }
  }

  async function toggle(id: string) {
    setBusy(id);
    try {
      await api.togglePromo(id);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Failed');
    } finally {
      setBusy('');
    }
  }

  async function viewUsers(id: string) {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    setRedLoading(true);
    setRedemptions([]);
    try {
      setRedemptions((await api.promoRedemptions(id)).redemptions || []);
    } catch {
      setRedemptions([]);
    } finally {
      setRedLoading(false);
    }
  }

  return (
    <Shell title="Promos" subtitle="Create discount codes for Pro & credits — customers enter them at checkout">
      <div className="card fade-in" style={{ marginBottom: 20, padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
          <label>Code<br /><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="LAUNCH20" /></label>
          <label>Type<br />
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as any })}>
              <option value="percent">% off</option>
              <option value="flat">₹ off</option>
            </select>
          </label>
          <label>Value<br /><input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder={form.kind === 'percent' ? '20' : '50'} style={{ width: 90 }} /></label>
          <label>Applies to<br />
            <select value={form.appliesTo} onChange={(e) => setForm({ ...form, appliesTo: e.target.value as any })}>
              <option value="pro">Pro</option>
              <option value="credits">Credits</option>
              <option value="all">All</option>
            </select>
          </label>
          <label>Expires (optional)<br /><input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></label>
          <label>Max uses (optional)<br /><input type="number" value={form.maxRedemptions} onChange={(e) => setForm({ ...form, maxRedemptions: e.target.value })} placeholder="∞" style={{ width: 90 }} /></label>
          <button className="btn primary" disabled={busy === 'create'} onClick={create}>{busy === 'create' ? '…' : 'Create code'}</button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : promos.length === 0 ? (
        <EmptyState emoji="🏷️" title="No promo codes yet" text="Create one above to run a discount." />
      ) : (
        <div className="table-wrap fade-in">
          <table className="tbl">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Applies to</th>
                <th>Used</th>
                <th>Expires</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <React.Fragment key={p.id}>
                  <tr>
                    <td><strong>{p.code}</strong></td>
                    <td>{discountLabel(p)}</td>
                    <td>{p.appliesTo}</td>
                    <td>
                      {p.redeemedCount}
                      {p.maxRedemptions ? ` / ${p.maxRedemptions}` : ''}
                      {p.redeemedCount > 0 ? (
                        <button
                          className="btn"
                          style={{ marginLeft: 8, padding: '3px 9px', fontSize: 12 }}
                          onClick={() => viewUsers(p.id)}
                        >
                          {expanded === p.id ? 'Hide' : 'Who used it'}
                        </button>
                      ) : null}
                    </td>
                    <td>{p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : '—'}</td>
                    <td>{p.active ? '🟢 Active' : '⚪ Off'}</td>
                    <td>
                      <button className="btn" disabled={busy === p.id} onClick={() => toggle(p.id)}>
                        {busy === p.id ? '…' : p.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                  {expanded === p.id ? (
                    <tr>
                      <td colSpan={7} style={{ background: 'var(--surface)' }}>
                        {redLoading ? (
                          <Spinner />
                        ) : redemptions.length === 0 ? (
                          <div style={{ padding: 10, color: 'var(--text-mute)' }}>No redemptions recorded yet.</div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '10px 4px' }}>
                            {redemptions.map((r) => (
                              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                {r.user?.photo ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={r.user.photo} alt="" style={{ width: 38, height: 38, borderRadius: 19, objectFit: 'cover' }} />
                                ) : (
                                  <div style={{ width: 38, height: 38, borderRadius: 19, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                                    {(r.user?.name || '?').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontWeight: 700 }}>
                                    {r.user?.name || 'Unknown'} {r.user?.verified ? '✓' : ''} {r.user?.tier === 'pro' ? '👑' : ''}
                                  </div>
                                  <div style={{ fontSize: 12.5, color: 'var(--text-mute)' }}>
                                    {r.user?.jobTitle || r.user?.profession || '—'}{r.user?.email ? ` · ${r.user.email}` : ''}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right', fontSize: 12.5, color: 'var(--text-mute)' }}>
                                  <div>₹{r.amountInr} paid{r.discountInr ? ` · ₹${r.discountInr} off` : ''}</div>
                                  <div>{new Date(r.at).toLocaleString()}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  );
}
