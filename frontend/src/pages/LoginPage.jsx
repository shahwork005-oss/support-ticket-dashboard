import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Input, ErrorMessage } from '../components/ui';

const FIELD_WRAP = { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 };
const LABEL = { fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' };

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [type, setType] = useState('agent');
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Email and password are required'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login({ ...form, type });
      const userObj = { ...res.data.user, type };
      if (type === 'customer') userObj.role = 'customer';
      login(res.data.token, userObj);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.5px' }}>
            <span style={{ color: 'var(--accent)' }}>Support</span>Desk
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Sign in to your account</div>
        </div>

        {/* Type toggle */}
        <div style={{
          display: 'flex', background: 'var(--bg-elevated)',
          border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
          padding: 3, marginBottom: 24,
        }}>
          {['agent', 'customer'].map((t) => (
            <button
              key={t}
              onClick={() => { setType(t); setError(''); }}
              style={{
                flex: 1, padding: '7px 0', fontSize: 13, fontWeight: 500,
                borderRadius: 4, border: 'none', cursor: 'pointer',
                background: type === t ? 'var(--accent)' : 'transparent',
                color: type === t ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.15s',
              }}
            >
              {t === 'agent' ? 'Agent / Admin' : 'Customer'}
            </button>
          ))}
        </div>

        {/* Form */}
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 24,
        }}>
          {error && <div style={{ marginBottom: 16 }}><ErrorMessage message={error} /></div>}

          <form onSubmit={submit}>
            <div style={FIELD_WRAP}>
              <label style={LABEL}>Email</label>
              <Input
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder={type === 'agent' ? 'priya@support.com' : 'you@example.com'}
              />
            </div>

            <div style={FIELD_WRAP}>
              <label style={LABEL}>Password</label>
              <Input
                type="password"
                value={form.password}
                onChange={set('password')}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        </div>

        {/* Register link — only for customers */}
        {type === 'customer' && (
          <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--accent)' }}>Create one</Link>
          </p>
        )}

        {/* Demo hint */}
        <div style={{
          marginTop: 20, padding: '10px 14px', background: 'var(--bg-elevated)',
          border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
          fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6,
        }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Demo credentials</strong><br />
          Agent (admin): priya@support.com / password123<br />
          Agent: rahul@support.com / password123<br />
          Customer: aditya@techcorp.com / password123
        </div>
      </div>
    </div>
  );
}
