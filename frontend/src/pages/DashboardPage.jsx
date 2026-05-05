import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, LoadingScreen, ErrorMessage } from '../components/ui';

// ── Colour maps ───────────────────────────────────────────────────
const STATUS_COLOR = {
  open: 'var(--accent)',
  in_progress: 'var(--purple)',
  waiting: 'var(--warning)',
  resolved: 'var(--success)',
  closed: 'var(--text-muted)',
};
const PRIORITY_COLOR = {
  critical: 'var(--danger)',
  high: 'var(--warning)',
  medium: 'var(--accent)',
  low: 'var(--text-muted)',
};

// ── Reusable chart components ─────────────────────────────────────

function KpiCard({ label, value, sub, color = 'var(--accent)' }) {
  return (
    <Card style={{ padding: '18px 20px' }}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color, lineHeight: 1 }}>{value ?? '—'}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>{sub}</div>}
    </Card>
  );
}

function HBarChart({ data, colorMap, label }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 14 }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.map((d) => (
          <div key={d._id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 96, fontSize: 12, color: 'var(--text-secondary)', textAlign: 'right', flexShrink: 0, textTransform: 'capitalize' }}>
              {(d._id || 'none').replace('_', ' ')}
            </div>
            <div style={{ flex: 1, background: 'var(--bg-elevated)', borderRadius: 4, height: 18, overflow: 'hidden' }}>
              <div style={{
                width: `${(d.count / max) * 100}%`,
                height: '100%',
                background: colorMap?.[d._id] || 'var(--accent)',
                borderRadius: 4,
                minWidth: d.count > 0 ? 4 : 0,
                transition: 'width 0.6s ease',
              }} />
            </div>
            <div style={{ width: 24, fontSize: 12, color: 'var(--text-muted)', textAlign: 'right', flexShrink: 0 }}>{d.count}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TrendChart({ data }) {
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().split('T')[0];
    const found = data.find((x) => x._id === key);
    last7.push({
      key,
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      count: found?.count || 0,
    });
  }
  const max = Math.max(...last7.map((d) => d.count), 1);

  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 14 }}>
        Tickets Created — Last 7 Days
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 90 }}>
        {last7.map((d) => (
          <div key={d.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            {d.count > 0 && (
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{d.count}</div>
            )}
            <div style={{
              width: '100%',
              height: `${Math.max((d.count / max) * 64, d.count > 0 ? 6 : 2)}px`,
              background: d.count > 0 ? 'var(--accent)' : 'var(--bg-elevated)',
              borderRadius: '3px 3px 0 0',
            }} />
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{d.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isCustomer = user?.type === 'customer' || user?.role === 'customer';
  const [mine, setMine] = useState(false); // admin toggle: false = all, true = personal
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    statsApi.get(isAdmin ? mine : false)
      .then((res) => setStats(res.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [mine, isAdmin]);

  if (loading) return <LoadingScreen />;
  if (error) return <div style={{ padding: 32 }}><ErrorMessage message={error} /></div>;

  const count = (arr, id) => arr.find((x) => x._id === id)?.count || 0;

  const open = count(stats.byStatus, 'open');
  const inProgress = count(stats.byStatus, 'in_progress');
  const critical = count(stats.byPriority, 'critical');
  const resolved = count(stats.byStatus, 'resolved');

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>
            {isAdmin ? (mine ? 'My Dashboard' : 'All Activity') : 'My Dashboard'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            {isAdmin
              ? mine ? `Your assigned tickets · ${stats.total} total` : `All support activity · ${stats.total} total`
              : isCustomer
              ? `Your submitted tickets · ${stats.total} total`
              : `Tickets assigned to you · ${stats.total} total`}
          </p>
        </div>

        {/* Toggle — admin only */}
        {isAdmin && (
          <div style={{
            display: 'flex', background: 'var(--bg-elevated)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 3,
          }}>
            {[{ label: 'All Activity', value: false }, { label: 'My Tickets', value: true }].map((opt) => (
              <button
                key={String(opt.value)}
                onClick={() => setMine(opt.value)}
                style={{
                  padding: '6px 16px', fontSize: 12, fontWeight: 500,
                  borderRadius: 4, border: 'none', cursor: 'pointer',
                  background: mine === opt.value ? 'var(--accent)' : 'transparent',
                  color: mine === opt.value ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.15s',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Tickets" value={stats.total} color="var(--text-primary)" />
        <KpiCard label="Open" value={open} color="var(--accent)" sub="Waiting for action" />
        <KpiCard label="In Progress" value={inProgress} color="var(--purple)" />
        <KpiCard label="Critical" value={critical} color="var(--danger)" sub={critical > 0 ? 'Needs attention' : 'All clear'} />
      </div>

      {/* Second KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        <KpiCard label="Waiting" value={count(stats.byStatus, 'waiting')} color="var(--warning)" />
        <KpiCard label="Resolved" value={resolved} color="var(--success)" />
        <KpiCard label="Closed" value={count(stats.byStatus, 'closed')} color="var(--text-muted)" />
        <KpiCard label="High Priority" value={count(stats.byPriority, 'high')} color="var(--warning)" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <Card>
          <HBarChart
            label="By Status"
            data={['open', 'in_progress', 'waiting', 'resolved', 'closed']
              .map((s) => ({ _id: s, count: count(stats.byStatus, s) }))
              .filter((d) => d.count > 0)}
            colorMap={STATUS_COLOR}
          />
        </Card>
        <Card>
          <HBarChart
            label="By Priority"
            data={['critical', 'high', 'medium', 'low']
              .map((p) => ({ _id: p, count: count(stats.byPriority, p) }))
              .filter((d) => d.count > 0)}
            colorMap={PRIORITY_COLOR}
          />
        </Card>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20, marginBottom: 20 }}>
        <Card>
          <TrendChart data={stats.dailyTrend} />
        </Card>
      </div>

      {/* Category breakdown */}
      {stats.byCategory?.length > 0 && (
        <Card style={{ marginBottom: 20 }}>
          <HBarChart
            label="By Category"
            data={stats.byCategory.sort((a, b) => b.count - a.count)}
            colorMap={{}}
          />
        </Card>
      )}

      {/* Quick link */}
      <div style={{ textAlign: 'center', paddingTop: 8 }}>
        <Link to="/tickets" style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
          View all tickets →
        </Link>
      </div>
    </div>
  );
}
