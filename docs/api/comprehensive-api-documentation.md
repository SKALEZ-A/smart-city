# Smart City Traffic Optimization Platform - Comprehensive API Documentation

## Overview

This document provides comprehensive documentation for the Smart City Traffic Optimization Platform API. The platform offers RESTful APIs for managing traffic data, predictions, signal optimization, incident reporting, analytics, and IoT device management.

## API Base URL

```
Production: https://api.traffic.yourcity.gov/v1
Staging: https://api-staging.traffic.yourcity.gov/v1
Development: http://localhost:3000/v1
```

## Authentication

All API endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

### Authentication Endpoints

#### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "username": "string",
  "password": "string",
  "remember_me": false
}
```

**Response:**
```json
{
  "access_token": "string",
  "refresh_token": "string",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": {
    "user_id": "uuid",
    "username": "string",
    "email": "string",
    "role": "string",
    "full_name": "string"
  }
}
```

#### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refresh_token": "string"
}
```

**Response:**
```json
{
  "access_token": "string",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

#### POST /auth/logout
Invalidate current session.

**Response:**
```json
{
  "message": "Successfully logged out"
}
```

## Traffic Data Management

### GET /traffic/intersections
Get list of intersections with optional filtering.

**Query Parameters:**
- `status` (string): Filter by operational status
- `bbox` (string): Bounding box filter (lng1,lat1,lng2,lat2)
- `limit` (integer): Maximum number of results (default: 50)
- `offset` (integer): Pagination offset (default: 0)

**Response:**
```json
{
  "intersections": [
    {
      "intersection_id": "string",
      "name": "string",
      "location": {
        "latitude": "number",
        "longitude": "number"
      },
      "lanes": {
        "north": "integer",
        "south": "integer",
        "east": "integer",
        "west": "integer"
      },
      "signal_type": "string",
      "congestion_hotspot": "boolean",
      "operational_status": "string",
      "last_updated": "string"
    }
  ],
  "total_count": "integer",
  "pagination": {
    "limit": "integer",
    "offset": "integer",
    "has_more": "boolean"
  }
}
```

### GET /traffic/intersections/{intersection_id}
Get detailed information about a specific intersection.

**Path Parameters:**
- `intersection_id` (string): Intersection identifier

**Response:**
```json
{
  "intersection_id": "string",
  "name": "string",
  "description": "string",
  "location": {
    "latitude": "number",
    "longitude": "number"
  },
  "geometry": {
    "type": "Point",
    "coordinates": ["number", "number"]
  },
  "lanes": {
    "north": "integer",
    "south": "integer",
    "east": "integer",
    "west": "integer"
  },
  "signal_type": "string",
  "speed_limit": "integer",
  "traffic_volume_category": "string",
  "congestion_hotspot": "boolean",
  "environmental_zone": "string",
  "school_zone": "boolean",
  "hospital_zone": "boolean",
  "commercial_zone": "boolean",
  "residential_zone": "boolean",
  "pedestrian_crossings": "boolean",
  "bicycle_lanes": "boolean",
  "bus_routes": ["string"],
  "emergency_routes": "boolean",
  "operational_status": "string",
  "camera_ids": ["string"],
  "sensor_ids": ["string"],
  "iot_device_count": "integer",
  "last_sensor_update": "string",
  "maintenance_schedule": {},
  "created_at": "string",
  "updated_at": "string"
}
```

### GET /traffic/intersections/{intersection_id}/current
Get current traffic data for a specific intersection.

**Path Parameters:**
- `intersection_id` (string): Intersection identifier

**Response:**
```json
{
  "intersection_id": "string",
  "timestamp": "string",
  "data_quality_score": "number",
  "vehicle_count": "integer",
  "vehicle_types": {
    "cars": "integer",
    "trucks": "integer",
    "buses": "integer",
    "motorcycles": "integer",
    "bicycles": "integer",
    "pedestrians": "integer",
    "emergency": "integer",
    "other": "integer"
  },
  "average_speed": "number",
  "median_speed": "number",
  "min_speed": "number",
  "max_speed": "number",
  "congestion_level": "string",
  "congestion_score": "number",
  "queue_length": "integer",
  "travel_time": "integer",
  "delay_time": "integer",
  "weather_condition": "string",
  "visibility": "integer",
  "temperature": "number",
  "humidity": "number",
  "precipitation": "number",
  "air_quality": {
    "pm25": "number",
    "pm10": "number",
    "no2": "number",
    "co": "number",
    "o3": "number",
    "so2": "number",
    "aqi": "integer",
    "category": "string"
  },
  "noise_level": "number",
  "energy_consumption": "number",
  "carbon_emissions": "number",
  "incident_detected": "boolean",
  "predicted_congestion": "string",
  "prediction_confidence": "number",
  "data_source": "string",
  "collection_method": "string"
}
```

### GET /traffic/data
Get traffic data with advanced filtering and aggregation.

**Query Parameters:**
- `intersection_ids` (string[]): Comma-separated list of intersection IDs
- `start_time` (string): Start time in ISO 8601 format
- `end_time` (string): End time in ISO 8601 format
- `granularity` (string): Aggregation granularity (5m, 15m, 1h, 1d)
- `metrics` (string[]): Comma-separated list of metrics to include
- `congestion_levels` (string[]): Filter by congestion levels
- `weather_conditions` (string[]): Filter by weather conditions
- `data_quality_min` (number): Minimum data quality score
- `limit` (integer): Maximum number of results
- `offset` (integer): Pagination offset
- `sort_by` (string): Sort field
- `sort_order` (string): Sort order (asc, desc)

**Response:**
```json
{
  "data": [
    {
      "intersection_id": "string",
      "timestamp": "string",
      "vehicle_count": "integer",
      "average_speed": "number",
      "congestion_level": "string",
      "travel_time": "integer",
      "weather_condition": "string",
      "temperature": "number",
      "air_quality_aqi": "integer",
      "noise_level": "number",
      "data_quality_score": "number"
    }
  ],
  "summary": {
    "total_records": "integer",
    "avg_vehicle_count": "number",
    "avg_speed": "number",
    "dominant_congestion_level": "string",
    "data_quality_avg": "number",
    "time_range": {
      "start": "string",
      "end": "string"
    }
  },
  "pagination": {
    "limit": "integer",
    "offset": "integer",
    "has_more": "boolean"
  }
}
```

### POST /traffic/data
Create new traffic data entry (typically used by IoT devices).

**Request Body:**
```json
{
  "intersection_id": "string",
  "timestamp": "string",
  "data_quality_score": "number",
  "vehicle_count": "integer",
  "vehicle_types": {
    "cars": "integer",
    "trucks": "integer",
    "buses": "integer",
    "motorcycles": "integer",
    "bicycles": "integer",
    "pedestrians": "integer",
    "emergency": "integer",
    "other": "integer"
  },
  "average_speed": "number",
  "median_speed": "number",
  "min_speed": "number",
  "max_speed": "number",
  "congestion_level": "string",
  "congestion_score": "number",
  "queue_length": "integer",
  "travel_time": "integer",
  "delay_time": "integer",
  "weather_condition": "string",
  "visibility": "integer",
  "temperature": "number",
  "humidity": "number",
  "precipitation": "number",
  "air_quality": {
    "pm25": "number",
    "pm10": "number",
    "no2": "number",
    "co": "number",
    "o3": "number",
    "so2": "number",
    "aqi": "integer"
  },
  "noise_level": "number",
  "energy_consumption": "number",
  "carbon_emissions": "number",
  "incident_detected": "boolean",
  "incident_type": "string",
  "data_source": "string",
  "collection_method": "string",
  "sensor_metadata": {}
}
```

**Response:**
```json
{
  "data_id": "string",
  "intersection_id": "string",
  "timestamp": "string",
  "processed": "boolean",
  "stored": "boolean",
  "predictions_generated": "boolean",
  "alerts_triggered": "integer"
}
```

### PUT /traffic/data/{data_id}
Update existing traffic data entry.

**Path Parameters:**
- `data_id` (string): Traffic data record ID

**Request Body:**
Same as POST /traffic/data but only includes fields to update.

**Response:**
```json
{
  "data_id": "string",
  "updated_fields": ["string"],
  "updated_at": "string"
}
```

### DELETE /traffic/data/{data_id}
Delete traffic data entry (admin only).

**Path Parameters:**
- `data_id` (string): Traffic data record ID

**Response:**
```json
{
  "data_id": "string",
  "deleted": "boolean"
}
```

## Traffic Predictions

### POST /predictions/traffic
Generate traffic predictions for intersections.

**Request Body:**
```json
{
  "intersection_ids": ["string"],
  "prediction_horizon": "integer",
  "prediction_types": ["congestion", "vehicle_count", "travel_time"],
  "include_factors": "boolean",
  "include_confidence": "boolean",
  "historical_context_hours": "integer",
  "weather_forecast": "boolean",
  "special_events": ["string"],
  "custom_parameters": {}
}
```

**Response:**
```json
{
  "predictions": [
    {
      "intersection_id": "string",
      "timestamp": "string",
      "predictions": [
        {
          "time_offset": "integer",
          "congestion_level": "string",
          "vehicle_count": "integer",
          "travel_time": "integer",
          "confidence": "number",
          "factors": ["string"],
          "range": {
            "min": "number",
            "max": "number"
          }
        }
      ],
      "overall_confidence": "number",
      "model_version": "string",
      "generated_at": "string"
    }
  ],
  "processing_time": "number",
  "model_info": {
    "name": "string",
    "version": "string",
    "accuracy_score": "number"
  }
}
```

### GET /predictions/history/{intersection_id}
Get prediction history for an intersection.

**Path Parameters:**
- `intersection_id` (string): Intersection identifier

**Query Parameters:**
- `start_time` (string): Start time for history
- `end_time` (string): End time for history
- `prediction_horizon` (integer): Filter by prediction horizon
- `include_accuracy` (boolean): Include accuracy metrics
- `limit` (integer): Maximum number of results

**Response:**
```json
{
  "intersection_id": "string",
  "predictions": [
    {
      "prediction_id": "string",
      "timestamp": "string",
      "prediction_horizon": "integer",
      "predicted_congestion": "string",
      "predicted_travel_time": "integer",
      "confidence_score": "number",
      "actual_congestion": "string",
      "actual_travel_time": "integer",
      "accuracy_score": "number",
      "error_metrics": {
        "mae": "number",
        "rmse": "number",
        "mape": "number"
      },
      "factors": ["string"]
    }
  ],
  "summary": {
    "total_predictions": "integer",
    "avg_accuracy": "number",
    "avg_confidence": "number",
    "accuracy_trend": "string"
  }
}
```

### POST /predictions/train
Trigger model retraining (admin only).

**Request Body:**
```json
{
  "intersection_ids": ["string"],
  "training_period_days": "integer",
  "model_type": "string",
  "hyperparameters": {},
  "validation_split": "number",
  "early_stopping": "boolean",
  "cross_validation_folds": "integer"
}
```

**Response:**
```json
{
  "training_job_id": "string",
  "status": "string",
  "estimated_completion_time": "string",
  "model_config": {},
  "training_data_info": {
    "record_count": "integer",
    "time_range": {
      "start": "string",
      "end": "string"
    },
    "feature_count": "integer"
  }
}
```

### GET /predictions/train/{job_id}
Get training job status.

**Path Parameters:**
- `job_id` (string): Training job identifier

**Response:**
```json
{
  "job_id": "string",
  "status": "string",
  "progress": "number",
  "start_time": "string",
  "estimated_completion": "string",
  "current_epoch": "integer",
  "total_epochs": "integer",
  "metrics": {
    "loss": "number",
    "val_loss": "number",
    "accuracy": "number",
    "val_accuracy": "number"
  },
  "model_info": {
    "name": "string",
    "version": "string",
    "parameters": "integer"
  }
}
```

## Signal Optimization

### POST /optimization/signals
Optimize traffic signal timing for intersections.

**Request Body:**
```json
{
  "intersection_ids": ["string"],
  "optimization_criteria": {
    "minimize_congestion": "boolean",
    "minimize_travel_time": "boolean",
    "prioritize_emergency": "boolean",
    "balance_flow": "boolean",
    "reduce_emissions": "boolean",
    "consider_pedestrians": "boolean"
  },
  "current_conditions": {
    "congestion_levels": {},
    "vehicle_counts": {},
    "emergency_vehicles": "boolean",
    "time_of_day": "string",
    "weather_conditions": "string"
  },
  "constraints": {
    "min_green_time": "integer",
    "max_green_time": "integer",
    "cycle_length": "integer",
    "pedestrian_clearance": "integer"
  },
  "optimization_horizon": "integer",
  "simulation_runs": "integer"
}
```

**Response:**
```json
{
  "optimizations": [
    {
      "intersection_id": "string",
      "current_timing": {
        "cycle_length": "integer",
        "green_times": {},
        "offsets": {}
      },
      "optimized_timing": {
        "cycle_length": "integer",
        "green_times": {},
        "offsets": {},
        "expected_improvements": {
          "congestion_reduction": "number",
          "travel_time_improvement": "number",
          "emission_reduction": "number",
          "throughput_increase": "number"
        }
      },
      "confidence_score": "number",
      "implementation_plan": {
        "immediate_actions": ["string"],
        "scheduled_changes": {},
        "rollback_plan": "string"
      }
    }
  ],
  "overall_impact": {
    "network_congestion_reduction": "number",
    "total_travel_time_saved": "number",
    "system_efficiency_gain": "number"
  },
  "processing_time": "number"
}
```

### GET /optimization/signals/history/{intersection_id}
Get signal optimization history.

**Path Parameters:**
- `intersection_id` (string): Intersection identifier

**Query Parameters:**
- `start_time` (string): Start time for history
- `end_time` (string): End time for history
- `limit` (integer): Maximum number of results

**Response:**
```json
{
  "intersection_id": "string",
  "optimizations": [
    {
      "optimization_id": "string",
      "timestamp": "string",
      "optimization_type": "string",
      "before_timing": {},
      "after_timing": {},
      "performance_metrics": {
        "congestion_before": "number",
        "congestion_after": "number",
        "travel_time_before": "number",
        "travel_time_after": "number",
        "throughput_before": "number",
        "throughput_after": "number"
      },
      "duration": "integer",
      "success_score": "number"
    }
  ],
  "summary": {
    "total_optimizations": "integer",
    "avg_improvement": "number",
    "success_rate": "number"
  }
}
```

### PUT /optimization/signals/{intersection_id}/timing
Apply optimized signal timing (admin only).

**Path Parameters:**
- `intersection_id` (string): Intersection identifier

**Request Body:**
```json
{
  "timing_configuration": {
    "cycle_length": "integer",
    "phase_timings": [
      {
        "phase_id": "string",
        "green_time": "integer",
        "yellow_time": "integer",
        "red_time": "integer",
        "offset": "integer"
      }
    ]
  },
  "activation_time": "string",
  "duration_hours": "integer",
  "rollback_on_failure": "boolean",
  "monitoring_enabled": "boolean"
}
```

**Response:**
```json
{
  "intersection_id": "string",
  "status": "string",
  "activation_time": "string",
  "expected_completion": "string",
  "rollback_available": "boolean",
  "monitoring_session_id": "string"
}
```

## Route Optimization

### POST /routing/optimize
Calculate optimal routes between points.

**Request Body:**
```json
{
  "origin": {
    "latitude": "number",
    "longitude": "number",
    "address": "string"
  },
  "destination": {
    "latitude": "number",
    "longitude": "number",
    "address": "string"
  },
  "waypoints": [
    {
      "latitude": "number",
      "longitude": "number"
    }
  ],
  "preferences": {
    "minimize_time": "boolean",
    "minimize_distance": "boolean",
    "minimize_congestion": "boolean",
    "avoid_highways": "boolean",
    "avoid_tolls": "boolean",
    "eco_friendly": "boolean",
    "prefer_bicycle_friendly": "boolean"
  },
  "vehicle": {
    "type": "string",
    "fuel_efficiency": "number",
    "emissions_profile": "string"
  },
  "constraints": {
    "max_travel_time": "integer",
    "max_distance": "integer",
    "departure_time": "string",
    "arrival_time": "string"
  },
  "alternatives": "integer",
  "include_traffic": "boolean",
  "include_weather": "boolean",
  "realtime_updates": "boolean"
}
```

**Response:**
```json
{
  "routes": [
    {
      "route_id": "string",
      "summary": {
        "distance_meters": "integer",
        "duration_seconds": "integer",
        "duration_with_traffic": "integer",
        "congestion_factor": "number",
        "eco_score": "number"
      },
      "legs": [
        {
          "distance_meters": "integer",
          "duration_seconds": "integer",
          "start_location": {
            "latitude": "number",
            "longitude": "number"
          },
          "end_location": {
            "latitude": "number",
            "longitude": "number"
          },
          "steps": [
            {
              "instruction": "string",
              "distance_meters": "integer",
              "duration_seconds": "integer",
              "traffic_condition": "string",
              "congestion_level": "string"
            }
          ]
        }
      ],
      "waypoints": [
        {
          "latitude": "number",
          "longitude": "number",
          "waypoint_type": "string"
        }
      ],
      "traffic_info": {
        "overall_congestion": "string",
        "delay_minutes": "integer",
        "incidents": ["string"]
      },
      "environmental_impact": {
        "carbon_emissions": "number",
        "fuel_consumption": "number",
        "eco_rating": "string"
      }
    }
  ],
  "preferred_route_index": "integer",
  "processing_time": "number"
}
```

### GET /routing/route/{route_id}
Get route details and updates.

**Path Parameters:**
- `route_id` (string): Route identifier

**Response:**
```json
{
  "route_id": "string",
  "status": "string",
  "current_position": {
    "latitude": "number",
    "longitude": "number",
    "timestamp": "string"
  },
  "remaining_distance": "integer",
  "remaining_time": "integer",
  "traffic_updates": [
    {
      "timestamp": "string",
      "type": "string",
      "description": "string",
      "impact": "string",
      "alternative_suggestion": "string"
    }
  ],
  "rerouting_available": "boolean",
  "next_update": "string"
}
```

### POST /routing/reroute
Calculate alternative route due to incidents or traffic.

**Request Body:**
```json
{
  "original_route_id": "string",
  "current_location": {
    "latitude": "number",
    "longitude": "number"
  },
  "reason": "string",
  "incident_details": {
    "incident_id": "string",
    "location": {
      "latitude": "number",
      "longitude": "number"
    },
    "type": "string",
    "severity": "string"
  },
  "rerouting_options": {
    "max_detour_time": "integer",
    "max_detour_distance": "integer",
    "avoid_similar_incidents": "boolean",
    "prefer_alternatives": "boolean"
  }
}
```

**Response:**
```json
{
  "original_route_id": "string",
  "rerouted": "boolean",
  "reason": "string",
  "new_route": {
    "route_id": "string",
    "additional_time": "integer",
    "additional_distance": "integer",
    "alternative_reason": "string",
    "traffic_improvement": "number"
  },
  "route_options": [
    {
      "option_id": "string",
      "description": "string",
      "additional_time": "integer",
      "traffic_level": "string",
      "confidence_score": "number"
    }
  ]
}
```

## Incident Management

### GET /incidents
Get list of traffic incidents.

**Query Parameters:**
- `status` (string): Filter by status (reported, confirmed, resolved, etc.)
- `severity` (string): Filter by severity (low, medium, high, critical)
- `type` (string): Filter by incident type
- `intersection_ids` (string[]): Filter by intersection IDs
- `bbox` (string): Bounding box filter
- `start_time` (string): Start time filter
- `end_time` (string): End time filter
- `limit` (integer): Maximum number of results
- `offset` (integer): Pagination offset

**Response:**
```json
{
  "incidents": [
    {
      "incident_id": "string",
      "type": "string",
      "severity": "string",
      "description": "string",
      "status": "string",
      "location": {
        "latitude": "number",
        "longitude": "number",
        "intersection_id": "string"
      },
      "affected_lanes": ["string"],
      "estimated_duration": "integer",
      "reported_at": "string",
      "confirmed_at": "string",
      "resolved_at": "string",
      "response_time": "integer",
      "impact_assessment": {
        "traffic_delay": "integer",
        "affected_vehicles": "integer",
        "economic_impact": "number"
      }
    }
  ],
  "total_count": "integer",
  "active_count": "integer",
  "resolved_today": "integer",
  "pagination": {
    "limit": "integer",
    "offset": "integer",
    "has_more": "boolean"
  }
}
```

### POST /incidents
Report a new traffic incident.

**Request Body:**
```json
{
  "type": "string",
  "severity": "string",
  "description": "string",
  "location": {
    "latitude": "number",
    "longitude": "number",
    "intersection_id": "string"
  },
  "affected_lanes": ["string"],
  "estimated_duration": "integer",
  "weather_conditions": {
    "condition": "string",
    "visibility": "integer",
    "road_condition": "string"
  },
  "media_urls": ["string"],
  "witness_info": {
    "name": "string",
    "contact": "string",
    "statement": "string"
  },
  "reported_by": "string",
  "reported_method": "string"
}
```

**Response:**
```json
{
  "incident_id": "string",
  "status": "string",
  "estimated_response_time": "integer",
  "dispatch_info": {
    "units_dispatched": "integer",
    "estimated_arrival": "string"
  },
  "impact_assessment": {
    "traffic_delay_minutes": "integer",
    "congestion_impact": "string"
  },
  "created_at": "string"
}
```

### PUT /incidents/{incident_id}
Update incident information.

**Path Parameters:**
- `incident_id` (string): Incident identifier

**Request Body:**
```json
{
  "status": "string",
  "severity": "string",
  "description": "string",
  "affected_lanes": ["string"],
  "estimated_duration": "integer",
  "resolution_notes": "string",
  "actual_response_time": "integer",
  "economic_impact": "number",
  "lessons_learned": "string"
}
```

**Response:**
```json
{
  "incident_id": "string",
  "updated_fields": ["string"],
  "status_changed": "boolean",
  "notifications_sent": "integer",
  "updated_at": "string"
}
```

### GET /incidents/{incident_id}
Get detailed incident information.

**Path Parameters:**
- `incident_id` (string): Incident identifier

**Response:**
```json
{
  "incident_id": "string",
  "type": "string",
  "severity": "string",
  "description": "string",
  "status": "string",
  "priority": "integer",
  "location": {
    "latitude": "number",
    "longitude": "number",
    "intersection_id": "string",
    "address": "string"
  },
  "affected_lanes": ["string"],
  "estimated_duration": "integer",
  "actual_duration": "integer",
  "timeline": {
    "reported_at": "string",
    "confirmed_at": "string",
    "responding_at": "string",
    "on_scene_at": "string",
    "contained_at": "string",
    "resolved_at": "string"
  },
  "response_details": {
    "agency": "string",
    "units": ["string"],
    "estimated_response_time": "integer",
    "actual_response_time": "integer"
  },
  "weather_conditions": {},
  "media": {
    "photos": ["string"],
    "videos": ["string"]
  },
  "impact_assessment": {
    "traffic_delay_minutes": "integer",
    "congestion_impact": "string",
    "economic_impact": "number",
    "environmental_impact": "number"
  },
  "follow_up": {
    "root_cause": "string",
    "preventive_measures": ["string"],
    "lessons_learned": "string"
  },
  "metadata": {
    "reported_by": "string",
    "reported_method": "string",
    "verification_status": "string",
    "data_quality": "number"
  },
  "created_at": "string",
  "updated_at": "string"
}
```

## Analytics and Reporting

### GET /analytics/traffic-flow
Generate traffic flow analytics report.

**Query Parameters:**
- `intersection_ids` (string[]): Comma-separated list of intersection IDs
- `time_range` (string): Time range (1h, 24h, 7d, 30d)
- `granularity` (string): Data granularity (5m, 15m, 1h, 1d)
- `metrics` (string[]): Metrics to include
- `include_weather` (boolean): Include weather correlation
- `include_predictions` (boolean): Include prediction data

**Response:**
```json
{
  "report_id": "string",
  "generated_at": "string",
  "time_range": {
    "start": "string",
    "end": "string"
  },
  "intersections": ["string"],
  "summary": {
    "total_vehicle_count": "integer",
    "avg_speed": "number",
    "peak_hour": "string",
    "congestion_index": "number",
    "data_quality_score": "number"
  },
  "hourly_breakdown": [
    {
      "hour": "string",
      "vehicle_count": "integer",
      "avg_speed": "number",
      "congestion_level": "string",
      "weather_condition": "string"
    }
  ],
  "trends": {
    "direction": "string",
    "strength": "number",
    "seasonal_pattern": "boolean",
    "confidence": "number"
  },
  "anomalies": [
    {
      "timestamp": "string",
      "type": "string",
      "severity": "string",
      "description": "string"
    }
  ],
  "recommendations": ["string"]
}
```

### POST /analytics/congestion-report
Generate detailed congestion analysis report.

**Request Body:**
```json
{
  "intersection_ids": ["string"],
  "time_period": {
    "start": "string",
    "end": "string"
  },
  "report_type": "string",
  "include_recommendations": "boolean",
  "include_historical_comparison": "boolean",
  "include_weather_correlation": "boolean",
  "include_economic_impact": "boolean"
}
```

**Response:**
```json
{
  "report_id": "string",
  "generated_at": "string",
  "period": {
    "start": "string",
    "end": "string"
  },
  "congestion_analysis": {
    "overall_congestion_index": "number",
    "peak_congestion_times": ["string"],
    "congestion_distribution": {
      "free_flow": "number",
      "light": "number",
      "moderate": "number",
      "heavy": "number",
      "severe": "number"
    },
    "bottleneck_intersections": [
      {
        "intersection_id": "string",
        "congestion_score": "number",
        "contributing_factors": ["string"]
      }
    ],
    "temporal_patterns": {
      "weekday_pattern": {},
      "weekend_pattern": {},
      "seasonal_variations": {}
    }
  },
  "causes_analysis": {
    "traffic_volume_contribution": "number",
    "signal_timing_contribution": "number",
    "weather_contribution": "number",
    "incident_contribution": "number",
    "construction_contribution": "number"
  },
  "impact_assessment": {
    "travel_time_impact": "number",
    "economic_impact": "number",
    "environmental_impact": "number",
    "quality_of_life_impact": "number"
  },
  "recommendations": [
    {
      "priority": "string",
      "category": "string",
      "description": "string",
      "expected_impact": "number",
      "implementation_cost": "number",
      "timeline": "string"
    }
  ],
  "historical_comparison": {
    "previous_period_comparison": {},
    "year_over_year_comparison": {}
  }
}
```

### GET /analytics/environmental
Generate environmental impact report.

**Query Parameters:**
- `intersection_ids` (string[]): Comma-separated list of intersection IDs
- `time_range` (string): Time range (24h, 7d, 30d)
- `metrics` (string[]): Environmental metrics to include

**Response:**
```json
{
  "report_id": "string",
  "generated_at": "string",
  "time_range": {
    "start": "string",
    "end": "string"
  },
  "environmental_metrics": {
    "air_quality": {
      "avg_pm25": "number",
      "avg_pm10": "number",
      "avg_aqi": "number",
      "exceedance_days": "integer",
      "trend": "string"
    },
    "noise_pollution": {
      "avg_noise_level": "number",
      "peak_noise_level": "number",
      "noise_events": "integer",
      "affected_population": "integer"
    },
    "emissions": {
      "total_carbon_emissions": "number",
      "avg_emissions_per_vehicle": "number",
      "emission_trend": "string",
      "reduction_potential": "number"
    },
    "energy_consumption": {
      "total_energy": "number",
      "avg_energy_efficiency": "number",
      "renewable_energy_percentage": "number"
    }
  },
  "traffic_correlation": {
    "correlation_coefficient": "number",
    "traffic_contribution_percentage": "number",
    "peak_emission_times": ["string"]
  },
  "sustainability_score": {
    "overall_score": "number",
    "air_quality_score": "number",
    "noise_score": "number",
    "emissions_score": "number",
    "energy_score": "number"
  },
  "recommendations": [
    {
      "category": "string",
      "action": "string",
      "impact": "string",
      "feasibility": "string"
    }
  ]
}
```

### POST /analytics/performance-report
Generate system performance report.

**Request Body:**
```json
{
  "time_range": "string",
  "include_system_metrics": "boolean",
  "include_ai_metrics": "boolean",
  "include_business_metrics": "boolean",
  "include_alerts": "boolean",
  "benchmark_against": "string"
}
```

**Response:**
```json
{
  "report_id": "string",
  "generated_at": "string",
  "period": "string",
  "system_performance": {
    "uptime_percentage": "number",
    "response_time_avg": "number",
    "response_time_p95": "number",
    "error_rate": "number",
    "throughput": "number",
    "resource_utilization": {
      "cpu_avg": "number",
      "memory_avg": "number",
      "disk_usage": "number",
      "network_io": "number"
    }
  },
  "ai_performance": {
    "prediction_accuracy": "number",
    "model_drift_score": "number",
    "inference_time_avg": "number",
    "training_frequency": "number",
    "model_versions": ["string"]
  },
  "business_metrics": {
    "congestion_reduction": "number",
    "travel_time_improvement": "number",
    "incident_response_time": "number",
    "user_satisfaction": "number",
    "energy_savings": "number",
    "emission_reduction": "number"
  },
  "data_quality": {
    "completeness_score": "number",
    "accuracy_score": "number",
    "timeliness_score": "number",
    "consistency_score": "number"
  },
  "alerts_summary": {
    "total_alerts": "integer",
    "critical_alerts": "integer",
    "resolved_alerts": "integer",
    "avg_resolution_time": "number"
  },
  "benchmarks": {
    "industry_avg_response_time": "number",
    "industry_avg_accuracy": "number",
    "industry_avg_uptime": "number"
  },
  "recommendations": ["string"]
}
```

## IoT Device Management

### GET /iot/devices
Get list of IoT devices.

**Query Parameters:**
- `intersection_ids` (string[]): Filter by intersection IDs
- `device_types` (string[]): Filter by device types
- `status` (string): Filter by device status
- `bbox` (string): Bounding box filter
- `limit` (integer): Maximum number of results
- `offset` (integer): Pagination offset

**Response:**
```json
{
  "devices": [
    {
      "device_id": "string",
      "device_type": "string",
      "intersection_id": "string",
      "status": "string",
      "battery_level": "number",
      "last_seen": "string",
      "firmware_version": "string",
      "location": {
        "latitude": "number",
        "longitude": "number"
      }
    }
  ],
  "total_count": "integer",
  "online_count": "integer",
  "offline_count": "integer",
  "pagination": {
    "limit": "integer",
    "offset": "integer",
    "has_more": "boolean"
  }
}
```

### POST /iot/devices
Register a new IoT device.

**Request Body:**
```json
{
  "device_id": "string",
  "device_type": "string",
  "device_model": "string",
  "manufacturer": "string",
  "firmware_version": "string",
  "intersection_id": "string",
  "location": {
    "latitude": "number",
    "longitude": "number",
    "height": "number",
    "orientation": "number"
  },
  "capabilities": ["string"],
  "configuration": {},
  "maintenance_schedule": {}
}
```

**Response:**
```json
{
  "device_id": "string",
  "status": "string",
  "activation_code": "string",
  "configuration_url": "string",
  "registered_at": "string"
}
```

### PUT /iot/devices/{device_id}/config
Update device configuration.

**Path Parameters:**
- `device_id` (string): Device identifier

**Request Body:**
```json
{
  "sampling_interval": "integer",
  "data_retention_days": "integer",
  "alert_thresholds": {
    "battery_low": "number",
    "signal_weak": "number",
    "temperature_high": "number",
    "error_rate_high": "number"
  },
  "calibration_settings": {},
  "maintenance_settings": {}
}
```

**Response:**
```json
{
  "device_id": "string",
  "configuration_updated": "boolean",
  "changes_applied": ["string"],
  "restart_required": "boolean",
  "updated_at": "string"
}
```

### GET /iot/devices/{device_id}/health
Get device health status.

**Path Parameters:**
- `device_id` (string): Device identifier

**Response:**
```json
{
  "device_id": "string",
  "overall_health": "string",
  "health_score": "number",
  "components": {
    "battery": {
      "status": "string",
      "level": "number",
      "estimated_life": "integer"
    },
    "sensor": {
      "status": "string",
      "accuracy": "number",
      "calibration_due": "string"
    },
    "communication": {
      "status": "string",
      "signal_strength": "number",
      "last_contact": "string"
    },
    "power": {
      "status": "string",
      "voltage": "number",
      "current_draw": "number"
    }
  },
  "alerts": [
    {
      "type": "string",
      "severity": "string",
      "message": "string",
      "timestamp": "string"
    }
  ],
  "maintenance_required": "boolean",
  "next_maintenance": "string",
  "last_updated": "string"
}
```

## Real-time WebSocket API

### Connection

WebSocket endpoint: `wss://api.traffic.yourcity.gov/v1/realtime`

