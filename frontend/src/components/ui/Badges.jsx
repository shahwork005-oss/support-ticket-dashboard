import React from 'react';

const STATUS_STYLES = {
  open: { bg: 'var(--accent-subtle)', color: 'var(--accent)', label: 'Open' },
  in_progress: { bg: 'var(--purple-subtle)', color: 'var(--purple)', label: 'In Progress' },
  waiting: { bg: 'var(--warning-subtle)', color: 'var(--warning)', label: 'Waiting' },
  resolved: { bg: 'var(--success-subtle)', color: 'var(--success)', label: 'Resolved' },
  closed: { bg: 'rgba(139,146,169,0.12)', color: 'var(--text-secondary)', label: 'Closed' },
};

const PRIORITY_STYLES = {
  low: { bg: 'rgba(139,146,169,0.12)', color: 'var(--text-secondary)', label: 'Low' },
  medium: { bg: 'var(--accent-subtle)', color: 'var(--accent)', label: 'Medium' },
  high: { bg: 'var(--warning-subtle)', color: 'var(--warning)', label: 'High' },
  critical: { bg: 'var(--danger-subtle)', color: 'var(--danger)', label: 'Critical' },
};

const SENTIMENT_STYLES = {
  positive: { bg: 'var(--success-subtle)', color: 'var(--success)', label: '😊 Positive' },
  neutral: { bg: 'rgba(139,146,169,0.12)', color: 'var(--text-secondary)', label: '😐 Neutral' },
  frustrated: { bg: 'var(--warning-subtle)', color: 'var(--warning)', label: '😤 Frustrated' },
  angry: { bg: 'var(--danger-subtle)', color: 'var(--danger)', label: '😡 Angry' },
};

export function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.open;
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: '2px 10px', borderRadius: '20px',
      fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const s = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: '2px 10px', borderRadius: '20px',
      fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}

export function SentimentBadge({ sentiment }) {
  const s = SENTIMENT_STYLES[sentiment] || SENTIMENT_STYLES.neutral;
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: '2px 10px', borderRadius: '20px',
      fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}
