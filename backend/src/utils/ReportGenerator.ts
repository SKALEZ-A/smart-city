import { AnalyticsResult } from '../services/analyticsService';
import { TrafficData } from '../models/TrafficData';
import { Incident } from '../models/Incident';
import logger from './logger';
import * as fs from 'fs';
import * as path from 'path';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';
import * as PDFDocument from 'pdfkit';

export interface ReportConfig {
  title: string;
  subtitle?: string;
  author: string;
  dateRange: { start: Date; end: Date };
  includeCharts: boolean;
  includeRawData: boolean;
  format: 'pdf' | 'html' | 'json';
  theme: 'light' | 'dark';
}

export interface GeneratedReport {
  filename: string;
  filePath: string;
  fileSize: number;
  generationTime: number;
  charts: Array<{
    name: string;
    data: Buffer;
    type: 'png' | 'svg';
  }>;
  metadata: {
    title: string;
    createdAt: Date;
    dataPoints: number;
    dateRange: { start: Date; end: Date };
  };
}

export interface ReportSection {
  title: string;
  content: string;
  charts?: Array<{
    title: string;
    data: any;
    type: 'line' | 'bar' | 'pie' | 'scatter';
  }>;
  tables?: Array<{
    title: string;
    headers: string[];
    rows: Array<Array<string | number>>;
  }>;
}

export class ReportGenerator {
  private chartGenerator: ChartJSNodeCanvas;
  private reportsDir: string;

  constructor() {
    this.chartGenerator = new ChartJSNodeCanvas({
      width: 800,
      height: 600,
      chartCallback: (ChartJS) => {
        ChartJS.defaults.responsive = true;
        ChartJS.defaults.maintainAspectRatio = false;
      }
    });

    this.reportsDir = path.join(process.cwd(), 'reports');
    this.ensureReportsDir();
  }

  /**
   * Generate a comprehensive analytics report
   */
  async generateReport(
    reportType: 'traffic_summary' | 'congestion_analysis' | 'environmental_impact' | 'performance_metrics',
    analytics: AnalyticsResult,
    dateRange: { start: Date; end: Date },
    config?: Partial<ReportConfig>
  ): Promise<GeneratedReport> {
    try {
      const startTime = Date.now();

      const reportConfig: ReportConfig = {
        title: this.getReportTitle(reportType),
        subtitle: `Generated on ${new Date().toLocaleDateString()}`,
        author: 'Smart City Traffic Optimizer',
        dateRange,
        includeCharts: true,
        includeRawData: false,
        format: 'pdf',
        theme: 'light',
        ...config
      };

      logger.info(`Generating ${reportType} report`, {
        dateRange,
        format: reportConfig.format,
        includeCharts: reportConfig.includeCharts
      });

      // Generate report sections based on type
      const sections = await this.generateReportSections(reportType, analytics, reportConfig);

      // Generate charts if requested
      const charts = reportConfig.includeCharts
        ? await this.generateReportCharts(sections, reportConfig.theme)
        : [];

      // Generate the report file
      const report = await this.generateReportFile(sections, charts, reportConfig);

      const generationTime = Date.now() - startTime;

      logger.info(`Report generated successfully`, {
        filename: report.filename,
        fileSize: report.fileSize,
        generationTime: `${generationTime}ms`
      });

      return {
        ...report,
        generationTime,
        metadata: {
          title: reportConfig.title,
          createdAt: new Date(),
          dataPoints: analytics.summary.totalRecords,
          dateRange
        }
      };

    } catch (error) {
      logger.error('Error generating report:', error);
      throw new Error('Report generation failed');
    }
  }

  /**
   * Generate PDF report with charts
   */
  async generatePDFReport(
    analytics: AnalyticsResult,
    query: any
  ): Promise<Buffer> {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {});