Authentication: Include JWT token in connection URL or as query parameter.

### Subscription Messages

#### Subscribe to Traffic Updates
```json
{
  "type": "subscribe",
  "channel": "traffic_updates",
  "filter": {
    "intersection_ids": ["intersection-001", "intersection-002"],
    "congestion_levels": ["high", "severe"],
    "min_vehicle_count": 50
  }
}
```

#### Subscribe to Incident Alerts
```json
{
  "type": "subscribe",
  "channel": "incident_alerts",
  "filter": {
    "severities": ["high", "critical"],
    "types": ["accident", "hazard"],
    "radius_km": 5,
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060
    }
  }
}
```

#### Subscribe to Prediction Updates
```json
{
  "type": "subscribe",
  "channel": "prediction_updates",
  "filter": {
    "intersection_ids": ["intersection-001"],
    "confidence_threshold": 0.8,
    "prediction_horizon": 60
  }
}
```

### Incoming Messages

#### Traffic Update
```json
{
  "type": "traffic_update",
  "timestamp": "string",
  "intersection_id": "string",
  "data": {
    "vehicle_count": "integer",
    "average_speed": "number",
    "congestion_level": "string",
    "travel_time": "integer",
    "air_quality_aqi": "integer"
  },
  "changes": ["string"],
  "prediction": {
    "congestion_level": "string",
    "confidence": "number"
  }
}
```

