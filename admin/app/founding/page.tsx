'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Shell } from '../../components/Shell';
import { PresaleResponse, WaitlistResponse, api } from '../../lib/api';
import { EmptyState, ProfChip, Spinner, downloadCSV, fmtDate, fmtMoney, timeAgo } from '../../lib/ui';

// Pre-launch sales from the website: Founding passes (backend PreOrder) + the free waitlist.
const VIEWS = [
  { key: '', label: 'All passes' },
  { key: 'paid', label: 'Paid · to claim' },
  { key: 'claimed', label: 'Claimed' },
  { key: 'created', label: 'Checkout opened' },
  { key: 'refunded', label: 'Refunded' },
  { key: 'waitlist', label: 'Waitlist' }
];

const STATUS_BADGE: Record<string, [string, string]> = {
  created: ['gray', 'checkout opened'],
  paid: ['gold', 'paid · not claimed'],
  claimed: ['green', 'claimed'],
  refunded: ['red', 'refunded']
};

export default function FoundingPage() {
  const [view, setView] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [presale, setPresale] = useState<PresaleResponse | null>(null);
  const [waitlist, setWaitlist] = useState<WaitlistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isWaitlist = view === 'waitlist';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // The summary + waitlist total are always needed for the stat cards.
      const [p, w] = await Promise.all([
        api.presale(isWaitlist ? {} : { status: view, search, page }),
        api.waitlist(isWaitlist ? { search, page } : {})
      ]);
      setPresale(p);
      setWaitlist(w);
    } catch (e: any) {
      setError(e?.message || 'Could not load founding data');
    } finally {
      setLoading(false);
    }
  }, [view, search, page, isWaitlist]);

  // Debounce search typing.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const s = presale?.summary;
  const sold = s ? s.paid + s.claimed : 0;
  const list = isWaitlist ? waitlist : presale;

  function exportCsv() {
    if (isWaitlist) {
      if (waitlist) downloadCSV('wovnn-waitlist.csv', waitlist.entries.map(({ email, source, createdAt }) => ({ email, source, createdAt })));
      return;
    }
    if (!presale) return;
    downloadCSV(
      'wovnn-founding-passes.csv',
      presale.orders.map((o) => ({
        name: o.name,
        phone: o.phone,
        email: o.email,
        city: o.city,
        profession: o.profession,
        status: o.status,
        amountInr: o.amountInr,
        proDays: o.proDays,
        orderId: o.orderId,
        paymentId: o.paymentId,
        createdAt: o.createdAt,
        paidAt: o.paidAt || '',
        claimedAt: o.claimedAt || '',
        claimedBy: o.claimedBy?.name || ''
      }))
    );
  }

  return (
    <Shell title="Founding 500" subtitle="Pre-launch passes and waitlist from the website">
      {s ? (
        <div className="stat-grid" style={{ marginBottom: 20 }}>
          <Stat label="Passes sold" ic="✦" value={`${sold} / ${s.seats}`} hint={`${Math.max(0, s.seats - sold)} seats left`} />
          <Stat label="Revenue" ic="₹" value={fmtMoney(s.revenueInr)} hint="paid + claimed" />
          <Stat label="Claimed in app" ic="✅" value={`${s.claimed} / ${sold}`} hint={`${s.paid} waiting for first app login`} />
          <Stat label="Abandoned checkouts" ic="🛒" value={s.created} hint={`${s.refunded} refunded`} />
          <Stat label="Waitlist" ic="✉️" value={waitlist?.total ?? 0} hint="free signups" />
        </div>
      ) : null}

      <div className="toolbar">
        <div className="seg">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              className={view === v.key ? 'on' : ''}
              onClick={() => {
                setPage(1);
                setView(v.key);
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="search-box">
          <span className="s-ic">🔍</span>
          <input
            className="input"
            placeholder={isWaitlist ? 'Search email…' : 'Search name, phone, email, city, order…'}
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <div style={{ flex: 1 }} />
        <button className="btn sm" onClick={exportCsv} disabled={!list || list.total === 0}>
          ⬇ Export CSV
        </button>
      </div>

      <div className="card">
        {loading && !list ? (
          <Spinner />
        ) : error ? (
          <EmptyState emoji="⚠️" title="Couldn't load" text={error} />
        ) : !list || list.total === 0 ? (
          <EmptyState emoji="✦" title="Nothing here yet" text={isWaitlist ? 'No waitlist signups match.' : 'No founding passes in this view.'} />
        ) : isWaitlist && waitlist ? (
          <div className="table-wrap fade-in">
            <table className="tbl">
              <thead>
                <tr><th>Email</th><th>Source</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {waitlist.entries.map((e) => (
                  <tr key={e.id}>
                    <td className="u-name">{e.email}</td>
                    <td><span className="badge gray">{e.source}</span></td>
                    <td className="u-meta">{fmtDate(e.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : presale ? (
          <div className="table-wrap fade-in">
            <table className="tbl">
              <thead>
                <tr><th>Buyer</th><th>Profession</th><th>Status</th><th>Amount</th><th>Payment</th><th>Ordered</th></tr>
              </thead>
              <tbody>
                {presale.orders.map((o) => {
                  const [color, label] = STATUS_BADGE[o.status] || ['gray', o.status];
                  return (
                    <tr key={o.id}>
                      <td>
                        <div className="u-name">{o.name || '—'}</div>
                        <div className="u-meta">{o.phone}{o.email ? ` · ${o.email}` : ''}{o.city ? ` · ${o.city}` : ''}</div>
                      </td>
                      <td>{o.profession ? <ProfChip profession={o.profession} /> : <span className="u-meta">—</span>}</td>
                      <td>
                        <span className={`badge ${color}`}>{label}</span>
                        {o.claimedBy ? <div className="u-meta" style={{ marginTop: 4 }}>by {o.claimedBy.name} · {timeAgo(o.claimedAt)}</div> : null}
                      </td>
                      <td>
                        <div className="u-name">{fmtMoney(o.amountInr)}</div>
                        <div className="u-meta">{o.proDays} days Pro</div>
                      </td>
                      <td className="u-meta" style={{ fontFamily: 'monospace', fontSize: 12 }}>
                        {o.orderId}
                        {o.paymentId ? <div>{o.paymentId}</div> : null}
                      </td>
                      <td className="u-meta">{fmtDate(o.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {list && list.pages > 1 ? (
        <div className="pager">
          <div className="pager-info">Page {page} of {list.pages}</div>
          <div className="pager-btns">
            <button className="btn sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
            <button className="btn sm" disabled={page >= list.pages} onClick={() => setPage((p) => p + 1)}>Next →</button>
          </div>
        </div>
      ) : null}
    </Shell>
  );
}

function Stat({ label, ic, value, hint }: { label: string; ic: string; value: React.ReactNode; hint: string }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <div className="stat-label">{label}</div>
        <div className="stat-icon">{ic}</div>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-delta flat">{hint}</div>
    </div>
  );
}
