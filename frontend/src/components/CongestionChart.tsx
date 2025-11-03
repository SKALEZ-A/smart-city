import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ComposedChart
} from 'recharts';
import { TrafficData } from '../types/traffic';
import { format, parseISO } from 'date-fns';

interface CongestionChartProps {
  data: TrafficData[];
  selectedMetrics: string[];
  dateRange: { start: Date; end: Date };
  title?: string;
  chartType?: 'line' | 'bar' | 'area' | 'composed';
  height?: number;
  showLegend?: boolean;
}

export const CongestionChart: React.FC<CongestionChartProps> = ({
  data,
  selectedMetrics,
  dateRange,
  title = 'Traffic Congestion Trends',
  chartType = 'composed',
  height = 400,
  showLegend = true
}) => {
  // Process data for charting
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Group data by timestamp (rounded to nearest 5 minutes)
    const groupedData = data.reduce((acc, item) => {
      const timestamp = new Date(item.timestamp);
      const roundedTime = new Date(
        Math.floor(timestamp.getTime() / (5 * 60 * 1000)) * (5 * 60 * 1000)
      );
      const timeKey = roundedTime.toISOString();

      if (!acc[timeKey]) {
        acc[timeKey] = {
          timestamp: timeKey,
          vehicleCount: [],
          averageSpeed: [],
          travelTime: [],
          congestionLevel: [],
          intersections: new Set()
        };
      }

      // Collect values for averaging
      if (selectedMetrics.includes('vehicleCount')) {
        acc[timeKey].vehicleCount.push(item.vehicleCount);
      }
      if (selectedMetrics.includes('averageSpeed')) {
        acc[timeKey].averageSpeed.push(item.averageSpeed);
      }
      if (selectedMetrics.includes('travelTime')) {
        acc[timeKey].travelTime.push(item.travelTime);
      }
      if (selectedMetrics.includes('congestionLevel')) {
        acc[timeKey].congestionLevel.push(getCongestionValue(item.congestionLevel));
      }

      acc[timeKey].intersections.add(item.intersectionId);

      return acc;
    }, {} as Record<string, any>);

    // Convert to array and calculate averages
    return Object.values(groupedData)
      .map((item: any) => ({
        timestamp: item.timestamp,
        time: format(parseISO(item.timestamp), 'HH:mm'),
        fullTime: format(parseISO(item.timestamp), 'MMM dd, HH:mm'),
        vehicleCount: item.vehicleCount.length > 0
          ? Math.round(item.vehicleCount.reduce((a: number, b: number) => a + b, 0) / item.vehicleCount.length)
          : 0,
        averageSpeed: item.averageSpeed.length > 0
          ? Math.round(item.averageSpeed.reduce((a: number, b: number) => a + b, 0) / item.averageSpeed.length)
          : 0,
        travelTime: item.travelTime.length > 0
          ? Math.round(item.travelTime.reduce((a: number, b: number) => a + b, 0) / item.travelTime.length)
          : 0,
        congestionLevel: item.congestionLevel.length > 0
          ? item.congestionLevel.reduce((a: number, b: number) => a + b, 0) / item.congestionLevel.length
          : 0,
        intersectionCount: item.intersections.size
      }))
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(-50); // Show last 50 data points for performance
  }, [data, selectedMetrics]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {
                entry.dataKey === 'congestionLevel'
                  ? getCongestionLabel(entry.value)
                  : entry.dataKey === 'vehicleCount' || entry.dataKey === 'travelTime'
                  ? entry.value.toLocaleString()
                  : `${entry.value}${entry.dataKey === 'averageSpeed' ? ' km/h' : ''}`
              }
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Color schemes for different metrics
  const getMetricColor = (metric: string) => {
    const colors = {
      vehicleCount: '#3B82F6',
      averageSpeed: '#10B981',
      travelTime: '#F59E0B',
      congestionLevel: '#EF4444'
    };
    return colors[metric as keyof typeof colors] || '#6B7280';
  };

  // Render appropriate chart based on type
  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 20 }
    };

    switch (chartType) {
      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="time"
              stroke="#6B7280"
              fontSize={12}
              tick={{ fill: '#6B7280' }}
            />
            <YAxis stroke="#6B7280" fontSize={12} tick={{ fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            {selectedMetrics.map(metric => (
              <Bar
                key={metric}
                dataKey={metric}
                fill={getMetricColor(metric)}
                name={getMetricLabel(metric)}
                radius={[2, 2, 0, 0]}
              />
            ))}
          </BarChart>
        );

      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="time"
              stroke="#6B7280"
              fontSize={12}
              tick={{ fill: '#6B7280' }}
            />
            <YAxis stroke="#6B7280" fontSize={12} tick={{ fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            {selectedMetrics.map(metric => (
              <Area
                key={metric}
                type="monotone"
                dataKey={metric}
                stackId="1"
                stroke={getMetricColor(metric)}
                fill={getMetricColor(metric)}
                fillOpacity={0.6}
                name={getMetricLabel(metric)}
              />
            ))}
          </AreaChart>
        );

      case 'line':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="time"
              stroke="#6B7280"
              fontSize={12}
              tick={{ fill: '#6B7280' }}
            />
            <YAxis stroke="#6B7280" fontSize={12} tick={{ fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            {selectedMetrics.map(metric => (
              <Line
                key={metric}
                type="monotone"
                dataKey={metric}
                stroke={getMetricColor(metric)}
                strokeWidth={2}
                dot={{ fill: getMetricColor(metric), strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: getMetricColor(metric), strokeWidth: 2 }}
                name={getMetricLabel(metric)}
              />
            ))}
          </LineChart>
        );

      case 'composed':
      default:
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="time"
              stroke="#6B7280"
              fontSize={12}
              tick={{ fill: '#6B7280' }}
            />
            <YAxis stroke="#6B7280" fontSize={12} tick={{ fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}

            {/* Vehicle count as bar */}
            {selectedMetrics.includes('vehicleCount') && (
              <Bar
                dataKey="vehicleCount"
                fill="#3B82F6"
                name="Vehicle Count"
                radius={[2, 2, 0, 0]}
              />
            )}

            {/* Speed and travel time as lines */}
            {selectedMetrics.includes('averageSpeed') && (
              <Line
                type="monotone"
                dataKey="averageSpeed"
                stroke="#10B981"
                strokeWidth={2}
                name="Average Speed (km/h)"
                dot={false}
              />
            )}

            {selectedMetrics.includes('travelTime') && (
              <Line
                type="monotone"
                dataKey="travelTime"
                stroke="#F59E0B"
                strokeWidth={2}
                name="Travel Time (sec)"
                dot={false}
              />
            )}

            {/* Congestion as area */}
            {selectedMetrics.includes('congestionLevel') && (
              <Area
                type="monotone"
                dataKey="congestionLevel"
                stroke="#EF4444"
                fill="#EF4444"
                fillOpacity={0.2}
                name="Congestion Level"
              />
            )}
          </ComposedChart>
        );
    }
  };

  if (!chartData || chartData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No data available for the selected time range
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">
            {chartData.length} data points
          </span>
          <span className="text-sm text-gray-600">
            {new Set(chartData.map(d => d.intersectionCount)).size} intersections
          </span>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex flex-wrap gap-2">
          {selectedMetrics.map(metric => (
            <div
              key={metric}
              className="flex items-center px-3 py-1 rounded-full text-xs font-medium"
              style={{
                backgroundColor: `${getMetricColor(metric)}20`,
                color: getMetricColor(metric)
              }}
            >
              <div
                className="w-2 h-2 rounded-full mr-2"
                style={{ backgroundColor: getMetricColor(metric) }}
              />
              {getMetricLabel(metric)}
            </div>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Summary Statistics */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
        {selectedMetrics.map(metric => {
          const values = chartData.map(d => d[metric]).filter(v => v !== null && v !== undefined);
          const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
          const max = values.length > 0 ? Math.max(...values) : 0;
          const min = values.length > 0 ? Math.min(...values) : 0;

          return (
            <div key={metric} className="text-center">
              <div className="text-xs text-gray-600 uppercase tracking-wide">
                {getMetricLabel(metric)}
              </div>
              <div className="text-lg font-semibold text-gray-900">
                {metric === 'congestionLevel'
                  ? getCongestionLabel(avg)
                  : metric === 'vehicleCount' || metric === 'travelTime'
                  ? Math.round(avg).toLocaleString()
                  : `${Math.round(avg)}${metric === 'averageSpeed' ? ' km/h' : ''}`
                }
              </div>
              <div className="text-xs text-gray-500">
                {min !== max ? `${Math.round(min)} - ${Math.round(max)}` : 'No variation'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Helper functions
function getCongestionValue(level: string): number {
  const values = { low: 1, medium: 2, high: 3, severe: 4 };
  return values[level as keyof typeof values] || 0;
}

function getCongestionLabel(value: number): string {
  if (value < 1.5) return 'Low';
  if (value < 2.5) return 'Medium';
  if (value < 3.5) return 'High';
  return 'Severe';
}

function getMetricLabel(metric: string): string {
  const labels = {
    vehicleCount: 'Vehicle Count',
    averageSpeed: 'Average Speed (km/h)',
    travelTime: 'Travel Time (sec)',
    congestionLevel: 'Congestion Level'
  };
  return labels[metric as keyof typeof labels] || metric;
}

export default CongestionChart;
