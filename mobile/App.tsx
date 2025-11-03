import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View, Alert, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/redux/store';
import SplashScreen from 'react-native-splash-screen';
import PushNotification from 'react-native-push-notification';

// Screens
import MapScreen from './src/screens/MapScreen';
import RouteScreen from './src/screens/RouteScreen';
import ReportScreen from './src/screens/ReportScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import IncidentDetailScreen from './src/screens/IncidentDetailScreen';
import ParkingScreen from './src/screens/ParkingScreen';
import TransitScreen from './src/screens/TransitScreen';

// Components
import TabBarIcon from './src/components/TabBarIcon';
import LoadingSpinner from './src/components/LoadingSpinner';

// Services
import { initializeServices } from './src/services/initialization';
import { setupNotifications } from './src/services/notifications';
import { setupBackgroundTasks } from './src/services/backgroundTasks';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Tab Navigator
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => (
          <TabBarIcon route={route} focused={focused} color={color} size={size} />
        ),
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
        headerStyle: styles.header,
        headerTintColor: '#fff',
        headerTitleStyle: styles.headerTitle,
      })}
    >
      <Tab.Screen
        name="Map"
        component={MapScreen}
        options={{
          title: 'Traffic Map',
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Route"
        component={RouteScreen}
        options={{
          title: 'Route Planner',
        }}
      />
      <Tab.Screen
        name="Report"
        component={ReportScreen}
        options={{
          title: 'Report Incident',
        }}
      />
      <Tab.Screen
        name="Parking"
        component={ParkingScreen}
        options={{
          title: 'Parking',
        }}
      />
      <Tab.Screen
        name="Transit"
        component={TransitScreen}
        options={{
          title: 'Transit',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}

// Main App Component
function App(): JSX.Element {
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize all services
        await initializeServices();

        // Setup push notifications
        setupNotifications();

        // Setup background tasks
        setupBackgroundTasks();

        // Configure push notifications
        PushNotification.configure({
          onRegister: function (token) {
            console.log('TOKEN:', token);
          },
          onNotification: function (notification) {
            console.log('NOTIFICATION:', notification);
            notification.finish(PushNotification.FetchResult.NoData);
          },
          onAction: function (notification) {
            console.log('ACTION:', notification.action);
          },
          onRegistrationError: function (err) {
            console.error(err.message, err);
          },
          permissions: {
            alert: true,
            badge: true,
            sound: true,
          },
          popInitialNotification: true,
          requestPermissions: Platform.OS === 'ios',
        });

        // Create notification channels for Android
        if (Platform.OS === 'android') {
          PushNotification.createChannel(
            {
              channelId: 'traffic-alerts',
              channelName: 'Traffic Alerts',
              channelDescription: 'Real-time traffic alerts and updates',
              soundName: 'default',
              importance: 4,
              vibrate: true,
            },
            (created) => console.log(`Traffic alerts channel created: ${created}`)
          );

          PushNotification.createChannel(
            {
              channelId: 'incident-reports',
              channelName: 'Incident Reports',
              channelDescription: 'Incident reports and emergency notifications',
              soundName: 'default',
              importance: 5,
              vibrate: true,
            },
            (created) => console.log(`Incident reports channel created: ${created}`)
          );
        }

        // Hide splash screen
        setTimeout(() => {
          SplashScreen.hide();
        }, 2000);

      } catch (error) {
        console.error('App initialization failed:', error);
        Alert.alert(
          'Initialization Error',
          'Failed to initialize the app. Please restart the application.',
          [{ text: 'OK' }]
        );
      }
    };

    initializeApp();

    // Cleanup on unmount
    return () => {
      // Cleanup code here
    };
  }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={<LoadingSpinner />} persistor={persistor}>
        <View style={styles.container}>
          <StatusBar
            barStyle="light-content"
            backgroundColor="#007AFF"
            translucent={false}
          />
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{
                headerStyle: styles.header,
                headerTintColor: '#fff',
                headerTitleStyle: styles.headerTitle,
                contentStyle: styles.content,
              }}
            >
              <Stack.Screen
                name="MainTabs"
                component={TabNavigator}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="IncidentDetail"
                component={IncidentDetailScreen}
                options={{
                  title: 'Incident Details',
                  presentation: 'modal',
                }}
              />
              <Stack.Screen
                name="Settings"
                component={SettingsScreen}
                options={{
                  title: 'Settings',
                }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </View>
      </PersistGate>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  tabBar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    height: Platform.OS === 'ios' ? 85 : 65,
    paddingBottom: Platform.OS === 'ios' ? 25 : 5,
    paddingTop: 5,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  header: {
    backgroundColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    backgroundColor: '#f5f5f5',
  },
});

export default App;
