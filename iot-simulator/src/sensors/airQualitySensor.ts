import { EventEmitter } from 'events';
import { Logger } from '../utils/logger';
import { SensorReading } from './trafficSensor';

export interface AirQualityData {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  no2: number; // ppb
  co: number; // ppm
  o3: number; // ppb
  so2: number; // ppb
  co2: number; // ppm
  temperature: number; // °C
  humidity: number; // %
  aqi: number; // Air Quality Index
  category: 'good' | 'moderate' | 'unhealthy_sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
  pollutants: {
    primary: string;
    secondary: string[];
  };
  healthRecommendations: string[];
}

export class AirQualitySensor extends EventEmitter {
  private readonly logger = new Logger('AirQualitySensor');
  private isActive = false;
  private intervalId?: NodeJS.Timeout;
  private sensorId: string;
  private location: { lat: number; lng: number };
  private basePollutionLevel: number; // 0-100, affects baseline readings

  constructor(
    sensorId: string,
    location: { lat: number; lng: number },
    basePollutionLevel: number = 30
  ) {
    super();
    this.sensorId = sensorId;
    this.location = location;
    this.basePollutionLevel = basePollutionLevel;
  }

  async start(intervalMs: number = 60000): Promise<void> { // 1 minute default
    if (this.isActive) {
      this.logger.warn(`Air quality sensor ${this.sensorId} is already active`);
      return;
    }

    this.isActive = true;
    this.logger.info(`Starting air quality sensor ${this.sensorId}`);

    (this as any).startTime = Date.now();

    this.intervalId = setInterval(async () => {
      try {
        const reading = await this.takeReading();
        this.emit('reading', reading);

        // Emit alerts based on air quality
        if (reading.data.aqi > 150) {
          this.emit('poor-air-quality', reading);
        }

        if (reading.data.aqi > 300) {
          this.emit('health-alert', reading);
        }

        // Check for sudden pollution spikes
        if (this.detectPollutionSpike(reading.data)) {
          this.emit('pollution-spike', reading);
        }

      } catch (error) {
        this.logger.error(`Error taking reading from air quality sensor ${this.sensorId}`, error);
        this.emit('error', error);
      }
    }, intervalMs);
  }

  async stop(): Promise<void> {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }

