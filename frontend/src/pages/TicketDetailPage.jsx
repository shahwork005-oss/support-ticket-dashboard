import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ticketApi, agentApi } from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/ui/Badges';
import { LoadingScreen, ErrorMessage, Button, Select, Textarea, Card } from '../components/ui';
import AIInsightPanel from '../components/tickets/AIInsightPanel';
import { useAuth } from '../context/AuthContext';

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const STATUSES = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isCustomer = user?.role === 'customer' || user?.type === 'customer';
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  // Comment form
  const [comment, setComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [commentError, setCommentError] = useState('');

  useEffect(() => {
    Promise.all([ticketApi.get(id), agentApi.list()])
      .then(([t, a]) => { setTicket(t.data); setAgents(a.data); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (status) => {
    setActionLoading('status');
    try {
      await ticketApi.updateStatus(id, { status, agentId: user?._id });
      const res = await ticketApi.get(id);
      setTicket(res.data);
    } catch (e) {
      alert(e.message);
    } finally {
      setActionLoading('');
    }
  };

  const updatePriority = async (priority) => {
    setActionLoading('priority');
    try {
      await ticketApi.updatePriority(id, { priority });
      const res = await ticketApi.get(id);
      setTicket(res.data);
    } catch (e) {
      alert(e.message);
    } finally {
      setActionLoading('');
    }
  };

  const assignAgent = async (agentId) => {
    setActionLoading('assign');
    try {
      await ticketApi.assign(id, { agentId: agentId || null });
      const res = await ticketApi.get(id);
      setTicket(res.data);
    } catch (e) {
      alert(e.message);
    } finally {
      setActionLoading('');
    }
  };

  const submitComment = async () => {
    if (!comment.trim()) { setCommentError('Comment cannot be empty'); return; }
    setCommentError('');
    setActionLoading('comment');
    try {
      await ticketApi.addMessage(id, {
        body: comment.trim(),
        authorId: user?._id,
        authorModel: user?.role === 'customer' ? 'Customer' : 'Agent',
        isInternal,
      });
      const res = await ticketApi.get(id);
      setTicket(res.data);
      setComment('');
    } catch (e) {
      setCommentError(e.message);
    } finally {
      setActionLoading('');
    }
  };

  if (loading) return <LoadingScreen />;
  if (error) return <div style={{ padding: 32 }}><ErrorMessage message={error} /></div>;
  if (!ticket) return null;

  const sidebarWidth = 300;

  return (
    <div style={{ padding: '28px 32px' }}>
      {/* Breadcrumb */}
      <div style={{ marginBottom: 20, fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link to="/tickets" style={{ color: 'var(--accent)' }}>Tickets</Link>
        <span>›</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>{ticket.ticketNumber}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: `1fr ${sidebarWidth}px`, gap: 24, alignItems: 'start' }}>
        {/* ── Main Column ─────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Title card */}
          <Card>
            <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', alignSelf: 'center' }}>
                {ticket.category}
              </span>
            </div>
            <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 12, lineHeight: 1.4 }}>
              {ticket.title}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
              {ticket.description}
            </p>
          </Card>

          {/* Messages thread */}
          <Card>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>
              Conversation ({ticket.messages?.length || 0})
            </div>

            {ticket.messages?.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No messages yet.</p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ticket.messages?.map((msg) => (
                <div key={msg._id} style={{
                  padding: '12px 14px',
                  background: msg.isInternal ? 'rgba(251,191,36,0.06)' : 'var(--bg-elevated)',
                  borderRadius: 'var(--radius-sm)',
                  borderLeft: msg.isInternal ? '3px solid var(--warning)' : '3px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: msg.authorModel === 'Agent' ? 'var(--accent-subtle)' : 'var(--purple-subtle)',
                      color: msg.authorModel === 'Agent' ? 'var(--accent)' : 'var(--purple)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 700, flexShrink: 0,
                    }}>
                      {(msg.author?.name || '?').slice(0, 2).toUpperCase()}
                    </span>
                    <span style={{ fontWeight: 500, fontSize: 13 }}>{msg.author?.name || 'Unknown'}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{msg.authorModel}</span>
                    {msg.isInternal && (
                      <span style={{ fontSize: 11, color: 'var(--warning)', background: 'var(--warning-subtle)', padding: '1px 8px', borderRadius: 20 }}>
                        internal
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{timeAgo(msg.createdAt)}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{msg.body}</p>
                </div>
              ))}
            </div>

            {/* Add comment */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 8 }}>Add Comment</div>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
                rows={3}
                style={{ marginBottom: 8 }}
              />
              {commentError && <div style={{ fontSize: 12, color: 'var(--danger)', marginBottom: 8 }}>⚠ {commentError}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                  />
                  Internal note (not visible to customer)
                </label>
                <Button
                  size="sm"
                  onClick={submitComment}
                  disabled={actionLoading === 'comment' || !comment.trim()}
                  style={{ marginLeft: 'auto' }}
                >
                  {actionLoading === 'comment' ? '...' : 'Post Comment'}
                </Button>
              </div>
            </div>
          </Card>

          {/* AI Insight */}
          <AIInsightPanel
            ticketId={id}
            insight={ticket.aiInsight}
            onUpdate={(updated) => setTicket((t) => ({ ...t, aiInsight: updated }))}
          />
        </div>

        {/* ── Sidebar ─────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Status control — admin and agent can change; customers see read-only */}
          <Card>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
              Status
            </div>
            {isCustomer ? (
              <div style={{ fontSize: 13, color: 'var(--text-primary)', padding: '7px 0' }}>
                {ticket.status.replace('_', ' ')}
              </div>
            ) : (
              <Select value={ticket.status} onChange={(e) => updateStatus(e.target.value)} style={{ width: '100%' }}>
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </Select>
            )}
          </Card>

          {/* Priority — admin can change; others see read-only */}
          <Card>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
              Priority
            </div>
            {isAdmin ? (
              <Select
                value={ticket.priority}
                onChange={(e) => updatePriority(e.target.value)}
                disabled={actionLoading === 'priority'}
                style={{ width: '100%' }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            ) : (
              <div style={{ padding: '4px 0' }}>
                <PriorityBadge priority={ticket.priority} />
              </div>
            )}
          </Card>

          {/* Assign agent — admin only */}
          <Card>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
              Assigned Agent
            </div>
            {isAdmin ? (
              <Select
                value={ticket.assignedAgent?._id || ''}
                onChange={(e) => assignAgent(e.target.value)}
                style={{ width: '100%' }}
              >
                <option value="">Unassigned</option>
                {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
              </Select>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-primary)', padding: '4px 0' }}>
                {ticket.assignedAgent
                  ? <span>{ticket.assignedAgent.name}</span>
                  : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
              </div>
            )}
          </Card>

          {/* Customer info */}
          <Card>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
              Customer
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 500 }}>{ticket.customer?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{ticket.customer?.email}</div>
              {ticket.customer?.company && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ticket.customer.company}</div>
              )}
              <div style={{ marginTop: 4 }}>
                <span style={{
                  fontSize: 11, fontWeight: 600, background: 'var(--accent-subtle)',
                  color: 'var(--accent)', padding: '2px 8px', borderRadius: 20,
                }}>
                  {ticket.customer?.plan}
                </span>
              </div>
            </div>
          </Card>

          {/* Metadata */}
          <Card>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
              Details
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                ['Created', timeAgo(ticket.createdAt)],
                ['Updated', timeAgo(ticket.updatedAt)],
                ['Messages', ticket.messages?.length || 0],
                ['Category', ticket.category],
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{value}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Status history */}
          {ticket.statusHistory?.length > 0 && (
            <Card>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                Status History
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[...ticket.statusHistory].reverse().map((h, i) => (
                  <div key={i} style={{ fontSize: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {h.fromStatus && <span style={{ color: 'var(--text-muted)' }}>{h.fromStatus.replace('_', ' ')}</span>}
                      {h.fromStatus && <span style={{ color: 'var(--text-muted)' }}>→</span>}
                      <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{h.toStatus.replace('_', ' ')}</span>
                    </div>
                    {h.note && <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{h.note}</div>}
                    <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>{timeAgo(h.createdAt)}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
