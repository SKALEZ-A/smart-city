# Smart City Traffic Optimizer API Reference

## Overview

The Smart City Traffic Optimizer API provides comprehensive endpoints for managing traffic data, predictions, optimizations, analytics, and real-time updates. This document serves as the complete API reference.

## Base URL
```
Production: https://api.smartcitytraffic.com
Development: http://localhost:3000
```

## Authentication

All API requests require authentication using JWT tokens.

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Authentication Endpoints

#### POST /api/auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "admin"
    },
    "token": "jwt_token_here",
    "refreshToken": "refresh_token_here",
    "expiresIn": 3600
  }
}
```

#### POST /api/auth/refresh
Refresh JWT token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "refresh_token_here"
}
```

#### POST /api/auth/logout
Invalidate JWT token.

## Traffic Data API

### GET /api/traffic/data
Retrieve traffic data with filtering options.

**Query Parameters:**
- `limit` (number): Maximum number of records (default: 100, max: 1000)
- `offset` (number): Pagination offset (default: 0)
- `intersectionIds` (string): Comma-separated intersection IDs
- `startDate` (string): ISO 8601 start date
- `endDate` (string): ISO 8601 end date
- `congestionLevels` (string): Comma-separated congestion levels
- `includeWeather` (boolean): Include weather data
- `includeIncidents` (boolean): Include incident data
- `sortBy` (string): Sort field (timestamp, vehicleCount, congestionLevel)
- `sortOrder` (string): Sort order (asc, desc)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "intersectionId": "intersection-001",
      "timestamp": "2024-01-01T10:00:00Z",
      "vehicleCount": 150,
      "averageSpeed": 35.5,
      "congestionLevel": "medium",
      "queueLength": 25,
      "travelTime": 85,
      "weatherCondition": "clear",
      "temperature": 22.5,
      "humidity": 65,
      "incidentDetected": false,
      "airQualityData": {
        "aqi": 45,
        "pm25": 12.5,
        "pm10": 18.2,
        "no2": 15.8,
        "co": 0.3,
        "o3": 28.5,
        "so2": 2.1
      },
      "noiseLevel": 68.5,
      "energyConsumption": 125.5,
      "carbonEmissions": 85.2,
      "metadata": {
        "dataSource": "sensor",
        "processingTime": 45,
        "dataQuality": 92
      }
    }
  ],
  "total": 1250,
  "hasMore": true,
  "timestamp": "2024-01-01T10:05:00Z"
}
```

### GET /api/traffic/data/realtime
Get real-time traffic data stream.

**WebSocket Connection:**
```javascript
const socket = io('https://api.smartcitytraffic.com', {
  transports: ['websocket'],
  query: {
    token: 'jwt_token_here'
  }
});

socket.on('traffic_update', (data) => {
  console.log('Real-time traffic update:', data);
});

socket.on('incident_update', (data) => {
  console.log('Incident update:', data);
});
```

**WebSocket Events:**
- `traffic_update`: Real-time traffic data updates
- `incident_update`: Incident reports and updates
- `prediction_update`: Traffic prediction updates
- `system_update`: System status updates

### GET /api/traffic/data/historical
Retrieve historical traffic data with aggregation.

**Query Parameters:**
- `intersectionIds` (string): Required, comma-separated intersection IDs
- `startDate` (string): Required, ISO 8601 start date
- `endDate` (string): Required, ISO 8601 end date
- `granularity` (string): Aggregation level (5min, 15min, 1hour, 1day, 1week)
- `aggregation` (string): Aggregation method (avg, sum, min, max, count)
- `metrics` (string): Comma-separated metrics to include

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "timestamp": "2024-01-01T10:00:00Z",
      "intersectionId": "intersection-001",
      "vehicleCount": {
        "avg": 145.2,
        "min": 89,
        "max": 234,
        "count": 12
      },
      "averageSpeed": {
        "avg": 34.8,
        "min": 12.5,
        "max": 65.2,
        "count": 12
      },
      "congestionLevel": "medium",
      "incidents": 0,
      "weatherSummary": {
        "dominantCondition": "clear",
        "avgTemperature": 22.1,
        "avgHumidity": 64.5
      }
    }
  ],
  "summary": {
    "totalRecords": 1440,
    "dateRange": {
      "start": "2024-01-01T00:00:00Z",
      "end": "2024-01-02T00:00:00Z"
    },
    "intersections": 1,
    "dataQuality": 94.2
  },
  "trends": [
    {
      "metric": "vehicleCount",
      "direction": "up",
      "magnitude": 12.5,
      "confidence": 85,
      "timeframe": "1day",
      "influencingFactors": ["rush_hour", "weather_clear"]
    }
  ]
}
```

