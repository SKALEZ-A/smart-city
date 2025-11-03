import React, { useState, useEffect } from 'react';
import { NotificationDropdown } from '../Common/NotificationDropdown';
import { UserMenu } from '../Common/UserMenu';
import { SearchBar } from '../Common/SearchBar';

interface HeaderProps {
  user: any;
  onLogout: () => void;
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout, onMenuClick }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [notifications, setNotifications] = useState([]);

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // Mock notifications - in real app, this would come from API
  useEffect(() => {
    setNotifications([
      {
        id: '1',
        type: 'incident',
        title: 'Traffic Incident Reported',
        message: 'Major accident on Highway 101',
        timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
        read: false,
      },
      {
        id: '2',
        type: 'system',
        title: 'AI Model Updated',
        message: 'Traffic prediction accuracy improved by 2.3%',
        timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
        read: false,
      },
      {
        id: '3',
        type: 'maintenance',
        title: 'IoT Device Maintenance',
        message: 'Sensor #T-045 requires calibration',
        timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
        read: true,
      },
    ]);
  }, []);

  const handleNotificationRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="dashboard-header">
      <div className="header-left">
        {/* Mobile menu button */}
        <button
          className="menu-toggle"
          onClick={onMenuClick}
          aria-label="Toggle sidebar"
        >
          ☰
        </button>

        {/* Search bar */}
        <SearchBar
          placeholder="Search traffic data, incidents, zones..."
          onSearch={(query) => console.log('Search:', query)}
        />
      </div>

      <div className="header-center">
        {/* Current time and status */}
        <div className="header-status">
          <div className="current-time">
            {currentTime.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            })}
          </div>
          <div className="system-status">
            <div className="status-dot online"></div>
            <span>All Systems Operational</span>
          </div>
        </div>
      </div>

      <div className="header-right">
        {/* Quick actions */}
        <div className="header-actions">
          <button
            className="action-btn"
            title="Emergency Mode"
            onClick={() => console.log('Emergency mode activated')}
          >
            🚨
          </button>

          <button
            className="action-btn"
            title="Refresh Data"
            onClick={() => console.log('Refreshing data...')}
          >
            🔄
          </button>
        </div>

        {/* Notifications */}
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          onNotificationRead={handleNotificationRead}
        />

        {/* User menu */}
        <UserMenu
          user={user}
          onLogout={onLogout}
        />
      </div>
    </header>
  );
};
