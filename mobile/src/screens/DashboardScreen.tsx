// Dashboard Screen Component
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Alert,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

// Components
import TrafficMap from '../components/TrafficMap';
import TrafficAlertsCard from '../components/TrafficAlertsCard';
import WeatherCard from '../components/WeatherCard';
import QuickActionsCard from '../components/QuickActionsCard';
import TrafficStatsCard from '../components/TrafficStatsCard';
import EmergencyButton from '../components/EmergencyButton';
import Header from '../components/Header';

// Hooks
import useLocation from '../hooks/useLocation';
import useTrafficData from '../hooks/useTrafficData';
import useWeatherData from '../hooks/useWeatherData';
import useNotifications from '../hooks/useNotifications';

// Styles
import styles from '../styles/DashboardScreen.styles';

// Types
import { RootStackParamList } from '../types/navigation.types';
import { StackNavigationProp } from '@react-navigation/stack';
import { TrafficData, WeatherData, Notification } from '../types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type DashboardScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Main'>;

interface DashboardScreenProps {}

const DashboardScreen: React.FC<DashboardScreenProps> = () => {
  const navigation = useNavigation<DashboardScreenNavigationProp>();
  const dispatch = useDispatch();

  // State
  const [refreshing, setRefreshing] = useState(false);
  const [activeEmergency, setActiveEmergency] = useState(false);

  // Redux selectors
  const user = useSelector((state: any) => state.auth.user);
  const userPreferences = useSelector((state: any) => state.user.preferences);

  // Custom hooks
  const { location, locationError, requestLocationPermission } = useLocation();
  const {
    trafficData,
    trafficLoading,
    trafficError,
    refreshTrafficData,
    congestionZones
  } = useTrafficData(location);
  const {
    weatherData,
    weatherLoading,
    weatherError,
    refreshWeatherData
  } = useWeatherData(location);
  const {
    notifications,
    unreadCount,
    markAsRead,
    clearNotifications
  } = useNotifications();

  // Effects
  useEffect(() => {
    if (locationError) {
      Alert.alert(
        'Location Permission Required',
        'This app needs location access to show traffic data. Please enable location services.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Settings', onPress: requestLocationPermission }
        ]
      );
    }
  }, [locationError, requestLocationPermission]);

  useFocusEffect(
    useCallback(() => {
      // Refresh data when screen comes into focus
      handleRefresh();
    }, [])
  );

  // Handlers
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refreshTrafficData(),
        refreshWeatherData()
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refreshTrafficData, refreshWeatherData]);

  const handleEmergencyPress = useCallback(() => {
    setActiveEmergency(true);
    navigation.navigate('Emergency');
    // In a real app, this would trigger emergency protocols
    setTimeout(() => setActiveEmergency(false), 3000);
  }, [navigation]);

  const handleTrafficAlertPress = useCallback((alert: any) => {
    navigation.navigate('TrafficAlerts');
  }, [navigation]);

  const handleWeatherAlertPress = useCallback(() => {
    // Navigate to detailed weather screen
  }, []);

  const handleQuickActionPress = useCallback((action: string) => {
    switch (action) {
      case 'route':
        navigation.navigate('Routes');
        break;
      case 'parking':
        navigation.navigate('Parking');
        break;
      case 'transit':
        navigation.navigate('Transit');
        break;
      case 'report':
        navigation.navigate('TrafficReport');
        break;
      default:
        break;
    }
  }, [navigation]);

  const handleNotificationPress = useCallback((notification: Notification) => {
    markAsRead(notification.id);
    // Handle different notification types
    switch (notification.type) {
      case 'traffic_alert':
        navigation.navigate('TrafficAlerts');
        break;
      case 'weather_alert':
        // Navigate to weather details
        break;
      case 'emergency':
        navigation.navigate('Emergency');
        break;
      default:
        break;
    }
  }, [markAsRead, navigation]);

  // Render helpers
  const renderWelcomeMessage = () => {
    const hour = new Date().getHours();
    let greeting = 'Good morning';

    if (hour >= 12 && hour < 17) greeting = 'Good afternoon';
    else if (hour >= 17) greeting = 'Good evening';

    return (
      <View style={styles.welcomeContainer}>
        <Text style={styles.welcomeText}>
          {greeting}, {user?.firstName || 'User'}!
        </Text>
        <Text style={styles.locationText}>
          📍 {location ? 'Current Location' : 'Location not available'}
        </Text>
      </View>
    );
  };

  const renderTrafficMap = () => (
    <View style={styles.mapContainer}>
      <TrafficMap
        trafficData={trafficData}
        congestionZones={congestionZones}
        userLocation={location}
        style={styles.map}
        interactive={false}
        showControls={false}
      />
    </View>
  );

  const renderStatsGrid = () => (
    <View style={styles.statsGrid}>
      <TrafficStatsCard
        title="Current Speed"
        value={trafficData?.averageSpeed || 0}
        unit="km/h"
        trend="stable"
        icon="speedometer"
        style={styles.statCard}
      />
      <TrafficStatsCard
        title="Congestion Level"
        value={trafficData?.congestionLevel || 'Unknown'}
        unit=""
        trend="increasing"
        icon="traffic-light"
        style={styles.statCard}
      />
      <TrafficStatsCard
        title="Active Alerts"
        value={notifications.filter(n => n.type === 'traffic_alert').length}
        unit=""
        trend="stable"
        icon="alert"
        style={styles.statCard}
      />
      <TrafficStatsCard
        title="Air Quality"
        value={weatherData?.airQuality?.aqi || 0}
        unit="AQI"
        trend="improving"
        icon="leaf"
        style={styles.statCard}
      />
    </View>
  );

  const renderEmergencySection = () => (
    <View style={styles.emergencyContainer}>
      <EmergencyButton
        onPress={handleEmergencyPress}
        active={activeEmergency}
        style={styles.emergencyButton}
      />
      <Text style={styles.emergencyText}>
        Tap for emergency assistance
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle={Platform.OS === 'ios' ? 'dark-content' : 'light-content'}
        backgroundColor={styles.container.backgroundColor}
      />

      <Header
        title="Dashboard"
        showNotifications={true}
        notificationCount={unreadCount}
        onNotificationPress={() => navigation.navigate('Notifications')}
        onMenuPress={() => navigation.openDrawer()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#007AFF"
            colors={['#007AFF']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderWelcomeMessage()}

        {renderTrafficMap()}

        {renderStatsGrid()}

        <TrafficAlertsCard
          alerts={notifications.filter(n => n.type === 'traffic_alert').slice(0, 3)}
          onAlertPress={handleTrafficAlertPress}
          onViewAllPress={() => navigation.navigate('TrafficAlerts')}
          style={styles.alertsCard}
        />

        <WeatherCard
          weatherData={weatherData}
          loading={weatherLoading}
          error={weatherError}
          onPress={handleWeatherAlertPress}
          style={styles.weatherCard}
        />

        <QuickActionsCard
          onActionPress={handleQuickActionPress}
          style={styles.quickActionsCard}
        />

        {renderEmergencySection()}
      </ScrollView>
    </SafeAreaView>
  );
};

export default DashboardScreen;
