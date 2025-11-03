// Frontend chart type definitions
export type ChartType = 'line' | 'bar' | 'pie' | 'doughnut' | 'area' | 'scatter' | 'bubble' | 'radar' | 'polarArea' | 'histogram' | 'heatmap' | 'treemap' | 'funnel' | 'gauge' | 'progress' | 'mixed';

export type ChartDataFormat = 'array' | 'object' | 'timeSeries' | 'categorical' | 'numerical';

export type AxisType = 'linear' | 'logarithmic' | 'category' | 'time' | 'radialLinear';

export type LegendPosition = 'top' | 'bottom' | 'left' | 'right' | 'center';

export type TooltipMode = 'single' | 'label' | 'index' | 'dataset' | 'x' | 'y' | 'nearest' | 'point' | 'interpolate';

export interface ChartDataset {
  label: string;
  data: number[] | Array<{ x: any; y: number; [key: string]: any }>;
  backgroundColor?: string | string[] | ((context: any) => string);
  borderColor?: string | string[] | ((context: any) => string);
  borderWidth?: number | number[];
  fill?: boolean | number | string;
  tension?: number;
  pointRadius?: number | number[];
  pointHoverRadius?: number | number[];
  pointBackgroundColor?: string | string[];
  pointBorderColor?: string | string[];
  pointBorderWidth?: number | number[];
  pointStyle?: string | string[] | HTMLImageElement | HTMLImageElement[];
  hidden?: boolean;
  order?: number;
  stack?: string;
  spanGaps?: boolean | number;
  segment?: {
    backgroundColor?: ((context: any) => string) | string;
    borderColor?: ((context: any) => string) | string;
    borderWidth?: ((context: any) => number) | number;
  };
  stepped?: boolean | string;
  barThickness?: number | string;
  barPercentage?: number;
  categoryPercentage?: number;
  maxBarThickness?: number;
  minBarLength?: number;
  hoverBackgroundColor?: string | string[];
  hoverBorderColor?: string | string[];
  hoverBorderWidth?: number | number[];
  type?: ChartType;
  xAxisID?: string;
  yAxisID?: string;
  datalabels?: any;
  clip?: number | { left: number; top: number; right: number; bottom: number };
  parsing?: {
    xAxisKey?: string;
    yAxisKey?: string;
  };
}

export interface ChartOptions {
  responsive?: boolean;
  maintainAspectRatio?: boolean;
  aspectRatio?: number;
  onResize?: (chart: any, size: { width: number; height: number }) => void;
  resizeDelay?: number;
  devicePixelRatio?: number;
  locale?: string;
  animation?: {
    duration?: number;
    easing?: string;
    delay?: number;
    loop?: boolean;
    onProgress?: (animation: any) => void;
    onComplete?: (animation: any) => void;
  };
  transitions?: Record<string, any>;
  interaction?: {
    mode?: TooltipMode;
    intersect?: boolean;
    axis?: 'x' | 'y' | 'xy';
    includeInvisible?: boolean;
  };
  hover?: {
    mode?: TooltipMode;
    intersect?: boolean;
    axis?: 'x' | 'y' | 'xy';
    animationDuration?: number;
  };
  plugins?: Record<string, any>;
  parsing?: boolean;
  normalized?: boolean;
  spanGaps?: boolean | number;
  clip?: number | { left: number; top: number; right: number; bottom: number };
  events?: string[];
  onHover?: (event: any, elements: any[], chart: any) => void;
  onClick?: (event: any, elements: any[], chart: any) => void;
  onContextMenu?: (event: any, elements: any[], chart: any) => void;
}