### POST /api/traffic/data
Create new traffic data record (Admin only).

**Request Body:**
```json
{
  "intersectionId": "intersection-001",
  "vehicleCount": 150,
  "averageSpeed": 35.5,
  "congestionLevel": "medium",
  "queueLength": 25,
  "travelTime": 85,
  "weatherCondition": "clear",
  "temperature": 22.5,
  "humidity": 65,
  "incidentDetected": false,
  "airQualityData": {
    "aqi": 45,
    "pm25": 12.5,
    "pm10": 18.2,
    "no2": 15.8,
    "co": 0.3,
    "o3": 28.5,
    "so2": 2.1
  },
  "noiseLevel": 68.5,
  "energyConsumption": 125.5,
  "carbonEmissions": 85.2
}
```

## Intersections API

### GET /api/traffic/intersections
Retrieve all intersections with optional filtering.

**Query Parameters:**
- `status` (string): Filter by status (active, inactive, maintenance)
- `limit` (number): Maximum number of records
- `offset` (number): Pagination offset
- `bbox` (string): Bounding box filter (minLng,minLat,maxLng,maxLat)
- `search` (string): Text search in intersection names

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "intersection-001",
      "name": "Main St & Central Ave",
      "location": {
        "type": "Point",
        "coordinates": [-74.0060, 40.7128]
      },
      "status": "active",
      "trafficLightCount": 4,
      "cameraCount": 2,
      "sensorCount": 3,
      "lastOptimizedAt": "2024-01-01T09:30:00Z",
      "createdAt": "2023-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T09:30:00Z"
    }
  ],
  "total": 150,
  "hasMore": false
}
```

### GET /api/traffic/intersections/{id}
Get detailed information about a specific intersection.

**Response:**
```json
{
  "success": true,
  "data": {
    "intersection": {
      "id": "intersection-001",
      "name": "Main St & Central Ave",
      "location": {
        "type": "Point",
        "coordinates": [-74.0060, 40.7128]
      },
      "status": "active",
      "trafficLightCount": 4,
      "cameraCount": 2,
      "sensorCount": 3,
      "lastOptimizedAt": "2024-01-01T09:30:00Z"
    },
    "currentTraffic": {
      "id": "traffic-123",
      "timestamp": "2024-01-01T10:00:00Z",
      "vehicleCount": 150,
      "averageSpeed": 35.5,
      "congestionLevel": "medium",
      "incidentDetected": false
    },
    "historicalData": [
      {
        "timestamp": "2024-01-01T09:00:00Z",
        "vehicleCount": 142,
        "averageSpeed": 38.2,
        "congestionLevel": "low"
      }
    ],
    "predictions": [
      {
        "timestamp": "2024-01-01T10:15:00Z",
        "predictedVehicleCount": 175,
        "predictedSpeed": 32.1,
        "predictedCongestion": "high",
        "confidence": 84
      }
    ],
    "facilities": {
      "trafficLights": [
        {
          "id": "tl-001",
          "status": "operational",
          "lastMaintenance": "2024-01-01T08:00:00Z"
        }
      ],
      "cameras": [
        {
          "id": "cam-001",
          "status": "online",
          "resolution": "1080p"
        }
      ],
      "sensors": [
        {
          "id": "sensor-001",
          "type": "traffic_flow",
          "status": "active"
        }
      ]
    }
  }
}
```

### GET /api/traffic/intersections/search
Search intersections by text query.

**Query Parameters:**
- `q` (string): Required, search query
- `limit` (number): Maximum results (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "intersection-001",
      "name": "Main St & Central Ave",
      "location": {
        "type": "Point",
        "coordinates": [-74.0060, 40.7128]
      },
      "relevanceScore": 0.95
    }
  ]
}
```

### POST /api/traffic/intersections
Create new intersection (Admin only).

**Request Body:**
```json
{
  "name": "New Intersection",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "trafficLightCount": 4,
  "cameraCount": 2,
  "sensorCount": 3
}
```

