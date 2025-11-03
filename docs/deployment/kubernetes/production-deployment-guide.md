# Production Deployment Guide

## Overview

This guide provides comprehensive instructions for deploying the Smart City Traffic Optimization Platform to a production Kubernetes environment. The deployment includes all microservices, databases, monitoring, and supporting infrastructure.

## Prerequisites

### Infrastructure Requirements

- **Kubernetes Cluster**: Version 1.24+ with RBAC enabled
- **Storage**: Persistent volume support (CSI drivers recommended)
- **Networking**: LoadBalancer service support or Ingress controller
- **Compute Resources**:
  - Minimum: 8 CPU cores, 32GB RAM
  - Recommended: 16 CPU cores, 64GB RAM
  - Production: 32+ CPU cores, 128GB+ RAM

### External Dependencies

1. **Cloud Provider Account** (AWS/Azure/GCP)
2. **Domain Name** with SSL certificate
3. **External Database** (optional, can use in-cluster)
4. **Monitoring Stack** (Grafana Cloud or self-hosted)
5. **Log Aggregation** (ELK stack or similar)
6. **CI/CD Pipeline** (GitHub Actions, Jenkins, etc.)

### Required Tools

```bash
# Kubernetes tools
kubectl version --client
helm version

# Cloud CLI tools
aws --version  # for AWS
az --version   # for Azure
gcloud --version  # for GCP

# Infrastructure as Code
terraform --version
ansible --version

# Container tools
docker --version
podman --version  # alternative
```

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-org/smart-city-traffic-optimizer.git
cd smart-city-traffic-optimizer
git checkout main
```

### 2. Configure Environment Variables

Create environment-specific configuration files:

```bash
# Production environment
cp config/kubernetes/production/.env.example config/kubernetes/production/.env

# Edit with production values
vim config/kubernetes/production/.env
```

Required environment variables:

```bash
# Database
DATABASE_URL=postgresql://traffic_user:secure_password@traffic-postgres:5432/smart_city_prod
REDIS_URL=redis://traffic-redis:6379

# External APIs
WEATHER_API_KEY=your_weather_api_key
MAPBOX_API_KEY=your_mapbox_api_key

# Authentication
JWT_SECRET=your_256_bit_jwt_secret
ENCRYPTION_KEY=your_32_character_encryption_key

# Cloud Storage
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
S3_BUCKET=smart-city-traffic-prod

# Monitoring
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
GRAFANA_ADMIN_PASSWORD=secure_grafana_password

# Domain and SSL
DOMAIN=traffic.yourcity.gov
SSL_CERT_ARN=arn:aws:acm:us-east-1:123456789012:certificate/certificate-id
```

### 3. Infrastructure Provisioning

#### Option A: Terraform (Recommended)

```bash
cd config/terraform

# Initialize Terraform
terraform init

# Plan deployment
terraform plan -var-file=production.tfvars

# Apply infrastructure
terraform apply -var-file=production.tfvars
```

#### Option B: Manual Setup

Create the required Kubernetes namespace:

```bash
kubectl create namespace smart-city-traffic
kubectl config set-context --current --namespace=smart-city-traffic
```

## Database Setup

### 1. PostgreSQL with PostGIS

```bash
# Deploy PostgreSQL
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update

helm install traffic-postgres bitnami/postgresql \
  --set postgresqlPassword=secure_password \
  --set postgresqlDatabase=smart_city_prod \
  --set postgresqlUsername=traffic_user \
  --set persistence.enabled=true \
  --set persistence.size=100Gi \
  --set postgresql.initdb.scripts."init.sql"="$(cat config/database/migrations/001_initial_schema.sql)"
```

### 2. Redis Cache

```bash
helm install traffic-redis bitnami/redis \
  --set auth.password=secure_redis_password \
  --set persistence.enabled=true \
  --set persistence.size=10Gi \
  --set cluster.enabled=true \
  --set cluster.slaveCount=3
```

### 3. InfluxDB for Time Series Data

```bash
helm install traffic-influxdb influxdata/influxdb \
  --set adminUser.username=admin \
  --set adminUser.password=secure_influx_password \
  --set persistence.enabled=true \
  --set persistence.size=50Gi
```

### 4. Elasticsearch for Logs and Analytics

```bash
helm install traffic-elasticsearch elastic/elasticsearch \
  --set replicas=3 \
  --set minimumMasterNodes=2 \
  --set persistence.enabled=true \
  --set persistence.size=100Gi \
  --set resources.requests.memory=2Gi \
  --set resources.requests.cpu=1000m
```

## Kafka Setup

### Deploy Kafka Cluster

```bash
helm repo add confluentinc https://confluentinc.github.io/cp-helm-charts/
helm repo update

