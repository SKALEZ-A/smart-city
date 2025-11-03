import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
  TouchableOpacity,
  Text,
  ActivityIndicator
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { setSelectedIntersection, setMapRegion } from '../redux/slices/trafficSlice';
import { TrafficMarker } from '../components/TrafficMarker';
import { MapControls } from '../components/MapControls';
import { IntersectionDetails } from '../components/IntersectionDetails';
import { RoutePlanner } from '../components/RoutePlanner';
import { TrafficAlerts } from '../components/TrafficAlerts';
import { useTrafficData } from '../hooks/useTrafficData';
import { useLocation } from '../hooks/useLocation';
import { Intersection } from '../types/traffic';

const { width, height } = Dimensions.get('window');

export const MapScreen: React.FC = () => {
  const mapRef = useRef<MapView>(null);
  const dispatch = useDispatch();

  // Redux state
  const {
    trafficData,
    intersections,
    selectedIntersection,
    mapRegion,
    loading,
    error
  } = useSelector((state: RootState) => state.traffic);

  // Local state
  const [showRoutePlanner, setShowRoutePlanner] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [mapType, setMapType] = useState<'standard' | 'satellite' | 'hybrid'>('standard');
  const [trafficLayerVisible, setTrafficLayerVisible] = useState(true);

  // Hooks
  const { refreshTrafficData, getIntersectionDetails } = useTrafficData();
  const { getCurrentLocation, locationPermission } = useLocation();

  // Initialize map region
  useEffect(() => {
    if (!mapRegion && intersections.length > 0) {
      const avgLat = intersections.reduce((sum, i) => sum + i.latitude, 0) / intersections.length;
      const avgLng = intersections.reduce((sum, i) => sum + i.longitude, 0) / intersections.length;

      const initialRegion = {
        latitude: avgLat,
        longitude: avgLng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };

      dispatch(setMapRegion(initialRegion));
    }
  }, [intersections, mapRegion, dispatch]);

  // Get user location
  useEffect(() => {
    const fetchUserLocation = async () => {
      if (locationPermission) {
        try {
          const location = await getCurrentLocation();
          setUserLocation(location);
        } catch (error) {
          console.error('Error getting location:', error);
        }
      }
    };

    fetchUserLocation();
  }, [locationPermission, getCurrentLocation]);

  // Handle intersection selection
  const handleIntersectionPress = async (intersection: Intersection) => {
    dispatch(setSelectedIntersection(intersection));

    // Get detailed information
    try {
      await getIntersectionDetails(intersection.id);
    } catch (error) {
      console.error('Error getting intersection details:', error);
    }

    // Animate to intersection
    mapRef.current?.animateToRegion({
      latitude: intersection.latitude,
      longitude: intersection.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 500);
  };

  // Handle map type change
  const handleMapTypeChange = () => {
    const types = ['standard', 'satellite', 'hybrid'] as const;
    const currentIndex = types.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % types.length;
    setMapType(types[nextIndex]);
  };

  // Handle traffic layer toggle
  const handleTrafficLayerToggle = () => {
    setTrafficLayerVisible(!trafficLayerVisible);
  };

  // Handle refresh
  const handleRefresh = async () => {
    try {
      await refreshTrafficData();
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh traffic data');
    }
  };

  // Handle locate user
  const handleLocateUser = () => {
    if (userLocation) {
      mapRef.current?.animateToRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
    } else {
      Alert.alert('Location Unavailable', 'Unable to get your current location');
    }
  };

  // Handle region change
  const handleRegionChange = (region: any) => {
    dispatch(setMapRegion(region));
  };

  if (loading && intersections.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading traffic data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        region={mapRegion}
        onRegionChangeComplete={handleRegionChange}
        mapType={mapType}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}
        zoomEnabled={true}
        rotateEnabled={true}
        scrollEnabled={true}
      >
        {/* User Location Marker */}
        {userLocation && (
          <Marker
            coordinate={userLocation}
            title="Your Location"
            description="Current location"
          >
            <View style={styles.userLocationMarker}>
              <Ionicons name="person-circle" size={30} color="#3B82F6" />
            </View>
          </Marker>
        )}

        {/* Intersection Markers */}
        {trafficLayerVisible && intersections.map((intersection) => {
          const trafficInfo = trafficData.find(td => td.intersectionId === intersection.id);

          return (
            <Marker
              key={intersection.id}
              coordinate={{
                latitude: intersection.latitude,
                longitude: intersection.longitude,
              }}
              onPress={() => handleIntersectionPress(intersection)}
            >
              <TrafficMarker
                intersection={intersection}
                trafficData={trafficInfo}
                isSelected={selectedIntersection?.id === intersection.id}
              />
            </Marker>
          );
        })}
      </MapView>

      {/* Map Controls */}
      <View style={styles.controlsContainer}>
        <MapControls
          onMapTypeChange={handleMapTypeChange}
          onTrafficLayerToggle={handleTrafficLayerToggle}
          onRefresh={handleRefresh}
          onLocateUser={handleLocateUser}
          mapType={mapType}
          trafficLayerVisible={trafficLayerVisible}
          loading={loading}
        />
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.quickActionsContainer}>
        <TouchableOpacity
          style={[styles.quickActionButton, showRoutePlanner && styles.quickActionButtonActive]}
          onPress={() => setShowRoutePlanner(!showRoutePlanner)}
        >
          <Ionicons
            name="navigate"
            size={24}
            color={showRoutePlanner ? '#FFFFFF' : '#374151'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickActionButton, showAlerts && styles.quickActionButtonActive]}
          onPress={() => setShowAlerts(!showAlerts)}
        >
          <Ionicons
            name="notifications"
            size={24}
            color={showAlerts ? '#FFFFFF' : '#374151'}
          />
          {trafficData.filter(td => td.incidentDetected).length > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {trafficData.filter(td => td.incidentDetected).length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Route Planner */}
      {showRoutePlanner && (
        <View style={styles.overlayContainer}>
          <RoutePlanner
            onClose={() => setShowRoutePlanner(false)}
            userLocation={userLocation}
            intersections={intersections}
          />
        </View>
      )}

      {/* Traffic Alerts */}
      {showAlerts && (
        <View style={styles.overlayContainer}>
          <TrafficAlerts
            alerts={trafficData.filter(td => td.incidentDetected)}
            onClose={() => setShowAlerts(false)}
            onAlertPress={(alert) => {
              const intersection = intersections.find(i => i.id === alert.intersectionId);
              if (intersection) {
                handleIntersectionPress(intersection);
              }
            }}
          />
        </View>
      )}

      {/* Intersection Details */}
      {selectedIntersection && (
        <View style={styles.detailsContainer}>
          <IntersectionDetails
            intersection={selectedIntersection}
            trafficData={trafficData.find(td => td.intersectionId === selectedIntersection.id)}
            onClose={() => dispatch(setSelectedIntersection(null))}
          />
        </View>
      )}

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={24} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRefresh}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading Indicator */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="small" color="#3B82F6" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  map: {
    width: width,
    height: height,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  controlsContainer: {
    position: 'absolute',
    top: 50,
    right: 16,
    zIndex: 1000,
  },
  quickActionsContainer: {
    position: 'absolute',
    bottom: 100,
    right: 16,
    zIndex: 1000,
  },
  quickActionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  quickActionButtonActive: {
    backgroundColor: '#3B82F6',
  },
  notificationBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2000,
  },
  detailsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1500,
  },
  userLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    position: 'absolute',
    top: 100,
    left: 16,
    right: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
    zIndex: 1000,
  },
  errorText: {
    flex: 1,
    marginLeft: 12,
    color: '#DC2626',
    fontSize: 14,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 120,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
});

export default MapScreen;