export interface ChartScaleOptions {
  type?: AxisType;
  alignToPixels?: boolean;
  backgroundColor?: string;
  border?: {
    color?: string;
    width?: number;
    dash?: number[];
    dashOffset?: number;
  };
  display?: boolean | string;
  grid?: {
    color?: string | ((context: any) => string);
    borderColor?: string;
    borderWidth?: number;
    borderDash?: number[];
    borderDashOffset?: number;
    circular?: boolean;
    display?: boolean;
    drawBorder?: boolean;
    drawOnChartArea?: boolean;
    drawTicks?: boolean;
    lineWidth?: number | ((context: any) => number);
    offset?: boolean;
    tickBorderDash?: number[];
    tickBorderDashOffset?: number;
    tickColor?: string | ((context: any) => string);
    tickLength?: number;
    tickWidth?: number;
    z?: number;
  };
  min?: number | string;
  max?: number | string;
  reverse?: boolean;
  stacked?: boolean | string;
  suggestedMax?: number;
  suggestedMin?: number;
  ticks?: {
    align?: 'start' | 'center' | 'end' | 'inner';
    backdropColor?: string;
    backdropPadding?: number | { top: number; left: number; bottom: number; right: number };
    callback?: (value: any, index: number, values: any[]) => string | string[] | number | number[] | null | undefined;
    color?: string | ((context: any) => string);
    count?: number;
    display?: boolean;
    font?: any;
    format?: any;
    includeBounds?: boolean;
    labelOffset?: number;
    major?: any;
    maxRotation?: number;
    maxTicksLimit?: number;
    minRotation?: number;
    minor?: any;
    mirror?: boolean;
    padding?: number;
    precision?: number;
    sampleSize?: number;
    showLabelBackdrop?: boolean;
    source?: 'auto' | 'data' | 'labels';
    stepSize?: number;
    textStrokeColor?: string;
    textStrokeWidth?: number;
    z?: number;
  };
  time?: {
    displayFormats?: Record<string, string>;
    isoWeekday?: boolean;
    parser?: string | ((value: any) => any);
    round?: string;
    tooltipFormat?: string;
    unit?: string;
    minUnit?: string;
  };
  title?: {
    align?: 'start' | 'center' | 'end';
    color?: string;
    display?: boolean;
    font?: any;
    padding?: number | { top: number; left: number; bottom: number; right: number };
    text?: string | string[];
  };
  weight?: number;
  position?: 'left' | 'top' | 'right' | 'bottom' | 'center' | 'chartArea';
  offset?: boolean;
  beginAtZero?: boolean;
  bounds?: 'ticks' | 'data';
  grace?: number | string;
  afterBuildTicks?: (axis: any) => void;
  beforeUpdate?: (axis: any) => void;
  afterUpdate?: (axis: any) => void;
  beforeSetDimensions?: (axis: any) => void;
  afterSetDimensions?: (axis: any) => void;
  beforeDataLimits?: (axis: any) => void;
  afterDataLimits?: (axis: any) => void;
  beforeBuildTicks?: (axis: any) => void;
  afterBuildTicks?: (axis: any) => void;
  beforeTickToLabelConversion?: (axis: any) => void;
  afterTickToLabelConversion?: (axis: any) => void;
  beforeCalculateTickRotation?: (axis: any) => void;
  afterCalculateTickRotation?: (axis: any) => void;
  beforeFit?: (axis: any) => void;
  afterFit?: (axis: any) => void;
  afterUpdate?: (axis: any) => void;
}