helm install traffic-kafka confluentinc/cp-helm-charts \
  --set cp-zookeeper.servers=3 \
  --set cp-kafka.brokers=3 \
  --set cp-kafka.persistence.enabled=true \
  --set cp-kafka.persistence.size=50Gi \
  --set cp-schema-registry.enabled=true \
  --set cp-kafka-rest.enabled=true \
  --set cp-kafka-connect.enabled=true
```

### Configure Topics

```bash
# Create Kafka topics
kubectl exec -it traffic-kafka-0 -- kafka-topics \
  --create \
  --topic traffic.raw.data \
  --partitions 12 \
  --replication-factor 3 \
  --bootstrap-server localhost:9092

kubectl exec -it traffic-kafka-0 -- kafka-topics \
  --create \
  --topic traffic.predictions \
  --partitions 6 \
  --replication-factor 3 \
  --bootstrap-server localhost:9092

kubectl exec -it traffic-kafka-0 -- kafka-topics \
  --create \
  --topic traffic.signals \
  --partitions 6 \
  --replication-factor 3 \
  --bootstrap-server localhost:9092

kubectl exec -it traffic-kafka-0 -- kafka-topics \
  --create \
  --topic traffic.incidents \
  --partitions 3 \
  --replication-factor 3 \
  --bootstrap-server localhost:9092

kubectl exec -it traffic-kafka-0 -- kafka-topics \
  --create \
  --topic traffic.environmental \
  --partitions 3 \
  --replication-factor 3 \
  --bootstrap-server localhost:9092
```

## Application Deployment

### 1. Backend API

```bash
# Build and push Docker image
docker build -t your-registry/smart-city-traffic-backend:latest backend/
docker push your-registry/smart-city-traffic-backend:latest

# Deploy to Kubernetes
kubectl apply -f config/kubernetes/production/backend-deployment.yaml
kubectl apply -f config/kubernetes/production/backend-service.yaml
kubectl apply -f config/kubernetes/production/backend-configmap.yaml
kubectl apply -f config/kubernetes/production/backend-secret.yaml
```

### 2. AI Engine

```bash
# Build and push AI engine image
docker build -t your-registry/smart-city-traffic-ai-engine:latest ai-engine/
docker push your-registry/smart-city-traffic-ai-engine:latest

# Deploy AI engine
kubectl apply -f config/kubernetes/production/ai-engine-deployment.yaml
kubectl apply -f config/kubernetes/production/ai-engine-service.yaml
kubectl apply -f config/kubernetes/production/ai-engine-configmap.yaml
```

### 3. Frontend

```bash
# Build and push frontend image
docker build -t your-registry/smart-city-traffic-frontend:latest frontend/
docker push your-registry/smart-city-traffic-frontend:latest

# Deploy frontend
kubectl apply -f config/kubernetes/production/frontend-deployment.yaml
kubectl apply -f config/kubernetes/production/frontend-service.yaml
```

### 4. Mobile API (if needed)

```bash
# Build and push mobile API image
docker build -t your-registry/smart-city-traffic-mobile-api:latest mobile/
docker push your-registry/smart-city-traffic-mobile-api:latest

# Deploy mobile API
kubectl apply -f config/kubernetes/production/mobile-api-deployment.yaml
kubectl apply -f config/kubernetes/production/mobile-api-service.yaml
```

### 5. IoT Simulator

```bash
# Build and push IoT simulator image
docker build -t your-registry/smart-city-traffic-iot-simulator:latest iot-simulator/
docker push your-registry/smart-city-traffic-iot-simulator:latest

# Deploy IoT simulator
kubectl apply -f config/kubernetes/production/iot-simulator-deployment.yaml
kubectl apply -f config/kubernetes/production/iot-simulator-job.yaml
```

## Monitoring Setup

### 1. Prometheus

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm install traffic-prometheus prometheus-community/prometheus \
  --set server.persistentVolume.enabled=true \
  --set server.persistentVolume.size=20Gi \
  --set alertmanager.persistentVolume.enabled=true \
  --set alertmanager.persistentVolume.size=5Gi
```

### 2. Grafana

```bash
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update

helm install traffic-grafana grafana/grafana \
  --set adminPassword=secure_grafana_password \
  --set persistence.enabled=true \
  --set persistence.size=10Gi \
  --set service.type=LoadBalancer
```

### 3. Import Dashboards

```bash
# Get Grafana admin password
kubectl get secret --namespace default traffic-grafana -o jsonpath="{.data.admin-password}" | base64 --decode ; echo

# Import dashboard JSON
kubectl port-forward svc/traffic-grafana 3000:80

# Then visit http://localhost:3000 and import config/monitoring/grafana/dashboards/smart-city-overview.json
```

