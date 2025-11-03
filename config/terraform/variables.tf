# Smart City Traffic Optimizer - Terraform Variables

variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"

  validation {
    condition     = can(regex("^(us|eu|ap|ca|sa)-[a-z]+-[0-9]$", var.aws_region))
    error_message = "AWS region must be a valid region identifier."
  }
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be one of: dev, staging, prod."
  }
}

variable "k8s_version" {
  description = "Kubernetes version for EKS cluster"
  type        = string
  default     = "1.28"

  validation {
    condition     = can(regex("^[0-9]+\\.[0-9]+$", var.k8s_version))
    error_message = "Kubernetes version must be in format X.Y."
  }
}

# VPC Configuration
variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"

  validation {
    condition     = can(cidrhost(var.vpc_cidr, 0))
    error_message = "VPC CIDR must be a valid CIDR block."
  }
}

variable "private_subnets" {
  description = "Private subnet CIDR blocks"
  type        = list(string)
  default = [
    "10.0.1.0/24",
    "10.0.2.0/24",
    "10.0.3.0/24"
  ]

  validation {
    condition = alltrue([
      for subnet in var.private_subnets : can(cidrhost(subnet, 0))
    ])
    error_message = "All private subnet CIDRs must be valid CIDR blocks."
  }
}

variable "public_subnets" {
  description = "Public subnet CIDR blocks"
  type        = list(string)
  default = [
    "10.0.101.0/24",
    "10.0.102.0/24",
    "10.0.103.0/24"
  ]

  validation {
    condition = alltrue([
      for subnet in var.public_subnets : can(cidrhost(subnet, 0))
    ])
    error_message = "All public subnet CIDRs must be valid CIDR blocks."
  }
}

# Database Configuration
variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.r6g.large"

  validation {
    condition     = can(regex("^db\\.[a-z0-9]+\\.[a-z]+$", var.db_instance_class))
    error_message = "DB instance class must be a valid RDS instance type."
  }
}

variable "db_allocated_storage" {
  description = "Initial allocated storage for RDS (GB)"
  type        = number
  default     = 100

  validation {
    condition     = var.db_allocated_storage >= 20 && var.db_allocated_storage <= 65536
    error_message = "DB allocated storage must be between 20 and 65536 GB."
  }
}

variable "db_max_allocated_storage" {
  description = "Maximum allocated storage for RDS autoscaling (GB)"
  type        = number
  default     = 1000

  validation {
    condition     = var.db_max_allocated_storage >= var.db_allocated_storage
    error_message = "DB max allocated storage must be greater than or equal to initial allocated storage."
  }
}

variable "db_password" {
  description = "Database password"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.db_password) >= 12
    error_message = "Database password must be at least 12 characters long."
  }
}

# Redis Configuration
variable "redis_instance_type" {
  description = "ElastiCache Redis instance type"
  type        = string
  default     = "cache.t3.medium"

  validation {
    condition     = can(regex("^cache\\.[a-z0-9]+\\.[a-z]+$", var.redis_instance_type))
    error_message = "Redis instance type must be a valid ElastiCache instance type."
  }
}

# Kafka Configuration
variable "kafka_instance_type" {
  description = "MSK broker instance type"
  type        = string
  default     = "kafka.t3.small"

  validation {
    condition     = can(regex("^kafka\\.[a-z0-9]+\\.[a-z]+$", var.kafka_instance_type))
    error_message = "Kafka instance type must be a valid MSK instance type."
  }
}

# Domain and SSL
variable "domain_name" {
  description = "Primary domain name"
  type        = string
  default     = "smartcitytraffic.com"

  validation {
    condition     = can(regex("^[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", var.domain_name))
    error_message = "Domain name must be a valid domain format."
  }
}

variable "create_ssl_certificate" {
  description = "Whether to create SSL certificate"
  type        = bool
  default     = true
}

variable "ssl_certificate_arn" {
  description = "ARN of existing SSL certificate (if not creating new one)"
  type        = string
  default     = ""
}