export interface ChartTooltipOptions {
  enabled?: boolean;
  external?: (context: any) => void;
  mode?: TooltipMode;
  intersect?: boolean;
  axis?: 'x' | 'y' | 'xy';
  position?: 'average' | 'nearest';
  backgroundColor?: string;
  titleColor?: string;
  titleFont?: any;
  titleAlign?: 'left' | 'center' | 'right';
  titleSpacing?: number;
  titleMarginBottom?: number;
  bodyColor?: string;
  bodyFont?: any;
  bodyAlign?: 'left' | 'center' | 'right';
  bodySpacing?: number;
  footerColor?: string;
  footerFont?: any;
  footerAlign?: 'left' | 'center' | 'right';
  footerSpacing?: number;
  footerMarginTop?: number;
  padding?: number | { top: number; left: number; bottom: number; right: number };
  cornerRadius?: number;
  caretPadding?: number;
  caretSize?: number;
  borderColor?: string;
  borderWidth?: number;
  multiKeyBackground?: string;
  displayColors?: boolean;
  boxWidth?: number;
  boxHeight?: number;
  boxPadding?: number;
  usePointStyle?: boolean;
  borderRadius?: number;
  textDirection?: 'ltr' | 'rtl';
  xAlign?: 'left' | 'center' | 'right';
  yAlign?: 'top' | 'center' | 'bottom';
  animation?: {
    duration?: number;
    easing?: string;
  };
  callbacks?: {
    beforeTitle?: (tooltipItems: any[]) => string | string[];
    title?: (tooltipItems: any[]) => string | string[];
    afterTitle?: (tooltipItems: any[]) => string | string[];
    beforeBody?: (tooltipItems: any[]) => string | string[];
    beforeLabel?: (tooltipItem: any) => string | string[];
    label?: (tooltipItem: any) => string | string[];
    labelColor?: (tooltipItem: any) => any;
    labelTextColor?: (tooltipItem: any) => string;
    afterLabel?: (tooltipItem: any) => string | string[];
    afterBody?: (tooltipItems: any[]) => string | string[];
    beforeFooter?: (tooltipItems: any[]) => string | string[];
    footer?: (tooltipItems: any[]) => string | string[];
    afterFooter?: (tooltipItems: any[]) => string | string[];
  };
  filter?: (tooltipItem: any, index: number, array: any[], data: any) => boolean;
  itemSort?: (a: any, b: any, data: any) => number;
  backgroundColor?: string;
}

export interface ChartLegendOptions {
  display?: boolean;
  position?: LegendPosition;
  align?: 'start' | 'center' | 'end';
  maxHeight?: number;
  maxWidth?: number;
  fullSize?: boolean;
  onClick?: (event: any, legendItem: any, legend: any) => void;
  onHover?: (event: any, legendItem: any, legend: any) => void;
  onLeave?: (event: any, legendItem: any, legend: any) => void;
  reverse?: boolean;
  labels?: {
    boxWidth?: number;
    boxHeight?: number;
    color?: string | ((context: any) => string);
    font?: any;
    padding?: number;
    generateLabels?: (chart: any) => any[];
    filter?: (legendItem: any, data: any) => boolean;
    sort?: (a: any, b: any, data: any) => number;
    textAlign?: 'left' | 'center' | 'right';
    usePointStyle?: boolean;
    pointStyle?: string | HTMLImageElement | HTMLCanvasElement;
    pointStyleWidth?: number | ((context: any) => number);
  };
  title?: {
    color?: string;
    display?: boolean;
    font?: any;
    padding?: number | { top: number; left: number; bottom: number; right: number };
    text?: string;
  };
}

export interface ChartConfig {
  type: ChartType;
  data: {
    labels?: any[];
    datasets: ChartDataset[];
    parsed?: any[];
  };
  options?: ChartOptions & {
    scales?: Record<string, ChartScaleOptions>;
    plugins?: {
      legend?: ChartLegendOptions;
      tooltip?: ChartTooltipOptions;
      title?: {
        display?: boolean;
        text?: string | string[];
        align?: 'start' | 'center' | 'end';
        color?: string;
        font?: any;
        padding?: number | { top: number; left: number; bottom: number; right: number };
        fullSize?: boolean;
      };
      subtitle?: {
        display?: boolean;
        text?: string | string[];
        align?: 'start' | 'center' | 'end';
        color?: string;
        font?: any;
        padding?: number | { top: number; left: number; bottom: number; right: number };
        fullSize?: boolean;
      };
    };
  };
  plugins?: any[];
}

export interface ChartProps {
  config: ChartConfig;
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (event: any, elements: any[], chart: any) => void;
  onHover?: (event: any, elements: any[], chart: any) => void;
  fallbackContent?: React.ReactNode;
  loading?: boolean;
  error?: string | Error;
  retry?: () => void;
}

export interface TimeSeriesChartProps extends ChartProps {
  data: Array<{
    timestamp: Date | number | string;
    value: number;
    [key: string]: any;
  }>;
  xAxis?: {
    type?: 'time' | 'linear' | 'category';
    timeUnit?: 'millisecond' | 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
    displayFormats?: Record<string, string>;
  };
  yAxis?: {
    label?: string;
    min?: number;
    max?: number;
    stepSize?: number;
  };
  showTrendline?: boolean;
  showAnomalies?: boolean;
  annotations?: Array<{
    type: 'line' | 'box' | 'point';
    mode: 'horizontal' | 'vertical';
    value: number | Date;
    label?: string;
    color?: string;
  }>;
}

