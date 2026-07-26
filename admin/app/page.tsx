'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Shell } from '../components/Shell';
import { AnalyticsResponse, StatsResponse, api } from '../lib/api';
import { Donut, EmptyState, LineChart, Spinner, SplitBar, fmtMoney, profMeta } from '../lib/ui';

const REFRESH_MS = 60000;
const RANGES = [7, 14, 30, 90];

// Trend series — order validated for CVD safety against the white card surface.
const TREND = { signups: '#e76f51', matches: '#3b82f6', messages: '#ec4899' };

// Fixed segment order + colors (validated ordering); gray is the neutral fallback.
const GENDER_ORDER = ['Man', 'Woman', 'Non-binary', 'Transgender', 'Genderfluid'];
const GENDER_COLORS: Record<string, string> = {
  Man: '#3b82f6',
  Woman: '#ec4899',
  'Non-binary': '#7c3aed',
  Transgender: '#14b8a6',
  Genderfluid: '#d97706'
};

function sum(points: { count: number }[]) {
  return points.reduce((s, p) => s + p.count, 0);
}

function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export default function OverviewPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [days, setDays] = useState(14);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [refetching, setRefetching] = useState(false);
  const hasData = useRef(false);

  const load = useCallback(async () => {
    if (hasData.current) setRefetching(true);
    try {
      const [s, a] = await Promise.all([api.stats(), api.analytics(days)]);
      setStats(s);
      setAnalytics(a);
      setError('');
      setUpdatedAt(new Date().toLocaleTimeString());
      hasData.current = true;
    } catch (e: any) {
      if (!hasData.current) setError(e.message);
    } finally {
      setRefetching(false);
    }
  }, [days]);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  if (error) return <Shell title="Overview"><EmptyState emoji="📡" title="Couldn't load" text={error} /></Shell>;
  if (!stats || !analytics) return <Shell title="Overview"><Spinner /></Shell>;

  const s = stats.stats;
  const msgsPerMatch = s.matches > 0 ? (s.messages / s.matches).toFixed(1) : '0';

  const kpis: { label: string; value: number; icon: string; sub: string; alert?: boolean }[] = [
    { label: 'Total Users', value: s.users, icon: '👥', sub: `${s.active.toLocaleString()} active` },
    { label: 'Active', value: s.active, icon: '⚡', sub: `${pct(s.active, s.users)}% of all users` },
    { label: 'Pro Members', value: s.pro, icon: '⭐', sub: `${pct(s.pro, s.users)}% of users` },
    { label: 'Verified', value: s.verified, icon: '🛡️', sub: `${pct(s.verified, s.users)}% of users` },
    { label: 'Matches', value: s.matches, icon: '💞', sub: 'all-time' },
    { label: 'Messages', value: s.messages, icon: '💬', sub: `${msgsPerMatch} per match` },
    { label: 'Open Reports', value: s.reportsOpen, icon: '🚩', sub: s.reportsOpen ? 'needs review' : 'all clear', alert: s.reportsOpen > 0 },
    { label: 'Deactivated', value: s.deactivated, icon: '🚫', sub: `${pct(s.deactivated, s.users)}% of users` }
  ];

  const inRange = {
    signups: sum(analytics.signups),
    matches: sum(analytics.matches),
    messages: sum(analytics.messages)
  };

  // Gender split in a fixed, validated segment order; unknown labels fold in at the end.
  const known = analytics.byGender.filter((g) => GENDER_ORDER.includes(g.gender));
  const unknown = analytics.byGender.filter((g) => !GENDER_ORDER.includes(g.gender));
  const genderData = [
    ...GENDER_ORDER.map((name) => known.find((g) => g.gender === name))
      .filter((g): g is { gender: string; count: number } => !!g && g.count > 0)
      .map((g) => ({ label: g.gender, value: g.count, color: GENDER_COLORS[g.gender] })),
    ...unknown
      .filter((g) => g.count > 0)
      .map((g) => ({ label: g.gender || 'Unknown', value: g.count, color: '#8a94a6' }))
  ];

  const worlds = [...stats.byProfession].sort((a, b) => b.count - a.count);
  const maxWorld = Math.max(1, ...worlds.map((p) => p.count));
  const rev = analytics.revenue;

  return (
    <Shell
      title="Overview"
      subtitle="A live snapshot of Wovnn"
      actions={
        <span className="live-pill">
          <span className="live-dot" /> Live · {updatedAt}
        </span>
      }
    >
      {/* KPI row — all-time figures from /stats */}
      <div className="stat-grid">
        {kpis.map((c) => (
          <div key={c.label} className={`stat ${c.alert ? 'alert' : ''}`}>
            <div className="stat-top">
              <span className="stat-label">{c.label}</span>
              <span className="stat-icon">{c.icon}</span>
            </div>
            <div className="stat-value">{c.value.toLocaleString()}</div>
            <div className="stat-delta flat">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Range selector — scopes every analytics panel below it */}
      <div className="section-head">
        <div>
          <div className="section-title">Activity</div>
          <div className="section-hint">Everything below reflects the selected range</div>
        </div>
        <div className="seg">
          {RANGES.map((d) => (
            <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className={refetching ? 'refetching' : ''}>
        <div className="grid-hero">
          {/* Trend */}
          <div className="card card-pad">
            <div className="card-head">
              <div>
                <div className="card-title">Growth trend</div>
                <div className="card-hint">
                  {inRange.signups.toLocaleString()} signups · {inRange.matches.toLocaleString()} matches ·{' '}
                  {inRange.messages.toLocaleString()} messages in {analytics.days}d
                </div>
              </div>
            </div>
            <LineChart
              series={[
                { label: 'Signups', color: TREND.signups, points: analytics.signups },
                { label: 'Matches', color: TREND.matches, points: analytics.matches },
                { label: 'Messages', color: TREND.messages, points: analytics.messages }
              ]}
            />
          </div>

          {/* Revenue */}
          <div className="card card-pad">
            <div className="card-head">
              <div className="card-title">Revenue</div>
              <span className="badge amber">estimated</span>
            </div>
            <div className="rev-total">{fmtMoney(rev.totalInr)}</div>
            <SplitBar
              fmt={fmtMoney}
              parts={[
                { label: 'Pro', value: rev.proInr, color: TREND.signups },
                { label: 'Credits', value: rev.creditsInr, color: TREND.matches }
              ]}
            />
            <div className="u-meta" style={{ margin: '14px 0 10px' }}>
              {s.pro.toLocaleString()} Pro subscriber{s.pro === 1 ? '' : 's'} · credit packs:
            </div>
            {analytics.packs.map((p) => (
              <div key={p.id} className="pack-row">
                <span>{p.credits} credits</span>
                <strong>{fmtMoney(p.priceInr)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-3" style={{ marginTop: 16 }}>
          {/* Worlds */}
          <div className="card card-pad">
            <div className="card-head">
              <div>
                <div className="card-title">Users by world</div>
                <div className="card-hint">Ranked by members</div>
              </div>
            </div>
            {worlds.length === 0 ? (
              <div className="empty-text">No world data yet.</div>
            ) : (
              worlds.map((p) => {
                const m = profMeta(p.profession);
                return (
                  <div key={p.profession} className="bar-row" title={`${p.profession}: ${p.count}`}>
                    <div className="bar-label">{m.emoji} {p.profession}</div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(p.count / maxWorld) * 100}%`, background: m.color }} />
                    </div>
                    <div className="bar-count">{p.count.toLocaleString()}</div>
                  </div>
                );
              })
            )}
          </div>

          {/* Gender */}
          <div className="card card-pad">
            <div className="card-head">
              <div className="card-title">Gender split</div>
            </div>
            {genderData.length ? <Donut data={genderData} /> : <div className="empty-text">No gender data yet.</div>}
          </div>

          {/* Trust */}
          <div className="card card-pad">
            <div className="card-head">
              <div>
                <div className="card-title">Trust &amp; safety</div>
                <div className="card-hint">Verification coverage</div>
              </div>
            </div>
            <div className="rev-total">
              {pct(analytics.verified.verified, analytics.verified.verified + analytics.verified.unverified)}%
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-mute)', marginLeft: 8 }}>verified</span>
            </div>
            <SplitBar
              parts={[
                { label: '🛡️ Verified', value: analytics.verified.verified, color: 'var(--green)' },
                { label: 'Unverified', value: analytics.verified.unverified, color: 'var(--border-strong)' }
              ]}
            />
            <div className="u-meta" style={{ marginTop: 14 }}>
              {s.reportsOpen > 0
                ? `${s.reportsOpen} open report${s.reportsOpen === 1 ? '' : 's'} awaiting review`
                : 'No open reports — all clear'}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
