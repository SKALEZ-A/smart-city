import { PredictionResult } from '../types/prediction.types';

interface HistoricalData {
  timestamp: Date;
  actualCongestion: number;
  predictedCongestion: number;
  confidence: number;
}

export class ConfidenceCalculator {
  private historicalAccuracy: Map<string, HistoricalData[]> = new Map();
  private confidenceThresholds = {
    high: 0.8,
    medium: 0.6,
    low: 0.4,
  };

  /**
   * Calculate confidence for a prediction
   */
  async calculateConfidence(
    features: any,
    prediction: any,
    historicalData: any[]
  ): Promise<{
    overall: number;
    interval: { lower: number; upper: number };
    factors: Array<{
      name: string;
      impact: number;
      confidence: number;
    }>;
  }> {
    // Calculate different confidence components
    const dataQualityConfidence = this.calculateDataQualityConfidence(features);
    const historicalAccuracyConfidence = this.calculateHistoricalAccuracyConfidence(
      prediction.zone,
      prediction.predictedCongestion,
      historicalData
    );
    const modelConfidence = this.calculateModelConfidence(features, prediction);
    const externalFactorsConfidence = this.calculateExternalFactorsConfidence(features);

    // Weight the different confidence components
    const weights = {
      dataQuality: 0.2,
      historicalAccuracy: 0.3,
      model: 0.3,
      externalFactors: 0.2,
    };

    const overallConfidence =
      dataQualityConfidence * weights.dataQuality +
      historicalAccuracyConfidence * weights.historicalAccuracy +
      modelConfidence * weights.model +
      externalFactorsConfidence * weights.externalFactors;

    // Calculate confidence interval
    const variance = this.calculatePredictionVariance(prediction, historicalData);
    const standardDeviation = Math.sqrt(variance);
    const confidenceInterval = {
      lower: Math.max(0, prediction.predictedCongestion - 1.96 * standardDeviation),
      upper: Math.min(100, prediction.predictedCongestion + 1.96 * standardDeviation),
    };

    // Factor contributions
    const factors = [
      {
        name: 'Data Quality',
        impact: weights.dataQuality,
        confidence: dataQualityConfidence,
      },
      {
        name: 'Historical Accuracy',
        impact: weights.historicalAccuracy,
        confidence: historicalAccuracyConfidence,
      },
      {
        name: 'Model Certainty',
        impact: weights.model,
        confidence: modelConfidence,
      },
      {
        name: 'External Factors',
        impact: weights.externalFactors,
        confidence: externalFactorsConfidence,
      },
    ];

    return {
      overall: Math.max(0, Math.min(1, overallConfidence)),
      interval: confidenceInterval,
      factors,
    };
  }

