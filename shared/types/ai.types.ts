// AI and Machine Learning type definitions
export type ModelType = 'regression' | 'classification' | 'clustering' | 'time_series' | 'reinforcement' | 'anomaly_detection' | 'recommendation' | 'nlp' | 'computer_vision';

export type AlgorithmType = 'linear_regression' | 'logistic_regression' | 'decision_tree' | 'random_forest' | 'gradient_boosting' | 'svm' | 'neural_network' | 'cnn' | 'rnn' | 'lstm' | 'transformer' | 'autoencoder' | 'gan' | 'xgboost' | 'lightgbm';

export type ModelStatus = 'training' | 'trained' | 'validating' | 'validated' | 'deployed' | 'failed' | 'deprecated';

export type PredictionType = 'point' | 'interval' | 'probabilistic' | 'categorical';

export type FeatureType = 'numerical' | 'categorical' | 'ordinal' | 'text' | 'image' | 'time_series' | 'geospatial' | 'temporal';

export interface AIModel {
  id: string;
  name: string;
  version: string;
  type: ModelType;
  algorithm: AlgorithmType;
  framework: 'tensorflow' | 'pytorch' | 'sklearn' | 'xgboost' | 'lightgbm' | 'custom';
  architecture: ModelArchitecture;
  training: ModelTraining;
  performance: ModelPerformance;
  deployment: ModelDeployment;
  metadata: ModelMetadata;
}

export interface ModelArchitecture {
  layers: LayerConfig[];
  inputShape: number[];
  outputShape: number[];
  parameters: number;
  complexity: 'simple' | 'moderate' | 'complex' | 'very_complex';
  features: string[];
}

export interface LayerConfig {
  type: 'dense' | 'convolutional' | 'recurrent' | 'attention' | 'dropout' | 'batch_norm' | 'activation';
  units?: number;
  activation?: string;
  kernelSize?: number[];
  filters?: number;
  dropout?: number;
  name: string;
}

export interface ModelTraining {
  dataset: {
    name: string;
    size: number;
    features: number;
    split: {
      train: number;
      validation: number;
      test: number;
    };
  };
  hyperparameters: Record<string, any>;
  startTime: Date;
  endTime?: Date;
  duration: number; // seconds
  epochs: number;
  batchSize: number;
  optimizer: string;
  lossFunction: string;
  metrics: string[];
  earlyStopping: boolean;
  crossValidation: {
    folds: number;
    method: string;
  };
  dataPreprocessing: {
    normalization: boolean;
    standardization: boolean;
    encoding: string[];
    featureSelection: string;
    outliers: string;
  };
}

export interface ModelPerformance {
  metrics: {
    accuracy?: number;
    precision?: number;
    recall?: number;
    f1Score?: number;
    mse?: number;
    mae?: number;
    rmse?: number;
    r2?: number;
    auc?: number;
    confusionMatrix?: number[][];
  };
  validation: {
    crossValidation: {
      mean: number;
      std: number;
      scores: number[];
    };
    testSet: {
      score: number;
      predictions: number[];
      actual: number[];
    };
  };
  robustness: {
    overfitting: number; // train-test gap
    stability: number;
    generalization: number;
  };
  latency: {
    inferenceTime: number; // milliseconds
    throughput: number; // predictions per second
    memoryUsage: number; // MB
  };
}

export interface ModelDeployment {
  status: ModelStatus;
  endpoint?: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  serving: {
    framework: 'tensorflow_serving' | 'torchserve' | 'flask' | 'fastapi' | 'custom';
    runtime: 'cpu' | 'gpu' | 'tpu';
    scaling: {
      minInstances: number;
      maxInstances: number;
      targetCpuUtilization: number;
    };
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
    alerting: {
      threshold: number;
      channels: string[];
    };
  };
  rollback: {
    previousVersion: string;
    rollbackTime: Date;
  };
}

export interface ModelMetadata {
  author: string;
  description: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  version: string;
  license: string;
  dependencies: string[];
  requirements: {
    python: string;
    libraries: Record<string, string>;
    hardware: {
      cpu: string;
      gpu?: string;
      memory: string;
      storage: string;
    };
  };
  documentation: {
    readme: string;
    apiDocs: string;
    trainingLogs: string;
  };
}

