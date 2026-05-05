import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { agentApi } from '../services/api';
import { Button, Input, Select, Card, ErrorMessage } from '../components/ui';

const FIELD_WRAP = { display: 'flex', flexDirection: 'column', marginBottom: 20 };
const LABEL = { fontWeight: 500, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' };

export default function AddAgentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' });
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
      await agentApi.create(form);
      navigate('/agents');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 520 }}>
      <div style={{ marginBottom: 24, fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link to="/agents" style={{ color: 'var(--accent)' }}>Agents</Link>
        <span>›</span>
        <span>Add Agent</span>
      </div>

      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6, letterSpacing: '-0.5px' }}>Add New Agent</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 28 }}>
        Create a login for a new support agent or admin.
      </p>

      {error && <div style={{ marginBottom: 20 }}><ErrorMessage message={error} /></div>}

      <Card>
        <form onSubmit={submit}>
          <div style={FIELD_WRAP}>
            <label style={LABEL}>Full Name *</label>
            <Input value={form.name} onChange={set('name')} placeholder="e.g. Raj Malhotra" />
            {fieldErrors.name && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.name}</span>}
          </div>

          <div style={FIELD_WRAP}>
            <label style={LABEL}>Work Email *</label>
            <Input type="email" value={form.email} onChange={set('email')} placeholder="raj@support.com" />
            {fieldErrors.email && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.email}</span>}
          </div>

          <div style={FIELD_WRAP}>
            <label style={LABEL}>Temporary Password *</label>
            <Input type="password" value={form.password} onChange={set('password')} placeholder="Min. 6 characters" />
            {fieldErrors.password && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.password}</span>}
          </div>

          <div style={FIELD_WRAP}>
            <label style={LABEL}>Role</label>
            <Select value={form.role} onChange={set('role')} style={{ width: '100%' }}>
              <option value="agent">Agent — can manage tickets</option>
              <option value="admin">Admin — can manage tickets and add agents</option>
            </Select>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button variant="secondary" onClick={() => navigate('/agents')} type="button">Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Agent'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
