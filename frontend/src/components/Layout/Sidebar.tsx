import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: '📊',
      path: '/dashboard',
      badge: null,
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: '📈',
      path: '/analytics',
      badge: null,
    },
    {
      id: 'traffic',
      label: 'Traffic Control',
      icon: '🚦',
      path: '/traffic',
      badge: '3',
    },
    {
      id: 'incidents',
      label: 'Incidents',
      icon: '🚨',
      path: '/incidents',
      badge: '12',
    },
    {
      id: 'predictions',
      label: 'Predictions',
      icon: '🔮',
      path: '/predictions',
      badge: null,
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: '📋',
      path: '/reports',
      badge: null,
    },
    {
      id: 'iot',
      label: 'IoT Devices',
      icon: '📡',
      path: '/iot',
      badge: '45',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: '⚙️',
      path: '/settings',
      badge: null,
    },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">🚗</div>
        {!collapsed && (
          <div className="logo-text">
            <span className="logo-title">Smart Traffic</span>
            <span className="logo-subtitle">Optimizer</span>
          </div>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-nav">
        <ul className="nav-list">
          {menuItems.map((item) => (
            <li key={item.id} className="nav-item">
              <Link
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <span className="nav-icon">{item.icon}</span>
                {!collapsed && (
                  <>
                    <span className="nav-label">{item.label}</span>
                    {item.badge && (
                      <span className="nav-badge">{item.badge}</span>
                    )}
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Sidebar Footer */}
      <div className="sidebar-footer">
        {!collapsed && (
          <div className="sidebar-info">
            <div className="system-status">
              <div className="status-indicator online"></div>
              <span>System Online</span>
            </div>
            <div className="version-info">
              v2.1.4
            </div>
          </div>
        )}
      </div>

      {/* Toggle Button */}
      <button
        className="sidebar-toggle"
        onClick={onToggle}
        title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
      >
        {collapsed ? '→' : '←'}
      </button>
    </aside>
  );
};