#### Incident Alert
```json
{
  "type": "incident_alert",
  "timestamp": "string",
  "incident_id": "string",
  "severity": "string",
  "type": "string",
  "description": "string",
  "location": {
    "latitude": "number",
    "longitude": "number",
    "intersection_id": "string"
  },
  "impact": {
    "affected_lanes": ["string"],
    "traffic_delay": "integer",
    "response_time": "integer"
  },
  "recommended_actions": ["string"]
}
```

#### Prediction Update
```json
{
  "type": "prediction_update",
  "timestamp": "string",
  "intersection_id": "string",
  "predictions": [
    {
      "time_offset": "integer",
      "congestion_level": "string",
      "confidence": "number",
      "factors": ["string"]
    }
  ],
  "model_version": "string",
  "accuracy_recent": "number"
}
```

## System Health and Monitoring

### GET /health
Get system health status.

**Response:**
```json
{
  "status": "string",
  "timestamp": "string",
  "version": "string",
  "uptime": "integer",
  "services": {
    "api": {
      "status": "string",
      "response_time": "number",
      "version": "string"
    },
    "database": {
      "status": "string",
      "connection_pool": {
        "active": "integer",
        "idle": "integer",
        "waiting": "integer"
      }
    },
    "redis": {
      "status": "string",
      "memory_usage": "number",
      "connected_clients": "integer"
    },
    "kafka": {
      "status": "string",
      "active_brokers": "integer",
      "topic_count": "integer"
    },
    "ai_engine": {
      "status": "string",
      "active_models": "integer",
      "inference_queue": "integer"
    },
    "iot_gateway": {
      "status": "string",
      "connected_devices": "integer",
      "data_throughput": "number"
    }
  },
  "system_resources": {
    "cpu_usage": "number",
    "memory_usage": "number",
    "disk_usage": "number",
    "network_io": "number"
  },
  "alerts": [
    {
      "level": "string",
      "message": "string",
      "timestamp": "string"
    }
  ]
}
```

