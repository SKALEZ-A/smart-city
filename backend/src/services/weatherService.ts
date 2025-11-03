import axios from 'axios';
import { TrafficData } from '../models/TrafficData';
import logger from '../utils/logger';
import { cacheGet, cacheSet } from './cacheService';

export interface WeatherData {
  temperature: number; // Celsius
  humidity: number; // Percentage
  windSpeed: number; // km/h
  windDirection: number; // degrees
  visibility: number; // meters
  precipitation: number; // mm/h
  pressure: number; // hPa
  uvIndex: number;
  condition: 'clear' | 'partly_cloudy' | 'cloudy' | 'rain' | 'snow' | 'fog' | 'storm' | 'wind';
  description: string;
  icon: string;
  forecast: Array<{
    timestamp: Date;
    temperature: number;
    condition: string;
    precipitation: number;
    windSpeed: number;
  }>;
  alerts: Array<{
    type: string;
    severity: 'minor' | 'moderate' | 'severe' | 'extreme';
    title: string;
    description: string;
    startTime: Date;
    endTime: Date;
  }>;
  metadata: {
    source: string;
    lastUpdated: Date;
    accuracy: number; // 0-100
    location: {
      latitude: number;
      longitude: number;
      address: string;
    };
  };
}

export interface WeatherImpact {
  trafficMultiplier: number; // How much weather affects traffic (0.5 = 50% more traffic)
  safetyRisk: 'low' | 'medium' | 'high' | 'extreme';
  visibilityImpact: 'none' | 'minor' | 'moderate' | 'severe';
  recommendations: string[];
  expectedDelay: number; // minutes
}

class WeatherService {
  private apiKey: string;
  private baseURL: string;
  private cacheTTL = 1800; // 30 minutes

  constructor() {
    this.apiKey = process.env.WEATHER_API_KEY || '';
    this.baseURL = process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5';
  }

  async getCurrentWeather(latitude: number, longitude: number): Promise<WeatherData | null> {
    try {
      const cacheKey = `weather:current:${latitude.toFixed(4)}:${longitude.toFixed(4)}`;

      // Check cache first
      const cachedData = await cacheGet(cacheKey);
      if (cachedData) {
        return cachedData;
      }

      const response = await axios.get(`${this.baseURL}/weather`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          units: 'metric'
        },
        timeout: 10000
      });

      const weatherData = this.parseWeatherResponse(response.data, latitude, longitude);

      // Cache the result
      await cacheSet(cacheKey, weatherData, this.cacheTTL);

