// Weather-related type definitions
export type WeatherCondition = 'clear' | 'partly_cloudy' | 'cloudy' | 'overcast' | 'fog' | 'mist' | 'drizzle' | 'rain' | 'heavy_rain' | 'snow' | 'heavy_snow' | 'sleet' | 'hail' | 'thunderstorm' | 'tornado' | 'hurricane' | 'windy' | 'dust_storm' | 'sand_storm';

export type PrecipitationType = 'none' | 'rain' | 'snow' | 'sleet' | 'hail' | 'freezing_rain';

export type WindDirection = 'N' | 'NNE' | 'NE' | 'ENE' | 'E' | 'ESE' | 'SE' | 'SSE' | 'S' | 'SSW' | 'SW' | 'WSW' | 'W' | 'WNW' | 'NW' | 'NNW';

export type VisibilityCategory = 'excellent' | 'good' | 'moderate' | 'poor' | 'very_poor' | 'zero';

export type RoadCondition = 'dry' | 'wet' | 'icy' | 'snowy' | 'slushy' | 'flooded' | 'potholed' | 'construction';

export interface WeatherData {
  id: string;
  location: {
    latitude: number;
    longitude: number;
    city: string;
    region: string;
    country: string;
  };
  timestamp: Date;
  temperature: {
    current: number; // Celsius
    feelsLike: number; // Celsius
    min: number; // Celsius
    max: number; // Celsius
    dewPoint: number; // Celsius
  };
  humidity: {
    current: number; // percentage
    relative: number; // percentage
  };
  pressure: {
    current: number; // hPa
    seaLevel: number; // hPa
    groundLevel: number; // hPa
    trend: 'rising' | 'falling' | 'steady';
  };
  wind: {
    speed: number; // km/h
    gust: number; // km/h
    direction: WindDirection;
    directionDegrees: number; // 0-360
  };
  precipitation: {
    type: PrecipitationType;
    intensity: number; // mm/hour
    accumulation: number; // mm (24h total)
    probability: number; // percentage
  };
  visibility: {
    distance: number; // meters
    category: VisibilityCategory;
  };
  uvIndex: {
    value: number; // 0-11
    category: 'low' | 'moderate' | 'high' | 'very_high' | 'extreme';
  };
  airQuality: {
    aqi: number; // Air Quality Index
    category: 'good' | 'moderate' | 'unhealthy_sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
    pollutants: {
      pm25: number; // μg/m³
      pm10: number; // μg/m³
      o3: number; // μg/m³
      no2: number; // μg/m³
      so2: number; // μg/m³
      co: number; // μg/m³
    };
  };
  condition: WeatherCondition;
  description: string;
  icon: string; // weather icon code
  isDaytime: boolean;
  cloudCover: number; // percentage
  sunrise: Date;
  sunset: Date;
  moonPhase: string;
  alerts: WeatherAlert[];
}

export interface WeatherAlert {
  id: string;
  type: 'warning' | 'watch' | 'advisory' | 'statement';
  severity: 'minor' | 'moderate' | 'severe' | 'extreme';
  urgency: 'immediate' | 'expected' | 'future';
  certainty: 'possible' | 'likely' | 'observed';
  title: string;
  description: string;
  areas: string[];
  startTime: Date;
  endTime: Date;
  issuedBy: string;
  instructions: string[];
  impacts: {
    traffic: number; // impact level 0-1
    visibility: number;
    roadConditions: RoadCondition;
    travelAdvisory: boolean;
  };
}

export interface WeatherForecast {
  id: string;
  location: {
    latitude: number;
    longitude: number;
    city: string;
  };
  forecastType: 'hourly' | 'daily' | 'weekly';
  generatedAt: Date;
  periods: WeatherPeriod[];
}

export interface WeatherPeriod {
  startTime: Date;
  endTime: Date;
  temperature: {
    min: number;
    max: number;
    avg: number;
  };
  precipitation: {
    probability: number;
    amount: number;
    type: PrecipitationType;
  };
  wind: {
    speed: number;
    gust: number;
    direction: WindDirection;
  };
  condition: WeatherCondition;
  humidity: number;
  visibility: number;
  alerts: WeatherAlert[];
}

export interface RoadWeatherData {
  id: string;
  roadSegmentId: string;
  timestamp: Date;
  surfaceTemperature: number; // Celsius
  airTemperature: number; // Celsius
  condition: RoadCondition;
  friction: number; // coefficient 0-1
  waterDepth: number; // mm
  iceThickness: number; // mm
  snowDepth: number; // cm
  visibility: number; // meters
  windSpeed: number; // km/h
  precipitation: {
    type: PrecipitationType;
    intensity: number; // mm/hour
    accumulation: number; // mm
  };
  sensors: RoadSensor[];
}

export interface RoadSensor {
  id: string;
  type: 'temperature' | 'moisture' | 'friction' | 'camera' | 'weather_station';
  location: {
    latitude: number;
    longitude: number;
    lane: number;
    position: 'center' | 'edge' | 'overhead';
  };
  readings: {
    timestamp: Date;
    value: number;
    unit: string;
    status: 'operational' | 'maintenance' | 'faulty';
  }[];
  calibration: {
    lastCalibrated: Date;
    nextCalibration: Date;
    accuracy: number;
  };
}

export interface WeatherImpact {
  weatherCondition: WeatherCondition;
  trafficImpact: {
    speedReduction: number; // percentage
    capacityReduction: number; // percentage
    accidentRiskIncrease: number; // multiplier
    travelTimeIncrease: number; // percentage
  };
  visibilityImpact: VisibilityCategory;
  roadCondition: RoadCondition;
  recommendedActions: string[];
  safetyMeasures: string[];
}

export interface WeatherPattern {
  id: string;
  patternType: 'seasonal' | 'cyclical' | 'extreme' | 'unusual';
  location: string;
  startDate: Date;
  endDate: Date;
  conditions: WeatherCondition[];
  impact: WeatherImpact;
  frequency: number; // occurrences per year
  duration: number; // average hours
  severity: number; // 0-1 scale
  historicalData: WeatherData[];
}

export interface ClimateData {
  location: string;
  year: number;
  monthlyAverages: {
    temperature: {
      min: number;
      max: number;
      avg: number;
    };
    precipitation: number; // mm
    humidity: number; // percentage
    windSpeed: number; // km/h
    sunshineHours: number;
  }[];
  extremeWeather: {
    hottestDay: Date;
    coldestDay: Date;
    wettestDay: Date;
    driestMonth: string;
    stormDays: number;
    frostDays: number;
  };
  trends: {
    temperatureChange: number; // degrees per decade
    precipitationChange: number; // percentage per decade
    extremeWeatherIncrease: number; // percentage
  };
}