### GET /metrics
Get Prometheus metrics.

Returns metrics in Prometheus exposition format for monitoring systems.

### POST /system/maintenance
Initiate system maintenance mode (admin only).

**Request Body:**
```json
{
  "maintenance_mode": "boolean",
  "reason": "string",
  "estimated_duration": "integer",
  "allowed_operations": ["string"],
  "notification_channels": ["string"]
}
```

**Response:**
```json
{
  "maintenance_mode": "boolean",
  "scheduled_at": "string",
  "estimated_completion": "string",
  "affected_services": ["string"]
}
```

## Error Handling

All API endpoints follow consistent error response format:

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": {},
    "timestamp": "string",
    "request_id": "string",
    "path": "string"
  }
}
```

### Common Error Codes

- `400` - Bad Request: Invalid input parameters
- `401` - Unauthorized: Authentication required
- `403` - Forbidden: Insufficient permissions
- `404` - Not Found: Resource not found
- `409` - Conflict: Resource state conflict
- `422` - Unprocessable Entity: Validation errors
- `429` - Too Many Requests: Rate limit exceeded
- `500` - Internal Server Error: System error
- `503` - Service Unavailable: Service temporarily unavailable

## Rate Limiting

API requests are rate limited based on user role and endpoint:

- **Anonymous users**: 100 requests/hour
- **Basic users**: 1000 requests/hour
- **Premium users**: 10000 requests/hour
- **Admin users**: Unlimited

Rate limit headers are included in responses:

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1638360000
X-RateLimit-Retry-After: 3600
```

