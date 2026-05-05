import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AGENT_NAV = [
  { to: '/', label: 'Dashboard', icon: '◼', matchExact: true },
  { to: '/tickets', label: 'Tickets', icon: '🎫', matchExact: true },
];

const ADMIN_NAV = [
  { to: '/', label: 'Dashboard', icon: '◼', matchExact: true },
  { to: '/tickets', label: 'Tickets', icon: '🎫', matchExact: true },
  { to: '/agents', label: 'Agents', icon: '👥', matchExact: false },
];

const CUSTOMER_NAV = [
  { to: '/', label: 'Dashboard', icon: '◼', matchExact: true },
  { to: '/tickets', label: 'Tickets', icon: '🎫', matchExact: true },
  { to: '/tickets/new', label: 'New Ticket', icon: '✚', matchExact: true },
];

function getNavItems(role) {
  if (role === 'admin') return ADMIN_NAV;
  if (role === 'customer') return CUSTOMER_NAV;
  return AGENT_NAV;
}

function SidebarLink({ item }) {
  const location = useLocation();
  const path = item.to.split('?')[0];

  let isActive;
  if (item.matchExact) {
    isActive = location.pathname === path;
  } else {
    isActive = location.pathname.startsWith(path);
  }

  return (
    <Link
      to={item.to}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '9px 20px', fontSize: 13, fontWeight: 500,
        color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
        background: isActive ? 'var(--accent-subtle)' : 'transparent',
        borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        transition: 'all 0.15s',
      }}
    >
      <span>{item.icon}</span> {item.label}
    </Link>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.trim().split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  const navItems = getNavItems(user?.role);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: 220,
        background: 'var(--bg-card)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100,
      }}>
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
            <span style={{ color: 'var(--accent)' }}>Support</span>Desk
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Ticket Dashboard</div>
        </div>

        <nav style={{ padding: '12px 0', flex: 1 }}>
          {navItems.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
        </nav>

        {/* Logged-in user + logout */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%',
              background: 'var(--accent-subtle)', color: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name || 'Unknown'}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {user?.role || '—'}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '6px 10px', fontSize: 12,
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)',
              cursor: 'pointer', textAlign: 'left',
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main style={{ marginLeft: 220, flex: 1, minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