# Monitoring and Alerting
variable "enable_monitoring" {
  description = "Enable CloudWatch monitoring and alerting"
  type        = bool
  default     = true
}

variable "enable_waf" {
  description = "Enable AWS WAF for API protection"
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 30

  validation {
    condition = contains([
      1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1827, 3653
    ], var.log_retention_days)
    error_message = "Log retention days must be a valid CloudWatch retention period."
  }
}

# Backup Configuration
variable "backup_retention_period" {
  description = "Backup retention period in days"
  type        = number
  default     = 30

  validation {
    condition     = var.backup_retention_period >= 1 && var.backup_retention_period <= 35
    error_message = "Backup retention period must be between 1 and 35 days for Aurora."
  }
}

variable "enable_cross_region_backup" {
  description = "Enable cross-region backup replication"
  type        = bool
  default     = false
}

variable "backup_replica_regions" {
  description = "Regions for cross-region backup replicas"
  type        = list(string)
  default     = []

  validation {
    condition = alltrue([
      for region in var.backup_replica_regions : can(regex("^(us|eu|ap|ca|sa)-[a-z]+-[0-9]$", region))
    ])
    error_message = "Backup replica regions must be valid AWS region identifiers."
  }
}

# High Availability Configuration
variable "multi_az" {
  description = "Enable Multi-AZ deployment for high availability"
  type        = bool
  default     = true
}

variable "enable_cluster_autoscaler" {
  description = "Enable Kubernetes cluster autoscaler"
  type        = bool
  default     = true
}

variable "enable_horizontal_pod_autoscaler" {
  description = "Enable Kubernetes horizontal pod autoscaler"
  type        = bool
  default     = true
}

variable "enable_vertical_pod_autoscaler" {
  description = "Enable Kubernetes vertical pod autoscaler"
  type        = bool
  default     = false
}

# Security Configuration
variable "enable_encryption_at_rest" {
  description = "Enable encryption at rest for all data stores"
  type        = bool
  default     = true
}

variable "enable_encryption_in_transit" {
  description = "Enable encryption in transit for all communications"
  type        = bool
  default     = true
}

variable "allowed_ip_ranges" {
  description = "List of allowed IP ranges for administrative access"
  type        = list(string)
  default     = []

  validation {
    condition = alltrue([
      for ip_range in var.allowed_ip_ranges : can(cidrhost(ip_range, 0))
    ])
    error_message = "All IP ranges must be valid CIDR blocks."
  }
}

variable "enable_vpc_endpoints" {
  description = "Enable VPC endpoints for AWS services"
  type        = bool
  default     = true
}

# Performance Configuration
variable "api_rate_limit" {
  description = "API rate limit per minute"
  type        = number
  default     = 1000

  validation {
    condition     = var.api_rate_limit > 0
    error_message = "API rate limit must be greater than 0."
  }
}

variable "cache_ttl" {
  description = "Default cache TTL in seconds"
  type        = number
  default     = 300

  validation {
    condition     = var.cache_ttl > 0
    error_message = "Cache TTL must be greater than 0."
  }
}

variable "database_connection_pool_size" {
  description = "Database connection pool size"
  type        = number
  default     = 10

  validation {
    condition     = var.database_connection_pool_size > 0 && var.database_connection_pool_size <= 100
    error_message = "Database connection pool size must be between 1 and 100."
  }
}

# Cost Optimization
variable "enable_cost_allocation_tags" {
  description = "Enable cost allocation tags for cost tracking"
  type        = bool
  default     = true
}

variable "enable_spot_instances" {
  description = "Enable spot instances for cost savings (not recommended for production)"
  type        = bool
  default     = false
}

variable "reserved_instance_term" {
  description = "Reserved instance term in years (1 or 3)"
  type        = number
  default     = 1

  validation {
    condition     = contains([1, 3], var.reserved_instance_term)
    error_message = "Reserved instance term must be 1 or 3 years."
  }
}

