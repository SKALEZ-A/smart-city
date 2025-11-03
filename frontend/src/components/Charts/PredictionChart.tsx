import React, { useState, useEffect, useRef } from 'react';

interface PredictionData {
  timestamp: Date;
  predictedCongestion: number;
  actualCongestion?: number;
  confidence: number;
  factors: {
    weather: number;
    timeOfDay: number;
    historical: number;
    events: number;
  };
}

interface PredictionChartProps {
  predictions: PredictionData[] | null;
  loading: boolean;
  timeRange: '1h' | '24h' | '7d';
}

export const PredictionChart: React.FC<PredictionChartProps> = ({
  predictions,
  loading,
  timeRange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [chartType, setChartType] = useState<'line' | 'area' | 'bar'>('line');
  const [showConfidence, setShowConfidence] = useState(true);
  const [showActual, setShowActual] = useState(true);

  // Mock data for demonstration
  const mockPredictions: PredictionData[] = Array.from({ length: 24 }, (_, i) => ({
    timestamp: new Date(Date.now() + i * 60 * 60 * 1000),
    predictedCongestion: Math.random() * 100,
    actualCongestion: Math.random() * 100,
    confidence: Math.random() * 100,
    factors: {
      weather: Math.random(),
      timeOfDay: Math.random(),
      historical: Math.random(),
      events: Math.random(),
    },
  }));

  const chartData = predictions || mockPredictions;

  useEffect(() => {
    if (!canvasRef.current || loading) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Chart dimensions
    const padding = 60;
    const chartWidth = rect.width - padding * 2;
    const chartHeight = rect.height - padding * 2;

    // Find data range
    const maxCongestion = Math.max(...chartData.map(d => Math.max(d.predictedCongestion, d.actualCongestion || 0)));
    const minCongestion = Math.min(...chartData.map(d => Math.min(d.predictedCongestion, d.actualCongestion || 0)));

    // Draw grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;

    // Horizontal grid lines
    for (let i = 0; i <= 5; i++) {
      const y = padding + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(rect.width - padding, y);
      ctx.stroke();

      // Y-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round((maxCongestion - minCongestion) * (5 - i) / 5 + minCongestion)}%`, padding - 10, y + 4);
    }

    // Vertical grid lines
    for (let i = 0; i <= chartData.length - 1; i += Math.ceil(chartData.length / 6)) {
      const x = padding + (chartWidth / (chartData.length - 1)) * i;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, rect.height - padding);
      ctx.stroke();

      // X-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.textAlign = 'center';
      const time = chartData[i].timestamp;
      const timeStr = timeRange === '1h' ? time.getMinutes() + 'm' :
                     timeRange === '24h' ? time.getHours() + ':00' :
                     time.toLocaleDateString();
      ctx.fillText(timeStr, x, rect.height - padding + 20);
    }

    // Draw confidence bands
    if (showConfidence) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.beginPath();
      chartData.forEach((point, i) => {
        const x = padding + (chartWidth / (chartData.length - 1)) * i;
        const y = padding + chartHeight - ((point.predictedCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;
        const confidenceHeight = (point.confidence / 100) * 20; // Confidence band height

        if (i === 0) {
          ctx.moveTo(x, y - confidenceHeight);
        } else {
          ctx.lineTo(x, y - confidenceHeight);
        }
      });
      for (let i = chartData.length - 1; i >= 0; i--) {
        const point = chartData[i];
        const x = padding + (chartWidth / (chartData.length - 1)) * i;
        const y = padding + chartHeight - ((point.predictedCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;
        const confidenceHeight = (point.confidence / 100) * 20;

        ctx.lineTo(x, y + confidenceHeight);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Draw predicted line
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    chartData.forEach((point, i) => {
      const x = padding + (chartWidth / (chartData.length - 1)) * i;
      const y = padding + chartHeight - ((point.predictedCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    // Draw actual line
    if (showActual) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      chartData.forEach((point, i) => {
        if (point.actualCongestion !== undefined) {
          const x = padding + (chartWidth / (chartData.length - 1)) * i;
          const y = padding + chartHeight - ((point.actualCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();
    }

    // Draw data points
    chartData.forEach((point, i) => {
      const x = padding + (chartWidth / (chartData.length - 1)) * i;
      const predictedY = padding + chartHeight - ((point.predictedCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;

      // Predicted point
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(x, predictedY, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Actual point
      if (point.actualCongestion !== undefined && showActual) {
        const actualY = padding + chartHeight - ((point.actualCongestion - minCongestion) / (maxCongestion - minCongestion)) * chartHeight;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(x, actualY, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    });

  }, [chartData, chartType, showConfidence, showActual, loading, timeRange]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const padding = 60;
    const chartWidth = rect.width - padding * 2;

    const pointIndex = Math.round(((x - padding) / chartWidth) * (chartData.length - 1));
    setSelectedPoint(pointIndex >= 0 && pointIndex < chartData.length ? pointIndex : null);
  };

  if (loading) {
    return (
      <div className="prediction-chart loading">
        <div className="chart-placeholder">
          <div className="loading-spinner"></div>
          <p>Loading predictions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prediction-chart">
      {/* Chart Controls */}
      <div className="chart-controls">
        <div className="control-group">
          <button
            onClick={() => setChartType('line')}
            className={`chart-type-btn ${chartType === 'line' ? 'active' : ''}`}
          >
            Line
          </button>
          <button
            onClick={() => setChartType('area')}
            className={`chart-type-btn ${chartType === 'area' ? 'active' : ''}`}
          >
            Area
          </button>
          <button
            onClick={() => setChartType('bar')}
            className={`chart-type-btn ${chartType === 'bar' ? 'active' : ''}`}
          >
            Bar
          </button>
        </div>

        <div className="control-group">
          <label>
            <input
              type="checkbox"
              checked={showConfidence}
              onChange={(e) => setShowConfidence(e.target.checked)}
            />
            Confidence Bands
          </label>
          <label>
            <input
              type="checkbox"
              checked={showActual}
              onChange={(e) => setShowActual(e.target.checked)}
            />
            Actual Data
          </label>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="chart-container">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="prediction-canvas"
        />
      </div>

      {/* Chart Legend */}
      <div className="chart-legend">
        <div className="legend-item">
          <div className="legend-color predicted"></div>
          <span>Predicted Congestion</span>
        </div>
        {showActual && (
          <div className="legend-item">
            <div className="legend-color actual"></div>
            <span>Actual Congestion</span>
          </div>
        )}
        {showConfidence && (
          <div className="legend-item">
            <div className="legend-color confidence"></div>
            <span>Confidence Interval</span>
          </div>
        )}
      </div>

      {/* Selected Point Details */}
      {selectedPoint !== null && (
        <div className="point-details">
          <div className="point-header">
            <h4>Point Details</h4>
            <span className="point-time">
              {chartData[selectedPoint].timestamp.toLocaleString()}
            </span>
          </div>

          <div className="point-metrics">
            <div className="metric">
              <span className="metric-label">Predicted:</span>
              <span className="metric-value">
                {Math.round(chartData[selectedPoint].predictedCongestion)}%
              </span>
            </div>
            {chartData[selectedPoint].actualCongestion !== undefined && (
              <div className="metric">
                <span className="metric-label">Actual:</span>
                <span className="metric-value">
                  {Math.round(chartData[selectedPoint].actualCongestion)}%
                </span>
              </div>
            )}
            <div className="metric">
              <span className="metric-label">Confidence:</span>
              <span className="metric-value">
                {Math.round(chartData[selectedPoint].confidence)}%
              </span>
            </div>
          </div>

          <div className="point-factors">
            <h5>Contributing Factors</h5>
            <div className="factors-grid">
              <div className="factor">
                <span className="factor-label">Weather:</span>
                <span className="factor-value">
                  {Math.round(chartData[selectedPoint].factors.weather * 100)}%
                </span>
              </div>
              <div className="factor">
                <span className="factor-label">Time of Day:</span>
                <span className="factor-value">
                  {Math.round(chartData[selectedPoint].factors.timeOfDay * 100)}%
                </span>
              </div>
              <div className="factor">
                <span className="factor-label">Historical:</span>
                <span className="factor-value">
                  {Math.round(chartData[selectedPoint].factors.historical * 100)}%
                </span>
              </div>
              <div className="factor">
                <span className="factor-label">Events:</span>
                <span className="factor-value">
                  {Math.round(chartData[selectedPoint].factors.events * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
