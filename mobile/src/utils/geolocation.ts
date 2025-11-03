import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
}

export interface GeofenceData {
  id: string;
  latitude: number;
  longitude: number;
  radius: number; // in meters
  name: string;
  type: 'zone' | 'incident' | 'poi';
}

class GeolocationService {
  private watchId: number | null = null;
  private geofences: GeofenceData[] = [];
  private onLocationUpdate?: (location: LocationData) => void;
  private onGeofenceEnter?: (geofence: GeofenceData) => void;
  private onGeofenceExit?: (geofence: GeofenceData) => void;

  // Request location permissions
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      const auth = await Geolocation.requestAuthorization('whenInUse');
      return auth === 'granted';
    } else {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location for traffic updates.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error('Permission request error:', err);
        return false;
      }
    }
  }

  // Get current location
  async getCurrentLocation(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        (position) => {
          const location: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          };
          resolve(location);
        },
        (error) => {
          console.error('Geolocation error:', error);
          reject(new Error(`Failed to get location: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  }

  // Start location tracking
  startLocationTracking(
    onLocationUpdate: (location: LocationData) => void,
    options: {
      interval?: number;
      fastestInterval?: number;
      distanceFilter?: number;
    } = {}
  ): void {
    this.onLocationUpdate = onLocationUpdate;

    this.watchId = Geolocation.watchPosition(
      (position) => {
        const location: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        };

        this.onLocationUpdate?.(location);
        this.checkGeofenceTriggers(location);
      },
      (error) => {
        console.error('Location tracking error:', error);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: options.distanceFilter || 10, // 10 meters
        interval: options.interval || 5000, // 5 seconds
        fastestInterval: options.fastestInterval || 2000, // 2 seconds
      }
    );
  }

  // Stop location tracking
  stopLocationTracking(): void {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
      this.onLocationUpdate = undefined;
    }
  }

  // Set up geofences
  setGeofences(geofences: GeofenceData[]): void {
    this.geofences = geofences;
  }

  addGeofence(geofence: GeofenceData): void {
    this.geofences.push(geofence);
  }

  removeGeofence(geofenceId: string): void {
    this.geofences = this.geofences.filter(g => g.id !== geofenceId);
  }

  // Set geofence event handlers
  onGeofenceEvents(
    onEnter?: (geofence: GeofenceData) => void,
    onExit?: (geofence: GeofenceData) => void
  ): void {
    this.onGeofenceEnter = onEnter;
    this.onGeofenceExit = onExit;
  }

  // Check if location triggers geofence events
  private checkGeofenceTriggers(location: LocationData): void {
    this.geofences.forEach(geofence => {
      const distance = this.calculateDistance(
        location.latitude,
        location.longitude,
        geofence.latitude,
        geofence.longitude
      );

      const isInside = distance <= geofence.radius;

      // Here you would typically track previous state to detect enter/exit
      // For simplicity, we'll trigger enter events when inside geofence
      if (isInside && this.onGeofenceEnter) {
        this.onGeofenceEnter(geofence);
      }
    });
  }

  // Calculate distance between two coordinates (Haversine formula)
  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  // Reverse geocoding (get address from coordinates)
  async reverseGeocode(latitude: number, longitude: number): Promise<{
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode?: string;
  }> {
    // This would typically use a geocoding service like Google Maps API
    // For now, return mock data
    return {
      address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      city: 'Unknown City',
      state: 'Unknown State',
      country: 'Unknown Country',
    };
  }

  // Forward geocoding (get coordinates from address)
  async forwardGeocode(address: string): Promise<LocationData[]> {
    // This would typically use a geocoding service
    // For now, return mock data
    return [
      {
        latitude: 40.7128,
        longitude: -74.0060,
        timestamp: Date.now(),
      },
    ];
  }

  // Calculate route between two points
  async calculateRoute(
    start: { latitude: number; longitude: number },
    end: { latitude: number; longitude: number },
    options: {
      mode?: 'driving' | 'walking' | 'transit';
      avoidTolls?: boolean;
      avoidHighways?: boolean;
    } = {}
  ): Promise<{
    distance: number;
    duration: number;
    polyline: string;
    steps: Array<{
      instruction: string;
      distance: number;
      duration: number;
      coordinates: { latitude: number; longitude: number };
    }>;
  }> {
    // This would typically use a routing service like Google Directions API
    // For now, return mock data
    const distance = this.calculateDistance(
      start.latitude,
      start.longitude,
      end.latitude,
      end.longitude
    );

    return {
      distance,
      duration: Math.round(distance / 50), // Rough estimate: 50 km/h average speed
      polyline: 'mock_polyline_data',
      steps: [
        {
          instruction: 'Head north on Main St',
          distance: distance * 0.5,
          duration: Math.round((distance * 0.5) / 50),
          coordinates: {
            latitude: (start.latitude + end.latitude) / 2,
            longitude: (start.longitude + end.longitude) / 2,
          },
        },
        {
          instruction: 'Continue to destination',
          distance: distance * 0.5,
          duration: Math.round((distance * 0.5) / 50),
          coordinates: end,
        },
      ],
    };
  }

  // Get nearby points of interest
  async getNearbyPOIs(
    location: { latitude: number; longitude: number },
    radius: number = 1000,
    types: string[] = ['restaurant', 'gas_station', 'parking']
  ): Promise<Array<{
    id: string;
    name: string;
    type: string;
    coordinates: { latitude: number; longitude: number };
    distance: number;
    rating?: number;
  }>> {
    // This would typically use a places API like Google Places
    // For now, return mock data
    return [
      {
        id: 'poi_1',
        name: 'Central Parking',
        type: 'parking',
        coordinates: {
          latitude: location.latitude + 0.001,
          longitude: location.longitude + 0.001,
        },
        distance: 150,
        rating: 4.2,
      },
      {
        id: 'poi_2',
        name: 'Quick Fuel Station',
        type: 'gas_station',
        coordinates: {
          latitude: location.latitude - 0.001,
          longitude: location.longitude + 0.002,
        },
        distance: 280,
        rating: 3.8,
      },
    ];
  }

  // Check if location services are enabled
  async isLocationServicesEnabled(): Promise<boolean> {
    try {
      const enabled = await Geolocation.isLocationEnabled();
      return enabled;
    } catch (error) {
      console.error('Location services check error:', error);
      return false;
    }
  }

  // Open location settings
  openLocationSettings(): void {
    // This would typically open device location settings
    console.log('Opening location settings...');
  }

  // Clean up
  destroy(): void {
    this.stopLocationTracking();
    this.geofences = [];
    this.onLocationUpdate = undefined;
    this.onGeofenceEnter = undefined;
    this.onGeofenceExit = undefined;
  }
}

// Create singleton instance
export const geolocationService = new GeolocationService();
export default geolocationService;
