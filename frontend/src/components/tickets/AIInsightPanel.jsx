import React, { useState } from 'react';
import { SentimentBadge, PriorityBadge } from '../ui/Badges';
import { Button, Card, Select, Textarea } from '../ui';
import { ticketApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function AIInsightPanel({ ticketId, insight: initialInsight, onUpdate }) {
  const { user } = useAuth();
  const [insight, setInsight] = useState(initialInsight);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [error, setError] = useState('');

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ticketApi.generateInsight(ticketId);
      setInsight(res.data);
      onUpdate?.(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = () => {
    setEditForm({
      summary: insight.summary,
      suggestedPriority: insight.suggestedPriority,
      sentiment: insight.sentiment,
      nextAction: insight.nextAction,
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ticketApi.editInsight(ticketId, { ...editForm, agentId: user?._id });
      setInsight(res.data);
      onUpdate?.(res.data);
      setEditing(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = { fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 };
  const valueStyle = { fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 };

  return (
    <Card style={{ position: 'relative', borderColor: 'rgba(79,142,247,0.25)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🤖</span>
          <span style={{ fontWeight: 600, fontSize: 14 }}>AI Insight</span>
          {insight?.isEdited && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '1px 8px', borderRadius: 20 }}>
              edited by agent
            </span>
          )}
          {insight?.modelUsed && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              [{insight.modelUsed}]
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {insight && !editing && (
            <Button variant="secondary" size="sm" onClick={startEdit} disabled={loading}>
              ✏ Edit
            </Button>
          )}
          {editing && (
            <>
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={saveEdit} disabled={loading}>Save</Button>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={generate} disabled={loading}>
            {loading ? '...' : insight ? '↺ Regenerate' : '✦ Generate'}
          </Button>
        </div>
      </div>

      {error && <div style={{ fontSize: 12, color: 'var(--danger)', marginBottom: 12 }}>⚠ {error}</div>}

      {!insight && !loading && (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>✦</div>
          No AI insight yet. Click Generate to analyse this ticket.
        </div>
      )}

      {loading && !insight && (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
          Analysing ticket...
        </div>
      )}

      {insight && (
        <div style={{ display: 'grid', gap: 14 }}>
          {/* Summary */}
          <div>
            <div style={labelStyle}>Summary</div>
            {editing ? (
              <Textarea
                value={editForm.summary}
                onChange={(e) => setEditForm((f) => ({ ...f, summary: e.target.value }))}
                rows={3}
              />
            ) : (
              <div style={valueStyle}>{insight.summary}</div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {/* Sentiment */}
            <div>
              <div style={labelStyle}>Sentiment</div>
              {editing ? (
                <Select value={editForm.sentiment} onChange={(e) => setEditForm((f) => ({ ...f, sentiment: e.target.value }))}>
                  {['positive', 'neutral', 'frustrated', 'angry'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              ) : (
                <SentimentBadge sentiment={insight.sentiment} />
              )}
            </div>

            {/* Suggested Priority */}
            <div>
              <div style={labelStyle}>Suggested Priority</div>
              {editing ? (
                <Select value={editForm.suggestedPriority} onChange={(e) => setEditForm((f) => ({ ...f, suggestedPriority: e.target.value }))}>
                  {['low', 'medium', 'high', 'critical'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
              ) : (
                <PriorityBadge priority={insight.suggestedPriority} />
              )}
            </div>
          </div>

          {/* Next Action */}
          <div>
            <div style={labelStyle}>Suggested Next Action</div>
            {editing ? (
              <Textarea
                value={editForm.nextAction}
                onChange={(e) => setEditForm((f) => ({ ...f, nextAction: e.target.value }))}
                rows={2}
              />
            ) : (
              <div style={{ ...valueStyle, background: 'var(--accent-subtle)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent)' }}>
                {insight.nextAction}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