# Tagging
variable "tags" {
  description = "Additional tags to apply to all resources"
  type        = map(string)
  default     = {}
}

variable "project_tags" {
  description = "Project-specific tags"
  type        = map(string)
  default = {
    Project     = "Smart City Traffic Optimizer"
    Owner       = "DevOps Team"
    CostCenter  = "Infrastructure"
    Backup      = "Daily"
    Compliance  = "SOC2"
  }
}

# CI/CD Configuration
variable "github_repository" {
  description = "GitHub repository for CI/CD integration"
  type        = string
  default     = "organization/smart-city-traffic-optimizer"
}

variable "github_branch" {
  description = "GitHub branch for deployments"
  type        = string
  default     = "main"
}

variable "enable_codepipeline" {
  description = "Enable AWS CodePipeline for CI/CD"
  type        = bool
  default     = true
}

variable "enable_codebuild" {
  description = "Enable AWS CodeBuild for building artifacts"
  type        = bool
  default     = true
}

# Observability Configuration
variable "enable_xray" {
  description = "Enable AWS X-Ray for distributed tracing"
  type        = bool
  default     = true
}

variable "enable_cloudtrail" {
  description = "Enable AWS CloudTrail for audit logging"
  type        = bool
  default     = true
}

variable "enable_config" {
  description = "Enable AWS Config for resource compliance"
  type        = bool
  default     = true
}

variable "enable_guardduty" {
  description = "Enable Amazon GuardDuty for threat detection"
  type        = bool
  default     = true
}

# Notification Configuration
variable "notification_email" {
  description = "Email address for notifications"
  type        = string
  default     = ""

  validation {
    condition     = var.notification_email == "" || can(regex("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", var.notification_email))
    error_message = "Notification email must be a valid email address."
  }
}

variable "slack_webhook_url" {
  description = "Slack webhook URL for notifications"
  type        = string
  default     = ""
  sensitive   = true

  validation {
    condition     = var.slack_webhook_url == "" || can(regex("^https://hooks\\.slack\\.com/services/.*$", var.slack_webhook_url))
    error_message = "Slack webhook URL must be a valid Slack webhook URL."
  }
}

variable "enable_pagerduty" {
  description = "Enable PagerDuty integration for incident management"
  type        = bool
  default     = false
}

variable "pagerduty_integration_key" {
  description = "PagerDuty integration key"
  type        = string
  default     = ""
  sensitive   = true
}

# Third-party Integrations
variable "datadog_api_key" {
  description = "DataDog API key for monitoring integration"
  type        = string
  default     = ""
  sensitive   = true
}

variable "new_relic_license_key" {
  description = "New Relic license key for application monitoring"
  type        = string
  default     = ""
  sensitive   = true
}

variable "sentry_dsn" {
  description = "Sentry DSN for error tracking"
  type        = string
  default     = ""
  sensitive   = true
}

# Feature Flags
variable "enable_beta_features" {
  description = "Enable beta features and experimental functionality"
  type        = bool
  default     = false
}

variable "enable_debug_mode" {
  description = "Enable debug mode for additional logging"
  type        = bool
  default     = false
}

variable "enable_performance_monitoring" {
  description = "Enable detailed performance monitoring"
  type        = bool
  default     = true
}

# Maintenance Windows
variable "maintenance_day" {
  description = "Day of week for maintenance (0-6, Sunday=0)"
  type        = number
  default     = 0

  validation {
    condition     = var.maintenance_day >= 0 && var.maintenance_day <= 6
    error_message = "Maintenance day must be between 0 (Sunday) and 6 (Saturday)."
  }
}

variable "maintenance_start_hour" {
  description = "Hour to start maintenance (0-23)"
  type        = number
  default     = 2

  validation {
    condition     = var.maintenance_start_hour >= 0 && var.maintenance_start_hour <= 23
    error_message = "Maintenance start hour must be between 0 and 23."
  }
}