## Networking Configuration

### 1. Ingress Controller

```bash
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update

helm install traffic-ingress ingress-nginx/ingress-nginx \
  --set controller.replicas=2 \
  --set controller.metrics.enabled=true
```

### 2. SSL/TLS Configuration

```bash
# Create TLS secret
kubectl create secret tls traffic-tls \
  --key your_domain.key \
  --cert your_domain.crt

# Apply ingress rules
kubectl apply -f config/kubernetes/production/ingress.yaml
```

## Load Balancing and Scaling

### 1. Horizontal Pod Autoscaler

```bash
# Backend HPA
kubectl autoscale deployment traffic-backend \
  --cpu-percent=70 \
  --min=3 \
  --max=10

# AI Engine HPA
kubectl autoscale deployment traffic-ai-engine \
  --cpu-percent=80 \
  --min=2 \
  --max=8

# Frontend HPA
kubectl autoscale deployment traffic-frontend \
  --cpu-percent=60 \
  --min=2 \
  --max=6
```

### 2. Cluster Autoscaler (Cloud-specific)

For AWS EKS:
```bash
# Install Cluster Autoscaler
kubectl apply -f https://raw.githubusercontent.com/kubernetes/autoscaler/master/cluster-autoscaler/cloudprovider/aws/examples/cluster-autoscaler-autodiscover.yaml

# Configure autoscaler
kubectl annotate serviceaccount cluster-autoscaler \
  -n kube-system \
  eks.amazonaws.com/role-arn=arn:aws:iam::123456789012:role/cluster-autoscaler-role
```

## Data Seeding

### 1. Database Migration

```bash
# Run database migrations
kubectl apply -f config/kubernetes/production/database-migration-job.yaml

# Wait for completion
kubectl wait --for=condition=complete job/database-migration --timeout=300s
```

### 2. Seed Initial Data

```bash
# Seed intersections and IoT devices
kubectl apply -f config/kubernetes/production/data-seeding-job.yaml

# Wait for completion
kubectl wait --for=condition=complete job/data-seeding --timeout=600s
```

### 3. Load Historical Data

```bash
# Load sample training data
kubectl apply -f config/kubernetes/production/historical-data-job.yaml

# This may take several minutes for large datasets
kubectl wait --for=condition=complete job/historical-data-loading --timeout=1800s
```

## AI Model Training and Deployment

### 1. Initial Model Training

```bash
# Run initial model training job
kubectl apply -f config/kubernetes/production/model-training-job.yaml

# Monitor training progress
kubectl logs -f job/model-training-job

# Wait for completion (may take hours)
kubectl wait --for=condition=complete job/model-training-job --timeout=36000s
```

### 2. Model Serving

```bash
# Deploy trained model
kubectl apply -f config/kubernetes/production/model-serving-deployment.yaml
kubectl apply -f config/kubernetes/production/model-serving-service.yaml
```

## Security Configuration

### 1. Network Policies

```bash
# Apply network policies
kubectl apply -f config/kubernetes/production/network-policies.yaml
```

### 2. Pod Security Standards

```bash
# Apply security contexts
kubectl apply -f config/kubernetes/production/security-contexts.yaml
```

### 3. Secrets Management

```bash
# Create external secrets (example for AWS Secrets Manager)
kubectl apply -f config/kubernetes/production/external-secrets.yaml
```

## Backup and Recovery

### 1. Database Backup

```bash
# Schedule automated backups
kubectl apply -f config/kubernetes/production/database-backup-cronjob.yaml
```

### 2. Model Backup

```bash
# Schedule AI model backups
kubectl apply -f config/kubernetes/production/model-backup-cronjob.yaml
```

### 3. Configuration Backup

```bash
# Backup configuration and secrets
kubectl apply -f config/kubernetes/production/config-backup-cronjob.yaml
```

## Testing and Validation

### 1. Health Checks

```bash
# Check all deployments
kubectl get deployments

# Check all services
kubectl get services

# Check ingress
kubectl get ingress

# Test API endpoints
curl -k https://api.traffic.yourcity.gov/health
curl -k https://traffic.yourcity.gov/health
```

### 2. Load Testing

```bash
# Install k6 for load testing
kubectl apply -f config/kubernetes/production/load-test-job.yaml

# Monitor results
kubectl logs -f job/load-test
```

### 3. Integration Testing

```bash
# Run integration tests
kubectl apply -f config/kubernetes/production/integration-test-job.yaml

# Check test results
kubectl logs job/integration-test
```

## Monitoring and Observability

### 1. Application Monitoring

```bash
# Check Prometheus targets
kubectl port-forward svc/traffic-prometheus-server 9090:80

# Access Grafana
kubectl port-forward svc/traffic-grafana 3000:80
```