### PUT /api/traffic/intersections/{id}
Update intersection details (Admin only).

**Request Body:**
```json
{
  "name": "Updated Intersection Name",
  "status": "maintenance",
  "trafficLightCount": 5
}
```

## Predictions API

### GET /api/traffic/predictions/{intersectionId}
Get traffic predictions for a specific intersection.

**Query Parameters:**
- `hoursAhead` (number): Prediction horizon in hours (default: 24, max: 168)
- `includeConfidence` (boolean): Include confidence intervals (default: true)
- `modelType` (string): Model to use (lstm, rf, gb, ensemble)

**Response:**
```json
{
  "success": true,
  "data": {
    "intersectionId": "intersection-001",
    "predictions": [
      {
        "timestamp": "2024-01-01T11:00:00Z",
        "predictedVehicleCount": 175,
        "predictedAverageSpeed": 32.1,
        "predictedCongestionLevel": "high",
        "predictedTravelTime": 95,
        "confidence": 84,
        "factors": ["rush_hour", "historical_pattern"],
        "confidenceInterval": {
          "lower": 150,
          "upper": 200
        }
      }
    ],
    "modelUsed": "ensemble",
    "accuracy": {
      "overall": 87.5,
      "last24Hours": 89.2,
      "last7Days": 86.8
    },
    "generatedAt": "2024-01-01T10:05:00Z"
  }
}
```

### GET /api/traffic/predictions/batch
Get predictions for multiple intersections.

**Request Body:**
```json
{
  "intersectionIds": ["intersection-001", "intersection-002"],
  "hoursAhead": 12,
  "modelType": "ensemble"
}
```

### POST /api/traffic/predictions/train
Trigger model retraining (Admin only).

**Request Body:**
```json
{
  "intersectionIds": ["intersection-001"],
  "modelType": "ensemble",
  "trainingDataStart": "2023-12-01T00:00:00Z",
  "trainingDataEnd": "2024-01-01T00:00:00Z"
}
```

## Optimization API

### POST /api/traffic/optimize/signals
Optimize traffic signal timing.

**Request Body:**
```json
{
  "intersectionId": "intersection-001",
  "currentData": {
    "vehicleCount": 150,
    "congestionLevel": "medium",
    "queueLength": 25
  },
  "optimizationMode": "conservative" // conservative, aggressive, emergency
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "intersectionId": "intersection-001",
    "action": "extend_green",
    "duration": 30,
    "reason": "High traffic volume on main approach",
    "expectedImprovement": {
      "congestionReduction": 25,
      "travelTimeReduction": 45,
      "environmentalImpact": 2.1
    },
    "confidence": 85,
    "appliedAt": "2024-01-01T10:00:00Z"
  }
}
```

### POST /api/traffic/routes/optimize
Optimize route between two points.

**Request Body:**
```json
{
  "origin": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "destination": {
    "latitude": 40.7589,
    "longitude": -73.9851
  },
  "preferences": {
    "avoidHighways": false,
    "avoidTolls": true,
    "preferEco": true,
    "vehicleType": "car"
  },
  "departureTime": "2024-01-01T10:00:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "route": [
      { "latitude": 40.7128, "longitude": -74.0060 },
      { "latitude": 40.7150, "longitude": -74.0040 },
      { "latitude": 40.7589, "longitude": -73.9851 }
    ],
    "distance": 8500,
    "duration": 1200,
    "congestionLevel": "medium",
    "environmentalImpact": 2.3,
    "alternatives": [
      {
        "route": [...],
        "distance": 9200,
        "duration": 1100,
        "congestionLevel": "low",
        "environmentalImpact": 2.8
      }
    ],
    "optimizationApplied": true,
    "savings": {
      "time": 180,
      "emissions": 0.5
    }
  }
}
```

### GET /api/traffic/optimize/status
Get current optimization status.

**Response:**
```json
{
  "success": true,
  "data": {
    "activeOptimizations": 25,
    "pendingOptimizations": 5,
    "completedToday": 150,
    "successRate": 94.2,
    "averageResponseTime": 2.3,
    "systemLoad": 68.5
  }
}
```

## Analytics API

### POST /api/analytics/generate
Generate traffic analytics report.