      // Title page
      doc.fontSize(24).text('Traffic Analytics Report', { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
      doc.moveDown(2);

      // Executive Summary
      doc.fontSize(18).text('Executive Summary');
      doc.moveDown();
      doc.fontSize(12)
        .text(`Analysis period: ${query.dateRange.start.toLocaleDateString()} to ${query.dateRange.end.toLocaleDateString()}`)
        .text(`Total data points analyzed: ${analytics.summary.totalRecords}`)
        .text(`Intersections analyzed: ${analytics.summary.intersectionsAnalyzed}`)
        .text(`Data quality score: ${analytics.summary.dataQuality}%`);

      // Key Metrics
      doc.addPage();
      doc.fontSize(18).text('Key Metrics');
      doc.moveDown();

      const metrics = analytics.metrics;
      doc.fontSize(12)
        .text(`Average Vehicle Count: ${metrics.vehicleCount.mean.toFixed(1)}`)
        .text(`Average Speed: ${metrics.averageSpeed.mean.toFixed(1)} km/h`)
        .text(`Congestion Distribution: ${Object.entries(metrics.congestionLevel.distribution).map(([level, count]) => `${level}: ${count}`).join(', ')}`)
        .text(`Total Incidents: ${metrics.incidents.totalIncidents}`);

      // Trends
      doc.addPage();
      doc.fontSize(18).text('Traffic Trends');
      doc.moveDown();

      analytics.trends.forEach(trend => {
        doc.fontSize(14).text(trend.metric.replace(/([A-Z])/g, ' $1').toLowerCase());
        doc.fontSize(12)
          .text(`Direction: ${trend.direction}`)
          .text(`Magnitude: ${trend.magnitude}`)
          .text(`Confidence: ${trend.confidence}%`)
          .text(`Influencing factors: ${trend.influencingFactors.join(', ')}`);
        doc.moveDown();
      });

      // Recommendations
      doc.addPage();
      doc.fontSize(18).text('Recommendations');
      doc.moveDown();

      analytics.recommendations.forEach((rec, index) => {
        doc.fontSize(12).text(`${index + 1}. ${rec}`);
        doc.moveDown(0.5);
      });

      doc.end();

      return new Promise((resolve) => {
        doc.on('end', () => {
          resolve(Buffer.concat(buffers));
        });
      });

    } catch (error) {
      logger.error('Error generating PDF report:', error);
      throw new Error('PDF report generation failed');
    }
  }

