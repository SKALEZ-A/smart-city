// Traffic and transportation calculations
export const calculateCongestionIndex = (
  vehicleCount: number,
  averageSpeed: number,
  maxSpeed: number = 60
): number => {
  // Congestion index based on speed reduction and vehicle density
  const speedRatio = averageSpeed / maxSpeed;
  const densityFactor = Math.min(vehicleCount / 100, 1); // Max at 100 vehicles

  // Weighted calculation
  const congestionIndex = (1 - speedRatio) * 0.7 + densityFactor * 0.3;

  return Math.max(0, Math.min(1, congestionIndex)); // Clamp between 0 and 1
};

export const calculateTravelTime = (
  distance: number, // in meters
  averageSpeed: number // in km/h
): number => {
  // Convert speed to m/s and calculate time in seconds
  const speedMs = (averageSpeed * 1000) / 3600;
  return distance / speedMs;
};

export const calculateQueueLength = (
  vehiclesInQueue: number,
  averageVehicleLength: number = 5 // meters
): number => {
  return vehiclesInQueue * averageVehicleLength;
};

export const calculateThroughput = (
  vehicleCount: number,
  timeWindow: number // in seconds
): number => {
  // Vehicles per hour
  return (vehicleCount / timeWindow) * 3600;
};

export const calculateLevelOfService = (
  averageSpeed: number,
  capacity: number,
  flow: number
): 'A' | 'B' | 'C' | 'D' | 'E' | 'F' => {
  const v_c = flow / capacity; // Volume to capacity ratio
  const speedRatio = averageSpeed / 60; // Assuming 60 km/h as free flow speed

  if (v_c <= 0.4 && speedRatio >= 0.85) return 'A';
  if (v_c <= 0.6 && speedRatio >= 0.70) return 'B';
  if (v_c <= 0.8 && speedRatio >= 0.55) return 'C';
  if (v_c <= 0.9 && speedRatio >= 0.40) return 'D';
  if (v_c <= 1.0 && speedRatio >= 0.25) return 'E';
  return 'F';
};

// Environmental calculations
export const calculateCarbonEmissions = (
  distance: number, // in meters
  vehicleType: 'car' | 'truck' | 'bus' | 'motorcycle' = 'car',
  fuelEfficiency?: number // L/100km or kWh/100km
): number => {
  // Default fuel efficiencies (L/100km for gasoline equivalent)
  const defaultEfficiency = {
    car: 8.5,
    truck: 25,
    bus: 35,
    motorcycle: 5
  };

  const efficiency = fuelEfficiency || defaultEfficiency[vehicleType];
  const distanceKm = distance / 1000;
  const fuelConsumed = (distanceKm * efficiency) / 100;

  // CO2 emissions factor for gasoline (2.31 kg CO2 per liter)
  const emissionsFactor = 2.31;

  return fuelConsumed * emissionsFactor;
};

export const calculateAirQualityIndex = (pollutants: {
  pm25?: number;
  pm10?: number;
  no2?: number;
  co?: number;
  o3?: number;
  so2?: number;
}): number => {
  // Simplified AQI calculation based on US EPA formula
  const breakpoints = {
    pm25: [
      { low: 0, high: 12, aqiLow: 0, aqiHigh: 50 },
      { low: 12.1, high: 35.4, aqiLow: 51, aqiHigh: 100 },
      { low: 35.5, high: 55.4, aqiLow: 101, aqiHigh: 150 },
      { low: 55.5, high: 150.4, aqiLow: 151, aqiHigh: 200 },
      { low: 150.5, high: 250.4, aqiLow: 201, aqiHigh: 300 },
      { low: 250.5, high: 500.4, aqiLow: 301, aqiHigh: 500 }
    ],
    pm10: [
      { low: 0, high: 54, aqiLow: 0, aqiHigh: 50 },
      { low: 55, high: 154, aqiLow: 51, aqiHigh: 100 },
      { low: 155, high: 254, aqiLow: 101, aqiHigh: 150 },
      { low: 255, high: 354, aqiLow: 151, aqiHigh: 200 },
      { low: 355, high: 424, aqiLow: 201, aqiHigh: 300 },
      { low: 425, high: 604, aqiLow: 301, aqiHigh: 500 }
    ]
  };

  const calculateIndividualAQI = (concentration: number, pollutant: keyof typeof breakpoints): number => {
    const ranges = breakpoints[pollutant];
    for (const range of ranges) {
      if (concentration >= range.low && concentration <= range.high) {
        return Math.round(
          ((range.aqiHigh - range.aqiLow) / (range.high - range.low)) *
          (concentration - range.low) + range.aqiLow
        );
      }
    }
    return concentration > ranges[ranges.length - 1].high ? 500 : 0;
  };

  const aqiValues: number[] = [];

  if (pollutants.pm25 !== undefined) {
    aqiValues.push(calculateIndividualAQI(pollutants.pm25, 'pm25'));
  }
  if (pollutants.pm10 !== undefined) {
    aqiValues.push(calculateIndividualAQI(pollutants.pm10, 'pm10'));
  }

  // Simplified for other pollutants - would need full EPA formula
  // For now, return the highest AQI value
  return aqiValues.length > 0 ? Math.max(...aqiValues) : 0;
};

