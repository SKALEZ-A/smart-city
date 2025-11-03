import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import slices
import userSlice from './slices/userSlice';
import trafficSlice from './slices/trafficSlice';
import routeSlice from './slices/routeSlice';
import incidentSlice from './slices/incidentSlice';
import parkingSlice from './slices/parkingSlice';
import transitSlice from './slices/transitSlice';
import notificationSlice from './slices/notificationSlice';
import uiSlice from './slices/uiSlice';

// Root reducer
const rootReducer = combineReducers({
  user: userSlice,
  traffic: trafficSlice,
  route: routeSlice,
  incident: incidentSlice,
  parking: parkingSlice,
  transit: transitSlice,
  notification: notificationSlice,
  ui: uiSlice,
});

// Persist configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['user', 'notification', 'ui'], // Only persist these slices
  blacklist: ['traffic', 'route', 'incident', 'parking', 'transit'], // Don't persist real-time data
};

// Persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Store configuration
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
      immutableCheck: {
        ignoredPaths: ['persist'],
      },
    }),
  devTools: __DEV__, // Enable Redux DevTools in development
});

// Persistor
export const persistor = persistStore(store);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Selectors
export const selectUser = (state: RootState) => state.user;
export const selectTraffic = (state: RootState) => state.traffic;
export const selectRoute = (state: RootState) => state.route;
export const selectIncident = (state: RootState) => state.incident;
export const selectParking = (state: RootState) => state.parking;
export const selectTransit = (state: RootState) => state.transit;
export const selectNotification = (state: RootState) => state.notification;
export const selectUI = (state: RootState) => state.ui;
