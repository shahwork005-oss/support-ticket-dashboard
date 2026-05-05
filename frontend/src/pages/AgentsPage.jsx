import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { statsApi } from '../services/api';
import { Card, LoadingScreen, ErrorMessage, EmptyState } from '../components/ui';

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    statsApi.get(false)
      .then((res) => setAgents(res.data.agentTable || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen />;
  if (error) return <div style={{ padding: 32 }}><ErrorMessage message={error} /></div>;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' }}>Agents</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            {agents.length} active agent{agents.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          to="/agents/new"
          style={{
            fontSize: 13, fontWeight: 600, color: 'var(--accent)',
            background: 'var(--accent-subtle)', padding: '8px 16px',
            borderRadius: 'var(--radius-sm)', border: '1px solid rgba(79,142,247,0.2)',
          }}
        >
          ✚ Add Agent
        </Link>
      </div>

      {agents.length === 0 ? (
        <EmptyState title="No agents yet" description="Add your first agent to get started." />
      ) : (
        <Card>
          {/* Table header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 220px 80px 80px 80px',
            padding: '8px 12px', background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-sm)', marginBottom: 4,
            fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.5px',
          }}>
            <span>Agent</span>
            <span>Email</span>
            <span>Role</span>
            <span>Open</span>
            <span>Total</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {agents.map((agent) => (
              <div key={agent._id} style={{
                display: 'grid', gridTemplateColumns: '1fr 220px 80px 80px 80px',
                padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-card)', alignItems: 'center',
                borderBottom: '1px solid var(--border-subtle)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                    background: agent.role === 'admin' ? 'var(--purple-subtle)' : 'var(--accent-subtle)',
                    color: agent.role === 'admin' ? 'var(--purple)' : 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700,
                  }}>
                    {agent.avatarInitials || agent.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{agent.name}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {agent.email}
                </span>
                <span>
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                    background: agent.role === 'admin' ? 'var(--purple-subtle)' : 'var(--bg-elevated)',
                    color: agent.role === 'admin' ? 'var(--purple)' : 'var(--text-muted)',
                  }}>
                    {agent.role}
                  </span>
                </span>
                <span style={{
                  fontSize: 13, fontWeight: 600,
                  color: agent.openCount > 5 ? 'var(--warning)' : agent.openCount > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                }}>
                  {agent.openCount}
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{agent.totalCount}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