// Statistical calculations
export const calculateMean = (values: number[]): number => {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

export const calculateMedian = (values: number[]): number => {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const calculateStandardDeviation = (values: number[]): number => {
  if (values.length === 0) return 0;

  const mean = calculateMean(values);
  const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
  const variance = squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length;

  return Math.sqrt(variance);
};

export const calculatePercentile = (values: number[], percentile: number): number => {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const index = (percentile / 100) * (sorted.length - 1);

  if (Number.isInteger(index)) {
    return sorted[index];
  }

  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
};

export const calculateMovingAverage = (values: number[], windowSize: number): number[] => {
  const result: number[] = [];

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - windowSize + 1);
    const window = values.slice(start, i + 1);
    result.push(calculateMean(window));
  }

  return result;
};

export const calculateTrend = (values: number[]): 'increasing' | 'decreasing' | 'stable' => {
  if (values.length < 2) return 'stable';

  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));

  const firstMean = calculateMean(firstHalf);
  const secondMean = calculateMean(secondHalf);

  const difference = secondMean - firstMean;
  const threshold = calculateStandardDeviation(values) * 0.1; // 10% of std dev

  if (difference > threshold) return 'increasing';
  if (difference < -threshold) return 'decreasing';
  return 'stable';
};

// Geometric calculations
export const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  // Haversine formula
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const calculateBearing = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const dLng = toRadians(lng2 - lng1);
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);

  const y = Math.sin(dLng) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
            Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);

  const bearing = Math.atan2(y, x);
  return (toDegrees(bearing) + 360) % 360; // Normalize to 0-360
};

export const calculateArea = (coordinates: Array<[number, number]>): number => {
  // Calculate area using the shoelace formula
  if (coordinates.length < 3) return 0;

  let area = 0;
  for (let i = 0; i < coordinates.length; i++) {
    const j = (i + 1) % coordinates.length;
    area += coordinates[i][0] * coordinates[j][1];
    area -= coordinates[j][0] * coordinates[i][1];
  }

  area = Math.abs(area) / 2;

  // Convert to square kilometers (approximate)
  return area * 111 * 111 * Math.cos(toRadians(calculateCentroid(coordinates)[1]));
};

export const calculateCentroid = (coordinates: Array<[number, number]>): [number, number] => {
  let x = 0, y = 0, z = 0;

  coordinates.forEach(([lng, lat]) => {
    const latRad = toRadians(lat);
    const lngRad = toRadians(lng);

    x += Math.cos(latRad) * Math.cos(lngRad);
    y += Math.cos(latRad) * Math.sin(lngRad);
    z += Math.sin(latRad);
  });

  const total = coordinates.length;
  x /= total;
  y /= total;
  z /= total;

  const lng = Math.atan2(y, x);
  const hyp = Math.sqrt(x * x + y * y);
  const lat = Math.atan2(z, hyp);

  return [toDegrees(lng), toDegrees(lat)];
};

const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

const toDegrees = (radians: number): number => {
  return radians * (180 / Math.PI);
};

// Time-based calculations
export const calculateTimeToDestination = (
  distance: number, // meters
  averageSpeed: number, // km/h
  trafficMultiplier: number = 1
): number => {
  const speedMs = (averageSpeed * 1000) / 3600; // Convert to m/s
  const adjustedSpeed = speedMs / trafficMultiplier;
  return distance / adjustedSpeed; // seconds
};

export const calculateOptimalSpeed = (
  distance: number,
  timeAvailable: number, // seconds
  speedLimit: number = 60 // km/h
): number => {
  const requiredSpeedMs = distance / timeAvailable;
  const requiredSpeedKmh = (requiredSpeedMs * 3600) / 1000;

  return Math.min(requiredSpeedKmh, speedLimit);
};

