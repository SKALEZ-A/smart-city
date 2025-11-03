import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Card, Title, Paragraph, Button, Chip, ProgressBar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from 'react-native-paper';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { Intersection, TrafficData, Prediction } from '../types';
import trafficAPI from '../services/trafficAPI';
import { formatDistance, formatDuration } from '../utils/formatters';

const { width } = Dimensions.get('window');

interface IntersectionDetailsProps {
  intersection: Intersection;
  onClose: () => void;
  onReportIncident?: (intersectionId: string) => void;
  onGetDirections?: (intersection: Intersection) => void;
}

const IntersectionDetails: React.FC<IntersectionDetailsProps> = ({
  intersection,
  onClose,
  onReportIncident,
  onGetDirections,
}) => {
  const theme = useTheme();
  const [trafficData, setTrafficData] = useState<TrafficData | null>(null);
  const [predictions, setPredictions] = useState<Prediction | null>(null);
  const [historicalData, setHistoricalData] = useState<TrafficData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'predictions' | 'history' | 'facilities'>('overview');

  useEffect(() => {
    loadIntersectionData();
  }, [intersection.id]);

  const loadIntersectionData = async () => {
    try {
      setLoading(true);

      // Load current traffic data
      const currentData = await trafficAPI.fetchLatestTrafficDataByIntersection(intersection.id);
      setTrafficData(currentData);

      // Load predictions
      const predictionData = await trafficAPI.getPredictions(intersection.id, 12);
      setPredictions(predictionData);

      // Load historical data for the last 24 hours
      const historyData = await trafficAPI.getTrafficDataByIntersection(intersection.id, 24);
      setHistoricalData(historyData);

    } catch (error) {
      console.error('Failed to load intersection data:', error);
      Alert.alert('Error', 'Failed to load intersection details');
    } finally {
      setLoading(false);
    }
  };

  const getCongestionColor = (level: string) => {
    switch (level) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FFC107';
      case 'high': return '#FF9800';
      case 'severe': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const getCongestionIcon = (level: string) => {
    switch (level) {
      case 'low': return 'car';
      case 'medium': return 'car-multiple';
      case 'high': return 'traffic-cone';
      case 'severe': return 'alert-circle';
      default: return 'help-circle';
    }
  };

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Current Status */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Current Status</Title>
          {trafficData ? (
            <View>
              <View style={styles.statusRow}>
                <Icon
                  name={getCongestionIcon(trafficData.congestionLevel)}
                  size={24}
                  color={getCongestionColor(trafficData.congestionLevel)}
                />
                <Text style={[styles.congestionLevel, { color: getCongestionColor(trafficData.congestionLevel) }]}>
                  {trafficData.congestionLevel.toUpperCase()}
                </Text>
              </View>

              <View style={styles.metricsGrid}>
                <View style={styles.metric}>
                  <Icon name="car" size={20} color={theme.colors.primary} />
                  <Text style={styles.metricLabel}>Vehicles</Text>
                  <Text style={styles.metricValue}>{trafficData.vehicleCount}</Text>
                </View>

                <View style={styles.metric}>
                  <Icon name="speedometer" size={20} color={theme.colors.primary} />
                  <Text style={styles.metricLabel}>Avg Speed</Text>
                  <Text style={styles.metricValue}>{trafficData.averageSpeed.toFixed(1)} km/h</Text>
                </View>

                <View style={styles.metric}>
                  <Icon name="timer-sand" size={20} color={theme.colors.primary} />
                  <Text style={styles.metricLabel}>Travel Time</Text>
                  <Text style={styles.metricValue}>{trafficData.travelTime}s</Text>
                </View>
              </View>

              {trafficData.incidentDetected && (
                <View style={styles.incidentAlert}>
                  <Icon name="alert-circle" size={20} color="#F44336" />
                  <Text style={styles.incidentText}>
                    Incident Detected: {trafficData.incidentType || 'Unknown'}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.loadingText}>Loading current data...</Text>
          )}
        </Card.Content>
      </Card>

      {/* Weather & Environment */}
      {trafficData && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Weather & Environment</Title>
            <View style={styles.weatherGrid}>
              <View style={styles.weatherItem}>
                <Icon name="weather-cloudy" size={24} color={theme.colors.primary} />
                <Text style={styles.weatherLabel}>Weather</Text>
                <Text style={styles.weatherValue}>{trafficData.weatherCondition}</Text>
              </View>

              <View style={styles.weatherItem}>
                <Icon name="thermometer" size={24} color={theme.colors.primary} />
                <Text style={styles.weatherLabel}>Temperature</Text>
                <Text style={styles.weatherValue}>{trafficData.temperature}°C</Text>
              </View>

              <View style={styles.weatherItem}>
                <Icon name="water-percent" size={24} color={theme.colors.primary} />
                <Text style={styles.weatherLabel}>Humidity</Text>
                <Text style={styles.weatherValue}>{trafficData.humidity}%</Text>
              </View>

              <View style={styles.weatherItem}>
                <Icon name="weather-windy" size={24} color={theme.colors.primary} />
                <Text style={styles.weatherLabel}>Wind Speed</Text>
                <Text style={styles.weatherValue}>{trafficData.windSpeed} km/h</Text>
              </View>
            </View>

            <View style={styles.airQualitySection}>
              <Text style={styles.sectionTitle}>Air Quality</Text>
              <View style={styles.aqiContainer}>
                <Text style={[styles.aqiValue, { color: getAQIColor(trafficData.airQualityData.aqi) }]}>
                  {trafficData.airQualityData.aqi}
                </Text>
                <Text style={styles.aqiLabel}>AQI</Text>
              </View>
              <Text style={styles.aqiDescription}>
                {getAQIDescription(trafficData.airQualityData.aqi)}
              </Text>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <Button
          mode="contained"
          onPress={() => onReportIncident?.(intersection.id)}
          style={styles.actionButton}
          icon="alert-circle"
        >
          Report Incident
        </Button>

        <Button
          mode="outlined"
          onPress={() => onGetDirections?.(intersection)}
          style={styles.actionButton}
          icon="directions"
        >
          Get Directions
        </Button>
      </View>
    </ScrollView>
  );

  const renderPredictionsTab = () => (
    <ScrollView style={styles.tabContent}>
      {predictions ? (
        <View>
          {/* Prediction Summary */}
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Traffic Predictions</Title>
              <Text style={styles.predictionTimeframe}>Next 12 Hours</Text>

              <View style={styles.predictionGrid}>
                <View style={styles.predictionItem}>
                  <Icon name="clock-outline" size={24} color={theme.colors.primary} />
                  <Text style={styles.predictionLabel}>Peak Congestion</Text>
                  <Text style={styles.predictionValue}>
                    {predictions.predictions?.[0]?.predictedCongestionLevel || 'N/A'}
                  </Text>
                </View>

                <View style={styles.predictionItem}>
                  <Icon name="car" size={24} color={theme.colors.primary} />
                  <Text style={styles.predictionLabel}>Expected Vehicles</Text>
                  <Text style={styles.predictionValue}>
                    {predictions.predictions?.[0]?.predictedVehicleCount || 'N/A'}
                  </Text>
                </View>

                <View style={styles.predictionItem}>
                  <Icon name="speedometer" size={24} color={theme.colors.primary} />
                  <Text style={styles.predictionLabel}>Avg Speed</Text>
                  <Text style={styles.predictionValue}>
                    {predictions.predictions?.[0]?.predictedAverageSpeed?.toFixed(1) || 'N/A'} km/h
                  </Text>
                </View>

                <View style={styles.predictionItem}>
                  <Icon name="timer" size={24} color={theme.colors.primary} />
                  <Text style={styles.predictionLabel}>Travel Time</Text>
                  <Text style={styles.predictionValue}>
                    {predictions.predictions?.[0]?.predictedTravelTime || 'N/A'}s
                  </Text>
                </View>
              </View>

              <View style={styles.confidenceContainer}>
                <Text style={styles.confidenceLabel}>Prediction Confidence</Text>
                <ProgressBar
                  progress={predictions.accuracy?.overall ? predictions.accuracy.overall / 100 : 0}
                  color={getConfidenceColor(predictions.accuracy?.overall || 0)}
                  style={styles.confidenceBar}
                />
                <Text style={styles.confidenceValue}>
                  {predictions.accuracy?.overall || 0}%
                </Text>
              </View>
            </Card.Content>
          </Card>

          {/* Factors Influencing Prediction */}
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Influencing Factors</Title>
              <View style={styles.factorsContainer}>
                {predictions.predictions?.[0]?.factors?.map((factor, index) => (
                  <Chip
                    key={index}
                    style={styles.factorChip}
                    textStyle={styles.factorText}
                  >
                    {factor.replace('_', ' ')}
                  </Chip>
                )) || (
                  <Text style={styles.noFactorsText}>No specific factors identified</Text>
                )}
              </View>
            </Card.Content>
          </Card>
        </View>
      ) : (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading predictions...</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderHistoryTab = () => (
    <ScrollView style={styles.tabContent}>
      {historicalData.length > 0 ? (
        <View>
          {/* Traffic Trends Chart */}
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Traffic Trends (Last 24 Hours)</Title>
              <LineChart
                data={{
                  labels: historicalData.slice(-12).map((data, index) =>
                    new Date(data.timestamp).getHours().toString()
                  ),
                  datasets: [
                    {
                      data: historicalData.slice(-12).map(data => data.vehicleCount),
                      color: () => theme.colors.primary,
                      strokeWidth: 2,
                    },
                  ],
                }}
                width={width - 64}
                height={220}
                chartConfig={{
                  backgroundColor: theme.colors.surface,
                  backgroundGradientFrom: theme.colors.surface,
                  backgroundGradientTo: theme.colors.surface,
                  decimalPlaces: 0,
                  color: (opacity = 1) => theme.colors.primary,
                  labelColor: (opacity = 1) => theme.colors.onSurface,
                  style: {
                    borderRadius: 16,
                  },
                  propsForDots: {
                    r: '4',
                    strokeWidth: '2',
                    stroke: theme.colors.primary,
                  },
                }}
                style={styles.chart}
              />
            </Card.Content>
          </Card>

          {/* Congestion Distribution */}
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Congestion Levels Distribution</Title>
              <PieChart
                data={[
                  {
                    name: 'Low',
                    count: historicalData.filter(d => d.congestionLevel === 'low').length,
                    color: '#4CAF50',
                    legendFontColor: theme.colors.onSurface,
                    legendFontSize: 12,
                  },
                  {
                    name: 'Medium',
                    count: historicalData.filter(d => d.congestionLevel === 'medium').length,
                    color: '#FFC107',
                    legendFontColor: theme.colors.onSurface,
                    legendFontSize: 12,
                  },
                  {
                    name: 'High',
                    count: historicalData.filter(d => d.congestionLevel === 'high').length,
                    color: '#FF9800',
                    legendFontColor: theme.colors.onSurface,
                    legendFontSize: 12,
                  },
                  {
                    name: 'Severe',
                    count: historicalData.filter(d => d.congestionLevel === 'severe').length,
                    color: '#F44336',
                    legendFontColor: theme.colors.onSurface,
                    legendFontSize: 12,
                  },
                ]}
                width={width - 64}
                height={200}
                chartConfig={{
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="count"
                backgroundColor="transparent"
                paddingLeft="15"
              />
            </Card.Content>
          </Card>

          {/* Recent Data Points */}
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Recent Activity</Title>
              {historicalData.slice(-5).reverse().map((data, index) => (
                <View key={index} style={styles.historyItem}>
                  <Text style={styles.historyTime}>
                    {new Date(data.timestamp).toLocaleTimeString()}
                  </Text>
                  <View style={styles.historyMetrics}>
                    <Text style={styles.historyMetric}>
                      {data.vehicleCount} vehicles
                    </Text>
                    <Text style={styles.historyMetric}>
                      {data.averageSpeed.toFixed(1)} km/h
                    </Text>
                    <Text style={[styles.historyMetric, {
                      color: getCongestionColor(data.congestionLevel)
                    }]}>
                      {data.congestionLevel}
                    </Text>
                  </View>
                </View>
              ))}
            </Card.Content>
          </Card>
        </View>
      ) : (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading historical data...</Text>
        </View>
      )}
    </ScrollView>
  );

  const renderFacilitiesTab = () => (
    <ScrollView style={styles.tabContent}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Traffic Infrastructure</Title>

          <View style={styles.facilityGrid}>
            <View style={styles.facilityItem}>
              <Icon name="traffic-light" size={32} color={theme.colors.primary} />
              <Text style={styles.facilityLabel}>Traffic Lights</Text>
              <Text style={styles.facilityValue}>{intersection.trafficLightCount}</Text>
            </View>

            <View style={styles.facilityItem}>
              <Icon name="camera" size={32} color={theme.colors.primary} />
              <Text style={styles.facilityLabel}>Cameras</Text>
              <Text style={styles.facilityValue}>{intersection.cameraCount}</Text>
            </View>

            <View style={styles.facilityItem}>
              <Icon name="radar" size={32} color={theme.colors.primary} />
              <Text style={styles.facilityLabel}>Sensors</Text>
              <Text style={styles.facilityValue}>{intersection.sensorCount}</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>System Status</Title>

          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <View style={[styles.statusIndicator, {
                backgroundColor: intersection.status === 'active' ? '#4CAF50' : '#FFC107'
              }]} />
              <Text style={styles.statusLabel}>Intersection Status</Text>
              <Text style={styles.statusValue}>{intersection.status}</Text>
            </View>

            {intersection.lastOptimizedAt && (
              <View style={styles.statusItem}>
                <Icon name="update" size={20} color={theme.colors.primary} />
                <Text style={styles.statusLabel}>Last Optimized</Text>
                <Text style={styles.statusValue}>
                  {formatDistance(new Date(intersection.lastOptimizedAt))}
                </Text>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>
    </ScrollView>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading intersection details...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Icon name="close" size={24} color={theme.colors.onSurface} />
        </TouchableOpacity>
        <Title style={styles.title}>{intersection.name}</Title>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'overview', label: 'Overview', icon: 'view-dashboard' },
          { key: 'predictions', label: 'Predictions', icon: 'chart-line' },
          { key: 'history', label: 'History', icon: 'history' },
          { key: 'facilities', label: 'Facilities', icon: 'cog' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.activeTab,
            ]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Icon
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.key ? theme.colors.primary : theme.colors.onSurface}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.activeTabText,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverviewTab()}
      {activeTab === 'predictions' && renderPredictionsTab()}
      {activeTab === 'history' && renderHistoryTab()}
      {activeTab === 'facilities' && renderFacilitiesTab()}
    </View>
  );
};

// Helper functions
const getAQIColor = (aqi: number) => {
  if (aqi <= 50) return '#4CAF50'; // Good
  if (aqi <= 100) return '#FFC107'; // Moderate
  if (aqi <= 150) return '#FF9800'; // Unhealthy for sensitive groups
  if (aqi <= 200) return '#F44336'; // Unhealthy
  if (aqi <= 300) return '#9C27B0'; // Very unhealthy
  return '#607D8B'; // Hazardous
};

const getAQIDescription = (aqi: number) => {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
};

const getConfidenceColor = (confidence: number) => {
  if (confidence >= 80) return '#4CAF50';
  if (confidence >= 60) return '#FFC107';
  if (confidence >= 40) return '#FF9800';
  return '#F44336';
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  closeButton: {
    marginRight: 16,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#6200EE',
  },
  tabText: {
    fontSize: 12,
    marginLeft: 4,
    color: '#666',
  },
  activeTabText: {
    color: '#6200EE',
    fontWeight: 'bold',
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    marginBottom: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  // Overview tab styles
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  congestionLevel: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metric: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
  incidentAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  incidentText: {
    marginLeft: 8,
    color: '#F44336',
    fontWeight: 'bold',
  },
  weatherGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  weatherItem: {
    alignItems: 'center',
    width: '48%',
    marginBottom: 16,
  },
  weatherLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  weatherValue: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  airQualitySection: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  aqiContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  aqiValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  aqiLabel: {
    fontSize: 12,
    color: '#666',
  },
  aqiDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  // Predictions tab styles
  predictionTimeframe: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  predictionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  predictionItem: {
    alignItems: 'center',
    width: '48%',
    marginBottom: 16,
  },
  predictionLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  predictionValue: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  confidenceContainer: {
    marginTop: 16,
  },
  confidenceLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  confidenceBar: {
    height: 8,
    borderRadius: 4,
  },
  confidenceValue: {
    textAlign: 'center',
    marginTop: 4,
    fontSize: 12,
    color: '#666',
  },
  factorsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  factorChip: {
    margin: 4,
  },
  factorText: {
    fontSize: 12,
  },
  noFactorsText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  // History tab styles
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  historyTime: {
    fontSize: 12,
    color: '#666',
    width: 80,
  },
  historyMetrics: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  historyMetric: {
    fontSize: 12,
    textAlign: 'center',
    flex: 1,
  },
  // Facilities tab styles
  facilityGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  facilityItem: {
    alignItems: 'center',
  },
  facilityLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  facilityValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 2,
  },
  statusGrid: {
    marginTop: 16,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  statusLabel: {
    fontSize: 14,
    flex: 1,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default IntersectionDetails;