  /**
   * Generate HTML report
   */
  async generateHTMLReport(
    sections: ReportSection[],
    charts: GeneratedReport['charts'],
    config: ReportConfig
  ): Promise<string> {
    try {
      const chartHtml = charts.map(chart =>
        `<div class="chart-container">
          <h3>${chart.name}</h3>
          <img src="data:image/png;base64,${chart.data.toString('base64')}" alt="${chart.name}" />
        </div>`
      ).join('');

      const sectionsHtml = sections.map(section => `
        <div class="section">
          <h2>${section.title}</h2>
          <div class="content">${section.content}</div>
          ${section.tables ? section.tables.map(table => `
            <div class="table-container">
              <h4>${table.title}</h4>
              <table>
                <thead>
                  <tr>${table.headers.map(h => `<th>${h}</th>`).join('')}</tr>
                </thead>
                <tbody>
                  ${table.rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          `).join('') : ''}
        </div>
      `).join('');

      const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${config.title}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; background: ${config.theme === 'dark' ? '#1a1a1a' : '#ffffff'}; color: ${config.theme === 'dark' ? '#ffffff' : '#000000'}; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
            .section { margin-bottom: 40px; }
            .chart-container { margin: 20px 0; text-align: center; }
            .chart-container img { max-width: 100%; height: auto; }
            .table-container { margin: 20px 0; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            h1, h2, h3 { color: #333; }
            .summary { background: #f9f9f9; padding: 20px; border-radius: 8px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${config.title}</h1>
            ${config.subtitle ? `<p>${config.subtitle}</p>` : ''}
            <p><strong>Author:</strong> ${config.author}</p>
            <p><strong>Date Range:</strong> ${config.dateRange.start.toLocaleDateString()} - ${config.dateRange.end.toLocaleDateString()}</p>
          </div>

          ${sectionsHtml}
          ${chartHtml}
        </body>
        </html>
      `;

      return html;

    } catch (error) {
      logger.error('Error generating HTML report:', error);
      throw new Error('HTML report generation failed');
    }
  }

  // Private helper methods
  private async generateReportSections(
    reportType: string,
    analytics: AnalyticsResult,
    config: ReportConfig
  ): Promise<ReportSection[]> {
    const sections: ReportSection[] = [];

    switch (reportType) {
      case 'traffic_summary':
        sections.push(
          {
            title: 'Executive Summary',
            content: this.generateExecutiveSummary(analytics)
          },
          {
            title: 'Traffic Metrics',
            content: this.generateMetricsSummary(analytics.metrics),
            charts: [
              {
                title: 'Vehicle Count Over Time',
                data: this.prepareVehicleCountChart(analytics),
                type: 'line'
              },
              {
                title: 'Congestion Distribution',
                data: this.prepareCongestionChart(analytics.metrics.congestionLevel),
                type: 'pie'
              }
            ],
            tables: [
              {
                title: 'Traffic Statistics',
                headers: ['Metric', 'Mean', 'Median', 'Std Dev', 'Min', 'Max'],
                rows: [
                  ['Vehicle Count', ...this.formatStats(analytics.metrics.vehicleCount)],
                  ['Average Speed', ...this.formatStats(analytics.metrics.averageSpeed)],
                  ['Travel Time', ...this.formatStats(analytics.metrics.travelTime)]
                ]
              }
            ]
          },
          {
            title: 'Trends Analysis',
            content: this.generateTrendsSummary(analytics.trends),
            charts: [
              {
                title: 'Traffic Trends',
                data: this.prepareTrendsChart(analytics.trends),
                type: 'bar'
              }
            ]
          },
          {
            title: 'Incidents & Anomalies',
            content: this.generateIncidentsSummary(analytics.metrics.incidents, analytics.anomalies),
            tables: [
              {
                title: 'Incident Types',
                headers: ['Type', 'Count', 'Percentage'],
                rows: Object.entries(analytics.metrics.incidents.byType).map(([type, count]) => [
                  type,
                  count,
                  ((count / analytics.metrics.incidents.totalIncidents) * 100).toFixed(1) + '%'
                ])
              }
            ]
          },
          {
            title: 'Recommendations',
            content: analytics.recommendations.map((rec, i) => `${i + 1}. ${rec}`).join('\n\n')
          }
        );
        break;

      case 'congestion_analysis':
        sections.push(
          {
            title: 'Congestion Overview',
            content: this.generateCongestionOverview(analytics.metrics.congestionLevel),
            charts: [
              {
                title: 'Congestion by Hour',
                data: this.prepareCongestionByHour(analytics.metrics.congestionLevel),
                type: 'bar'
              },
              {
                title: 'Congestion Hotspots',
                data: this.prepareHotspotsChart(analytics.metrics.congestionLevel.congestionHotspots),
                type: 'scatter'
              }
            ]
          }
        );
        break;

      case 'environmental_impact':
        sections.push(
          {
            title: 'Environmental Impact Analysis',
            content: this.generateEnvironmentalSummary(analytics.metrics.environmental),
            charts: [
              {
                title: 'Air Quality Trends',
                data: this.prepareAirQualityChart(analytics.metrics.environmental),
                type: 'line'
              },
              {
                title: 'Carbon Emissions',
                data: this.prepareEmissionsChart(analytics.metrics.environmental),
                type: 'bar'
              }
            ]
          }
        );
        break;

      case 'performance_metrics':
        sections.push(
          {
            title: 'System Performance',
            content: this.generatePerformanceSummary(analytics),
            charts: [
              {
                title: 'Data Quality Over Time',
                data: this.prepareDataQualityChart(analytics),
                type: 'line'
              }
            ]
          }
        );
        break;
    }

    return sections;
  }

  private async generateReportCharts(
    sections: ReportSection[],
    theme: 'light' | 'dark'
  ): Promise<GeneratedReport['charts']> {
    const charts: GeneratedReport['charts'] = [];

    for (const section of sections) {
      if (section.charts) {
        for (const chart of section.charts) {
          try {
            const chartBuffer = await this.generateChart(chart, theme);
            charts.push({
              name: chart.title,
              data: chartBuffer,
              type: 'png'
            });
          } catch (error) {
            logger.warn(`Failed to generate chart ${chart.title}:`, error);
          }
        }
      }
    }

    return charts;
  }

  private async generateChart(
    chartConfig: { title: string; data: any; type: string },
    theme: 'light' | 'dark'
  ): Promise<Buffer> {
    const backgroundColor = theme === 'dark' ? '#1a1a1a' : '#ffffff';
    const textColor = theme === 'dark' ? '#ffffff' : '#000000';

    const configuration = {
      type: chartConfig.type,
      data: chartConfig.data,
      options: {
        responsive: false,
        plugins: {
          legend: {
            labels: {
              color: textColor
            }
          },
          title: {
            display: true,
            text: chartConfig.title,
            color: textColor
          }
        },
        scales: {
          x: {
            ticks: {
              color: textColor
            },
            grid: {
              color: theme === 'dark' ? '#333' : '#ddd'
            }
          },
          y: {
            ticks: {
              color: textColor
            },
            grid: {
              color: theme === 'dark' ? '#333' : '#ddd'
            }
          }
        }
      }
    };

    return await this.chartGenerator.renderToBuffer(configuration);
  }

  private async generateReportFile(
    sections: ReportSection[],
    charts: GeneratedReport['charts'],
    config: ReportConfig
  ): Promise<{ filename: string; filePath: string; fileSize: number }> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${config.title.toLowerCase().replace(/\s+/g, '_')}_${timestamp}.${config.format}`;
    const filePath = path.join(this.reportsDir, filename);

    switch (config.format) {
      case 'pdf':
        const pdfBuffer = await this.generatePDFReport({} as AnalyticsResult, { dateRange: config.dateRange });
        fs.writeFileSync(filePath, pdfBuffer);
        break;

      case 'html':
        const htmlContent = await this.generateHTMLReport(sections, charts, config);
        fs.writeFileSync(filePath, htmlContent);
        break;

      case 'json':
        const jsonContent = JSON.stringify({
          config,
          sections,
          metadata: {
            generatedAt: new Date(),
            chartsCount: charts.length
          }
        }, null, 2);
        fs.writeFileSync(filePath, jsonContent);
        break;
    }

    const stats = fs.statSync(filePath);

    return {
      filename,
      filePath,
      fileSize: stats.size
    };
  }

  private ensureReportsDir(): void {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  private getReportTitle(type: string): string {
    const titles = {
      traffic_summary: 'Traffic Analytics Summary Report',
      congestion_analysis: 'Congestion Analysis Report',
      environmental_impact: 'Environmental Impact Assessment',
      performance_metrics: 'System Performance Metrics Report'
    };
    return titles[type as keyof typeof titles] || 'Analytics Report';
  }

  // Content generation methods
  private generateExecutiveSummary(analytics: AnalyticsResult): string {
    return `
      This report provides a comprehensive analysis of traffic data collected between
      ${analytics.summary.dateRange.start.toLocaleDateString()} and ${analytics.summary.dateRange.end.toLocaleDateString()}.

      Key findings:
      - Total data points analyzed: ${analytics.summary.totalRecords}
      - Intersections covered: ${analytics.summary.intersectionsAnalyzed}
      - Data quality score: ${analytics.summary.dataQuality}%
      - Average congestion level: ${analytics.metrics.congestionLevel.averageLevel.toFixed(1)}%
      - Total incidents recorded: ${analytics.metrics.incidents.totalIncidents}

      The analysis reveals ${analytics.trends.filter(t => t.direction === 'up').length} upward trends
      and ${analytics.anomalies.length} significant anomalies detected.
    `;
  }

  private generateMetricsSummary(metrics: any): string {
    return `
      Traffic Flow Metrics:
      - Average vehicle count: ${metrics.vehicleCount.mean.toFixed(1)}
      - Average speed: ${metrics.averageSpeed.mean.toFixed(1)} km/h
      - Average travel time: ${metrics.travelTime.mean.toFixed(1)} seconds

      Congestion Analysis:
      - Low congestion: ${metrics.congestionLevel.distribution.low || 0} periods
      - Medium congestion: ${metrics.congestionLevel.distribution.medium || 0} periods
      - High congestion: ${metrics.congestionLevel.distribution.high || 0} periods
      - Severe congestion: ${metrics.congestionLevel.distribution.severe || 0} periods

      Incident Summary:
      - Total incidents: ${metrics.incidents.totalIncidents}
      - Most common type: ${Object.entries(metrics.incidents.byType).sort(([,a], [,b]) => b - a)[0]?.[0] || 'None'}
    `;
  }

  private generateTrendsSummary(trends: any[]): string {
    return trends.map(trend =>
      `${trend.metric}: ${trend.direction} trend with ${trend.confidence}% confidence. ` +
      `Influencing factors: ${trend.influencingFactors.join(', ')}`
    ).join('\n\n');
  }

  private generateIncidentsSummary(incidents: any, anomalies: any[]): string {
    return `
      Incident Analysis:
      - Total incidents: ${incidents.totalIncidents}
      - Average response time: ${incidents.responseTimes.average.toFixed(1)} minutes
      - Resolution rate: ${((incidents.resolutionRates.resolved / Math.max(incidents.totalIncidents, 1)) * 100).toFixed(1)}%

      Anomalies Detected:
      - Total anomalies: ${anomalies.length}
      - Critical anomalies: ${anomalies.filter(a => a.severity === 'critical').length}
      - High severity anomalies: ${anomalies.filter(a => a.severity === 'high').length}
    `;
  }

  private generateCongestionOverview(congestion: any): string {
    return `
      Congestion Overview:
      - Average congestion level: ${congestion.averageLevel.toFixed(1)}%
      - Peak congestion hour: ${congestion.peakHours[0]?.hour || 'N/A'}
      - Total high congestion hours: ${congestion.congestionDuration.totalHours}
      - Number of congestion hotspots: ${congestion.congestionHotspots.length}

      Hotspots are primarily located at intersections with high traffic volume and limited capacity.
    `;
  }

  private generateEnvironmentalSummary(environmental: any): string {
    return `
      Environmental Impact:
      - Average AQI: ${environmental.airQuality.averageAQI.toFixed(1)}
      - Total CO2 emissions: ${environmental.carbonFootprint.totalCO2Emissions.toFixed(1)} kg
      - Average noise level: ${environmental.noisePollution.averageNoiseLevel.toFixed(1)} dB
      - Energy consumption: ${environmental.energyConsumption.totalEnergyConsumption.toFixed(1)} kWh

      Key environmental concerns include ${environmental.airQuality.healthRiskLevel} air quality
      and ${environmental.noisePollution.healthImpact} noise pollution levels.
    `;
  }

  private generatePerformanceSummary(analytics: AnalyticsResult): string {
    return `
      System Performance:
      - Data quality: ${analytics.summary.dataQuality}%
      - Total records processed: ${analytics.summary.totalRecords}
      - Anomalies detected: ${analytics.anomalies.length}
      - Trends identified: ${analytics.trends.length}

      The system successfully processed data from ${analytics.summary.intersectionsAnalyzed} intersections
      with a ${analytics.summary.dataQuality}% data quality score.
    `;
  }

  // Chart preparation methods
  private prepareVehicleCountChart(analytics: AnalyticsResult): any {
    // Simplified chart data preparation
    return {
      labels: ['Hour 1', 'Hour 2', 'Hour 3'], // Would be actual time labels
      datasets: [{
        label: 'Vehicle Count',
        data: [100, 150, 120],
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1
      }]
    };
  }

  private prepareCongestionChart(congestion: any): any {
    return {
      labels: Object.keys(congestion.distribution),
      datasets: [{
        data: Object.values(congestion.distribution),
        backgroundColor: [
          'rgb(34, 197, 94)',  // green
          'rgb(251, 191, 36)', // yellow
          'rgb(239, 68, 68)',  // red
          'rgb(107, 33, 168)'  // purple
        ]
      }]
    };
  }

  private prepareTrendsChart(trends: any[]): any {
    return {
      labels: trends.map(t => t.metric),
      datasets: [{
        label: 'Trend Magnitude',
        data: trends.map(t => t.magnitude),
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }]
    };
  }

  private prepareCongestionByHour(congestion: any): any {
    return {
      labels: congestion.peakHours.map((h: any) => `${h.hour}:00`),
      datasets: [{
        label: 'Congestion Level',
        data: congestion.peakHours.map((h: any) => h.level),
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1
      }]
    };
  }

  private prepareHotspotsChart(hotspots: any[]): any {
    return {
      datasets: [{
        label: 'Congestion Hotspots',
        data: hotspots.map(h => ({ x: h.longitude, y: h.latitude })),
        backgroundColor: 'rgba(255, 99, 132, 1)',
        pointRadius: 8
      }]
    };
  }

  private prepareAirQualityChart(environmental: any): any {
    return {
      labels: ['PM2.5', 'PM10', 'NO2', 'CO', 'O3', 'SO2'],
      datasets: [{
        label: 'Pollutant Levels',
        data: [
          environmental.airQuality.averagePM25,
          environmental.airQuality.averagePM10,
          environmental.airQuality.averageNO2,
          environmental.airQuality.averageCO,
          environmental.airQuality.averageO3,
          environmental.airQuality.averageSO2
        ],
        backgroundColor: 'rgba(255, 206, 86, 0.5)',
        borderColor: 'rgba(255, 206, 86, 1)',
        borderWidth: 1
      }]
    };
  }

  private prepareEmissionsChart(environmental: any): any {
    return {
      labels: Object.keys(environmental.carbonFootprint.emissionsByVehicleType),
      datasets: [{
        label: 'CO2 Emissions by Vehicle Type',
        data: Object.values(environmental.carbonFootprint.emissionsByVehicleType),
        backgroundColor: 'rgba(75, 192, 192, 0.5)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 1
      }]
    };
  }

  private prepareDataQualityChart(analytics: AnalyticsResult): any {
    return {
      labels: ['Data Quality'],
      datasets: [{
        label: 'Quality Score',
        data: [analytics.summary.dataQuality],
        backgroundColor: 'rgba(153, 102, 255, 0.5)',
        borderColor: 'rgba(153, 102, 255, 1)',
        borderWidth: 1
      }]
    };
  }

  private formatStats(metrics: any): (string | number)[] {
    return [
      metrics.mean.toFixed(1),
      metrics.median.toFixed(1),
      metrics.standardDeviation.toFixed(1),
      metrics.min.toFixed(1),
      metrics.max.toFixed(1)
    ];
  }
}

export default ReportGenerator;