// Prediction calculations
export const calculatePredictionAccuracy = (
  predicted: number[],
  actual: number[]
): number => {
  if (predicted.length !== actual.length || predicted.length === 0) {
    return 0;
  }

  let totalError = 0;
  let maxValue = 0;

  for (let i = 0; i < predicted.length; i++) {
    totalError += Math.abs(predicted[i] - actual[i]);
    maxValue = Math.max(maxValue, Math.abs(actual[i]));
  }

  const meanAbsoluteError = totalError / predicted.length;

  // Return accuracy as percentage (lower error = higher accuracy)
  return maxValue > 0 ? Math.max(0, (1 - meanAbsoluteError / maxValue) * 100) : 100;
};

export const calculateConfidenceInterval = (
  predictions: number[],
  confidence: number = 0.95
): { lower: number; upper: number } => {
  if (predictions.length === 0) {
    return { lower: 0, upper: 0 };
  }

  const mean = calculateMean(predictions);
  const stdDev = calculateStandardDeviation(predictions);

  // Z-score for confidence level
  const zScore = confidence === 0.95 ? 1.96 : confidence === 0.99 ? 2.576 : 1.96;
  const margin = zScore * (stdDev / Math.sqrt(predictions.length));

  return {
    lower: mean - margin,
    upper: mean + margin
  };
};

// Economic calculations
export const calculateEconomicImpact = (
  congestionHours: number,
  averageWage: number = 25, // USD per hour
  vehicleOperatingCost: number = 0.5 // USD per km
): {
  productivityLoss: number;
  fuelCost: number;
  totalCost: number;
} => {
  // Simplified economic impact calculation
  const productivityLoss = congestionHours * averageWage;
  const fuelCost = congestionHours * 40 * vehicleOperatingCost; // Assuming 40km/h average speed

  return {
    productivityLoss,
    fuelCost,
    totalCost: productivityLoss + fuelCost
  };
};

export const calculateFuelConsumption = (
  distance: number, // meters
  fuelEfficiency: number, // L/100km
  trafficMultiplier: number = 1
): number => {
  const distanceKm = distance / 1000;
  const adjustedEfficiency = fuelEfficiency * trafficMultiplier; // More traffic = less efficiency

  return (distanceKm * adjustedEfficiency) / 100;
};

// Safety calculations
export const calculateSafetyScore = (
  accidentRate: number,
  trafficVolume: number,
  speedVariance: number
): number => {
  // Simplified safety score calculation
  // Lower accident rate and speed variance = higher safety score

  const normalizedAccidentRate = Math.min(accidentRate / 10, 1); // Normalize to 0-1
  const normalizedSpeedVariance = Math.min(speedVariance / 20, 1); // Normalize to 0-1
  const trafficFactor = Math.min(trafficVolume / 10000, 1); // Normalize traffic volume

  // Weighted safety score (0-100)
  const safetyScore = (1 - normalizedAccidentRate) * 40 +
                     (1 - normalizedSpeedVariance) * 30 +
                     (1 - trafficFactor) * 30;

  return Math.max(0, Math.min(100, safetyScore));
};

export const calculateRiskFactor = (
  weatherCondition: string,
  timeOfDay: string,
  trafficDensity: number
): number => {
  let riskFactor = 1;

  // Weather risk factors
  const weatherRisks = {
    'clear': 1,
    'rain': 1.3,
    'snow': 2.0,
    'fog': 1.8,
    'storm': 2.5
  };
  riskFactor *= weatherRisks[weatherCondition as keyof typeof weatherRisks] || 1;

  // Time of day risk factors
  const timeRisks = {
    'morning_peak': 1.4,
    'evening_peak': 1.5,
    'night': 1.8,
    'day': 1.0
  };
  riskFactor *= timeRisks[timeOfDay as keyof typeof timeRisks] || 1;

  // Traffic density risk factor
  riskFactor *= Math.max(1, trafficDensity / 50);

  return riskFactor;
};

// Performance calculations
export const calculateSystemEfficiency = (
  responseTime: number, // milliseconds
  throughput: number, // requests per second
  errorRate: number // percentage
): number => {
  // Simplified system efficiency score
  const responseTimeScore = Math.max(0, 100 - (responseTime / 10)); // Penalize slow responses
  const throughputScore = Math.min(100, throughput * 10); // Reward high throughput
  const errorScore = Math.max(0, 100 - errorRate * 5); // Penalize high error rates

  return (responseTimeScore * 0.4 + throughputScore * 0.4 + errorScore * 0.2);
};

export const calculateDataQualityScore = (
  completeness: number, // percentage
  accuracy: number, // percentage
  timeliness: number, // percentage
  consistency: number // percentage
): number => {
  // Weighted data quality score
  return (completeness * 0.3 + accuracy * 0.3 + timeliness * 0.2 + consistency * 0.2);
};
