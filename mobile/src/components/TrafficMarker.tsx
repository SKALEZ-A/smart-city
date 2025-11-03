import React from 'react';
import { View, StyleSheet, Text } from 'react-native';

interface TrafficMarkerProps {
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  vehicleCount: number;
  isSelected?: boolean;
}

const TrafficMarker: React.FC<TrafficMarkerProps> = ({
  congestionLevel,
  vehicleCount,
  isSelected = false,
}) => {
  const getMarkerColor = (): string => {
    switch (congestionLevel) {
      case 'low': return '#4CAF50';     // Green
      case 'medium': return '#FF9800';  // Orange
      case 'high': return '#F44336';    // Red
      case 'severe': return '#9C27B0';  // Purple
      default: return '#9E9E9E';        // Gray
    }
  };

  const getMarkerSize = (): number => {
    // Size based on vehicle count
    const baseSize = 20;
    const scaleFactor = Math.min(vehicleCount / 20, 2); // Max 2x scale
    return baseSize + (baseSize * scaleFactor * 0.5);
  };

  const getCongestionEmoji = (): string => {
    switch (congestionLevel) {
      case 'low': return '🟢';
      case 'medium': return '🟡';
      case 'high': return '🔴';
      case 'severe': return '🟣';
      default: return '⚪';
    }
  };

  const markerSize = getMarkerSize();
  const markerColor = getMarkerColor();

  return (
    <View style={styles.container}>
      {/* Outer ring for selection */}
      {isSelected && (
        <View
          style={[
            styles.selectionRing,
            { width: markerSize + 16, height: markerSize + 16 }
          ]}
        />
      )}

      {/* Main marker */}
      <View
        style={[
          styles.marker,
          {
            width: markerSize,
            height: markerSize,
            backgroundColor: markerColor,
            borderWidth: isSelected ? 3 : 2,
          }
        ]}
      >
        {/* Congestion indicator */}
        <Text style={styles.emoji}>
          {getCongestionEmoji()}
        </Text>

        {/* Vehicle count (show only if significant) */}
        {vehicleCount > 15 && (
          <View style={styles.countContainer}>
            <Text style={styles.countText}>
              {vehicleCount > 99 ? '99+' : vehicleCount}
            </Text>
          </View>
        )}
      </View>

      {/* Pulse animation for high congestion */}
      {(congestionLevel === 'high' || congestionLevel === 'severe') && (
        <View
          style={[
            styles.pulseRing,
            {
              width: markerSize + 20,
              height: markerSize + 20,
              borderColor: markerColor,
            }
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionRing: {
    position: 'absolute',
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#007AFF',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  marker: {
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderColor: '#fff',
  },
  emoji: {
    fontSize: 12,
    textAlign: 'center',
  },
  countContainer: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    minWidth: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  countText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  pulseRing: {
    position: 'absolute',
    borderRadius: 50,
    borderWidth: 2,
    opacity: 0.6,
    // Animation would be added here with react-native-reanimated
  },
});

export default TrafficMarker;
