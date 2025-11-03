import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { setMapFilters, toggleTrafficLayer, toggleIncidentLayer } from '../redux/slices/mapSlice';
import { RootState } from '../redux/store';

const { width, height } = Dimensions.get('window');

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  onToggleTraffic?: () => void;
  onToggleIncidents?: () => void;
  onToggleHeatmap?: () => void;
}

const MapControls: React.FC<MapControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onRecenter,
  onToggleTraffic,
  onToggleIncidents,
  onToggleHeatmap,
}) => {
  const theme = useTheme();
  const dispatch = useDispatch();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const {
    trafficLayerVisible,
    incidentLayerVisible,
    heatmapVisible,
    filters,
  } = useSelector((state: RootState) => state.map);

  const handleToggleTraffic = () => {
    dispatch(toggleTrafficLayer());
    onToggleTraffic?.();
  };

  const handleToggleIncidents = () => {
    dispatch(toggleIncidentLayer());
    onToggleIncidents?.();
  };

  const handleToggleHeatmap = () => {
    dispatch(toggleHeatmap());
    onToggleHeatmap?.();
  };

  const handleFilterChange = (filterType: string, value: any) => {
    dispatch(setMapFilters({
      ...filters,
      [filterType]: value,
    }));
  };

  return (
    <View style={styles.container}>
      {/* Main Controls */}
      <View style={styles.mainControls}>
        {/* Zoom Controls */}
        <View style={styles.zoomControls}>
          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: theme.colors.primary }]}
            onPress={onZoomIn}
            accessibilityLabel="Zoom in"
          >
            <Icon name="plus" size={24} color={theme.colors.onPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, { backgroundColor: theme.colors.primary }]}
            onPress={onZoomOut}
            accessibilityLabel="Zoom out"
          >
            <Icon name="minus" size={24} color={theme.colors.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Recenter Control */}
        <TouchableOpacity
          style={[styles.controlButton, { backgroundColor: theme.colors.secondary }]}
          onPress={onRecenter}
          accessibilityLabel="Recenter map"
        >
          <Icon name="crosshairs-gps" size={24} color={theme.colors.onSecondary} />
        </TouchableOpacity>
      </View>

      {/* Layer Controls */}
      <View style={styles.layerControls}>
        <TouchableOpacity
          style={[
            styles.layerButton,
            {
              backgroundColor: trafficLayerVisible
                ? theme.colors.primary
                : theme.colors.surface,
            },
          ]}
          onPress={handleToggleTraffic}
          accessibilityLabel="Toggle traffic layer"
        >
          <Icon
            name="car"
            size={20}
            color={
              trafficLayerVisible
                ? theme.colors.onPrimary
                : theme.colors.onSurface
            }
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.layerButton,
            {
              backgroundColor: incidentLayerVisible
                ? theme.colors.error
                : theme.colors.surface,
            },
          ]}
          onPress={handleToggleIncidents}
          accessibilityLabel="Toggle incident layer"
        >
          <Icon
            name="alert-circle"
            size={20}
            color={
              incidentLayerVisible
                ? theme.colors.onError
                : theme.colors.onSurface
            }
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.layerButton,
            {
              backgroundColor: heatmapVisible
                ? theme.colors.tertiary
                : theme.colors.surface,
            },
          ]}
          onPress={handleToggleHeatmap}
          accessibilityLabel="Toggle heatmap"
        >
          <Icon
            name="chart-heatmap"
            size={20}
            color={
              heatmapVisible
                ? theme.colors.onTertiary
                : theme.colors.onSurface
            }
          />
        </TouchableOpacity>
      </View>

      {/* Advanced Controls Toggle */}
      <TouchableOpacity
        style={[styles.controlButton, { backgroundColor: theme.colors.surfaceVariant }]}
        onPress={() => setShowAdvanced(!showAdvanced)}
        accessibilityLabel="Toggle advanced controls"
      >
        <Icon
          name={showAdvanced ? "chevron-up" : "chevron-down"}
          size={24}
          color={theme.colors.onSurfaceVariant}
        />
      </TouchableOpacity>

      {/* Advanced Controls */}
      {showAdvanced && (
        <View style={styles.advancedControls}>
          {/* Time Range Filter */}
          <View style={styles.filterGroup}>
            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.timeRange === 'realtime'
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('timeRange', 'realtime')}
            >
              <Icon name="clock-outline" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.timeRange === '1hour'
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('timeRange', '1hour')}
            >
              <Icon name="clock-time-one-outline" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.timeRange === '24hours'
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('timeRange', '24hours')}
            >
              <Icon name="clock-time-twelve-outline" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>

          {/* Congestion Level Filters */}
          <View style={styles.filterGroup}>
            <TouchableOpacity
              style={[
                styles.congestionFilter,
                {
                  backgroundColor: filters.congestionLevels.includes('low')
                    ? '#4CAF50'
                    : theme.colors.surface,
                },
              ]}
              onPress={() => {
                const current = filters.congestionLevels;
                const newLevels = current.includes('low')
                  ? current.filter(l => l !== 'low')
                  : [...current, 'low'];
                handleFilterChange('congestionLevels', newLevels);
              }}
            >
              <Icon name="speedometer-slow" size={16} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.congestionFilter,
                {
                  backgroundColor: filters.congestionLevels.includes('medium')
                    ? '#FFC107'
                    : theme.colors.surface,
                },
              ]}
              onPress={() => {
                const current = filters.congestionLevels;
                const newLevels = current.includes('medium')
                  ? current.filter(l => l !== 'medium')
                  : [...current, 'medium'];
                handleFilterChange('congestionLevels', newLevels);
              }}
            >
              <Icon name="speedometer-medium" size={16} color="#000000" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.congestionFilter,
                {
                  backgroundColor: filters.congestionLevels.includes('high')
                    ? '#FF9800'
                    : theme.colors.surface,
                },
              ]}
              onPress={() => {
                const current = filters.congestionLevels;
                const newLevels = current.includes('high')
                  ? current.filter(l => l !== 'high')
                  : [...current, 'high'];
                handleFilterChange('congestionLevels', newLevels);
              }}
            >
              <Icon name="speedometer" size={16} color="#000000" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.congestionFilter,
                {
                  backgroundColor: filters.congestionLevels.includes('severe')
                    ? '#F44336'
                    : theme.colors.surface,
                },
              ]}
              onPress={() => {
                const current = filters.congestionLevels;
                const newLevels = current.includes('severe')
                  ? current.filter(l => l !== 'severe')
                  : [...current, 'severe'];
                handleFilterChange('congestionLevels', newLevels);
              }}
            >
              <Icon name="alert-circle" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Additional Filters */}
          <View style={styles.filterGroup}>
            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.showWeather
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('showWeather', !filters.showWeather)}
            >
              <Icon name="weather-cloudy" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.showAirQuality
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('showAirQuality', !filters.showAirQuality)}
            >
              <Icon name="air-filter" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: filters.showPredictions
                    ? theme.colors.primary
                    : theme.colors.surface,
                },
              ]}
              onPress={() => handleFilterChange('showPredictions', !filters.showPredictions)}
            >
              <Icon name="chart-line" size={16} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#4CAF50' }]} />
          <Icon name="car" size={12} color={theme.colors.onSurface} />
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#FFC107' }]} />
          <Icon name="car" size={12} color={theme.colors.onSurface} />
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#FF9800' }]} />
          <Icon name="car" size={12} color={theme.colors.onSurface} />
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendColor, { backgroundColor: '#F44336' }]} />
          <Icon name="car" size={12} color={theme.colors.onSurface} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 16,
    bottom: 120,
    alignItems: 'flex-end',
  },
  mainControls: {
    marginBottom: 8,
  },
  zoomControls: {
    marginBottom: 8,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  layerControls: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  layerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
      },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  advancedControls: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  filterGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  filterButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  congestionFilter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  legend: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minWidth: 160,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 4,
  },
});

export default MapControls;