**Request Body:**
```json
{
  "intersectionIds": ["intersection-001", "intersection-002"],
  "dateRange": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-01T23:59:59Z"
  },
  "metrics": ["vehicleCount", "averageSpeed", "congestionLevel"],
  "granularity": "1hour",
  "includeTrends": true,
  "includePredictions": true,
  "includeRecommendations": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalRecords": 2880,
      "dateRange": {
        "start": "2024-01-01T00:00:00Z",
        "end": "2024-01-01T23:59:59Z"
      },
      "intersectionsAnalyzed": 2,
      "dataQuality": 94.2
    },
    "metrics": {
      "vehicleCount": {
        "mean": 145.2,
        "median": 142.0,
        "standardDeviation": 45.8,
        "min": 12,
        "max": 345,
        "trend": "stable",
        "trendSlope": 0.2
      },
      "averageSpeed": {
        "mean": 34.8,
        "median": 35.2,
        "standardDeviation": 12.3,
        "min": 5.2,
        "max": 65.8,
        "trend": "down",
        "trendSlope": -0.15
      },
      "congestionLevel": {
        "distribution": {
          "low": 45.2,
          "medium": 38.7,
          "high": 14.5,
          "severe": 1.6
        },
        "averageLevel": 2.1,
        "peakHours": [
          { "hour": 8, "level": 3.2 },
          { "hour": 17, "level": 3.1 }
        ]
      }
    },
    "trends": [
      {
        "metric": "congestionLevel",
        "timeframe": "1day",
        "direction": "up",
        "magnitude": 8.5,
        "confidence": 78,
        "seasonalPattern": {
          "period": 24,
          "amplitude": 1.2,
          "phase": 8
        },
        "influencingFactors": ["rush_hour", "weather_rain"]
      }
    ],
    "anomalies": [
      {
        "timestamp": "2024-01-01T14:30:00Z",
        "metric": "vehicleCount",
        "deviation": 45.2,
        "severity": "high",
        "cause": "accident_reported"
      }
    ],
    "recommendations": [
      "Implement dynamic traffic signal timing during peak hours",
      "Increase public transportation frequency on high-congestion routes",
      "Install additional sensors at intersection-002 for better monitoring"
    ]
  }
}
```

### GET /api/analytics/reports
Get list of available analytics reports.

**Query Parameters:**
- `type` (string): Report type filter
- `dateFrom` (string): Start date filter
- `dateTo` (string): End date filter
- `limit` (number): Maximum results

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "report-001",
      "name": "Daily Traffic Summary",
      "type": "traffic_summary",
      "dateRange": {
        "start": "2024-01-01T00:00:00Z",
        "end": "2024-01-01T23:59:59Z"
      },
      "generatedAt": "2024-01-01T08:00:00Z",
      "fileSize": 2457600,
      "downloadUrl": "/api/analytics/reports/report-001/download"
    }
  ],
  "total": 25
}
```

### GET /api/analytics/reports/{id}/download
Download analytics report file.

**Query Parameters:**
- `format` (string): Export format (pdf, csv, json)

## Incidents API

### GET /api/traffic/incidents
Retrieve traffic incidents.

**Query Parameters:**
- `intersectionId` (string): Filter by intersection
- `status` (string): Comma-separated status values
- `severity` (string): Comma-separated severity values
- `type` (string): Comma-separated incident types
- `limit` (number): Maximum results
- `offset` (number): Pagination offset

**Response:**
```json
{
  "success": true,
  "data": {
    "incidents": [
      {
        "id": "incident-001",
        "intersectionId": "intersection-001",
        "type": "accident",
        "severity": "moderate",
        "description": "Two-vehicle collision at intersection",
        "status": "resolved",
        "location": {
          "latitude": 40.7128,
          "longitude": -74.0060
        },
        "reportedAt": "2024-01-01T10:15:00Z",
        "resolvedAt": "2024-01-01T11:30:00Z",
        "responseTime": 45,
        "estimatedImpact": {
          "duration": 75,
          "vehiclesAffected": 250
        }
      }
    ],
    "total": 15,
    "summary": {
      "byType": {
        "accident": 8,
        "construction": 3,
        "breakdown": 2,
        "emergency": 1,
        "congestion": 1
      },
      "byStatus": {
        "active": 3,
        "resolved": 12
      },
      "averageResponseTime": 28.5
    }
  }
}
```

### POST /api/traffic/incidents
Report new traffic incident.

**Request Body:**
```json
{
  "intersectionId": "intersection-001",
  "type": "accident",
  "description": "Multi-vehicle collision blocking lane",
  "severity": "major",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "media": [
    {
      "type": "image",
      "uri": "file://path/to/image.jpg",
      "caption": "Accident scene"
    }
  ],
  "reporterInfo": {
    "name": "John Doe",
    "phone": "+1234567890",
    "email": "john@example.com"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "incidentId": "incident-002",
    "status": "reported",
    "estimatedResponseTime": 15,
    "message": "Incident reported successfully. Emergency services have been notified."
  }
}
```

### PUT /api/traffic/incidents/{id}
Update incident status (Admin/Authorized personnel only).

**Request Body:**
```json
{
  "status": "resolved",
  "notes": "Traffic cleared, normal flow restored",
  "resolutionTime": 45
}
```

## Real-time API

### WebSocket Connection
Connect to real-time updates via WebSocket.

```javascript
import io from 'socket.io-client';

