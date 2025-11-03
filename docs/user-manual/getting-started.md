# Getting Started with Smart City Traffic Optimizer

Welcome to the Smart City Traffic Optimizer! This comprehensive guide will help you get started with using and understanding our AI-powered traffic optimization platform.

## Table of Contents

1. [Overview](#overview)
2. [System Requirements](#system-requirements)
3. [Installation](#installation)
4. [Initial Configuration](#initial-configuration)
5. [First Steps](#first-steps)
6. [Understanding the Dashboard](#understanding-the-dashboard)
7. [Basic Operations](#basic-operations)
8. [Troubleshooting](#troubleshooting)
9. [Support Resources](#support-resources)

## Overview

The Smart City Traffic Optimizer is a comprehensive platform that uses artificial intelligence and real-time data processing to optimize urban traffic flow. The system integrates multiple components:

- **Real-time Traffic Monitoring**: Live data from sensors, cameras, and GPS devices
- **AI-Powered Predictions**: Machine learning models forecasting traffic patterns
- **Intelligent Signal Control**: Automated traffic light optimization
- **Route Optimization**: Smart navigation recommendations
- **Incident Management**: Automated incident detection and response
- **Analytics & Reporting**: Comprehensive traffic analytics and insights
- **Environmental Monitoring**: Air quality and noise level tracking
- **IoT Device Management**: Centralized control of traffic infrastructure

## System Requirements

### Minimum Requirements

#### Hardware
- **CPU**: Quad-core processor (2.4 GHz or higher)
- **RAM**: 8 GB
- **Storage**: 50 GB available disk space
- **Network**: 100 Mbps internet connection

#### Software
- **Operating System**: Ubuntu 20.04 LTS or CentOS 7+
- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Node.js**: Version 18.x or higher (for development)
- **Python**: Version 3.8 or higher (for AI components)

### Recommended Requirements

#### Hardware
- **CPU**: 8-core processor (3.0 GHz or higher)
- **RAM**: 32 GB
- **Storage**: 200 GB SSD storage
- **Network**: 1 Gbps internet connection
- **GPU**: NVIDIA GPU with CUDA support (for AI training)

#### Software
- **Operating System**: Ubuntu 22.04 LTS
- **Docker**: Latest stable version
- **Kubernetes**: Version 1.24+ (for production deployment)
- **PostgreSQL**: Version 15+ with PostGIS
- **Redis**: Version 7+
- **Apache Kafka**: Version 3.0+

## Installation

### Quick Start with Docker Compose

1. **Clone the repository**:
   ```bash
   git clone https://github.com/smartcity/traffic-optimizer.git
   cd traffic-optimizer
   ```

2. **Configure environment variables**:
   ```bash
   cp config/docker/.env.example config/docker/.env
   # Edit config/docker/.env with your settings
   ```

3. **Start the services**:
   ```bash
   docker-compose -f docker-compose.yml up -d
   ```

4. **Verify installation**:
   ```bash
   docker-compose ps
   curl http://localhost:3000/health
   ```

### Production Installation with Kubernetes

1. **Install Kubernetes cluster**:
   ```bash
   # Using k3s for easy setup
   curl -sfL https://get.k3s.io | sh -
   ```

2. **Deploy using Helm**:
   ```bash
   helm install smart-city ./helm/smart-city-traffic-optimizer \
     --namespace smart-city \
     --create-namespace \
     --values helm/values-production.yaml
   ```

3. **Verify deployment**:
   ```bash
   kubectl get pods -n smart-city
   kubectl get services -n smart-city
   ```

### Manual Installation

#### Backend Setup
```bash
cd backend
npm install
npm run build
npm run migrate
npm run seed
npm start
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run build
npm run start
```

#### AI Engine Setup
```bash
cd ai-engine
pip install -r requirements.txt
python -m src.main
```

## Initial Configuration

### Database Configuration

1. **Create database**:
   ```sql
   CREATE DATABASE smart_city_prod;
   CREATE USER traffic_user WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE smart_city_prod TO traffic_user;
   ```

2. **Run migrations**:
   ```bash
   npm run migrate
   ```

3. **Seed initial data**:
   ```bash
   npm run seed
   ```

### Environment Variables

Create a `.env` file with the following variables:

```bash
# Database
DATABASE_URL=postgresql://traffic_user:password@localhost:5432/smart_city_prod
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your-super-secure-jwt-secret-key
JWT_EXPIRES_IN=24h

# External Services
MAPBOX_TOKEN=your-mapbox-access-token
WEATHER_API_KEY=your-weather-api-key

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Monitoring
PROMETHEUS_URL=http://localhost:9090
GRAFANA_URL=http://localhost:3001

# AI Configuration
MODEL_PATH=/app/models
TRAINING_DATA_PATH=/app/data
PREDICTION_INTERVAL=300000
```

### Intersection Setup

1. **Access the admin panel**:
   - Navigate to `http://localhost:3000/admin`
   - Login with default credentials (admin/admin)

2. **Add intersections**:
   - Go to "Infrastructure" > "Intersections"
   - Click "Add New Intersection"
   - Enter details: name, coordinates, traffic light count, camera count, sensor count

3. **Configure traffic signals**:
   - For each intersection, add traffic signal configurations
   - Define phases, timings, and sensor associations

4. **Set up IoT devices**:
   - Register traffic sensors, cameras, and environmental monitors
   - Configure device communication protocols (MQTT, LoRaWAN, etc.)

## First Steps

### 1. System Health Check

Verify all components are running:

```bash
# Check service status
curl http://localhost:3000/health

# Check database connection
curl http://localhost:3000/health/database

# Check AI engine status
curl http://localhost:8000/health
```

### 2. Data Ingestion Setup

1. **Configure data sources**:
   - Set up IoT device connections
   - Configure API integrations for external data
   - Enable GPS data collection

2. **Start data collection**:
   ```bash
   # Start IoT simulator for testing
   docker-compose up iot-simulator

   # Verify data is being ingested
   curl http://localhost:3000/api/traffic/data/realtime
   ```

### 3. AI Model Training

1. **Initial model training**:
   ```bash
   # Train traffic prediction models
   curl -X POST http://localhost:8000/api/models/train \
     -H "Content-Type: application/json" \
     -d '{"modelType": "prediction", "dataRange": "7days"}'
   ```

2. **Model validation**:
   ```bash
   # Check model accuracy
   curl http://localhost:8000/api/models/validate
   ```

### 4. Basic Traffic Optimization

1. **Enable signal optimization**:
   ```bash
   curl -X POST http://localhost:3000/api/traffic/optimize/signals \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"intersectionId": "intersection-001", "mode": "adaptive"}'
   ```

2. **Monitor optimization results**:
   ```bash
   curl http://localhost:3000/api/traffic/intersections/intersection-001
   ```

## Understanding the Dashboard

### Main Dashboard Components

#### 1. Real-time Traffic Map
- **Purpose**: Visual representation of current traffic conditions
- **Features**:
  - Color-coded congestion levels (green/yellow/orange/red)
  - Interactive intersection markers
  - Incident overlays
  - Heatmap toggle for density visualization

#### 2. Traffic Metrics Panel
- **Key Metrics**:
  - Average vehicle count per intersection
  - Average speed across the city
  - Congestion index (0-100)
  - Active incidents count

#### 3. Prediction Accuracy Gauge
- **Shows**: Current accuracy of traffic predictions
- **Target**: Maintain above 85% accuracy
- **Alerts**: Notifications when accuracy drops below 80%

#### 4. System Health Indicators
- **Service Status**: Backend, AI Engine, Database, Redis
- **Performance Metrics**: Response times, error rates
- **Resource Usage**: CPU, memory, disk utilization

#### 5. Recent Incidents Feed
- **Real-time updates** of traffic incidents
- **Incident details**: Type, severity, location, status
- **Response actions**: Automated and manual responses

### Dashboard Customization

#### Creating Custom Views
1. **Navigate to Dashboard Settings**
2. **Add New Panel**:
   - Choose panel type (graph, table, gauge, etc.)
   - Select data source and metrics
   - Configure time range and refresh interval

#### Setting Up Alerts
1. **Go to Alerting > Alert Rules**
2. **Create New Alert**:
   - Define condition (e.g., congestion > 80%)
   - Set threshold and time window
   - Configure notification channels

## Basic Operations

### Monitoring Traffic

#### Real-time Monitoring
```bash
# Get current traffic data
curl http://localhost:3000/api/traffic/data/realtime

# Monitor specific intersection
curl http://localhost:3000/api/traffic/intersections/intersection-001

# Get traffic predictions
curl http://localhost:3000/api/traffic/predictions/intersection-001
```

#### Historical Analysis
```bash
# Get traffic data for last 24 hours
curl "http://localhost:3000/api/traffic/data?startDate=$(date -d '1 day ago' -u +%Y-%m-%dT%H:%M:%SZ)&endDate=$(date -u +%Y-%m-%dT%H:%M:%SZ)"

# Generate traffic report
curl -X POST http://localhost:3000/api/analytics/generate \
  -H "Content-Type: application/json" \
  -d '{
    "intersectionIds": ["intersection-001"],
    "dateRange": {
      "start": "2024-01-01T00:00:00Z",
      "end": "2024-01-01T23:59:59Z"
    },
    "metrics": ["vehicleCount", "averageSpeed", "congestionLevel"]
  }'
```

### Managing Incidents

#### Reporting Incidents
```bash
curl -X POST http://localhost:3000/api/traffic/incidents \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "intersectionId": "intersection-001",
    "type": "accident",
    "description": "Two-vehicle collision blocking lane",
    "severity": "major",
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060
    }
  }'
```

#### Updating Incident Status
```bash
curl -X PUT http://localhost:3000/api/traffic/incidents/incident-001 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "resolved",
    "notes": "Traffic cleared, normal flow restored"
  }'
```

### Route Optimization

#### Getting Optimized Routes
```bash
curl -X POST http://localhost:3000/api/traffic/routes/optimize \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "origin": {
      "latitude": 40.7505,
      "longitude": -73.9934
    },
    "destination": {
      "latitude": 40.7589,
      "longitude": -73.9851
    },
    "preferences": {
      "avoidHighways": false,
      "avoidTolls": true,
      "preferEco": true
    }
  }'
```

### System Administration

#### User Management
```bash
# Create new user
curl -X POST http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "operator@city.gov",
    "password": "secure_password",
    "role": "operator",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Update user permissions
curl -X PUT http://localhost:3000/api/admin/users/user-123 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "admin",
    "permissions": ["manage_signals", "view_analytics", "manage_incidents"]
  }'
```

#### Infrastructure Management
```bash
# Add new intersection
curl -X POST http://localhost:3000/api/admin/intersections \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Intersection",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "trafficLightCount": 4,
    "cameraCount": 2,
    "sensorCount": 3
  }'

# Update traffic signal configuration
curl -X PUT http://localhost:3000/api/admin/signals/signal-001 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "cycleTime": 120,
    "phases": [
      {
        "name": "North-South",
        "duration": 45,
        "movements": ["north", "south"]
      },
      {
        "name": "East-West",
        "duration": 35,
        "movements": ["east", "west"]
      }
    ]
  }'
```

## Troubleshooting

### Common Issues

#### 1. Services Not Starting
**Symptoms**: Docker containers failing to start
**Solutions**:
```bash
# Check container logs
docker-compose logs [service-name]

# Check resource usage
docker system df

# Restart services
docker-compose restart [service-name]
```

#### 2. Database Connection Issues
**Symptoms**: "Connection refused" errors
**Solutions**:
```bash
# Check database status
docker-compose ps postgres

# Verify connection string
docker-compose exec postgres psql -U traffic_user -d smart_city_prod -c "SELECT 1;"

# Reset database
docker-compose down -v postgres
docker-compose up -d postgres
```

#### 3. AI Model Not Working
**Symptoms**: Prediction accuracy is low or errors
**Solutions**:
```bash
# Check AI engine logs
docker-compose logs ai-engine

# Retrain models
curl -X POST http://localhost:8000/api/models/train

# Check model files
ls -la /app/models/
```

#### 4. High Memory Usage
**Symptoms**: System running out of memory
**Solutions**:
```bash
# Check memory usage
docker stats

# Adjust container limits
# Edit docker-compose.yml memory limits

# Clear cache
docker system prune -a
```

#### 5. WebSocket Connection Issues
**Symptoms**: Real-time updates not working
**Solutions**:
```bash
# Check WebSocket port
netstat -tlnp | grep 3000

# Verify CORS settings
curl -H "Origin: http://localhost:3001" http://localhost:3000/socket.io/

# Check firewall rules
sudo ufw status
```

### Performance Optimization

#### Database Optimization
```bash
# Analyze query performance
docker-compose exec postgres psql -U traffic_user -d smart_city_prod -c "EXPLAIN ANALYZE SELECT * FROM traffic_data LIMIT 100;"

# Vacuum database
docker-compose exec postgres psql -U traffic_user -d smart_city_prod -c "VACUUM ANALYZE;"

# Check index usage
docker-compose exec postgres psql -U traffic_user -d smart_city_prod -c "SELECT * FROM pg_stat_user_indexes;"
```

#### Application Optimization
```bash
# Check application metrics
curl http://localhost:3000/metrics

# Profile Node.js application
docker-compose exec backend node --prof app.js

# Optimize Redis memory
docker-compose exec redis redis-cli info memory
```

### Log Analysis

#### Viewing Logs
```bash
# Application logs
docker-compose logs -f backend

# Database logs
docker-compose logs -f postgres

# System logs
tail -f /var/log/syslog

# All logs
docker-compose logs
```

#### Log Analysis Commands
```bash
# Search for errors
docker-compose logs | grep -i error

# Count requests by endpoint
docker-compose logs backend | grep "GET\|POST" | awk '{print $7}' | sort | uniq -c | sort -nr

# Analyze response times
docker-compose logs backend | grep "response_time" | awk '{print $NF}' | sort -n
```

## Support Resources

### Documentation
- **API Reference**: `docs/api/api-reference.md`
- **Architecture Overview**: `docs/architecture/system-overview.md`
- **Deployment Guide**: `docs/deployment/README.md`

### Community Support
- **GitHub Issues**: Report bugs and request features
- **Discussion Forum**: Community discussions and Q&A
- **Slack Channel**: Real-time community support

### Professional Support
- **Enterprise Support**: 24/7 technical support for enterprise customers
- **Training Programs**: Comprehensive training for system administrators
- **Consulting Services**: Implementation assistance and custom development

### Contact Information
- **Email**: support@smartcitytraffic.com
- **Phone**: 1-800-SMART-CITY (available 24/7 for enterprise customers)
- **Emergency**: 1-800-TRAFFIC-EM (for critical system issues)

### Training Resources
- **Video Tutorials**: Step-by-step video guides
- **Webinars**: Live training sessions
- **Certification Program**: Become a certified Smart City Traffic Optimizer administrator

---

Congratulations! You've completed the getting started guide. Your Smart City Traffic Optimizer system should now be up and running. For more detailed information about specific features, refer to the API documentation and user manuals.

If you encounter any issues or have questions, don't hesitate to reach out to our support team. We're here to help you optimize your city's traffic flow!