export interface FeatureEngineering {
  id: string;
  name: string;
  type: 'transformation' | 'creation' | 'selection' | 'extraction';
  inputFeatures: string[];
  outputFeatures: string[];
  parameters: Record<string, any>;
  method: string;
  importance?: number;
  correlation?: number;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  source: string;
  size: number;
  format: 'csv' | 'json' | 'parquet' | 'database' | 'api';
  schema: {
    features: {
      name: string;
      type: FeatureType;
      description: string;
      nullable: boolean;
      statistics: {
        count: number;
        unique?: number;
        mean?: number;
        std?: number;
        min?: number;
        max?: number;
        categories?: string[];
      };
    }[];
    target?: string;
  };
  quality: {
    completeness: number;
    accuracy: number;
    consistency: number;
    timeliness: number;
  };
  splits: {
    train: string;
    validation: string;
    test: string;
  };
  preprocessing: FeatureEngineering[];
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    version: string;
    license: string;
  };
}

export interface PredictionRequest {
  id: string;
  modelId: string;
  input: Record<string, any>;
  timestamp: Date;
  context: {
    userId?: string;
    sessionId?: string;
    location?: {
      latitude: number;
      longitude: number;
    };
    device?: string;
    version?: string;
  };
}

export interface PredictionResponse {
  id: string;
  requestId: string;
  modelId: string;
  prediction: any;
  confidence?: number;
  probabilities?: Record<string, number>;
  features: Record<string, any>;
  latency: number; // milliseconds
  timestamp: Date;
  modelVersion: string;
  explanation?: {
    featureImportance: Record<string, number>;
    decisionPath: string[];
    similarCases: string[];
  };
}

export interface ModelExperiment {
  id: string;
  name: string;
  description: string;
  hypothesis: string;
  models: AIModel[];
  datasets: Dataset[];
  metrics: {
    primary: string;
    secondary: string[];
    baseline: number;
  };
  results: {
    bestModel: string;
    improvement: number;
    statisticalSignificance: number;
    tradeoffs: Record<string, any>;
  };
  conclusion: string;
  recommendations: string[];
  createdAt: Date;
  completedAt?: Date;
}

export interface AIOptimization {
  id: string;
  type: 'hyperparameter' | 'architecture' | 'feature' | 'data' | 'ensemble';
  algorithm: 'grid_search' | 'random_search' | 'bayesian' | 'evolutionary' | 'reinforcement';
  searchSpace: Record<string, any>;
  objective: string;
  constraints: Record<string, any>;
  trials: OptimizationTrial[];
  bestResult: {
    parameters: Record<string, any>;
    score: number;
    model: AIModel;
  };
  status: 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
}

export interface OptimizationTrial {
  id: string;
  parameters: Record<string, any>;
  score: number;
  duration: number;
  status: 'success' | 'failed';
  error?: string;
}

export interface EnsembleModel {
  id: string;
  name: string;
  baseModels: AIModel[];
  combination: 'voting' | 'averaging' | 'stacking' | 'blending' | 'boosting';
  weights?: number[];
  metaModel?: AIModel;
  performance: ModelPerformance;
  diversity: number; // model diversity score
}

export interface AutoMLPipeline {
  id: string;
  name: string;
  dataset: Dataset;
  task: 'classification' | 'regression' | 'forecasting' | 'clustering';
  timeLimit: number; // minutes
  metric: string;
  searchStrategy: 'efficient' | 'comprehensive' | 'custom';
  constraints: {
    maxModels: number;
    maxFeatures: number;
    allowedAlgorithms: AlgorithmType[];
  };
  results: {
    leaderboard: AIModel[];
    bestPipeline: {
      preprocessing: FeatureEngineering[];
      model: AIModel;
      postprocessing: string[];
    };
    featureImportance: Record<string, number>;
  };
  status: 'running' | 'completed' | 'failed';
}

export interface MLFlow {
  experiments: ModelExperiment[];
  runs: {
    id: string;
    experimentId: string;
    status: 'running' | 'finished' | 'failed' | 'killed';
    startTime: Date;
    endTime?: Date;
    parameters: Record<string, any>;
    metrics: Record<string, number>;
    tags: Record<string, string>;
    artifacts: string[];
  }[];
  models: {
    name: string;
    versions: {
      version: string;
      stage: 'development' | 'staging' | 'production' | 'archived';
      description: string;
      createdAt: Date;
    }[];
  }[];
}