    this.logger.info(`Stopped air quality sensor ${this.sensorId}`);
  }

  async takeReading(): Promise<SensorReading> {
    const timestamp = new Date();
    const airQualityData = this.generateAirQualityData(timestamp);

    const reading: SensorReading = {
      sensorId: this.sensorId,
      sensorType: 'air_quality',
      timestamp,
      data: airQualityData,
      quality: this.calculateDataQuality(),
      metadata: {
        location: this.location,
        firmwareVersion: '2.1.0',
        batteryLevel: Math.random() * 15 + 85, // 85-100%
        calibrationDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        sensorHealth: Math.random() > 0.05 ? 'good' : 'needs_calibration'
      }
    };

    return reading;
  }

  private generateAirQualityData(timestamp: Date): AirQualityData {
    const hour = timestamp.getHours();
    const season = this.getSeason(timestamp);

    // Base pollution levels vary by time of day and season
    const timeMultiplier = this.getTimeMultiplier(hour);
    const seasonalMultiplier = this.getSeasonalMultiplier(season);

    // Generate pollutant concentrations
    const pm25 = this.generatePM25(timeMultiplier, seasonalMultiplier);
    const pm10 = this.generatePM10(pm25);
    const no2 = this.generateNO2(timeMultiplier);
    const co = this.generateCO(timeMultiplier);
    const o3 = this.generateO3(hour);
    const so2 = this.generateSO2(timeMultiplier);
    const co2 = this.generateCO2();

    // Environmental conditions
    const temperature = this.generateTemperature(hour, season);
    const humidity = this.generateHumidity(hour, season);

    // Calculate AQI
    const aqi = this.calculateAQI({ pm25, pm10, no2, co, o3, so2 });
    const category = this.getAQICategory(aqi);
    const pollutants = this.identifyPrimaryPollutants({ pm25, pm10, no2, co, o3, so2 });
    const healthRecommendations = this.generateHealthRecommendations(aqi, category);

    return {
      pm25,
      pm10,
      no2,
      co,
      o3,
      so2,
      co2,
      temperature,
      humidity,
      aqi,
      category,
      pollutants,
      healthRecommendations
    };
  }

  private getTimeMultiplier(hour: number): number {
    // Pollution peaks during rush hours and industrial activity
    if (hour >= 6 && hour <= 9) return 1.3; // Morning rush
    if (hour >= 17 && hour <= 20) return 1.4; // Evening rush
    if (hour >= 9 && hour <= 17) return 1.1; // Business hours
    return 0.8; // Night time
  }

  private getSeasonalMultiplier(season: string): number {
    switch (season) {
      case 'winter': return 1.4; // Higher pollution in winter due to heating
      case 'summer': return 1.2; // Ozone and particulate matter
      case 'spring': return 0.9; // Generally better air quality
      case 'fall': return 1.0; // Moderate
      default: return 1.0;
    }
  }

  private getSeason(date: Date): string {
    const month = date.getMonth();
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'fall';
    return 'winter';
  }

  private generatePM25(timeMultiplier: number, seasonalMultiplier: number): number {
    const baseLevel = this.basePollutionLevel * 2; // PM2.5 is typically 2x base pollution
    const variation = (Math.random() - 0.5) * 20; // ±10 variation
    const level = baseLevel * timeMultiplier * seasonalMultiplier + variation;

    return Math.max(0, Math.round(level * 100) / 100); // Round to 2 decimal places
  }

  private generatePM10(pm25: number): number {
    // PM10 is typically 1.5-2x PM2.5
    const ratio = 1.5 + Math.random() * 0.5;
    return Math.max(pm25, Math.round(pm25 * ratio * 100) / 100);
  }

  private generateNO2(timeMultiplier: number): number {
    // NO2 from vehicle emissions, peaks during traffic
    const baseLevel = 15 + this.basePollutionLevel * 0.3;
    const variation = (Math.random() - 0.5) * 10;
    const level = baseLevel * timeMultiplier + variation;

    return Math.max(0, Math.round(level * 100) / 100);
  }

  private generateCO(timeMultiplier: number): number {
    // CO from incomplete combustion
    const baseLevel = 0.3 + this.basePollutionLevel * 0.01;
    const variation = (Math.random() - 0.5) * 0.2;
    const level = baseLevel * timeMultiplier + variation;

    return Math.max(0, Math.round(level * 1000) / 1000);
  }

  private generateO3(hour: number): number {
    // Ozone peaks in afternoon due to sunlight
    const baseLevel = 20;
    const sunlightFactor = hour >= 12 && hour <= 16 ? 1.5 : 0.7;
    const variation = (Math.random() - 0.5) * 15;
    const level = baseLevel * sunlightFactor + variation;

    return Math.max(0, Math.round(level * 100) / 100);
  }

  private generateSO2(timeMultiplier: number): number {
    // SO2 from industrial sources and diesel
    const baseLevel = 5 + this.basePollutionLevel * 0.1;
    const variation = (Math.random() - 0.5) * 8;
    const level = baseLevel * timeMultiplier + variation;

    return Math.max(0, Math.round(level * 100) / 100);
  }

  private generateCO2(): number {
    // CO2 levels in urban areas
    const baseLevel = 400 + this.basePollutionLevel * 2;
    const variation = (Math.random() - 0.5) * 50;
    const level = baseLevel + variation;

    return Math.max(350, Math.round(level));
  }

  private generateTemperature(hour: number, season: string): number {
    const baseTemp = this.getSeasonalBaseTemp(season);
    const diurnalVariation = Math.sin((hour - 6) * Math.PI / 12) * 8; // Daily temperature swing
    const variation = (Math.random() - 0.5) * 4;

    return Math.round((baseTemp + diurnalVariation + variation) * 10) / 10;
  }

  private getSeasonalBaseTemp(season: string): number {
    switch (season) {
      case 'winter': return 5;
      case 'spring': return 15;
      case 'summer': return 25;
      case 'fall': return 15;
      default: return 20;
    }
  }

  private generateHumidity(hour: number, season: string): number {
    const baseHumidity = season === 'summer' ? 70 : 60;
    const diurnalVariation = Math.sin((hour - 6) * Math.PI / 12) * 15; // Humidity variation
    const variation = (Math.random() - 0.5) * 10;

    return Math.max(20, Math.min(100, Math.round(baseHumidity + diurnalVariation + variation)));
  }

  private calculateAQI(pollutants: { pm25: number; pm10: number; no2: number; co: number; o3: number; so2: number }): number {
    // Simplified AQI calculation based on EPA formula
    const pm25_AQI = this.pollutantToAQI(pollutants.pm25, 'pm25');
    const pm10_AQI = this.pollutantToAQI(pollutants.pm10, 'pm10');
    const no2_AQI = this.pollutantToAQI(pollutants.no2, 'no2');
    const co_AQI = this.pollutantToAQI(pollutants.co, 'co');
    const o3_AQI = this.pollutantToAQI(pollutants.o3, 'o3');
    const so2_AQI = this.pollutantToAQI(pollutants.so2, 'so2');

    // Return the highest AQI value
    return Math.max(pm25_AQI, pm10_AQI, no2_AQI, co_AQI, o3_AQI, so2_AQI);
  }

  private pollutantToAQI(concentration: number, pollutant: string): number {
    // Simplified AQI breakpoints (EPA standard)
    const breakpoints: Record<string, Array<{ low: number; high: number; aqiLow: number; aqiHigh: number }>> = {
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
      ],
      no2: [
        { low: 0, high: 53, aqiLow: 0, aqiHigh: 50 },
        { low: 54, high: 100, aqiLow: 51, aqiHigh: 100 },
        { low: 101, high: 360, aqiLow: 101, aqiHigh: 150 },
        { low: 361, high: 649, aqiLow: 151, aqiHigh: 200 },
        { low: 650, high: 1249, aqiLow: 201, aqiHigh: 300 },
        { low: 1250, high: 2049, aqiLow: 301, aqiHigh: 500 }
      ],
      co: [
        { low: 0, high: 4.4, aqiLow: 0, aqiHigh: 50 },
        { low: 4.5, high: 9.4, aqiLow: 51, aqiHigh: 100 },
        { low: 9.5, high: 12.4, aqiLow: 101, aqiHigh: 150 },
        { low: 12.5, high: 15.4, aqiLow: 151, aqiHigh: 200 },
        { low: 15.5, high: 30.4, aqiLow: 201, aqiHigh: 300 },
        { low: 30.5, high: 50.4, aqiLow: 301, aqiHigh: 500 }
      ],
      o3: [
        { low: 0, high: 54, aqiLow: 0, aqiHigh: 50 },
        { low: 55, high: 70, aqiLow: 51, aqiHigh: 100 },
        { low: 71, high: 85, aqiLow: 101, aqiHigh: 150 },
        { low: 86, high: 105, aqiLow: 151, aqiHigh: 200 },
        { low: 106, high: 200, aqiLow: 201, aqiHigh: 300 },
        { low: 201, high: 400, aqiLow: 301, aqiHigh: 500 }
      ],
      so2: [
        { low: 0, high: 35, aqiLow: 0, aqiHigh: 50 },
        { low: 36, high: 75, aqiLow: 51, aqiHigh: 100 },
        { low: 76, high: 185, aqiLow: 101, aqiHigh: 150 },
        { low: 186, high: 304, aqiLow: 151, aqiHigh: 200 },
        { low: 305, high: 604, aqiLow: 201, aqiHigh: 300 },
        { low: 605, high: 1004, aqiLow: 301, aqiHigh: 500 }
      ]
    };

    const ranges = breakpoints[pollutant];
    if (!ranges) return 0;

    for (const range of ranges) {
      if (concentration >= range.low && concentration <= range.high) {
        return Math.round(
          ((range.aqiHigh - range.aqiLow) / (range.high - range.low)) *
          (concentration - range.low) + range.aqiLow
        );
      }
    }

    // If concentration is above highest range
    return ranges[ranges.length - 1].aqiHigh;
  }

  private getAQICategory(aqi: number): AirQualityData['category'] {
    if (aqi <= 50) return 'good';
    if (aqi <= 100) return 'moderate';
    if (aqi <= 150) return 'unhealthy_sensitive';
    if (aqi <= 200) return 'unhealthy';
    if (aqi <= 300) return 'very_unhealthy';
    return 'hazardous';
  }

  private identifyPrimaryPollutants(pollutants: any): { primary: string; secondary: string[] } {
    const aqis = {
      pm25: this.pollutantToAQI(pollutants.pm25, 'pm25'),
      pm10: this.pollutantToAQI(pollutants.pm10, 'pm10'),
      no2: this.pollutantToAQI(pollutants.no2, 'no2'),
      co: this.pollutantToAQI(pollutants.co, 'co'),
      o3: this.pollutantToAQI(pollutants.o3, 'o3'),
      so2: this.pollutantToAQI(pollutants.so2, 'so2')
    };

    const sorted = Object.entries(aqis).sort(([,a], [,b]) => b - a);
    const primary = sorted[0][0];
    const secondary = sorted.slice(1, 3).map(([name]) => name);

    return { primary, secondary };
  }

  private generateHealthRecommendations(aqi: number, category: string): string[] {
    const recommendations: Record<string, string[]> = {
      good: [
        'Air quality is good. No health concerns expected.',
        'Enjoy outdoor activities without restrictions.'
      ],
      moderate: [
        'Air quality is acceptable. Unusually sensitive people should consider limiting prolonged outdoor exertion.',
        'Consider reducing or rescheduling strenuous activities outdoors if you experience symptoms.'
      ],
      unhealthy_sensitive: [
        'Sensitive groups should avoid prolonged outdoor activities.',
        'People with heart or lung disease, older adults, and children should avoid prolonged outdoor exertion.',
        'Everyone else should limit prolonged outdoor exertion.'
      ],
      unhealthy: [
        'Everyone should avoid prolonged outdoor activities.',
        'People with heart or lung disease, older adults, and children should avoid any outdoor activity.',
        'Consider indoor activities or rescheduling outdoor activities.'
      ],
      very_unhealthy: [
        'Everyone should avoid all outdoor activities.',
        'Stay indoors and keep activity levels low.',
        'Close windows and doors to keep indoor air clean.'
      ],
      hazardous: [
        'Everyone should avoid all physical outdoor activities.',
        'Stay indoors with windows and doors closed.',
        'Use air purifiers if available.',
        'Seek medical attention if experiencing health issues.'
      ]
    };

    return recommendations[category] || ['Unable to determine health recommendations.'];
  }

  private detectPollutionSpike(data: AirQualityData): boolean {
    // Simple spike detection - in a real system, this would compare with recent history
    return data.aqi > 200 && Math.random() < 0.1; // 10% chance of spike when AQI > 200
  }

  private calculateDataQuality(): number {
    // Calculate data quality based on sensor health and calibration
    let quality = 95; // Base quality for air quality sensors

    // Reduce quality based on simulated issues
    if (Math.random() < 0.03) quality -= 15; // Occasional calibration drift
    if (Math.random() < 0.01) quality -= 25; // Rare sensor contamination

    return Math.max(0, Math.min(100, quality));
  }

  getStatus(): {
    sensorId: string;
    isActive: boolean;
    location: { lat: number; lng: number };
    basePollutionLevel: number;
    lastReading?: Date;
    uptime: number;
  } {
    return {
      sensorId: this.sensorId,
      isActive: this.isActive,
      location: this.location,
      basePollutionLevel: this.basePollutionLevel,
      uptime: this.isActive ? Date.now() - (this as any).startTime : 0
    };
  }

  async calibrate(): Promise<void> {
    this.logger.info(`Calibrating air quality sensor ${this.sensorId}`);
    // Simulate calibration process
    await new Promise(resolve => setTimeout(resolve, 5000));
    this.logger.info(`Calibration completed for air quality sensor ${this.sensorId}`);
  }

  async selfTest(): Promise<{
    passed: boolean;
    tests: Record<string, boolean>;
    details: string[];
  }> {
    this.logger.info(`Running self-test for air quality sensor ${this.sensorId}`);

    const tests = {
      sensor_response: Math.random() > 0.02,
      calibration_check: Math.random() > 0.05,
      data_validation: Math.random() > 0.01,
      power_supply: Math.random() > 0.03,
      communication: Math.random() > 0.02
    };

    const passed = Object.values(tests).every(test => test);
    const details = Object.entries(tests).map(([test, result]) =>
      `${test}: ${result ? 'PASS' : 'FAIL'}`
    );

    this.logger.info(`Self-test completed for air quality sensor ${this.sensorId}: ${passed ? 'PASS' : 'FAIL'}`);

    return { passed, tests, details };
  }

  updateBasePollutionLevel(level: number): void {
    this.basePollutionLevel = Math.max(0, Math.min(100, level));
    this.logger.info(`Updated base pollution level for sensor ${this.sensorId} to ${level}`);
  }
}