      return weatherData;

    } catch (error) {
      logger.error('Weather API error:', error);
      return null;
    }
  }

  async getWeatherForecast(latitude: number, longitude: number, hours: number = 24): Promise<WeatherData | null> {
    try {
      const cacheKey = `weather:forecast:${latitude.toFixed(4)}:${longitude.toFixed(4)}:${hours}`;

      const cachedData = await cacheGet(cacheKey);
      if (cachedData) {
        return cachedData;
      }

      const response = await axios.get(`${this.baseURL}/forecast`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          units: 'metric',
          cnt: Math.ceil(hours / 3) // API provides 3-hour intervals
        },
        timeout: 10000
      });

      const weatherData = this.parseForecastResponse(response.data, latitude, longitude);

      await cacheSet(cacheKey, weatherData, this.cacheTTL);

      return weatherData;

    } catch (error) {
      logger.error('Weather forecast API error:', error);
      return null;
    }
  }

  async getWeatherAlerts(latitude: number, longitude: number): Promise<any[]> {
    try {
      // Using OpenWeatherMap's One Call API for alerts
      const response = await axios.get('https://api.openweathermap.org/data/3.0/onecall', {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          exclude: 'current,minutely,hourly,daily'
        },
        timeout: 10000
      });

      return this.parseAlertsResponse(response.data);

    } catch (error) {
      logger.error('Weather alerts API error:', error);
      return [];
    }
  }

  async getWeatherImpact(weatherData: WeatherData): Promise<WeatherImpact> {
    const impact: WeatherImpact = {
      trafficMultiplier: 1.0,
      safetyRisk: 'low',
      visibilityImpact: 'none',
      recommendations: [],
      expectedDelay: 0
    };

    // Temperature impact
    if (weatherData.temperature < -10) {
      impact.trafficMultiplier *= 1.3; // 30% more traffic due to snow/ice
      impact.safetyRisk = 'high';
      impact.recommendations.push('Extreme cold conditions - use winter tires');
      impact.expectedDelay = 10;
    } else if (weatherData.temperature > 35) {
      impact.trafficMultiplier *= 1.2; // 20% more traffic due to heat stress
      impact.safetyRisk = 'medium';
      impact.recommendations.push('High temperature - check vehicle cooling');
      impact.expectedDelay = 5;
    }

    // Precipitation impact
    if (weatherData.precipitation > 10) {
      impact.trafficMultiplier *= 1.5; // 50% more traffic due to heavy rain
      impact.safetyRisk = 'high';
      impact.visibilityImpact = 'severe';
      impact.recommendations.push('Heavy rain - reduce speed and increase following distance');
      impact.expectedDelay = 15;
    } else if (weatherData.precipitation > 2) {
      impact.trafficMultiplier *= 1.2;
      impact.safetyRisk = 'medium';
      impact.visibilityImpact = 'moderate';
      impact.recommendations.push('Light to moderate rain - use headlights');
      impact.expectedDelay = 8;
    }

    // Wind impact
    if (weatherData.windSpeed > 50) {
      impact.trafficMultiplier *= 1.3;
      impact.safetyRisk = 'high';
      impact.recommendations.push('Strong winds - secure loads and reduce speed');
      impact.expectedDelay = 12;
    } else if (weatherData.windSpeed > 30) {
      impact.trafficMultiplier *= 1.1;
      impact.safetyRisk = 'medium';
      impact.recommendations.push('Moderate winds - be cautious');
      impact.expectedDelay = 5;
    }

    // Visibility impact
    if (weatherData.visibility < 100) {
      impact.trafficMultiplier *= 1.4;
      impact.safetyRisk = 'extreme';
      impact.visibilityImpact = 'severe';
      impact.recommendations.push('Poor visibility - use fog lights and reduce speed significantly');
      impact.expectedDelay = 20;
    } else if (weatherData.visibility < 500) {
      impact.trafficMultiplier *= 1.2;
      impact.safetyRisk = 'high';
      impact.visibilityImpact = 'moderate';
      impact.recommendations.push('Reduced visibility - use headlights');
      impact.expectedDelay = 10;
    }

    // Weather condition specific impacts
    switch (weatherData.condition) {
      case 'snow':
        impact.trafficMultiplier *= 2.0;
        impact.safetyRisk = 'extreme';
        impact.recommendations.push('Snow conditions - use snow chains if required');
        impact.expectedDelay = 25;
        break;
      case 'fog':
        impact.trafficMultiplier *= 1.6;
        impact.safetyRisk = 'high';
        impact.visibilityImpact = 'severe';
        impact.recommendations.push('Fog conditions - follow distance guidelines');
        impact.expectedDelay = 18;
        break;
      case 'storm':
        impact.trafficMultiplier *= 1.8;
        impact.safetyRisk = 'extreme';
        impact.recommendations.push('Storm conditions - avoid travel if possible');
        impact.expectedDelay = 30;
        break;
    }

    // UV Index impact (for pedestrian traffic)
    if (weatherData.uvIndex > 8) {
      impact.recommendations.push('High UV index - pedestrians should use sun protection');
    }

    return impact;
  }

  async updateTrafficDataWithWeather(intersectionId: string): Promise<void> {
    try {
      // Get intersection location (this would come from Intersection model)
      // For now, using mock coordinates
      const latitude = 40.7128;
      const longitude = -74.0060;

      const weatherData = await this.getCurrentWeather(latitude, longitude);
      if (!weatherData) return;

      // Update traffic data with weather information
      await TrafficData.updateMany(
        {
          intersectionId,
          timestamp: {
            $gte: new Date(Date.now() - 3600000) // Last hour
          }
        },
        {
          $set: {
            weatherCondition: weatherData.condition,
            temperature: weatherData.temperature,
            humidity: weatherData.humidity,
            windSpeed: weatherData.windSpeed,
            visibility: weatherData.visibility,
            precipitation: weatherData.precipitation
          }
        }
      );

      logger.info(`Updated traffic data with weather for intersection ${intersectionId}`);

    } catch (error) {
      logger.error('Error updating traffic data with weather:', error);
    }
  }

  async getWeatherHistory(latitude: number, longitude: number, days: number = 7): Promise<WeatherData[]> {
    try {
      const cacheKey = `weather:history:${latitude.toFixed(4)}:${longitude.toFixed(4)}:${days}`;

      const cachedData = await cacheGet(cacheKey);
      if (cachedData) {
        return cachedData;
      }

      // Using historical weather API
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

      const response = await axios.get('https://api.openweathermap.org/data/2.5/onecall/timemachine', {
        params: {
          lat: latitude,
          lon: longitude,
          dt: Math.floor(startDate.getTime() / 1000),
          appid: this.apiKey,
          units: 'metric'
        },
        timeout: 10000
      });

      const history = this.parseHistoryResponse(response.data, latitude, longitude);

      await cacheSet(cacheKey, history, this.cacheTTL);

      return history;

    } catch (error) {
      logger.error('Weather history API error:', error);
      return [];
    }
  }

  async getWeatherCorrelations(intersectionId: string, days: number = 30): Promise<any> {
    try {
      // Analyze correlation between weather and traffic patterns
      const trafficData = await TrafficData.find({
        intersectionId,
        timestamp: {
          $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        }
      }).select('timestamp vehicleCount averageSpeed congestionLevel weatherCondition temperature precipitation');

      const correlations = {
        temperatureVsTraffic: this.calculateCorrelation(
          trafficData.map(d => d.temperature || 20),
          trafficData.map(d => d.vehicleCount)
        ),
        precipitationVsSpeed: this.calculateCorrelation(
          trafficData.map(d => d.precipitation || 0),
          trafficData.map(d => d.averageSpeed)
        ),
        weatherVsCongestion: this.groupByWeatherCondition(trafficData),
        insights: [] as string[]
      };

      // Generate insights
      if (correlations.temperatureVsTraffic > 0.3) {
        correlations.insights.push('Higher temperatures correlate with increased traffic volume');
      }

      if (correlations.precipitationVsSpeed < -0.3) {
        correlations.insights.push('Precipitation negatively impacts traffic speed');
      }

      return correlations;

    } catch (error) {
      logger.error('Weather correlation analysis error:', error);
      return {};
    }
  }

  private parseWeatherResponse(data: any, latitude: number, longitude: number): WeatherData {
    return {
      temperature: data.main.temp,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed * 3.6, // Convert m/s to km/h
      windDirection: data.wind.deg || 0,
      visibility: data.visibility || 10000,
      precipitation: data.rain?.['1h'] || data.snow?.['1h'] || 0,
      pressure: data.main.pressure,
      uvIndex: 0, // Would need separate API call
      condition: this.mapWeatherCondition(data.weather[0].main),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      forecast: [], // Would be populated from forecast API
      alerts: [], // Would be populated from alerts API
      metadata: {
        source: 'OpenWeatherMap',
        lastUpdated: new Date(data.dt * 1000),
        accuracy: 85,
        location: {
          latitude,
          longitude,
          address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
        }
      }
    };
  }

  private parseForecastResponse(data: any, latitude: number, longitude: number): WeatherData {
    const current = this.parseWeatherResponse({
      ...data.list[0],
      weather: data.list[0].weather,
      main: data.list[0].main,
      wind: data.list[0].wind,
      visibility: data.list[0].visibility,
      rain: data.list[0].rain,
      snow: data.list[0].snow
    }, latitude, longitude);

    current.forecast = data.list.slice(1, 9).map((item: any) => ({
      timestamp: new Date(item.dt * 1000),
      temperature: item.main.temp,
      condition: this.mapWeatherCondition(item.weather[0].main),
      precipitation: item.rain?.['3h'] || item.snow?.['3h'] || 0,
      windSpeed: item.wind.speed * 3.6
    }));

    return current;
  }

  private parseAlertsResponse(data: any): any[] {
    return data.alerts?.map((alert: any) => ({
      type: alert.tags?.[0] || 'weather',
      severity: this.mapAlertSeverity(alert.severity),
      title: alert.title,
      description: alert.description,
      startTime: new Date(alert.start * 1000),
      endTime: new Date(alert.end * 1000)
    })) || [];
  }

  private parseHistoryResponse(data: any, latitude: number, longitude: number): WeatherData[] {
    return data.hourly?.map((hour: any) => this.parseWeatherResponse({
      main: hour,
      weather: hour.weather,
      wind: hour.wind,
      visibility: 10000,
      dt: hour.dt
    }, latitude, longitude)) || [];
  }

  private mapWeatherCondition(condition: string): WeatherData['condition'] {
    const mapping: Record<string, WeatherData['condition']> = {
      'Clear': 'clear',
      'Clouds': 'cloudy',
      'Rain': 'rain',
      'Drizzle': 'rain',
      'Snow': 'snow',
      'Mist': 'fog',
      'Fog': 'fog',
      'Haze': 'fog',
      'Thunderstorm': 'storm',
      'Wind': 'wind'
    };

    return mapping[condition] || 'clear';
  }

  private mapAlertSeverity(severity: string): string {
    const mapping: Record<string, string> = {
      'Advisory': 'minor',
      'Watch': 'moderate',
      'Warning': 'severe'
    };

    return mapping[severity] || 'moderate';
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length);
    if (n < 2) return 0;

    const sumX = x.slice(0, n).reduce((a, b) => a + b, 0);
    const sumY = y.slice(0, n).reduce((a, b) => a + b, 0);
    const sumXY = x.slice(0, n).reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.slice(0, n).reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.slice(0, n).reduce((sum, yi) => sum + yi * yi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  private groupByWeatherCondition(data: any[]): Record<string, any> {
    const groups: Record<string, any[]> = {};

    data.forEach(item => {
      const condition = item.weatherCondition || 'clear';
      if (!groups[condition]) groups[condition] = [];
      groups[condition].push({
        vehicleCount: item.vehicleCount,
        averageSpeed: item.averageSpeed,
        congestionLevel: item.congestionLevel
      });
    });

    // Calculate averages for each condition
    const result: Record<string, any> = {};
    Object.entries(groups).forEach(([condition, items]) => {
      result[condition] = {
        count: items.length,
        avgVehicleCount: items.reduce((sum, item) => sum + item.vehicleCount, 0) / items.length,
        avgSpeed: items.reduce((sum, item) => sum + item.averageSpeed, 0) / items.length,
        congestionLevels: items.reduce((acc: Record<string, number>, item) => {
          acc[item.congestionLevel] = (acc[item.congestionLevel] || 0) + 1;
          return acc;
        }, {})
      };
    });

    return result;
  }

  // Health check
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency: number }> {
    const startTime = Date.now();

    try {
      const response = await axios.get(`${this.baseURL}/weather`, {
        params: {
          lat: 40.7128,
          lon: -74.0060,
          appid: this.apiKey,
          units: 'metric'
        },
        timeout: 5000
      });

      const latency = Date.now() - startTime;

      return {
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        latency
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latency: -1
      };
    }
  }
}

// Create singleton instance
const weatherService = new WeatherService();

export default weatherService;
export { weatherService as WeatherService };
