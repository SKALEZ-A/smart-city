import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrafficData } from '../types/traffic';
import { getTrafficColor, getCongestionIcon } from '../utils/trafficUtils';

interface TrafficInfoCardProps {
  trafficData: TrafficData;
  onPress?: () => void;
  showDetails?: boolean;
  animate?: boolean;
}

export const TrafficInfoCard: React.FC<TrafficInfoCardProps> = ({
  trafficData,
  onPress,
  showDetails = false,
  animate = true
}) => {
  const [animatedValue] = useState(new Animated.Value(0));
  const [expanded, setExpanded] = useState(showDetails);

  useEffect(() => {
    if (animate) {
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [animate, animatedValue]);

  const handlePress = () => {
    setExpanded(!expanded);
    onPress?.();
  };

  const cardStyle = animate ? {
    opacity: animatedValue,
    transform: [{
      translateY: animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [20, 0],
      }),
    }],
  } : {};

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <Animated.View style={[styles.container, cardStyle]}>
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: getTrafficColor(trafficData.congestionLevel) }]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Ionicons
              name={getCongestionIcon(trafficData.congestionLevel)}
              size={24}
              color={getTrafficColor(trafficData.congestionLevel)}
            />
            <View style={styles.headerText}>
              <Text style={styles.intersectionName}>
                Intersection {trafficData.intersectionId.split('-').pop()}
              </Text>
              <Text style={styles.timestamp}>
                {getTimeAgo(trafficData.timestamp)}
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={[styles.congestionBadge, {
              backgroundColor: getTrafficColor(trafficData.congestionLevel) + '20',
              color: getTrafficColor(trafficData.congestionLevel)
            }]}>
              {trafficData.congestionLevel.toUpperCase()}
            </Text>
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="#6B7280"
            />
          </View>
        </View>

        {/* Main Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{trafficData.vehicleCount}</Text>
            <Text style={styles.statLabel}>Vehicles</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{trafficData.averageSpeed}</Text>
            <Text style={styles.statLabel}>km/h</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{trafficData.travelTime}</Text>
            <Text style={styles.statLabel}>sec</Text>
          </View>
        </View>

        {/* Expanded Details */}
        {expanded && (
          <Animated.View
            style={[styles.detailsContainer, {
              opacity: animatedValue,
              transform: [{
                translateY: animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              }],
            }]}
          >
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Traffic Flow</Text>
              <View style={styles.detailGrid}>
                <View style={styles.detailItem}>
                  <Ionicons name="car" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    Queue: {trafficData.queueLength}m
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="time" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    Travel: {trafficData.travelTime}s
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Weather Conditions</Text>
              <View style={styles.detailGrid}>
                <View style={styles.detailItem}>
                  <Ionicons name="thermometer" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {trafficData.temperature}°C
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="water" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {trafficData.humidity}%
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="speedometer" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {trafficData.windSpeed} km/h
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="rainy" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {trafficData.precipitation} mm/h
                  </Text>
                </View>
              </View>
            </View>

            {trafficData.incidentDetected && (
              <View style={styles.incidentAlert}>
                <Ionicons name="warning" size={20} color="#EF4444" />
                <View style={styles.incidentText}>
                  <Text style={styles.incidentTitle}>Incident Detected</Text>
                  <Text style={styles.incidentDescription}>
                    Type: {trafficData.incidentType || 'Unknown'}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Air Quality</Text>
              <View style={styles.airQualityContainer}>
                <View style={styles.airQualityItem}>
                  <Text style={styles.airQualityLabel}>PM2.5</Text>
                  <Text style={styles.airQualityValue}>
                    {trafficData.airQualityData?.pm25 || 0} µg/m³
                  </Text>
                </View>
                <View style={styles.airQualityItem}>
                  <Text style={styles.airQualityLabel}>AQI</Text>
                  <Text style={[styles.airQualityValue, {
                    color: getAQIColor(trafficData.airQualityData?.aqi || 0)
                  }]}>
                    {trafficData.airQualityData?.aqi || 0}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Environmental Impact</Text>
              <View style={styles.environmentalGrid}>
                <View style={styles.environmentalItem}>
                  <Ionicons name="flash" size={16} color="#F59E0B" />
                  <Text style={styles.environmentalValue}>
                    {trafficData.energyConsumption?.toFixed(1) || 0} kWh
                  </Text>
                  <Text style={styles.environmentalLabel}>Energy</Text>
                </View>
                <View style={styles.environmentalItem}>
                  <Ionicons name="leaf" size={16} color="#10B981" />
                  <Text style={styles.environmentalValue}>
                    {trafficData.carbonEmissions?.toFixed(1) || 0} kg
                  </Text>
                  <Text style={styles.environmentalLabel}>CO₂</Text>
                </View>
                <View style={styles.environmentalItem}>
                  <Ionicons name="volume-high" size={16} color="#8B5CF6" />
                  <Text style={styles.environmentalValue}>
                    {trafficData.noiseLevel || 0} dB
                  </Text>
                  <Text style={styles.environmentalLabel}>Noise</Text>
                </View>
              </View>
            </View>

            {trafficData.predictiveData && (
              <View style={styles.predictionSection}>
                <Text style={styles.detailSectionTitle}>Traffic Prediction</Text>
                <View style={styles.predictionGrid}>
                  <View style={styles.predictionItem}>
                    <Text style={styles.predictionLabel}>Next Hour</Text>
                    <Text style={[styles.predictionValue, {
                      color: getTrafficColor(trafficData.predictiveData.predictedCongestion || 'low')
                    }]}>
                      {trafficData.predictiveData.predictedCongestion?.toUpperCase() || 'UNKNOWN'}
                    </Text>
                  </View>
                  <View style={styles.predictionItem}>
                    <Text style={styles.predictionLabel}>Travel Time</Text>
                    <Text style={styles.predictionValue}>
                      {trafficData.predictiveData.predictedTravelTime || 0}s
                    </Text>
                  </View>
                  <View style={styles.predictionItem}>
                    <Text style={styles.predictionLabel}>Confidence</Text>
                    <Text style={[styles.predictionValue, {
                      color: trafficData.predictiveData.confidence > 80 ? '#10B981' :
                             trafficData.predictiveData.confidence > 60 ? '#F59E0B' : '#EF4444'
                    }]}>
                      {trafficData.predictiveData.confidence || 0}%
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </Animated.View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const getAQIColor = (aqi: number): string => {
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#F59E0B';
  if (aqi <= 150) return '#EF4444';
  if (aqi <= 200) return '#7C2D12';
  return '#581C87';
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerText: {
    marginLeft: 12,
    flex: 1,
  },
  intersectionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  congestionBadge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E5E7EB',
  },
  detailsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  detailSection: {
    marginBottom: 16,
  },
  detailSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#4B5563',
    marginLeft: 6,
  },
  incidentAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  incidentText: {
    marginLeft: 10,
    flex: 1,
  },
  incidentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
  },
  incidentDescription: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 2,
  },
  airQualityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  airQualityItem: {
    alignItems: 'center',
    flex: 1,
  },
  airQualityLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  airQualityValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  environmentalGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  environmentalItem: {
    alignItems: 'center',
    flex: 1,
  },
  environmentalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 4,
  },
  environmentalLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  predictionSection: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  predictionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  predictionItem: {
    alignItems: 'center',
    flex: 1,
  },
  predictionLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  predictionValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});

export default TrafficInfoCard;