import { describe, it, beforeEach, afterEach, expect, jest } from '@jest/globals';
import { AnalyticsService } from '../../../backend/src/services/analyticsService';
import { TrafficData } from '../../../backend/src/models/TrafficData';
import { Incident } from '../../../backend/src/models/Incident';
import { Prediction } from '../../../backend/src/models/Prediction';
import { DataAggregator } from '../../../backend/src/utils/DataAggregator';
import { StatisticalAnalyzer } from '../../../backend/src/utils/StatisticalAnalyzer';
import { TrendAnalyzer } from '../../../backend/src/utils/TrendAnalyzer';
import { EnvironmentalAnalyzer } from '../../../backend/src/utils/EnvironmentalAnalyzer';
import { ReportGenerator } from '../../../backend/src/utils/ReportGenerator';

// Mock the models
jest.mock('../../../backend/src/models/TrafficData');
jest.mock('../../../backend/src/models/Incident');
jest.mock('../../../backend/src/models/Prediction');

// Mock the utility classes
jest.mock('../../../backend/src/utils/DataAggregator');
jest.mock('../../../backend/src/utils/StatisticalAnalyzer');
jest.mock('../../../backend/src/utils/TrendAnalyzer');
jest.mock('../../../backend/src/utils/EnvironmentalAnalyzer');
jest.mock('../../../backend/src/utils/ReportGenerator');

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;
  let mockDataAggregator: jest.Mocked<DataAggregator>;
  let mockStatisticalAnalyzer: jest.Mocked<StatisticalAnalyzer>;
  let mockTrendAnalyzer: jest.Mocked<TrendAnalyzer>;
  let mockEnvironmentalAnalyzer: jest.Mocked<EnvironmentalAnalyzer>;
  let mockReportGenerator: jest.Mocked<ReportGenerator>;

  const mockTrafficData = [
    {
      _id: '1',
      intersection_id: 'intersection-001',
      timestamp: new Date('2023-01-01T10:00:00Z'),
      vehicle_count: 45,
      average_speed: 35.2,
      congestion_level: 'medium',
      queue_length: 12,
      travel_time: 180,
      weather_condition: 'clear',
      visibility: 10000,
      temperature: 22.5,
      humidity: 65,
      wind_speed: 5.2,
      precipitation: 0,
      vehicle_types_cars: 38,
      vehicle_types_trucks: 3,
      vehicle_types_buses: 2,
      vehicle_types_motorcycles: 1,
      vehicle_types_bicycles: 1,
      vehicle_types_pedestrians: 0,
      air_quality_pm25: 12.5,
      air_quality_pm10: 18.3,
      air_quality_no2: 15.2,
      air_quality_co: 0.2,
      air_quality_o3: 25.8,
      air_quality_so2: 1.8,
      air_quality_aqi: 35,
      noise_level: 62.5,
      energy_consumption: 85.2,
      carbon_emissions: 42.1
    },
    {
      _id: '2',
      intersection_id: 'intersection-001',
      timestamp: new Date('2023-01-01T10:05:00Z'),
      vehicle_count: 52,
      average_speed: 32.8,
      congestion_level: 'high',
      queue_length: 18,
      travel_time: 220,
      weather_condition: 'clear',
      visibility: 10000,
      temperature: 22.8,
      humidity: 67,
      wind_speed: 5.5,
      precipitation: 0,
      vehicle_types_cars: 42,
      vehicle_types_trucks: 4,
      vehicle_types_buses: 3,
      vehicle_types_motorcycles: 2,
      vehicle_types_bicycles: 1,
      vehicle_types_pedestrians: 0,
      air_quality_pm25: 13.2,
      air_quality_pm10: 19.1,
      air_quality_no2: 16.1,
      air_quality_co: 0.3,
      air_quality_o3: 26.4,
      air_quality_so2: 1.9,
      air_quality_aqi: 38,
      noise_level: 65.8,
      energy_consumption: 92.1,
      carbon_emissions: 46.2
    }
  ];

  const mockIncidents = [
    {
      _id: 'incident-1',
      intersection_id: 'intersection-001',
      type: 'accident',
      severity: 'high',
      description: 'Multi-vehicle collision',
      location: { latitude: 40.7128, longitude: -74.0060 },
      affected_lanes: ['northbound', 'southbound'],
      estimated_duration: 3600,
      reported_at: new Date('2023-01-01T10:15:00Z'),
      resolved_at: new Date('2023-01-01T11:45:00Z'),
      status: 'resolved'
    },
    {
      _id: 'incident-2',
      intersection_id: 'intersection-001',
      type: 'road_work',
      severity: 'medium',
      description: 'Utility maintenance',
      location: { latitude: 40.7128, longitude: -74.0060 },
      affected_lanes: ['eastbound'],
      estimated_duration: 7200,
      reported_at: new Date('2023-01-01T14:00:00Z'),
      status: 'active'
    }
  ];

  const mockPredictions = [
    {
      _id: 'pred-1',
      intersection_id: 'intersection-001',
      timestamp: new Date('2023-01-01T10:00:00Z'),
      prediction_horizon: 6,
      predicted_congestion: 'high',
      predicted_travel_time: 280,
      confidence: 0.85,
      factors: ['rush_hour', 'historical_pattern', 'weather'],
      actual_congestion: 'high',
      actual_travel_time: 265,
      accuracy: 0.94
    }
  ];

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Setup mock implementations
    mockDataAggregator = {
      aggregateTrafficData: jest.fn(),
      aggregateIncidentData: jest.fn(),
      aggregatePredictionData: jest.fn(),
      getAggregatedMetrics: jest.fn()
    } as jest.Mocked<DataAggregator>;

    mockStatisticalAnalyzer = {
      calculateMean: jest.fn(),
      calculateMedian: jest.fn(),
      calculateStandardDeviation: jest.fn(),
      calculatePercentiles: jest.fn(),
      performCorrelationAnalysis: jest.fn(),
      detectOutliers: jest.fn(),
      calculateConfidenceIntervals: jest.fn()
    } as jest.Mocked<StatisticalAnalyzer>;

    mockTrendAnalyzer = {
      analyzeTrends: jest.fn(),
      detectSeasonalPatterns: jest.fn(),
      forecastFutureValues: jest.fn(),
      calculateTrendStrength: jest.fn(),
      identifyAnomalies: jest.fn()
    } as jest.Mocked<TrendAnalyzer>;

    mockEnvironmentalAnalyzer = {
      analyzeAirQualityImpact: jest.fn(),
      analyzeNoisePollution: jest.fn(),
      calculateCarbonFootprint: jest.fn(),
      assessEnvironmentalHealth: jest.fn(),
      generateSustainabilityMetrics: jest.fn()
    } as jest.Mocked<EnvironmentalAnalyzer>;

    mockReportGenerator = {
      generateTrafficFlowReport: jest.fn(),
      generateCongestionAnalysisReport: jest.fn(),
      generateIncidentSummaryReport: jest.fn(),
      generateEnvironmentalImpactReport: jest.fn(),
      generatePerformanceMetricsReport: jest.fn(),
      exportReport: jest.fn()
    } as jest.Mocked<ReportGenerator>;

    // Mock the constructors
    (DataAggregator as jest.MockedClass<typeof DataAggregator>).mockImplementation(() => mockDataAggregator);
    (StatisticalAnalyzer as jest.MockedClass<typeof StatisticalAnalyzer>).mockImplementation(() => mockStatisticalAnalyzer);
    (TrendAnalyzer as jest.MockedClass<typeof TrendAnalyzer>).mockImplementation(() => mockTrendAnalyzer);
    (EnvironmentalAnalyzer as jest.MockedClass<typeof EnvironmentalAnalyzer>).mockImplementation(() => mockEnvironmentalAnalyzer);
    (ReportGenerator as jest.MockedClass<typeof ReportGenerator>).mockImplementation(() => mockReportGenerator);

    // Mock model methods
    (TrafficData.find as jest.Mock).mockResolvedValue(mockTrafficData);
    (Incident.find as jest.Mock).mockResolvedValue(mockIncidents);
    (Prediction.find as jest.Mock).mockResolvedValue(mockPredictions);

    analyticsService = new AnalyticsService();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('Traffic Flow Analytics', () => {
    it('should generate traffic flow analytics for a specific intersection', async () => {
      const mockAggregatedData = {
        vehicle_count: { mean: 48.5, median: 48.5, std: 3.5, min: 45, max: 52 },
        average_speed: { mean: 34.0, median: 34.0, std: 1.2, min: 32.8, max: 35.2 },
        congestion_level: { distribution: { low: 0, medium: 1, high: 1, severe: 0 } },
        travel_time: { mean: 200, median: 200, std: 20, trend: 'increasing' }
      };

      mockDataAggregator.aggregateTrafficData.mockResolvedValue(mockAggregatedData);
      mockStatisticalAnalyzer.calculateMean.mockReturnValue(48.5);
      mockTrendAnalyzer.analyzeTrends.mockResolvedValue({
        direction: 'increasing',
        strength: 0.7,
        seasonal_pattern: true,
        confidence: 0.85
      });

      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h');

      expect(mockDataAggregator.aggregateTrafficData).toHaveBeenCalledWith('intersection-001', '1h');
      expect(result).toHaveProperty('intersection_id', 'intersection-001');
      expect(result).toHaveProperty('time_range', '1h');
      expect(result).toHaveProperty('metrics');
      expect(result).toHaveProperty('summary_statistics');
      expect(result).toHaveProperty('trend_analysis');
    });

    it('should handle empty data gracefully', async () => {
      mockDataAggregator.aggregateTrafficData.mockResolvedValue({});

      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h');

      expect(result).toHaveProperty('intersection_id', 'intersection-001');
      expect(result).toHaveProperty('data_points', []);
      expect(result).toHaveProperty('summary_statistics');
    });

    it('should calculate peak hours correctly', async () => {
      const mockHourlyData = [
        { hour: 6, avg_vehicle_count: 85, avg_congestion: 'high' },
        { hour: 7, avg_vehicle_count: 95, avg_congestion: 'severe' },
        { hour: 8, avg_vehicle_count: 78, avg_congestion: 'high' },
        { hour: 12, avg_vehicle_count: 45, avg_congestion: 'low' },
        { hour: 17, avg_vehicle_count: 88, avg_congestion: 'high' },
        { hour: 18, avg_vehicle_count: 92, avg_congestion: 'severe' }
      ];

      mockDataAggregator.getAggregatedMetrics.mockResolvedValue(mockHourlyData);

      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '24h');

      expect(result).toHaveProperty('peak_hours');
      expect(result.peak_hours).toContain(7);
      expect(result.peak_hours).toContain(18);
    });
  });

  describe('Congestion Analysis', () => {
    it('should generate comprehensive congestion analysis report', async () => {
      const mockCongestionData = {
        congestion_distribution: {
          low: 45,
          medium: 30,
          high: 20,
          severe: 5
        },
        average_congestion_duration: {
          low: 300,
          medium: 600,
          high: 900,
          severe: 1200
        },
        congestion_trends: {
          direction: 'increasing',
          strength: 0.6,
          peak_times: ['07:00-09:00', '17:00-19:00']
        },
        bottleneck_analysis: [
          {
            intersection_id: 'intersection-001',
            bottleneck_score: 85,
            contributing_factors: ['high_volume', 'signal_timing', 'lane_restrictions']
          }
        ]
      };

      mockDataAggregator.aggregateTrafficData.mockResolvedValue(mockCongestionData);
      mockTrendAnalyzer.analyzeTrends.mockResolvedValue({
        direction: 'increasing',
        strength: 0.6,
        seasonal_pattern: true,
        confidence: 0.8
      });
      mockReportGenerator.generateCongestionAnalysisReport.mockResolvedValue({
        report_id: 'congestion-report-001',
        generated_at: new Date(),
        analysis_period: '7d',
        findings: mockCongestionData,
        recommendations: [
          'Optimize signal timing during peak hours',
          'Consider lane reconfiguration',
          'Implement dynamic routing'
        ]
      });

      const result = await analyticsService.generateCongestionAnalysisReport(
        ['intersection-001'],
        '7d'
      );

      expect(result).toHaveProperty('report_id');
      expect(result).toHaveProperty('generated_at');
      expect(result).toHaveProperty('congestion_analysis');
      expect(result).toHaveProperty('recommendations');
      expect(result.recommendations).toContain('Optimize signal timing during peak hours');
    });

    it('should identify congestion patterns across multiple intersections', async () => {
      const mockMultiIntersectionData = {
        'intersection-001': { avg_congestion: 'high', peak_hour: 8 },
        'intersection-002': { avg_congestion: 'medium', peak_hour: 7 },
        'intersection-003': { avg_congestion: 'low', peak_hour: 9 }
      };

      mockDataAggregator.getAggregatedMetrics.mockResolvedValue(mockMultiIntersectionData);

      const result = await analyticsService.generateCongestionAnalysisReport(
        ['intersection-001', 'intersection-002', 'intersection-003'],
        '24h'
      );

      expect(result).toHaveProperty('intersection_comparison');
      expect(result.intersection_comparison).toHaveLength(3);
    });

    it('should calculate congestion impact on travel times', async () => {
      const mockTravelTimeData = [
        { congestion_level: 'low', avg_travel_time: 180 },
        { congestion_level: 'medium', avg_travel_time: 240 },
        { congestion_level: 'high', avg_travel_time: 360 },
        { congestion_level: 'severe', avg_travel_time: 480 }
      ];

      mockDataAggregator.aggregateTrafficData.mockResolvedValue(mockTravelTimeData);
      mockStatisticalAnalyzer.performCorrelationAnalysis.mockReturnValue({
        correlation_coefficient: 0.89,
        p_value: 0.001,
        strength: 'strong'
      });

      const result = await analyticsService.generateCongestionAnalysisReport(
        ['intersection-001'],
        '24h'
      );

      expect(result).toHaveProperty('travel_time_impact');
      expect(result.travel_time_impact).toHaveProperty('correlation_analysis');
      expect(result.travel_time_impact.correlation_analysis.strength).toBe('strong');
    });
  });

  describe('Incident Analysis', () => {
    it('should generate incident summary report', async () => {
      const mockIncidentSummary = {
        total_incidents: 150,
        by_type: {
          accident: 45,
          road_work: 38,
          vehicle_breakdown: 32,
          weather_related: 25,
          other: 10
        },
        by_severity: {
          low: 60,
          medium: 70,
          high: 20
        },
        average_resolution_time: 5400, // 1.5 hours
        most_affected_intersections: [
          { intersection_id: 'intersection-001', incident_count: 25 },
          { intersection_id: 'intersection-002', incident_count: 18 }
        ],
        temporal_patterns: {
          peak_incident_hours: [8, 9, 17, 18],
          day_of_week_distribution: {
            monday: 15,
            tuesday: 18,
            wednesday: 16,
            thursday: 19,
            friday: 22,
            saturday: 12,
            sunday: 10
          }
        }
      };

      mockDataAggregator.aggregateIncidentData.mockResolvedValue(mockIncidentSummary);
      mockReportGenerator.generateIncidentSummaryReport.mockResolvedValue({
        report_id: 'incident-report-001',
        generated_at: new Date(),
        period: '30d',
        summary: mockIncidentSummary,
        insights: [
          'Friday evenings show highest incident rates',
          'Accidents are the most common incident type',
          'Average resolution time needs improvement'
        ]
      });

      const result = await analyticsService.generateIncidentSummaryReport('30d');

      expect(result).toHaveProperty('report_id');
      expect(result).toHaveProperty('summary');
      expect(result.summary).toHaveProperty('total_incidents', 150);
      expect(result.summary).toHaveProperty('by_type');
      expect(result.summary).toHaveProperty('by_severity');
      expect(result).toHaveProperty('insights');
    });

    it('should analyze incident impact on traffic flow', async () => {
      const mockIncidentImpact = {
        incidents: mockIncidents,
        traffic_impact: {
          avg_delay_increase: 180, // seconds
          congestion_level_change: 'high',
          affected_traffic_volume: 0.35, // 35% reduction
          recovery_time: 2700 // 45 minutes
        },
        cost_analysis: {
          economic_impact: 2500, // dollars per incident
          fuel_waste: 45, // liters
          co2_emissions: 120 // kg
        }
      };

      mockDataAggregator.aggregateIncidentData.mockResolvedValue(mockIncidentImpact);
      mockStatisticalAnalyzer.calculateMean.mockReturnValue(180);

      const result = await analyticsService.generateIncidentSummaryReport('7d');

      expect(result).toHaveProperty('impact_analysis');
      expect(result.impact_analysis).toHaveProperty('traffic_impact');
      expect(result.impact_analysis).toHaveProperty('cost_analysis');
    });
  });

  describe('Environmental Impact Analysis', () => {
    it('should generate comprehensive environmental impact report', async () => {
      const mockEnvironmentalData = {
        air_quality: {
          avg_pm25: 15.2,
          avg_pm10: 22.8,
          avg_no2: 18.5,
          avg_o3: 28.3,
          avg_aqi: 42,
          exceedance_days: 12
        },
        noise_levels: {
          avg_noise: 65.8,
          peak_noise: 78.4,
          noise_events_over_limit: 45
        },
        carbon_emissions: {
          total_emissions: 1250.5, // kg CO2
          emissions_per_vehicle: 2.8,
          emission_trends: 'increasing'
        },
        energy_consumption: {
          total_energy: 8900, // kWh
          energy_efficiency_score: 7.2,
          optimization_potential: 15.5 // percentage
        }
      };

      mockEnvironmentalAnalyzer.analyzeAirQualityImpact.mockResolvedValue({
        air_quality_index: 42,
        health_impact_assessment: 'moderate',
        contributing_sources: ['traffic', 'industrial', 'other']
      });

      mockEnvironmentalAnalyzer.analyzeNoisePollution.mockResolvedValue({
        noise_exceedance_hours: 45,
        affected_population: 50000,
        noise_reduction_measures: ['speed_limits', 'traffic_flow']
      });

      mockEnvironmentalAnalyzer.calculateCarbonFootprint.mockResolvedValue({
        total_footprint: 1250.5,
        per_capita_emissions: 2.8,
        reduction_potential: 320 // kg CO2
      });

      mockEnvironmentalAnalyzer.generateSustainabilityMetrics.mockResolvedValue({
        sustainability_score: 6.8,
        green_transport_adoption: 0.25,
        renewable_energy_usage: 0.15
      });

      mockReportGenerator.generateEnvironmentalImpactReport.mockResolvedValue({
        report_id: 'environmental-report-001',
        generated_at: new Date(),
        period: '30d',
        environmental_metrics: mockEnvironmentalData,
        sustainability_assessment: {
          overall_score: 6.8,
          recommendations: [
            'Implement low-emission zones',
            'Promote electric vehicle adoption',
            'Optimize traffic signal timing for fuel efficiency'
          ]
        }
      });

      const result = await analyticsService.generateEnvironmentalImpactReport('30d');

      expect(result).toHaveProperty('report_id');
      expect(result).toHaveProperty('environmental_metrics');
      expect(result).toHaveProperty('sustainability_assessment');
      expect(result.environmental_metrics).toHaveProperty('air_quality');
      expect(result.environmental_metrics).toHaveProperty('noise_levels');
      expect(result.environmental_metrics).toHaveProperty('carbon_emissions');
      expect(result.sustainability_assessment).toHaveProperty('recommendations');
    });

    it('should correlate traffic patterns with air quality', async () => {
      const mockCorrelationData = {
        traffic_volume: [45, 52, 48, 61, 55],
        air_quality_pm25: [12.5, 13.2, 12.8, 14.1, 13.7],
        correlation_coefficient: 0.78,
        statistical_significance: 0.95
      };

      mockStatisticalAnalyzer.performCorrelationAnalysis.mockReturnValue({
        correlation_coefficient: 0.78,
        p_value: 0.05,
        strength: 'strong'
      });

      mockEnvironmentalAnalyzer.analyzeAirQualityImpact.mockResolvedValue({
        traffic_contribution: 0.65,
        other_sources_contribution: 0.35,
        mitigation_effectiveness: 0.72
      });

      const result = await analyticsService.generateEnvironmentalImpactReport('24h');

      expect(result).toHaveProperty('traffic_environment_correlation');
      expect(result.traffic_environment_correlation).toHaveProperty('correlation_analysis');
      expect(result.traffic_environment_correlation.correlation_analysis.strength).toBe('strong');
    });
  });

  describe('Performance Metrics', () => {
    it('should generate comprehensive performance metrics report', async () => {
      const mockPerformanceData = {
        system_metrics: {
          api_response_time: {
            avg: 245, // ms
            p95: 450,
            p99: 800
          },
          throughput: {
            requests_per_second: 1250,
            data_points_processed: 50000
          },
          error_rate: 0.02 // 2%
        },
        ai_model_metrics: {
          prediction_accuracy: 0.89,
          model_training_time: 1800, // seconds
          inference_time: 45, // ms
          model_drift_score: 0.12
        },
        data_quality_metrics: {
          completeness_score: 0.97,
          accuracy_score: 0.94,
          timeliness_score: 0.99,
          consistency_score: 0.96
        },
        business_metrics: {
          congestion_reduction: 0.18, // 18%
          travel_time_improvement: 0.22, // 22%
          incident_response_time: 420, // seconds
          user_satisfaction_score: 4.2
        }
      };

      mockReportGenerator.generatePerformanceMetricsReport.mockResolvedValue({
        report_id: 'performance-report-001',
        generated_at: new Date(),
        period: '7d',
        metrics: mockPerformanceData,
        benchmarks: {
          industry_avg_response_time: 300,
          industry_avg_accuracy: 0.85,
          industry_avg_uptime: 0.995
        },
        alerts: [
          {
            type: 'warning',
            message: 'API response time above threshold',
            severity: 'medium'
          }
        ]
      });

      const result = await analyticsService.generatePerformanceMetricsReport('7d');

      expect(result).toHaveProperty('report_id');
      expect(result).toHaveProperty('metrics');
      expect(result.metrics).toHaveProperty('system_metrics');
      expect(result.metrics).toHaveProperty('ai_model_metrics');
      expect(result.metrics).toHaveProperty('data_quality_metrics');
      expect(result.metrics).toHaveProperty('business_metrics');
      expect(result).toHaveProperty('benchmarks');
      expect(result).toHaveProperty('alerts');
    });

    it('should track model performance over time', async () => {
      const mockModelPerformance = [
        { date: '2023-01-01', accuracy: 0.88, drift_score: 0.05 },
        { date: '2023-01-02', accuracy: 0.89, drift_score: 0.08 },
        { date: '2023-01-03', accuracy: 0.87, drift_score: 0.12 },
        { date: '2023-01-04', accuracy: 0.86, drift_score: 0.15 }
      ];

      mockDataAggregator.getAggregatedMetrics.mockResolvedValue(mockModelPerformance);
      mockTrendAnalyzer.analyzeTrends.mockResolvedValue({
        direction: 'decreasing',
        strength: 0.4,
        seasonal_pattern: false,
        confidence: 0.75
      });

      const result = await analyticsService.generatePerformanceMetricsReport('7d');

      expect(result).toHaveProperty('model_performance_trends');
      expect(result.model_performance_trends).toHaveProperty('accuracy_trend');
      expect(result.model_performance_trends).toHaveProperty('drift_analysis');
      expect(result.model_performance_trends.drift_analysis.direction).toBe('decreasing');
    });
  });

  describe('Predictive Analytics', () => {
    it('should analyze prediction accuracy and performance', async () => {
      const mockPredictionAnalysis = {
        overall_accuracy: 0.87,
        accuracy_by_horizon: {
          '1h': 0.92,
          '3h': 0.89,
          '6h': 0.85,
          '12h': 0.78
        },
        accuracy_by_congestion_level: {
          low: 0.94,
          medium: 0.88,
          high: 0.82,
          severe: 0.75
        },
        model_drift_analysis: {
          drift_score: 0.08,
          requires_retraining: false,
          recommended_retraining_date: null
        },
        factor_importance: {
          historical_pattern: 0.35,
          time_of_day: 0.28,
          weather: 0.15,
          traffic_volume: 0.12,
          incidents: 0.10
        }
      };

      mockDataAggregator.aggregatePredictionData.mockResolvedValue(mockPredictionAnalysis);
      mockStatisticalAnalyzer.calculateMean.mockReturnValue(0.87);

      const result = await analyticsService.generatePredictionAccuracyReport('30d');

      expect(result).toHaveProperty('overall_accuracy', 0.87);
      expect(result).toHaveProperty('accuracy_by_horizon');
      expect(result).toHaveProperty('accuracy_by_congestion_level');
      expect(result).toHaveProperty('model_drift_analysis');
      expect(result).toHaveProperty('factor_importance');
    });

    it('should identify prediction improvement opportunities', async () => {
      const mockAccuracyData = {
        worst_performing_intersections: [
          { intersection_id: 'intersection-005', accuracy: 0.72 },
          { intersection_id: 'intersection-012', accuracy: 0.75 }
        ],
        accuracy_by_time_of_day: {
          morning_peak: 0.85,
          midday: 0.92,
          evening_peak: 0.78,
          night: 0.95
        },
        error_patterns: {
          overestimation_during_incidents: true,
          underestimation_during_weather: true,
          seasonal_variations: false
        }
      };

      mockDataAggregator.aggregatePredictionData.mockResolvedValue(mockAccuracyData);

      const result = await analyticsService.generatePredictionAccuracyReport('30d');

      expect(result).toHaveProperty('improvement_opportunities');
      expect(result.improvement_opportunities).toHaveProperty('worst_performing_intersections');
      expect(result.improvement_opportunities).toHaveProperty('error_patterns');
    });
  });

  describe('Real-time Analytics', () => {
    it('should provide real-time traffic insights', async () => {
      const mockRealtimeData = {
        current_congestion: 'high',
        trend_direction: 'worsening',
        predicted_peak_time: '18:30',
        recommended_actions: [
          'Extend green light on main artery',
          'Divert traffic to alternative routes',
          'Notify emergency services'
        ],
        confidence_score: 0.91
      };

      mockDataAggregator.getAggregatedMetrics.mockResolvedValue(mockRealtimeData);

      const result = await analyticsService.getRealtimeTrafficInsights('intersection-001');

      expect(result).toHaveProperty('intersection_id', 'intersection-001');
      expect(result).toHaveProperty('current_status');
      expect(result).toHaveProperty('predictions');
      expect(result).toHaveProperty('recommended_actions');
      expect(result).toHaveProperty('confidence_score');
    });

    it('should detect anomalous traffic patterns', async () => {
      const mockAnomalyData = {
        is_anomalous: true,
        anomaly_score: 0.95,
        anomaly_type: 'sudden_congestion_increase',
        potential_causes: ['accident', 'road_closure', 'special_event'],
        confidence: 0.88,
        recommended_investigation: true
      };

      mockTrendAnalyzer.identifyAnomalies.mockResolvedValue(mockAnomalyData);

      const result = await analyticsService.getRealtimeTrafficInsights('intersection-001');

      expect(result).toHaveProperty('anomaly_detection');
      expect(result.anomaly_detection).toHaveProperty('is_anomalous', true);
      expect(result.anomaly_detection).toHaveProperty('anomaly_type');
      expect(result.anomaly_detection).toHaveProperty('potential_causes');
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      mockDataAggregator.aggregateTrafficData.mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(
        analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h')
      ).rejects.toThrow('Database connection failed');
    });

    it('should handle empty datasets gracefully', async () => {
      mockDataAggregator.aggregateTrafficData.mockResolvedValue([]);
      mockDataAggregator.getAggregatedMetrics.mockResolvedValue([]);

      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h');

      expect(result).toHaveProperty('data_points', []);
      expect(result).toHaveProperty('summary_statistics');
    });

    it('should validate input parameters', async () => {
      await expect(
        analyticsService.generateTrafficFlowAnalytics('', '1h')
      ).rejects.toThrow('Invalid intersection ID');

      await expect(
        analyticsService.generateTrafficFlowAnalytics('intersection-001', '')
      ).rejects.toThrow('Invalid time range');
    });

    it('should handle statistical calculation errors', async () => {
      mockStatisticalAnalyzer.calculateMean.mockImplementation(() => {
        throw new Error('Statistical calculation failed');
      });

      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h');

      // Should still return result but with error indicators
      expect(result).toHaveProperty('errors');
      expect(result.errors).toContain('Statistical calculation failed');
    });
  });

  describe('Report Generation and Export', () => {
    it('should export reports in multiple formats', async () => {
      const mockReportData = {
        report_id: 'test-report-001',
        format: 'pdf',
        data: { test: 'data' }
      };

      mockReportGenerator.exportReport.mockResolvedValue({
        filename: 'traffic-report-001.pdf',
        content_type: 'application/pdf',
        size_bytes: 245760
      });

      const result = await analyticsService.exportReport('test-report-001', 'pdf');

      expect(result).toHaveProperty('filename');
      expect(result).toHaveProperty('content_type', 'application/pdf');
      expect(result).toHaveProperty('size_bytes');
    });

    it('should support scheduled report generation', async () => {
      const scheduleConfig = {
        report_type: 'daily_traffic_summary',
        frequency: 'daily',
        time: '06:00',
        recipients: ['traffic-admin@city.gov'],
        format: 'pdf'
      };

      const result = await analyticsService.scheduleReport(scheduleConfig);

      expect(result).toHaveProperty('schedule_id');
      expect(result).toHaveProperty('next_run_time');
      expect(result).toHaveProperty('status', 'scheduled');
    });

    it('should generate executive summary reports', async () => {
      const mockExecutiveData = {
        key_metrics: {
          avg_congestion_reduction: 0.22,
          total_travel_time_saved: 45000, // minutes
          environmental_impact: 'positive',
          cost_savings: 125000 // dollars
        },
        top_insights: [
          'Traffic congestion reduced by 22%',
          'Travel time improved by 15 minutes on average',
          'Carbon emissions reduced by 18%'
        ],
        critical_issues: [
          'Intersection 005 requires immediate attention',
          'Model accuracy declining for evening predictions'
        ],
        recommendations: [
          'Implement adaptive signal control system',
          'Expand IoT sensor network',
          'Enhance predictive model accuracy'
        ]
      };

      mockReportGenerator.generateTrafficFlowReport.mockResolvedValue({
        report_id: 'executive-summary-001',
        generated_at: new Date(),
        executive_summary: mockExecutiveData
      });

      const result = await analyticsService.generateExecutiveSummaryReport('30d');

      expect(result).toHaveProperty('executive_summary');
      expect(result.executive_summary).toHaveProperty('key_metrics');
      expect(result.executive_summary).toHaveProperty('top_insights');
      expect(result.executive_summary).toHaveProperty('critical_issues');
      expect(result.executive_summary).toHaveProperty('recommendations');
    });
  });

  describe('Integration with External Systems', () => {
    it('should integrate with weather data for enhanced predictions', async () => {
      const mockWeatherData = {
        temperature: 22.5,
        humidity: 65,
        wind_speed: 5.2,
        precipitation: 0,
        visibility: 10000,
        condition: 'clear'
      };

      // Mock weather service integration
      const result = await analyticsService.generateTrafficFlowAnalytics('intersection-001', '1h');

      // Should include weather correlation analysis
      expect(result).toHaveProperty('weather_impact_analysis');
    });

    it('should correlate with air quality data', async () => {
      const mockAirQualityData = {
        pm25: 12.5,
        pm10: 18.3,
        no2: 15.2,
        co: 0.2,
        o3: 25.8,
        so2: 1.8,
        aqi: 35
      };

      mockEnvironmentalAnalyzer.analyzeAirQualityImpact.mockResolvedValue({
        traffic_contribution_percentage: 0.65,
        health_impact_score: 42,
        recommended_actions: ['reduce_speed_limits', 'promote_electric_vehicles']
      });

      const result = await analyticsService.generateEnvironmentalImpactReport('24h');

      expect(result).toHaveProperty('air_quality_correlation');
      expect(result.air_quality_correlation).toHaveProperty('traffic_contribution_percentage');
    });
  });
});
