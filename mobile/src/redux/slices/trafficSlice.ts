import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { io, Socket } from 'socket.io-client';

export interface TrafficIntersection {
  id: string;
  name: string;
  location: [number, number];
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  vehicleCount: number;
  averageSpeed: number;
  queueLength: number;
  lastUpdate: string;
  predictions?: {
    congestionLevel: number;
    travelTime: number;
    confidence: number;
    factors: string[];
  };
  signalStatus?: {
    currentPhase: string;
    timeRemaining: number;
    cycleLength: number;
  };
  environmentalData?: {
    airQualityIndex: number;
    temperature: number;
    weather: string;
  };
}

export interface CongestionMap {
  intersections: TrafficIntersection[];
  overallStats: {
    totalIntersections: number;
    averageCongestion: number;
    severeCongestionCount: number;
    updatedIntersections: number;
  };
}

export interface TrafficFilter {
  bbox?: [number, number, number, number];
  congestionThreshold?: number;
  updateFrequency?: 'realtime' | 'high' | 'medium' | 'low';
}

interface TrafficState {
  intersections: TrafficIntersection[];
  congestionMap: CongestionMap | null;
  selectedIntersection: TrafficIntersection | null;
  filters: TrafficFilter;
  socket: Socket | null;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  lastUpdate: string | null;
  subscriptions: string[];
}

// Async thunks
export const connectToTrafficSocket = createAsyncThunk(
  'traffic/connectSocket',
  async (_, { rejectWithValue }) => {
    try {
      const socket = io(process.env.REACT_NATIVE_APP_API_URL || 'http://localhost:3000', {
        transports: ['websocket'],
        upgrade: true,
        rememberUpgrade: true,
        timeout: 20000,
      });

      return new Promise<Socket>((resolve, reject) => {
        socket.on('connect', () => {
          console.log('Connected to traffic socket');
          resolve(socket);
        });

        socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          reject(error);
        });

        // Set timeout
        setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 10000);
      });
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to connect');
    }
  }
);

export const subscribeToTrafficUpdates = createAsyncThunk(
  'traffic/subscribe',
  async (filters: TrafficFilter, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { traffic: TrafficState };

      if (!state.traffic.socket) {
        throw new Error('Socket not connected');
      }

      const subscriptionData = {
        ...filters,
        updateFrequency: filters.updateFrequency || 'medium',
      };

      return new Promise((resolve, reject) => {
        state.traffic.socket!.emit('subscribe:traffic', subscriptionData, (response: any) => {
          if (response.error) {
            reject(response.error);
          } else {
            resolve(response);
          }
        });

        // Timeout after 5 seconds
        setTimeout(() => {
          reject(new Error('Subscription timeout'));
        }, 5000);
      });
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Subscription failed');
    }
  }
);

export const fetchCongestionMap = createAsyncThunk(
  'traffic/fetchCongestionMap',
  async (bbox?: [number, number, number, number], { rejectWithValue }) => {
    try {
      // In a real app, this would make an API call
      // For now, return mock data
      const mockData: CongestionMap = {
        intersections: [
          {
            id: 'int_001',
            name: 'Main St & 1st Ave',
            location: [-122.4194, 37.7749],
            congestionLevel: 'medium',
            vehicleCount: 25,
            averageSpeed: 35,
            queueLength: 45,
            lastUpdate: new Date().toISOString(),
          },
          {
            id: 'int_002',
            name: 'Oak St & Pine Ave',
            location: [-122.4184, 37.7759],
            congestionLevel: 'high',
            vehicleCount: 40,
            averageSpeed: 20,
            queueLength: 80,
            lastUpdate: new Date().toISOString(),
          },
        ],
        overallStats: {
          totalIntersections: 2,
          averageCongestion: 62.5,
          severeCongestionCount: 0,
          updatedIntersections: 2,
        },
      };

      return mockData;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to fetch congestion map');
    }
  }
);

