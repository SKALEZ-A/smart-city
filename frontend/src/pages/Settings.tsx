import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/Layout/DashboardLayout';
import { UserProfileSettings } from '../components/Settings/UserProfileSettings';
import { NotificationSettings } from '../components/Settings/NotificationSettings';
import { SystemSettings } from '../components/Settings/SystemSettings';
import { SecuritySettings } from '../components/Settings/SecuritySettings';
import { IntegrationSettings } from '../components/Settings/IntegrationSettings';
import { useUserSettings } from '../hooks/useUserSettings';
import { useSystemSettings } from '../hooks/useSystemSettings';

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'system' | 'security' | 'integrations'>('profile');

  const { userSettings, loading: userLoading, updateUserSettings } = useUserSettings();
  const { systemSettings, loading: systemLoading, updateSystemSettings } = useSystemSettings();

  const tabs = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'system', label: 'System', icon: '⚙️' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'integrations', label: 'Integrations', icon: '🔗' },
  ];

  const handleTabChange = (tabId: typeof activeTab) => {
    setActiveTab(tabId);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <UserProfileSettings
            settings={userSettings}
            loading={userLoading}
            onUpdate={updateUserSettings}
          />
        );
      case 'notifications':
        return (
          <NotificationSettings
            settings={userSettings?.notifications}
            loading={userLoading}
            onUpdate={updateUserSettings}
          />
        );
      case 'system':
        return (
          <SystemSettings
            settings={systemSettings}
            loading={systemLoading}
            onUpdate={updateSystemSettings}
          />
        );
      case 'security':
        return (
          <SecuritySettings
            settings={userSettings?.security}
            loading={userLoading}
            onUpdate={updateUserSettings}
          />
        );
      case 'integrations':
        return (
          <IntegrationSettings
            settings={systemSettings?.integrations}
            loading={systemLoading}
            onUpdate={updateSystemSettings}
          />
        );
      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="settings-container">
        {/* Header */}
        <div className="settings-header">
          <h1>Settings & Configuration</h1>
          <p>Manage your account preferences and system configuration</p>
        </div>

        {/* Settings Navigation */}
        <div className="settings-navigation">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as typeof activeTab)}
              className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Settings Content */}
        <div className="settings-content">
          {renderActiveTab()}
        </div>

        {/* Settings Footer */}
        <div className="settings-footer">
          <div className="settings-info">
            <div className="info-item">
              <span className="info-label">Last Updated:</span>
              <span className="info-value">
                {userSettings?.lastUpdated ? new Date(userSettings.lastUpdated).toLocaleString() : 'Never'}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Version:</span>
              <span className="info-value">v2.1.4</span>
            </div>
            <div className="info-item">
              <span className="info-label">API Status:</span>
              <span className="info-value status-online">Online</span>
            </div>
          </div>

          <div className="settings-actions">
            <button className="action-btn secondary">Reset to Defaults</button>
            <button className="action-btn primary">Save Changes</button>
          </div>
        </div>

        {/* System Health */}
        <div className="system-health">
          <h3>System Health</h3>
          <div className="health-metrics">
            <div className="health-item">
              <span className="health-label">Database:</span>
              <span className="health-status healthy">Healthy</span>
            </div>
            <div className="health-item">
              <span className="health-label">AI Engine:</span>
              <span className="health-status healthy">Healthy</span>
            </div>
            <div className="health-item">
              <span className="health-label">IoT Network:</span>
              <span className="health-status warning">Warning</span>
            </div>
            <div className="health-item">
              <span className="health-label">Cache:</span>
              <span className="health-status healthy">Healthy</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
