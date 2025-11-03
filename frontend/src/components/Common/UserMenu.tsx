import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  lastLogin: Date;
}

interface UserMenuProps {
  user: User | null;
  onLogout: () => void;
}

export const UserMenu: React.FC<UserMenuProps> = ({ user, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const menuItems = [
    {
      id: 'profile',
      label: 'Profile',
      icon: '👤',
      path: '/profile',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: '⚙️',
      path: '/settings',
    },
    {
      id: 'help',
      label: 'Help & Support',
      icon: '❓',
      path: '/help',
    },
    {
      id: 'feedback',
      label: 'Send Feedback',
      icon: '💬',
      action: () => console.log('Open feedback modal'),
    },
  ];

  const handleMenuItemClick = (item: typeof menuItems[0]) => {
    setIsOpen(false);
    if (item.action) {
      item.action();
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'operator':
        return 'Traffic Operator';
      case 'analyst':
        return 'Data Analyst';
      case 'viewer':
        return 'Viewer';
      default:
        return 'User';
    }
  };

  if (!user) {
    return (
      <div className="user-menu">
        <button className="login-btn">Login</button>
      </div>
    );
  }

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        className="user-btn"
        onClick={() => setIsOpen(!isOpen)}
        title={`${user.name} (${getRoleDisplayName(user.role)})`}
      >
        <div className="user-avatar">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} />
          ) : (
            <span className="user-initials">{getInitials(user.name)}</span>
          )}
        </div>
        <div className="user-info">
          <span className="user-name">{user.name}</span>
          <span className="user-role">{getRoleDisplayName(user.role)}</span>
        </div>
        <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="user-dropdown">
          {/* User Info Header */}
          <div className="user-header">
            <div className="user-avatar-large">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} />
              ) : (
                <span className="user-initials-large">{getInitials(user.name)}</span>
              )}
            </div>
            <div className="user-details">
              <div className="user-name-large">{user.name}</div>
              <div className="user-email">{user.email}</div>
              <div className="user-role-badge">{getRoleDisplayName(user.role)}</div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="user-menu-items">
            {menuItems.map((item) => (
              <div key={item.id} className="menu-item">
                {item.path ? (
                  <Link
                    to={item.path}
                    className="menu-link"
                    onClick={() => handleMenuItemClick(item)}
                  >
                    <span className="menu-icon">{item.icon}</span>
                    <span className="menu-label">{item.label}</span>
                  </Link>
                ) : (
                  <button
                    className="menu-link"
                    onClick={() => handleMenuItemClick(item)}
                  >
                    <span className="menu-icon">{item.icon}</span>
                    <span className="menu-label">{item.label}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="menu-divider"></div>

          {/* Logout */}
          <div className="menu-item logout">
            <button
              className="menu-link logout-btn"
              onClick={() => {
                setIsOpen(false);
                onLogout();
              }}
            >
              <span className="menu-icon">🚪</span>
              <span className="menu-label">Logout</span>
            </button>
          </div>

          {/* Footer Info */}
          <div className="menu-footer">
            <div className="last-login">
              Last login: {user.lastLogin.toLocaleDateString()}
            </div>
            <div className="session-info">
              Session expires in 2 hours
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
