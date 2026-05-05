import React from 'react';

export function Spinner({ size = 20 }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid var(--border)`,
      borderTop: `2px solid var(--accent)`,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      display: 'inline-block',
    }} />
  );
}

export function LoadingScreen() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
      <Spinner size={32} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function ErrorMessage({ message }) {
  return (
    <div style={{
      background: 'var(--danger-subtle)', color: 'var(--danger)',
      padding: '12px 16px', borderRadius: 'var(--radius)',
      border: '1px solid rgba(248,113,113,0.2)', fontSize: '14px',
    }}>
      ⚠ {message}
    </div>
  );
}

export function EmptyState({ title = 'No results', description = '' }) {
  return (
    <div style={{
      textAlign: 'center', padding: '60px 20px',
      color: 'var(--text-muted)',
    }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>🎫</div>
      <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</div>
      {description && <div style={{ fontSize: 13 }}>{description}</div>}
    </div>
  );
}

export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '20px',
      ...style,
    }}>
      {children}
    </div>
  );
}

export function Button({ children, variant = 'primary', size = 'md', disabled, onClick, style = {}, type = 'button' }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontWeight: 500, borderRadius: 'var(--radius-sm)',
    transition: 'all 0.15s', cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1, fontSize: size === 'sm' ? 12 : 14,
    padding: size === 'sm' ? '5px 12px' : '8px 16px',
  };

  const variants = {
    primary: { background: 'var(--accent)', color: '#fff' },
    secondary: { background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
    danger: { background: 'var(--danger-subtle)', color: 'var(--danger)', border: '1px solid rgba(248,113,113,0.2)' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)' },
  };

  return (
    <button type={type} onClick={disabled ? undefined : onClick} style={{ ...base, ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

export function Select({ value, onChange, children, style = {} }) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        background: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '7px 12px',
        fontSize: 14,
        outline: 'none',
        cursor: 'pointer',
        ...style,
      }}
    >
      {children}
    </select>
  );
}

export function Input({ value, onChange, placeholder, style = {}, ...rest }) {
  return (
    <input
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={{
        background: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '8px 12px',
        fontSize: 14,
        outline: 'none',
        width: '100%',
        ...style,
      }}
      {...rest}
    />
  );
}

export function Textarea({ value, onChange, placeholder, rows = 4, style = {} }) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      style={{
        background: 'var(--bg-elevated)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '8px 12px',
        fontSize: 14,
        outline: 'none',
        width: '100%',
        resize: 'vertical',
        ...style,
      }}
    />
  );
}

// Add keyframe globally once
const styleTag = document.createElement('style');
styleTag.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(styleTag);
