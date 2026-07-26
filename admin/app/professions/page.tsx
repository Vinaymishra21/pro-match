'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Shell } from '../../components/Shell';
import { api } from '../../lib/api';
import { EmptyState, Spinner } from '../../lib/ui';

// Canonical worlds — keep in sync with backend config/professions.js.
const WORLDS = [
  'Software Engineer', 'Doctor', 'Teacher', 'Lawyer', 'Designer', 'Marketing Specialist',
  'Entrepreneur', 'Finance Analyst', 'Fitness & Sports', 'Engineering', 'Science & Research',
  'Arts & Media', 'Food & Hospitality', 'Skilled Trades', 'Public Service', 'Sales & Retail',
  'Student', 'Homemaker', 'Unemployed', 'Retired', 'Other'
];

export default function ProfessionsPage() {
  const [items, setItems] = useState<{ label: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.unmappedProfessions();
      setItems(res.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function assign(label: string) {
    const world = choice[label];
    if (!world) {
      alert('Pick a world first');
      return;
    }
    setBusy(label);
    try {
      const res = await api.mapProfession(label, world);
      alert(`Mapped “${label}” → ${world} (${res.mapped} user${res.mapped === 1 ? '' : 's'} re-bucketed)`);
      await load();
    } catch (e: any) {
      alert(e?.message || 'Failed');
    } finally {
      setBusy('');
    }
  }

  return (
    <Shell title="Roles" subtitle="Sort free-text “Other” professions into worlds — mapping applies to future signups too">
      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState emoji="🧵" title="Nothing to sort" text="No unmapped professions right now. New “Other” entries will show up here." />
      ) : (
        <div className="table-wrap fade-in">
        <table className="tbl">
          <thead>
            <tr>
              <th>Typed role</th>
              <th>People</th>
              <th>Assign to world</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.label}>
                <td><strong>{it.label}</strong></td>
                <td>{it.count}</td>
                <td>
                  <select
                    value={choice[it.label] || ''}
                    onChange={(e) => setChoice((c) => ({ ...c, [it.label]: e.target.value }))}
                  >
                    <option value="">Select a world…</option>
                    {WORLDS.filter((w) => w !== 'Other').map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <button className="btn" disabled={busy === it.label} onClick={() => assign(it.label)}>
                    {busy === it.label ? '…' : 'Map'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </Shell>
  );
}