variable "maintenance_duration_hours" {
  description = "Duration of maintenance window in hours"
  type        = number
  default     = 2

  validation {
    condition     = var.maintenance_duration_hours > 0 && var.maintenance_duration_hours <= 12
    error_message = "Maintenance duration must be between 1 and 12 hours."
  }
}

# Scaling Configuration
variable "min_cluster_size" {
  description = "Minimum cluster size for autoscaling"
  type        = number
  default     = 3

  validation {
    condition     = var.min_cluster_size >= 1
    error_message = "Minimum cluster size must be at least 1."
  }
}

variable "max_cluster_size" {
  description = "Maximum cluster size for autoscaling"
  type        = number
  default     = 10

  validation {
    condition     = var.max_cluster_size >= var.min_cluster_size
    error_message = "Maximum cluster size must be greater than or equal to minimum cluster size."
  }
}

variable "scale_up_threshold" {
  description = "CPU utilization threshold for scaling up (percentage)"
  type        = number
  default     = 70

  validation {
    condition     = var.scale_up_threshold > 0 && var.scale_up_threshold <= 100
    error_message = "Scale up threshold must be between 1 and 100."
  }
}

variable "scale_down_threshold" {
  description = "CPU utilization threshold for scaling down (percentage)"
  type        = number
  default     = 30

  validation {
    condition     = var.scale_down_threshold >= 0 && var.scale_down_threshold < var.scale_up_threshold
    error_message = "Scale down threshold must be less than scale up threshold."
  }
}

# Network Configuration
variable "enable_ipv6" {
  description = "Enable IPv6 support"
  type        = bool
  default     = false
}

variable "enable_vpc_flow_logs" {
  description = "Enable VPC flow logs for network monitoring"
  type        = bool
  default     = true
}

variable "flow_logs_retention_days" {
  description = "VPC flow logs retention in days"
  type        = number
  default     = 30

  validation {
    condition = contains([
      1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1827, 3653
    ], var.flow_logs_retention_days)
    error_message = "Flow logs retention days must be a valid CloudWatch retention period."
  }
}

# Compliance Configuration
variable "enable_compliance_mode" {
  description = "Enable compliance mode with enhanced security and audit logging"
  type        = bool
  default     = false
}

variable "compliance_framework" {
  description = "Compliance framework to adhere to"
  type        = string
  default     = "SOC2"

  validation {
    condition     = contains(["SOC2", "PCI-DSS", "HIPAA", "GDPR", "FedRAMP"], var.compliance_framework)
    error_message = "Compliance framework must be one of: SOC2, PCI-DSS, HIPAA, GDPR, FedRAMP."
  }
}

variable "data_retention_days" {
  description = "Data retention period in days for compliance"
  type        = number
  default     = 2555  # 7 years

  validation {
    condition     = var.data_retention_days >= 365
    error_message = "Data retention must be at least 365 days."
  }
}

# Disaster Recovery
variable "enable_cross_region_backup" {
  description = "Enable cross-region backup for disaster recovery"
  type        = bool
  default     = false
}

variable "dr_region" {
  description = "Disaster recovery region"
  type        = string
  default     = ""

  validation {
    condition     = var.dr_region == "" || can(regex("^(us|eu|ap|ca|sa)-[a-z]+-[0-9]$", var.dr_region))
    error_message = "DR region must be a valid AWS region identifier."
  }
}

variable "rto_minutes" {
  description = "Recovery Time Objective in minutes"
  type        = number
  default     = 240  # 4 hours

  validation {
    condition     = var.rto_minutes > 0
    error_message = "RTO must be greater than 0 minutes."
  }
}

variable "rpo_minutes" {
  description = "Recovery Point Objective in minutes"
  type        = number
  default     = 60  # 1 hour

  validation {
    condition     = var.rpo_minutes > 0 && var.rpo_minutes <= var.rto_minutes
    error_message = "RPO must be greater than 0 and less than or equal to RTO."
  }
}
