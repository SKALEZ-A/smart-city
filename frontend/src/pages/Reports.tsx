import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/Layout/DashboardLayout';
import { ReportGenerator } from '../components/Reports/ReportGenerator';
import { ReportViewer } from '../components/Reports/ReportViewer';
import { ScheduledReports } from '../components/Reports/ScheduledReports';
import { ReportTemplates } from '../components/Reports/ReportTemplates';
import { useReports } from '../hooks/useReports';
import { useReportTemplates } from '../hooks/useReportTemplates';

export const Reports: React.FC = () => {
  const [activeView, setActiveView] = useState<'generate' | 'view' | 'scheduled' | 'templates'>('generate');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  const { reports, loading, generateReport, downloadReport } = useReports();
  const { templates, loading: templatesLoading } = useReportTemplates();

  const views = [
    { id: 'generate', label: 'Generate Report', icon: '📊' },
    { id: 'view', label: 'View Reports', icon: '👁️' },
    { id: 'scheduled', label: 'Scheduled', icon: '⏰' },
    { id: 'templates', label: 'Templates', icon: '📋' },
  ];

  const handleViewChange = (viewId: typeof activeView) => {
    setActiveView(viewId);
  };

  const handleReportGeneration = async (config: any) => {
    await generateReport(config);
  };

  const handleReportDownload = async (reportId: string, format: 'pdf' | 'excel' | 'csv') => {
    await downloadReport(reportId, format);
  };

  const renderActiveView = () => {
    switch (activeView) {
      case 'generate':
        return (
          <ReportGenerator
            onGenerate={handleReportGeneration}
            templates={templates}
            loading={templatesLoading}
          />
        );
      case 'view':
        return (
          <ReportViewer
            reports={reports}
            loading={loading}
            onDownload={handleReportDownload}
            onSelect={setSelectedReport}
            selectedReport={selectedReport}
          />
        );
      case 'scheduled':
        return (
          <ScheduledReports
            reports={reports?.filter(r => r.scheduled)}
            loading={loading}
            onEdit={(reportId) => console.log('Edit scheduled report:', reportId)}
            onDelete={(reportId) => console.log('Delete scheduled report:', reportId)}
          />
        );
      case 'templates':
        return (
          <ReportTemplates
            templates={templates}
            loading={templatesLoading}
            onCreate={() => console.log('Create new template')}
            onEdit={(templateId) => console.log('Edit template:', templateId)}
            onDelete={(templateId) => console.log('Delete template:', templateId)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="reports-container">
        {/* Header */}
        <div className="reports-header">
          <h1>Reports & Analytics</h1>
          <p>Generate, view, and manage comprehensive traffic reports</p>
        </div>

        {/* Reports Navigation */}
        <div className="reports-navigation">
          {views.map((view) => (
            <button
              key={view.id}
              onClick={() => handleViewChange(view.id as typeof activeView)}
              className={`reports-tab ${activeView === view.id ? 'active' : ''}`}
            >
              <span className="tab-icon">{view.icon}</span>
              <span className="tab-label">{view.label}</span>
            </button>
          ))}
        </div>

        {/* Reports Content */}
        <div className="reports-content">
          {renderActiveView()}
        </div>

        {/* Quick Stats */}
        <div className="reports-stats">
          <div className="stat-card">
            <div className="stat-icon">📄</div>
            <div className="stat-content">
              <div className="stat-value">{reports?.length || 0}</div>
              <div className="stat-label">Total Reports</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⏰</div>
            <div className="stat-content">
              <div className="stat-value">
                {reports?.filter(r => r.scheduled).length || 0}
              </div>
              <div className="stat-label">Scheduled Reports</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📋</div>
            <div className="stat-content">
              <div className="stat-value">{templates?.length || 0}</div>
              <div className="stat-label">Templates</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💾</div>
            <div className="stat-content">
              <div className="stat-value">2.4GB</div>
              <div className="stat-label">Storage Used</div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="recent-activity">
          <h3>Recent Report Activity</h3>
          <div className="activity-list">
            {reports?.slice(0, 5).map((report) => (
              <div key={report.id} className="activity-item">
                <div className="activity-icon">📊</div>
                <div className="activity-content">
                  <div className="activity-title">{report.title}</div>
                  <div className="activity-meta">
                    Generated {new Date(report.createdAt).toLocaleDateString()} •
                    {report.size} • {report.format.toUpperCase()}
                  </div>
                </div>
                <div className="activity-actions">
                  <button onClick={() => handleReportDownload(report.id, 'pdf')}>
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
