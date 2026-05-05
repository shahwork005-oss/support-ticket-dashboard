import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ticketApi, customerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Textarea, Select, Card, ErrorMessage } from '../components/ui';

const FIELD_LABEL = { fontWeight: 500, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' };
const FIELD_WRAP = { display: 'flex', flexDirection: 'column', marginBottom: 20 };

export default function CreateTicketPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer' || user?.type === 'customer';

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    description: '',
    customer: '',
    priority: 'medium',
    category: 'other',
    tags: '',
  });

  useEffect(() => {
    // Only agents/admins need the customer dropdown
    if (!isCustomer) {
      customerApi.list().then((res) => setCustomers(res.data)).catch(() => {});
    }
  }, [isCustomer]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setFieldErrors((fe) => ({ ...fe, [key]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!isCustomer && !form.customer) errs.customer = 'Please select a customer';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setLoading(true);
    setError('');
    try {
      const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean);
      const payload = { title: form.title, description: form.description, priority: form.priority, category: form.category, tags };
      if (!isCustomer) payload.customer = form.customer;

      const res = await ticketApi.create(payload);
      navigate(`/tickets/${res.data._id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 680 }}>
      <div style={{ marginBottom: 24, fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link to="/tickets" style={{ color: 'var(--accent)' }}>Tickets</Link>
        <span>›</span>
        <span>New Ticket</span>
      </div>

      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, letterSpacing: '-0.5px' }}>Create Ticket</h1>

      {error && <div style={{ marginBottom: 20 }}><ErrorMessage message={error} /></div>}

      <Card>
        <form onSubmit={submit}>
          <div style={FIELD_WRAP}>
            <label style={FIELD_LABEL}>Title *</label>
            <Input value={form.title} onChange={set('title')} placeholder="Brief summary of the issue" />
            {fieldErrors.title && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.title}</span>}
          </div>

          <div style={FIELD_WRAP}>
            <label style={FIELD_LABEL}>Description *</label>
            <Textarea
              value={form.description}
              onChange={set('description')}
              placeholder="Describe the issue in detail..."
              rows={5}
            />
            {fieldErrors.description && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.description}</span>}
          </div>

          {/* Customer selector — only for agents/admins */}
          {!isCustomer && (
            <div style={FIELD_WRAP}>
              <label style={FIELD_LABEL}>Customer *</label>
              <Select value={form.customer} onChange={set('customer')} style={{ width: '100%' }}>
                <option value="">Select a customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} — {c.email} {c.company ? `(${c.company})` : ''}
                  </option>
                ))}
              </Select>
              {fieldErrors.customer && <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{fieldErrors.customer}</span>}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: isCustomer ? '1fr' : '1fr 1fr', gap: 16 }}>
            {/* Priority — admin/agent only; customers always get 'medium' */}
            {!isCustomer && (
              <div style={FIELD_WRAP}>
                <label style={FIELD_LABEL}>Priority</label>
                <Select value={form.priority} onChange={set('priority')} style={{ width: '100%' }}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>
            )}

            <div style={FIELD_WRAP}>
              <label style={FIELD_LABEL}>Category</label>
              <Select value={form.category} onChange={set('category')} style={{ width: '100%' }}>
                <option value="billing">Billing</option>
                <option value="technical">Technical</option>
                <option value="account">Account</option>
                <option value="feature_request">Feature Request</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>

          <div style={FIELD_WRAP}>
            <label style={FIELD_LABEL}>Tags (comma-separated)</label>
            <Input value={form.tags} onChange={set('tags')} placeholder="e.g. login, billing, urgent" />
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button variant="secondary" type="button" onClick={() => navigate('/tickets')}>Cancel</Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Ticket'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
