import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Select, ErrorMessage } from '../components/ui';

const FIELD_WRAP = { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 };
const LABEL = { fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' };

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', company: '', plan: 'free' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setFieldErrors((fe) => ({ ...fe, [key]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.email) errs.email = 'Email is required';
    if (!form.password || form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.register(form);
      login(res.data.token, { ...res.data.user, type: 'customer', role: 'customer' });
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
      <div style={{ width: '100%', maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.5px' }}>
            <span style={{ color: 'var(--accent)' }}>Support</span>Desk
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Create a customer account</div>
        </div>

        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 24,
        }}>
          {error && <div style={{ marginBottom: 16 }}><ErrorMessage message={error} /></div>}

          <form onSubmit={submit}>
            <div style={FIELD_WRAP}>
              <label style={LABEL}>Full Name *</label>
              <Input value={form.name} onChange={set('name')} placeholder="Jane Doe" />
              {fieldErrors.name && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{fieldErrors.name}</span>}
            </div>

            <div style={FIELD_WRAP}>
              <label style={LABEL}>Email *</label>
              <Input type="email" value={form.email} onChange={set('email')} placeholder="jane@company.com" />
              {fieldErrors.email && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{fieldErrors.email}</span>}
            </div>

            <div style={FIELD_WRAP}>
              <label style={LABEL}>Password *</label>
              <Input type="password" value={form.password} onChange={set('password')} placeholder="Min. 6 characters" />
              {fieldErrors.password && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{fieldErrors.password}</span>}
            </div>

            <div style={FIELD_WRAP}>
              <label style={LABEL}>Company (optional)</label>
              <Input value={form.company} onChange={set('company')} placeholder="Acme Inc." />
            </div>

            <div style={FIELD_WRAP}>
              <label style={LABEL}>Plan</label>
              <Select value={form.plan} onChange={set('plan')} style={{ width: '100%' }}>
                <option value="free">Free</option>
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </Select>
            </div>

            <Button type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
