const BASE = '/api';

function getToken() {
  return localStorage.getItem('sd_token');
}

async function request(path, options = {}) {
  const token = getToken();

  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();

  if (!res.ok) {
    const msg = data?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return data;
}

// ── Auth ─────────────────────────────────────────────────────────
export const authApi = {
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
};

// ── Tickets ──────────────────────────────────────────────────────
export const ticketApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
    ).toString();
    return request(`/tickets${qs ? `?${qs}` : ''}`);
  },
  get: (id) => request(`/tickets/${id}`),
  create: (body) => request('/tickets', { method: 'POST', body }),
  updateStatus: (id, body) => request(`/tickets/${id}/status`, { method: 'PATCH', body }),
  updatePriority: (id, body) => request(`/tickets/${id}/priority`, { method: 'PATCH', body }),
  assign: (id, body) => request(`/tickets/${id}/assign`, { method: 'PATCH', body }),
  addMessage: (id, body) => request(`/tickets/${id}/messages`, { method: 'POST', body }),
  generateInsight: (id) => request(`/tickets/${id}/ai-insight`, { method: 'POST' }),
  editInsight: (id, body) => request(`/tickets/${id}/ai-insight`, { method: 'PATCH', body }),
};

// ── Agents ───────────────────────────────────────────────────────
export const agentApi = {
  list: () => request('/agents'),
  create: (body) => request('/agents', { method: 'POST', body }),
};

// ── Customers ────────────────────────────────────────────────────
export const customerApi = {
  list: () => request('/customers'),
};

// ── Stats ─────────────────────────────────────────────────────────
export const statsApi = {
  get: (mine = false) => request(`/stats${mine ? '?mine=true' : ''}`),
};
