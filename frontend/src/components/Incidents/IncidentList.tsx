import React, { useState, useMemo } from 'react';

interface Incident {
  id: string;
  type: 'accident' | 'construction' | 'hazard' | 'congestion' | 'weather';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: string;
  coordinates: [number, number];
  reportedAt: Date;
  estimatedResolution: Date;
  status: 'active' | 'resolved' | 'investigating';
  affectedRoutes: string[];
  responders: string[];
  updates: {
    timestamp: Date;
    message: string;
    author: string;
  }[];
}

interface IncidentListProps {
  incidents: Incident[] | null;
  loading: boolean;
  maxItems?: number;
}

export const IncidentList: React.FC<IncidentListProps> = ({
  incidents,
  loading,
  maxItems = 10,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved'>('active');
  const [sortBy, setSortBy] = useState<'time' | 'severity' | 'type'>('time');
  const [selectedIncident, setSelectedIncident] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Mock incidents data
  const mockIncidents: Incident[] = [
    {
      id: 'INC-001',
      type: 'accident',
      severity: 'high',
      title: 'Multi-vehicle collision on Highway 101',
      description: 'Three vehicles involved in chain reaction accident. Emergency services on scene.',
      location: 'Highway 101 Northbound, Mile 45',
      coordinates: [40.7128, -74.0060],
      reportedAt: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
      estimatedResolution: new Date(Date.now() + 1000 * 60 * 45), // 45 minutes from now
      status: 'active',
      affectedRoutes: ['Highway 101 NB', 'Exit 45', 'Exit 46'],
      responders: ['Fire Department Unit 12', 'Police Unit 5', 'Tow Truck Service'],
      updates: [
        {
          timestamp: new Date(Date.now() - 1000 * 60 * 15),
          message: 'Incident reported by traffic camera system',
          author: 'System',
        },
        {
          timestamp: new Date(Date.now() - 1000 * 60 * 10),
          message: 'Emergency services dispatched',
          author: 'Dispatch Center',
        },
      ],
    },
    {
      id: 'INC-002',
      type: 'construction',
      severity: 'medium',
      title: 'Road maintenance on Bridge Street',
      description: 'Scheduled lane closure for bridge repairs. Expect delays of 10-15 minutes.',
      location: 'Bridge Street between 5th and 6th Ave',
      coordinates: [40.7282, -73.7949],
      reportedAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      estimatedResolution: new Date(Date.now() + 1000 * 60 * 60 * 4), // 4 hours from now
      status: 'active',
      affectedRoutes: ['Bridge Street', '5th Avenue', '6th Avenue'],
      responders: ['City Works Department'],
      updates: [
        {
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
          message: 'Construction work authorized and flagged',
          author: 'City Works',
        },
      ],
    },
    {
      id: 'INC-003',
      type: 'weather',
      severity: 'medium',
      title: 'Heavy fog reducing visibility',
      description: 'Dense fog causing reduced visibility on coastal roads. Speed limits reduced.',
      location: 'Coastal Highway sections 20-30',
      coordinates: [40.7589, -73.9851],
      reportedAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
      estimatedResolution: new Date(Date.now() + 1000 * 60 * 60 * 2), // 2 hours from now
      status: 'active',
      affectedRoutes: ['Coastal Highway', 'Ocean Drive'],
      responders: ['Weather Monitoring Service'],
      updates: [
        {
          timestamp: new Date(Date.now() - 1000 * 60 * 30),
          message: 'Fog alert issued, speed limits reduced to 45 km/h',
          author: 'Traffic Control',
        },
      ],
    },
  ];

  const incidentData = incidents || mockIncidents;

  // Filter and sort incidents
  const filteredIncidents = useMemo(() => {
    let filtered = incidentData;

    // Apply status filter
    if (filter !== 'all') {
      filtered = filtered.filter(incident => incident.status === filter);
    }

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(incident =>
        incident.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        incident.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        incident.type.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'time':
          return b.reportedAt.getTime() - a.reportedAt.getTime();
        case 'severity':
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          return severityOrder[b.severity] - severityOrder[a.severity];
        case 'type':
          return a.type.localeCompare(b.type);
        default:
          return 0;
      }
    });

    return filtered.slice(0, maxItems);
  }, [incidentData, filter, sortBy, searchQuery, maxItems]);

  const getIncidentIcon = (type: Incident['type']) => {
    switch (type) {
      case 'accident':
        return '🚗';
      case 'construction':
        return '🚧';
      case 'hazard':
        return '⚠️';
      case 'congestion':
        return '🚦';
      case 'weather':
        return '🌧️';
      default:
        return '🚨';
    }
  };

  const getSeverityColor = (severity: Incident['severity']) => {
    switch (severity) {
      case 'critical':
        return 'critical';
      case 'high':
        return 'high';
      case 'medium':
        return 'medium';
      case 'low':
        return 'low';
      default:
        return 'low';
    }
  };

  const getStatusColor = (status: Incident['status']) => {
    switch (status) {
      case 'active':
        return 'active';
      case 'resolved':
        return 'resolved';
      case 'investigating':
        return 'investigating';
      default:
        return 'active';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  if (loading) {
    return (
      <div className="incident-list loading">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="incident-item loading">
            <div className="incident-header loading"></div>
            <div className="incident-content loading"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="incident-list">
      {/* List Controls */}
      <div className="incident-controls">
        <div className="control-group">
          <input
            type="text"
            placeholder="Search incidents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="control-group">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="filter-select"
          >
            <option value="all">All Incidents</option>
            <option value="active">Active Only</option>
            <option value="resolved">Resolved Only</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="sort-select"
          >
            <option value="time">Sort by Time</option>
            <option value="severity">Sort by Severity</option>
            <option value="type">Sort by Type</option>
          </select>
        </div>
      </div>

      {/* Incident Items */}
      <div className="incident-items">
        {filteredIncidents.length === 0 ? (
          <div className="no-incidents">
            <div className="no-incidents-icon">✅</div>
            <p>No incidents found matching your criteria</p>
          </div>
        ) : (
          filteredIncidents.map((incident) => (
            <div
              key={incident.id}
              className={`incident-item ${selectedIncident === incident.id ? 'expanded' : ''}`}
              onClick={() => setSelectedIncident(
                selectedIncident === incident.id ? null : incident.id
              )}
            >
              {/* Incident Header */}
              <div className="incident-header">
                <div className="incident-icon">
                  {getIncidentIcon(incident.type)}
                </div>

                <div className="incident-main">
                  <div className="incident-title-row">
                    <h4 className="incident-title">{incident.title}</h4>
                    <div className={`incident-severity ${getSeverityColor(incident.severity)}`}>
                      {incident.severity.toUpperCase()}
                    </div>
                  </div>

                  <div className="incident-meta">
                    <span className="incident-location">📍 {incident.location}</span>
                    <span className="incident-time">🕒 {formatTimeAgo(incident.reportedAt)}</span>
                    <span className={`incident-status ${getStatusColor(incident.status)}`}>
                      {incident.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="incident-actions">
                  <button className="expand-btn">
                    {selectedIncident === incident.id ? '−' : '+'}
                  </button>
                </div>
              </div>

              {/* Incident Details (Expanded) */}
              {selectedIncident === incident.id && (
                <div className="incident-details">
                  <div className="detail-section">
                    <h5>Description</h5>
                    <p>{incident.description}</p>
                  </div>

                  <div className="detail-section">
                    <h5>Affected Routes</h5>
                    <div className="routes-list">
                      {incident.affectedRoutes.map((route, index) => (
                        <span key={index} className="route-tag">{route}</span>
                      ))}
                    </div>
                  </div>

                  <div className="detail-section">
                    <h5>Responders</h5>
                    <div className="responders-list">
                      {incident.responders.map((responder, index) => (
                        <span key={index} className="responder-tag">{responder}</span>
                      ))}
                    </div>
                  </div>

                  <div className="detail-section">
                    <h5>Estimated Resolution</h5>
                    <p>{incident.estimatedResolution.toLocaleString()}</p>
                  </div>

                  <div className="detail-section">
                    <h5>Updates</h5>
                    <div className="updates-list">
                      {incident.updates.map((update, index) => (
                        <div key={index} className="update-item">
                          <div className="update-header">
                            <span className="update-author">{update.author}</span>
                            <span className="update-time">{formatTimeAgo(update.timestamp)}</span>
                          </div>
                          <p className="update-message">{update.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="detail-actions">
                    <button className="action-btn primary">View on Map</button>
                    <button className="action-btn secondary">Add Update</button>
                    <button className="action-btn danger">Mark Resolved</button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Load More */}
      {incidentData.length > maxItems && (
        <div className="load-more">
          <button className="load-more-btn">
            Load More Incidents ({incidentData.length - maxItems} remaining)
          </button>
        </div>
      )}
    </div>
  );
};