export interface CategoricalChartProps extends ChartProps {
  data: Array<{
    category: string;
    value: number;
    color?: string;
    [key: string]: any;
  }>;
  orientation?: 'horizontal' | 'vertical';
  showValues?: boolean;
  valueFormatter?: (value: number) => string;
  colorScheme?: string[];
  sortBy?: 'value' | 'category' | 'none';
  sortOrder?: 'asc' | 'desc';
}

export interface PieChartProps extends ChartProps {
  data: Array<{
    label: string;
    value: number;
    color?: string;
    [key: string]: any;
  }>;
  variant?: 'pie' | 'doughnut';
  showLegend?: boolean;
  showValues?: boolean;
  innerRadius?: number;
  valueFormatter?: (value: number) => string;
  colorScheme?: string[];
  sortBy?: 'value' | 'label' | 'none';
  sortOrder?: 'asc' | 'desc';
  animation?: {
    animateRotate?: boolean;
    animateScale?: boolean;
  };
}

export interface GaugeChartProps extends ChartProps {
  value: number;
  min?: number;
  max?: number;
  thresholds?: Array<{
    value: number;
    color: string;
    label?: string;
  }>;
  showValue?: boolean;
  valueFormatter?: (value: number) => string;
  colorScheme?: string[];
  needleColor?: string;
  startAngle?: number;
  endAngle?: number;
  animation?: {
    animateRotate?: boolean;
    animateScale?: boolean;
  };
}

export interface HeatmapChartProps extends ChartProps {
  data: Array<{
    x: string | number;
    y: string | number;
    value: number;
    [key: string]: any;
  }>;
  xCategories?: string[];
  yCategories?: string[];
  colorScheme?: string[];
  showValues?: boolean;
  valueFormatter?: (value: number) => string;
  cellSize?: number;
  margin?: { top: number; right: number; bottom: number; left: number };
}

export interface ChartTheme {
  colors: {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
    info: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    grid: string;
  };
  fonts: {
    family: string;
    size: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    };
    weight: {
      light: number;
      normal: number;
      medium: number;
      bold: number;
    };
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  borderRadius: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    full: string;
  };
  shadows: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
}

export interface ChartExportOptions {
  format: 'png' | 'jpeg' | 'svg' | 'pdf' | 'csv' | 'json';
  filename?: string;
  width?: number;
  height?: number;
  backgroundColor?: string;
  quality?: number; // for jpeg
  compressionLevel?: number; // for png
}

export interface ChartAnnotation {
  type: 'line' | 'box' | 'point' | 'text';
  mode?: 'horizontal' | 'vertical';
  value?: number | string;
  xValue?: number | string;
  yValue?: number | string;
  xMin?: number | string;
  xMax?: number | string;
  yMin?: number | string;
  yMax?: number | string;
  label?: {
    content: string;
    position?: 'start' | 'center' | 'end';
    backgroundColor?: string;
    color?: string;
    font?: any;
  };
  borderColor?: string;
  borderWidth?: number;
  backgroundColor?: string;
  opacity?: number;
  drawTime?: 'beforeDraw' | 'afterDraw';
  onClick?: (event: any, annotation: ChartAnnotation, chart: any) => void;
}

export interface ChartZoomOptions {
  enabled?: boolean;
  mode?: 'x' | 'y' | 'xy';
  sensitivity?: number;
  limits?: {
    x?: { min?: number | string; max?: number | string };
    y?: { min?: number | string; max?: number | string };
  };
  onZoom?: (chart: any) => void;
  onZoomComplete?: (chart: any) => void;
  onZoomStart?: (chart: any) => void;
}

export interface ChartPanOptions {
  enabled?: boolean;
  mode?: 'x' | 'y' | 'xy';
  threshold?: number;
  onPan?: (chart: any) => void;
  onPanComplete?: (chart: any) => void;
  onPanStart?: (chart: any) => void;
}