const socket = io('https://api.smartcitytraffic.com', {
  transports: ['websocket', 'polling'],
  query: {
    token: 'your_jwt_token'
  }
});

// Listen for traffic updates
socket.on('traffic_update', (data) => {
  console.log('Traffic update:', data);
  // data: { intersectionId, timestamp, vehicleCount, averageSpeed, congestionLevel, ... }
});

// Listen for incident updates
socket.on('incident_update', (data) => {
  console.log('Incident update:', data);
  // data: { incidentId, type, severity, status, location, ... }
});

// Listen for prediction updates
socket.on('prediction_update', (data) => {
  console.log('Prediction update:', data);
  // data: { intersectionId, predictions, modelUsed, accuracy, ... }
});

// Listen for system updates
socket.on('system_update', (data) => {
  console.log('System update:', data);
  // data: { type, message, severity, timestamp, ... }
});

// Handle connection errors
socket.on('connect_error', (error) => {
  console.error('Connection failed:', error);
});

// Handle disconnections
socket.on('disconnect', (reason) => {
  console.log('Disconnected:', reason);
  // Auto-reconnect logic here
});
```

### GET /api/realtime/status
Get real-time system status.

**Response:**
```json
{
  "success": true,
  "data": {
    "websocket": {
      "connected": true,
      "clients": 1250,
      "messagesPerSecond": 45.2
    },
    "dataSources": {
      "activeSensors": 89,
      "activeCameras": 45,
      "onlineIntersections": 92,
      "dataFreshness": 95.2
    },
    "processing": {
      "queueLength": 12,
      "processingRate": 98.5,
      "errorRate": 0.02
    },
    "predictions": {
      "activeModels": 3,
      "predictionAccuracy": 87.3,
      "updateFrequency": 30
    }
  }
}
```

## Admin API

### GET /api/admin/system/health
Get comprehensive system health status (Admin only).

**Response:**
```json
{
  "success": true,
  "data": {
    "overall": {
      "status": "healthy",
      "uptime": "15d 4h 23m",
      "version": "1.0.0"
    },
    "services": {
      "api": {
        "status": "healthy",
        "responseTime": 45,
        "cpuUsage": 68.5,
        "memoryUsage": 2.1
      },
      "database": {
        "status": "healthy",
        "connections": 15,
        "queryLatency": 12,
        "diskUsage": 45.2
      },
      "cache": {
        "status": "healthy",
        "hitRate": 94.2,
        "memoryUsage": 256,
        "evictions": 25
      },
      "messageQueue": {
        "status": "healthy",
        "queueLength": 0,
        "throughput": 1250,
        "errorRate": 0.01
      }
    },
    "alerts": [
      {
        "id": "alert-001",
        "type": "warning",
        "message": "High memory usage on api-2 pod",
        "timestamp": "2024-01-01T10:00:00Z",
        "acknowledged": false
      }
    ]
  }
}
```

### POST /api/admin/system/maintenance
Trigger system maintenance operations (Admin only).

**Request Body:**
```json
{
  "operation": "cache_clear", // cache_clear, db_optimize, model_retrain
  "target": "all", // all, specific_service
  "schedule": "immediate" // immediate, scheduled
}
```

### GET /api/admin/metrics
Get detailed system metrics (Admin only).

**Query Parameters:**
- `timeframe` (string): Time range (1h, 24h, 7d, 30d)
- `metrics` (string): Comma-separated metric names

**Response:**
```json
{
  "success": true,
  "data": {
    "timeframe": "24h",
    "metrics": {
      "api_requests": {
        "total": 125000,
        "successful": 124850,
        "failed": 150,
        "averageResponseTime": 145,
        "p95ResponseTime": 320,
        "p99ResponseTime": 850
      },
      "database_queries": {
        "total": 500000,
        "select": 450000,
        "insert": 35000,
        "update": 15000,
        "slowQueries": 1250,
        "averageQueryTime": 12,
        "cacheHitRate": 94.2
      },
      "traffic_data": {
        "recordsProcessed": 2500000,
        "dataQuality": 94.5,
        "predictionAccuracy": 87.3,
        "anomaliesDetected": 1250
      }
    }
  }
}
```

## Error Handling

All API responses follow a consistent error format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": {
      "field": "intersectionId",
      "issue": "Invalid UUID format"
    }
  },
  "timestamp": "2024-01-01T10:00:00Z",
  "requestId": "req_1234567890_abcdef"
}
```