### 2. Logging

```bash
# Install ELK stack for centralized logging
helm repo add elastic https://helm.elastic.co
helm repo update

helm install traffic-elasticsearch elastic/elasticsearch
helm install traffic-kibana elastic/kibana
helm install traffic-filebeat elastic/filebeat
```

### 3. Alerting

Configure alerts for:
- High CPU/memory usage
- Service downtime
- Error rates above threshold
- Model accuracy degradation
- Database connection issues

## Performance Optimization

### 1. Resource Optimization

```bash
# Monitor resource usage
kubectl top pods
kubectl top nodes

# Adjust resource requests/limits based on usage
kubectl apply -f config/kubernetes/production/optimized-resources.yaml
```

### 2. Database Optimization

```bash
# Create database indexes
kubectl exec -it traffic-postgres-0 -- psql -U traffic_user -d smart_city_prod -f /opt/indexes.sql

# Configure connection pooling
kubectl apply -f config/kubernetes/production/database-connection-pool.yaml
```

### 3. Caching Strategy

```bash
# Configure Redis clusters for different cache types
kubectl apply -f config/kubernetes/production/redis-cluster-config.yaml
```

## Troubleshooting

### Common Issues

1. **Pods not starting**: Check resource limits and node capacity
2. **Database connection errors**: Verify database credentials and network policies
3. **AI model loading failures**: Check model file paths and permissions
4. **High latency**: Review database indexes and cache configuration
5. **Memory issues**: Monitor heap usage and adjust JVM settings

### Debugging Commands

```bash
# Check pod status
kubectl get pods -o wide

# Check pod logs
kubectl logs -f deployment/traffic-backend

# Check events
kubectl get events --sort-by=.metadata.creationTimestamp

# Debug network issues
kubectl exec -it traffic-backend-0 -- curl -v traffic-postgres:5432

# Check resource usage
kubectl describe node
```

## Maintenance Procedures

### Regular Tasks

1. **Weekly**:
   - Review monitoring dashboards
   - Check log files for errors
   - Update dependencies (security patches)

2. **Monthly**:
   - Database maintenance and vacuum
   - Model retraining with new data
   - Performance optimization review

3. **Quarterly**:
   - Security audit and updates
   - Infrastructure cost optimization
   - Feature usage analysis

### Emergency Procedures

1. **Service Outage**:
   - Check pod status and restart failed pods
   - Review recent deployments and roll back if needed
   - Check database connectivity

2. **Data Loss**:
   - Restore from automated backups
   - Verify data integrity
   - Update monitoring alerts

3. **Security Incident**:
   - Isolate affected systems
   - Review access logs
   - Update security policies

## Scaling and Growth

### Horizontal Scaling

```bash
# Scale backend based on load
kubectl scale deployment traffic-backend --replicas=5

# Scale AI engine for higher throughput
kubectl scale deployment traffic-ai-engine --replicas=4
```

### Vertical Scaling

```bash
# Increase resource limits
kubectl apply -f config/kubernetes/production/increased-resources.yaml
```

### Geographic Expansion

```bash
# Deploy to additional regions
kubectl config use-context region-2-context
kubectl apply -f config/kubernetes/production/region-2/
```

## Compliance and Auditing

### Data Privacy (GDPR)

- Implement data anonymization
- Configure data retention policies
- Set up audit logging
- Create data subject access procedures

### Security Compliance

- Regular security scans
- Access control reviews
- Encryption verification
- Incident response procedures

## Support and Documentation

### Internal Documentation

- Maintain runbooks for common procedures
- Document custom configurations
- Keep incident response guides updated
- Maintain team knowledge base

### External Resources

- Kubernetes documentation
- Cloud provider documentation
- Third-party tool documentation
- Industry best practices

---

## Quick Reference

### Useful Commands

```bash
# Check cluster status
kubectl cluster-info

# List all resources
kubectl get all

# Check pod logs
kubectl logs -f deployment/traffic-backend --tail=100

# Scale deployment
kubectl scale deployment traffic-backend --replicas=3

# Update deployment
kubectl rollout restart deployment/traffic-backend

# Check resource usage
kubectl top pods --all-namespaces

# Debug pod
kubectl exec -it traffic-backend-0 -- /bin/bash
```

### Key Metrics to Monitor

- API response time (< 500ms)
- Error rate (< 1%)
- CPU usage (< 80%)
- Memory usage (< 85%)
- Database connection pool utilization
- Kafka lag
- Model prediction accuracy (> 85%)

This deployment guide provides a comprehensive foundation for production deployment. Adjust configurations based on your specific requirements and infrastructure constraints.
