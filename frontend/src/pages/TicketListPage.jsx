import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ticketApi, agentApi, customerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/ui/Badges';
import { LoadingScreen, ErrorMessage, EmptyState, Button, Select, Input, Card } from '../components/ui';

const STATUSES = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function TicketListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isCustomer = user?.role === 'customer' || user?.type === 'customer';

  const [mineOnly, setMineOnly] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({});
  const [agents, setAgents] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    status: '', priority: '', assignedAgent: '', customer: '', search: '', page: 1,
  });

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { ...filters };
      if (isAdmin && mineOnly) params.mine = 'true';
      const res = await ticketApi.list(params);
      setTickets(res.data);
      setPagination(res.pagination);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters, isAdmin, mineOnly]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  // Reset filters when toggling mine/all
  useEffect(() => {
    setFilters({ status: '', priority: '', assignedAgent: '', customer: '', search: '', page: 1 });
  }, [mineOnly]);

  useEffect(() => {
    if (isAdmin) {
      Promise.all([agentApi.list(), customerApi.list()])
        .then(([a, c]) => { setAgents(a.data); setCustomers(c.data); })
        .catch(() => {});
    }
  }, [isAdmin]);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));
  const clearFilters = () => setFilters({ status: '', priority: '', assignedAgent: '', customer: '', search: '', page: 1 });
  const activeFilterCount = [filters.status, filters.priority, filters.assignedAgent, filters.customer, filters.search].filter(Boolean).length;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1200 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>
            {isAdmin ? (mineOnly ? 'My Tickets' : 'All Tickets') : isCustomer ? 'My Tickets' : 'My Assigned Tickets'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            {pagination.total != null ? `${pagination.total} total` : '—'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Toggle — admin only */}
          {isAdmin && (
            <div style={{
              display: 'flex', background: 'var(--bg-elevated)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 3,
            }}>
              {[{ label: 'All Tickets', value: false }, { label: 'My Tickets', value: true }].map((opt) => (
                <button
                  key={String(opt.value)}
                  onClick={() => setMineOnly(opt.value)}
                  style={{
                    padding: '6px 14px', fontSize: 12, fontWeight: 500,
                    borderRadius: 4, border: 'none', cursor: 'pointer',
                    background: mineOnly === opt.value ? 'var(--accent)' : 'transparent',
                    color: mineOnly === opt.value ? '#fff' : 'var(--text-secondary)',
                    transition: 'all 0.15s',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {isCustomer && (
            <Button onClick={() => navigate('/tickets/new')}>✚ New Ticket</Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card style={{ marginBottom: 20, padding: '14px 16px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            placeholder="Search tickets..."
            style={{ width: 220 }}
          />
          <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </Select>
          <Select value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>

          {/* Admin-only filters (hidden when mineOnly) */}
          {isAdmin && !mineOnly && (
            <>
              <Select value={filters.assignedAgent} onChange={(e) => setFilter('assignedAgent', e.target.value)}>
                <option value="">All Agents</option>
                {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
              </Select>
              <Select value={filters.customer} onChange={(e) => setFilter('customer', e.target.value)}>
                <option value="">All Customers</option>
                {customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
            </>
          )}

          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              ✕ Clear ({activeFilterCount})
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <LoadingScreen />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No tickets found"
          description={activeFilterCount > 0 ? 'Try changing your filters.' : 'No tickets yet.'}
        />
      ) : (
        <>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '2fr 120px 110px 160px 140px 80px',
              padding: '10px 16px',
              background: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border)',
              fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.5px',
            }}>
              <span>Ticket</span>
              <span>Status</span>
              <span>Priority</span>
              <span>Customer</span>
              <span>Assigned To</span>
              <span>Created</span>
            </div>

            {tickets.map((ticket, i) => (
              <Link
                key={ticket._id}
                to={`/tickets/${ticket._id}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 120px 110px 160px 140px 80px',
                  padding: '13px 16px',
                  borderBottom: i < tickets.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                  background: 'var(--bg-card)',
                  alignItems: 'center',
                  transition: 'background 0.1s',
                  gap: 4,
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-elevated)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'var(--bg-card)'}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ticket.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                    {ticket.ticketNumber}
                  </div>
                </div>
                <span><StatusBadge status={ticket.status} /></span>
                <span><PriorityBadge priority={ticket.priority} /></span>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ticket.customer?.name}
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ticket.customer?.company || ticket.customer?.plan}</div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {ticket.assignedAgent ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{
                        width: 24, height: 24, borderRadius: '50%',
                        background: 'var(--accent-subtle)', color: 'var(--accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 700, flexShrink: 0,
                      }}>
                        {ticket.assignedAgent.avatarInitials}
                      </span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ticket.assignedAgent.name}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(ticket.createdAt)}</div>
              </Link>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
              <Button variant="secondary" size="sm" disabled={filters.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>← Prev</Button>
              <span style={{ alignSelf: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
                Page {filters.page} of {pagination.totalPages}
              </span>
              <Button variant="secondary" size="sm" disabled={filters.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next →</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