export const fetchIntersectionDetails = createAsyncThunk(
  'traffic/fetchIntersectionDetails',
  async (intersectionId: string, { rejectWithValue }) => {
    try {
      // Mock data - in real app this would be an API call
      const mockIntersection: TrafficIntersection = {
        id: intersectionId,
        name: `Intersection ${intersectionId}`,
        location: [-122.4194, 37.7749],
        congestionLevel: 'medium',
        vehicleCount: 28,
        averageSpeed: 32,
        queueLength: 52,
        lastUpdate: new Date().toISOString(),
        predictions: {
          congestionLevel: 65,
          travelTime: 180,
          confidence: 0.85,
          factors: ['peak_hour', 'weather_conditions'],
        },
        signalStatus: {
          currentPhase: 'green',
          timeRemaining: 25,
          cycleLength: 120,
        },
        environmentalData: {
          airQualityIndex: 45,
          temperature: 22,
          weather: 'clear',
        },
      };

      return mockIntersection;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to fetch intersection details');
    }
  }
);

const initialState: TrafficState = {
  intersections: [],
  congestionMap: null,
  selectedIntersection: null,
  filters: {
    updateFrequency: 'medium',
  },
  socket: null,
  isConnected: false,
  isLoading: false,
  error: null,
  lastUpdate: null,
  subscriptions: [],
};

const trafficSlice = createSlice({
  name: 'traffic',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<TrafficFilter>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setSelectedIntersection: (state, action: PayloadAction<TrafficIntersection | null>) => {
      state.selectedIntersection = action.payload;
    },
    updateIntersection: (state, action: PayloadAction<TrafficIntersection>) => {
      const index = state.intersections.findIndex(i => i.id === action.payload.id);
      if (index !== -1) {
        state.intersections[index] = action.payload;
      } else {
        state.intersections.push(action.payload);
      }
      state.lastUpdate = new Date().toISOString();
    },
    updateCongestionMap: (state, action: PayloadAction<CongestionMap>) => {
      state.congestionMap = action.payload;
      state.lastUpdate = new Date().toISOString();
    },
    addSubscription: (state, action: PayloadAction<string>) => {
      if (!state.subscriptions.includes(action.payload)) {
        state.subscriptions.push(action.payload);
      }
    },
    removeSubscription: (state, action: PayloadAction<string>) => {
      state.subscriptions = state.subscriptions.filter(id => id !== action.payload);
    },
    clearError: (state) => {
      state.error = null;
    },
    disconnectSocket: (state) => {
      if (state.socket) {
        state.socket.disconnect();
        state.socket = null;
      }
      state.isConnected = false;
      state.subscriptions = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Socket connection
      .addCase(connectToTrafficSocket.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(connectToTrafficSocket.fulfilled, (state, action) => {
        state.socket = action.payload;
        state.isConnected = true;
        state.isLoading = false;
      })
      .addCase(connectToTrafficSocket.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isConnected = false;
      })
      // Traffic subscription
      .addCase(subscribeToTrafficUpdates.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(subscribeToTrafficUpdates.fulfilled, (state, action) => {
        state.isLoading = false;
        // Add subscription logic here
      })
      .addCase(subscribeToTrafficUpdates.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Congestion map
      .addCase(fetchCongestionMap.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCongestionMap.fulfilled, (state, action) => {
        state.congestionMap = action.payload;
        state.intersections = action.payload.intersections;
        state.isLoading = false;
        state.lastUpdate = new Date().toISOString();
      })
      .addCase(fetchCongestionMap.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Intersection details
      .addCase(fetchIntersectionDetails.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchIntersectionDetails.fulfilled, (state, action) => {
        state.selectedIntersection = action.payload;
        state.isLoading = false;
      })
      .addCase(fetchIntersectionDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setFilters,
  setSelectedIntersection,
  updateIntersection,
  updateCongestionMap,
  addSubscription,
  removeSubscription,
  clearError,
  disconnectSocket,
} = trafficSlice.actions;

export default trafficSlice.reducer;