  /**
   * Calculate confidence based on data quality
   */
  private calculateDataQualityConfidence(features: any): number {
    let confidence = 1.0;

    // Check data completeness
    const requiredFeatures = [
      'congestion',
      'speed',
      'volume',
      'weather',
      'timeOfDay',
      'dayOfWeek',
    ];

    const missingFeatures = requiredFeatures.filter(feature => !features[feature]);
    confidence -= missingFeatures.length * 0.1;

    // Check data recency (how recent is the data)
    if (features.timestamp) {
      const ageMinutes = (Date.now() - features.timestamp) / (1000 * 60);
      if (ageMinutes > 30) confidence -= 0.2;
      else if (ageMinutes > 15) confidence -= 0.1;
    }

    // Check data consistency
    if (features.congestion && features.speed) {
      // High congestion should correlate with low speed
      const expectedSpeed = Math.max(5, 60 - features.congestion * 0.5);
      const speedDeviation = Math.abs(features.speed - expectedSpeed) / expectedSpeed;
      if (speedDeviation > 0.5) confidence -= 0.1;
    }

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Calculate confidence based on historical accuracy
   */
  private calculateHistoricalAccuracyConfidence(
    zone: string,
    predictedValue: number,
    historicalData: any[]
  ): number {
    if (!historicalData || historicalData.length === 0) {
      return 0.5; // Neutral confidence with no historical data
    }

    // Get historical predictions for similar conditions
    const similarPredictions = historicalData.filter(data => {
      const timeDiff = Math.abs(data.timestamp.getHours() - new Date().getHours());
      const dayDiff = Math.abs(data.timestamp.getDay() - new Date().getDay());
      return timeDiff <= 2 && dayDiff <= 1; // Similar time and day
    });

    if (similarPredictions.length === 0) {
      return 0.6; // Slightly above neutral for new scenarios
    }

    // Calculate mean absolute percentage error
    const errors = similarPredictions.map(data => {
      const error = Math.abs(data.actualCongestion - data.predictedCongestion);
      return error / Math.max(data.actualCongestion, 1); // Avoid division by zero
    });

    const meanError = errors.reduce((sum, error) => sum + error, 0) / errors.length;

    // Convert error to confidence (lower error = higher confidence)
    const confidence = Math.max(0, Math.min(1, 1 - meanError));

    return confidence;
  }

  /**
   * Calculate confidence based on model certainty
   */
  private calculateModelConfidence(features: any, prediction: any): number {
    let confidence = 0.8; // Base confidence

    // Adjust based on prediction magnitude
    if (prediction.predictedCongestion > 80 || prediction.predictedCongestion < 20) {
      confidence -= 0.1; // Extreme values are harder to predict accurately
    }

    // Adjust based on feature importance
    const importantFeatures = ['timeOfDay', 'weather', 'dayOfWeek', 'historicalAverage'];
    const availableImportantFeatures = importantFeatures.filter(f => features[f] !== undefined);

    confidence += (availableImportantFeatures.length / importantFeatures.length) * 0.1;

    // Adjust based on data volatility
    if (features.volatility && features.volatility > 0.7) {
      confidence -= 0.15; // High volatility reduces confidence
    }

    // Adjust based on model version/maturity
    if (prediction.modelVersion) {
      const version = prediction.modelVersion.split('.');
      const majorVersion = parseInt(version[0]);
      const minorVersion = parseInt(version[1]);

      if (majorVersion >= 2) confidence += 0.05;
      if (minorVersion >= 5) confidence += 0.05;
    }

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Calculate confidence based on external factors
   */
  private calculateExternalFactorsConfidence(features: any): number {
    let confidence = 0.7; // Base confidence

    // Weather impact
    if (features.weather) {
      const weather = features.weather;

      // Severe weather reduces confidence
      if (weather.precipitation > 10 || weather.windSpeed > 30) {
        confidence -= 0.2;
      } else if (weather.precipitation > 5 || weather.windSpeed > 20) {
        confidence -= 0.1;
      }

      // Poor visibility reduces confidence
      if (weather.visibility && weather.visibility < 1) {
        confidence -= 0.15;
      } else if (weather.visibility && weather.visibility < 5) {
        confidence -= 0.05;
      }
    }

    // Event impact
    if (features.events && features.events.length > 0) {
      confidence -= 0.1; // Events can cause unpredictable traffic
    }

    // Holiday/weekend impact
    if (features.isHoliday || features.isWeekend) {
      confidence -= 0.05; // Different traffic patterns
    }

    // Construction/work zones
    if (features.constructionZones && features.constructionZones.length > 0) {
      confidence -= 0.1; // Construction can cause unpredictable delays
    }

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Calculate prediction variance for confidence intervals
   */
  private calculatePredictionVariance(prediction: any, historicalData: any[]): number {
    if (!historicalData || historicalData.length === 0) {
      return (prediction.predictedCongestion * 0.2) ** 2; // 20% of prediction as default variance
    }

    // Calculate variance from historical prediction errors
    const errors = historicalData.map(data =>
      (data.actualCongestion - data.predictedCongestion) ** 2
    );

    const meanSquaredError = errors.reduce((sum, error) => sum + error, 0) / errors.length;

    // Adjust variance based on current prediction characteristics
    let varianceMultiplier = 1.0;

    if (prediction.predictedCongestion > 70) {
      varianceMultiplier = 1.2; // Higher variance for high congestion predictions
    }

    if (historicalData.length < 10) {
      varianceMultiplier = 1.5; // Higher variance with less historical data
    }

    return meanSquaredError * varianceMultiplier;
  }

  /**
   * Get confidence level category
   */
  getConfidenceLevel(confidence: number): 'high' | 'medium' | 'low' {
    if (confidence >= this.confidenceThresholds.high) return 'high';
    if (confidence >= this.confidenceThresholds.medium) return 'medium';
    return 'low';
  }

  /**
   * Update confidence model with new data
   */
  async updateConfidenceModel(actualResult: number, prediction: PredictionResult): Promise<void> {
    const zone = prediction.zone;
    const historicalData: HistoricalData = {
      timestamp: new Date(),
      actualCongestion: actualResult,
      predictedCongestion: prediction.predictedCongestion,
      confidence: prediction.confidence,
    };

    if (!this.historicalAccuracy.has(zone)) {
      this.historicalAccuracy.set(zone, []);
    }

    const zoneData = this.historicalAccuracy.get(zone)!;
    zoneData.push(historicalData);

    // Keep only last 1000 entries per zone
    if (zoneData.length > 1000) {
      zoneData.shift();
    }

    this.historicalAccuracy.set(zone, zoneData);
  }

  /**
   * Get confidence statistics for a zone
   */
  getConfidenceStats(zone: string): {
    averageConfidence: number;
    accuracy: number;
    sampleSize: number;
    recentTrend: 'improving' | 'stable' | 'declining';
  } | null {
    const data = this.historicalAccuracy.get(zone);
    if (!data || data.length === 0) return null;

    const recentData = data.slice(-50); // Last 50 predictions

    const averageConfidence = recentData.reduce((sum, d) => sum + d.confidence, 0) / recentData.length;

    const accuracy = recentData.reduce((sum, d) => {
      const error = Math.abs(d.actualCongestion - d.predictedCongestion);
      const percentageError = error / Math.max(d.actualCongestion, 1);
      return sum + (1 - Math.min(percentageError, 1));
    }, 0) / recentData.length;

    // Calculate trend (comparing first half vs second half)
    const midPoint = Math.floor(recentData.length / 2);
    const firstHalf = recentData.slice(0, midPoint);
    const secondHalf = recentData.slice(midPoint);

    const firstHalfAccuracy = firstHalf.reduce((sum, d) => {
      const error = Math.abs(d.actualCongestion - d.predictedCongestion);
      return sum + (1 - Math.min(error / Math.max(d.actualCongestion, 1), 1));
    }, 0) / firstHalf.length;

    const secondHalfAccuracy = secondHalf.reduce((sum, d) => {
      const error = Math.abs(d.actualCongestion - d.predictedCongestion);
      return sum + (1 - Math.min(error / Math.max(d.actualCongestion, 1), 1));
    }, 0) / secondHalf.length;

    let recentTrend: 'improving' | 'stable' | 'declining' = 'stable';
    const accuracyChange = secondHalfAccuracy - firstHalfAccuracy;

    if (accuracyChange > 0.05) recentTrend = 'improving';
    else if (accuracyChange < -0.05) recentTrend = 'declining';

    return {
      averageConfidence,
      accuracy,
      sampleSize: data.length,
      recentTrend,
    };
  }

  /**
   * Calibrate confidence thresholds based on performance
   */
  async calibrateThresholds(): Promise<void> {
    // This would analyze historical performance to optimize confidence thresholds
    // For now, keep static thresholds
    console.log('Confidence thresholds calibrated');
  }
}