## Pagination

List endpoints support cursor-based pagination:

**Request:**
```
GET /traffic/intersections?limit=50&cursor=eyJpZCI6ImludGVyc2VjdGlvbi0wMDEiLCJ0aW1lc3RhbXAiOiIyMDIzLTEwLTAxVDEwOjAwOjAwWiJ9
```

**Response:**
```json
{
  "data": [...],
  "pagination": {
    "limit": 50,
    "next_cursor": "eyJpZCI6ImludGVyc2VjdGlvbi0wNTIiLCJ0aW1lc3RhbXAiOiIyMDIzLTEwLTAxVDExOjAwOjAwWiJ9",
    "has_more": true
  }
}
```

## SDKs and Libraries

### Official SDKs

- **JavaScript/TypeScript**: `npm install @smartcity/traffic-api`
- **Python**: `pip install smartcity-traffic-api`
- **Java**: Maven dependency available
- **Go**: `go get github.com/smartcity/traffic-api-go`

### Community Libraries

- **C#**: NuGet package `SmartCity.Traffic.Api`
- **PHP**: Composer package `smartcity/traffic-api`
- **Ruby**: Gem `smartcity-traffic-api`

## Support and Documentation

- **API Reference**: https://docs.traffic.yourcity.gov/api
- **Developer Portal**: https://developers.traffic.yourcity.gov
- **Status Page**: https://status.traffic.yourcity.gov
- **Support**: support@traffic.yourcity.gov
- **Community Forum**: https://community.traffic.yourcity.gov

---

This comprehensive API documentation covers all major endpoints and features of the Smart City Traffic Optimization Platform. For specific implementation details or additional endpoints, please refer to the interactive API documentation or contact the development team.
