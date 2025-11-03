export interface TrafficData {
  timestamp: Date;
  zone: string;
  congestion: number;
  speed: number;
  volume: number;
  weather?: {
    temperature: number;
    humidity: number;
    precipitation: number;
    visibility: number;
    windSpeed: number;
  };
  incidents?: number;
  events?: string[];
}

export interface PredictionResult {
  zone: string;
  timestamp: Date;
  predictedCongestion: number;
  predictedSpeed: number;
  predictedVolume: number;
  confidence: number;
  confidenceInterval: {
    lower: number;
    upper: number;
  };
  factors: Array<{
    name: string;
    impact: number;
    value: any;
  }>;
  modelVersion: string;
  predictionHorizon: number; // in minutes
  metadata: {
    dataQuality: 'excellent' | 'good' | 'fair' | 'poor';
    externalFactors: any;
    modelInputs: any;
  };
}

export interface PredictionConfig {
  forceRefresh?: boolean;
  includeHistoricalData?: boolean;
  confidenceThreshold?: number;
  alternativeRoutes?: boolean;
  weatherImpact?: boolean;
  eventImpact?: boolean;
}

export interface ModelConfig {
  type: 'lstm' | 'gradient_boosting' | 'random_forest' | 'neural_network';
  inputShape: number[];
  outputShape: number[];
  horizon: 'short' | 'medium' | 'long' | 'ensemble';
  version: string;
  accuracy: number;
  lastTrained: Date;
  trainingDataSize: number;
  hyperparameters?: Record<string, any>;
}

export interface ModelInfo {
  name: string;
  type: ModelConfig['type'];
  version: string;
  accuracy: number;
  latency: number; // in milliseconds
  lastTrained: Date;
  trainingDataSize: number;
  modelSize: number; // in bytes
  horizon: ModelConfig['horizon'];
  predictionsCount?: number;
}

export interface RoutePredictionResult {
  routeId: string;
  segments: Array<{
    coordinates: { lat: number; lng: number };
    prediction: PredictionResult;
    riskLevel: 'low' | 'medium' | 'high';
    alternativeRoute?: {
      coordinates: Array<{ lat: number; lng: number }>;
      risk: 'low' | 'medium' | 'high';
    };
  }>;
  overallRisk: 'low' | 'medium' | 'high';
  estimatedDuration: number;
  recommendedDepartureTime?: Date;
  confidence: number;
}

export interface AccuracyMetrics {
  overallAccuracy: number;
  meanAbsoluteError: number;
  rootMeanSquaredError: number;
  meanAbsolutePercentageError: number;
  rSquared: number;
  confidenceInterval: {
    lower: number;
    upper: number;
  };
  accuracyByTimeOfDay: Array<{
    hour: number;
    accuracy: number;
    sampleSize: number;
  }>;
  accuracyByDayOfWeek: Array<{
    day: number;
    accuracy: number;
    sampleSize: number;
  }>;
  accuracyByZone: Array<{
    zone: string;
    accuracy: number;
    sampleSize: number;
  }>;
  accuracyByWeather: Array<{
    condition: string;
    accuracy: number;
    sampleSize: number;
  }>;
}

export interface PredictionValidationResult {
  predictionId: string;
  actualValue: number;
  predictedValue: number;
  error: number;
  absoluteError: number;
  percentageError: number;
  confidence: number;
  timestamp: Date;
  zone: string;
  factors: Record<string, any>;
}

export interface ModelTrainingData {
  features: number[][];
  labels: number[][];
  timestamps: Date[];
  zones: string[];
  validationSplit?: number;
  batchSize?: number;
  epochs?: number;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
  category: 'temporal' | 'weather' | 'traffic' | 'external' | 'spatial';
  description: string;
}

export interface PredictionAlert {
  id: string;
  type: 'congestion_spike' | 'incident_prediction' | 'weather_impact' | 'event_impact';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  zone: string;
  predictedTime: Date;
  confidence: number;
  recommendedActions: string[];
  affectedRoutes: string[];
  estimatedImpact: {
    duration: number;
    congestionIncrease: number;
    speedReduction: number;
  };
}

export interface HistoricalComparison {
  currentPeriod: {
    start: Date;
    end: Date;
    averageCongestion: number;
    peakCongestion: number;
    totalIncidents: number;
  };
  comparisonPeriod: {
    start: Date;
    end: Date;
    averageCongestion: number;
    peakCongestion: number;
    totalIncidents: number;
  };
  changes: {
    congestionChange: number;
    incidentChange: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
  insights: string[];
}

export interface PredictionEnsemble {
  predictions: PredictionResult[];
  ensemblePrediction: PredictionResult;
  modelWeights: Array<{
    modelName: string;
    weight: number;
    contribution: number;
  }>;
  disagreement: number; // Measure of model disagreement
  consensusLevel: 'high' | 'medium' | 'low';
}

export interface AdaptiveLearningConfig {
  learningRate: number;
  adaptationFrequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
  feedbackWeight: number;
  driftDetectionThreshold: number;
  minTrainingSamples: number;
  maxModelAge: number; // in days
}

export interface PredictionContext {
  userId?: string;
  sessionId?: string;
  userPreferences?: {
    preferredRoutes: string[];
    avoidedAreas: string[];
    travelMode: 'driving' | 'walking' | 'transit';
    riskTolerance: 'low' | 'medium' | 'high';
  };
  deviceContext?: {
    platform: 'ios' | 'android' | 'web';
    locationPermission: boolean;
    networkType: 'wifi' | 'cellular' | 'unknown';
  };
  temporalContext?: {
    timeOfDay: number;
    dayOfWeek: number;
    isHoliday: boolean;
    season: 'spring' | 'summer' | 'fall' | 'winter';
  };
}

export type PredictionHorizon = '5min' | '15min' | '1hour' | '3hours' | '6hours' | '12hours' | '24hours' | '3days' | '1week';

export interface PredictionBatchRequest {
  requests: Array<{
    zone: string;
    timestamp: Date;
    config?: PredictionConfig;
  }>;
  priority?: 'low' | 'normal' | 'high';
  callback?: (results: PredictionResult[]) => void;
  timeout?: number;
}

export interface PredictionBatchResult {
  results: PredictionResult[];
  processingTime: number;
  cacheHits: number;
  errors: Array<{
    request: any;
    error: string;
  }>;
}