### Common Error Codes

- `VALIDATION_ERROR`: Invalid request parameters
- `AUTHENTICATION_ERROR`: Invalid or missing authentication
- `AUTHORIZATION_ERROR`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `INTERNAL_ERROR`: Server error
- `SERVICE_UNAVAILABLE`: Service temporarily unavailable

## Rate Limiting

API requests are rate limited based on endpoint and user role:

- **Public endpoints**: 100 requests per minute
- **Authenticated users**: 1000 requests per minute
- **Admin users**: 5000 requests per minute
- **Real-time connections**: 10 concurrent connections per user

Rate limit headers are included in responses:

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1640995200
X-RateLimit-Retry-After: 60
```

## Pagination

List endpoints support pagination with the following parameters:

- `limit`: Maximum number of items (default: 100, max: 1000)
- `offset`: Number of items to skip (default: 0)

Paginated responses include:

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 1250,
    "limit": 100,
    "offset": 0,
    "hasMore": true,
    "nextOffset": 100,
    "prevOffset": null
  }
}
```

## Webhooks

The API supports webhooks for real-time notifications.

### Register Webhook

**POST /api/webhooks**

```json
{
  "url": "https://your-app.com/webhook",
  "events": ["traffic_update", "incident_created"],
  "secret": "your_webhook_secret",
  "active": true
}
```

### Webhook Payload

```json
{
  "event": "traffic_update",
  "data": {
    "intersectionId": "intersection-001",
    "timestamp": "2024-01-01T10:00:00Z",
    "vehicleCount": 150,
    "congestionLevel": "medium"
  },
  "webhookId": "webhook-001",
  "timestamp": "2024-01-01T10:00:05Z",
  "signature": "sha256_signature_here"
}
```

## SDKs and Libraries

### JavaScript/TypeScript SDK

```javascript
import { SmartCityTrafficAPI } from 'smart-city-traffic-sdk';

const client = new SmartCityTrafficAPI({
  apiKey: 'your_api_key',
  baseURL: 'https://api.smartcitytraffic.com'
});

// Get traffic data
const trafficData = await client.traffic.getData({
  intersectionIds: ['intersection-001'],
  limit: 100
});

// Subscribe to real-time updates
client.realtime.subscribe('traffic_update', (data) => {
  console.log('Traffic update:', data);
});
```

### Mobile SDKs

Available for iOS (Swift) and Android (Kotlin) with native performance optimizations.

## Support

For API support and questions:

- **Documentation**: https://docs.smartcitytraffic.com
- **API Status**: https://status.smartcitytraffic.com
- **Developer Forum**: https://community.smartcitytraffic.com
- **Email Support**: api-support@smartcitytraffic.com
- **Emergency Issues**: 1-800-API-HELP (available 24/7)

## Changelog

### Version 1.0.0 (Current)
- Initial API release
- Core traffic data endpoints
- Real-time WebSocket support
- Prediction and optimization APIs
- Comprehensive analytics
- Admin management endpoints

### Upcoming Features
- GraphQL API support
- Bulk data operations
- Advanced filtering options
- Machine learning model customization
- Third-party integrations API
