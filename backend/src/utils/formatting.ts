// Date and time formatting utilities
export const formatDate = (date: Date | string, format: string = 'YYYY-MM-DD'): string => {
  const d = new Date(date);

  if (isNaN(d.getTime())) {
    return 'Invalid Date';
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');

  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`;
    case 'DD/MM/YYYY':
      return `${day}/${month}/${year}`;
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    case 'YYYY-MM-DD HH:mm:ss':
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    case 'HH:mm:ss':
      return `${hours}:${minutes}:${seconds}`;
    case 'HH:mm':
      return `${hours}:${minutes}`;
    case 'relative':
      return getRelativeTime(d);
    default:
      return d.toISOString();
  }
};

export const formatDuration = (seconds: number, format: 'short' | 'long' = 'short'): string => {
  if (seconds < 0) return '0s';

  const units = [
    { name: 'year', short: 'y', seconds: 31536000 },
    { name: 'month', short: 'mo', seconds: 2592000 },
    { name: 'week', short: 'w', seconds: 604800 },
    { name: 'day', short: 'd', seconds: 86400 },
    { name: 'hour', short: 'h', seconds: 3600 },
    { name: 'minute', short: 'm', seconds: 60 },
    { name: 'second', short: 's', seconds: 1 }
  ];

  let remaining = seconds;
  const parts: string[] = [];

  for (const unit of units) {
    const value = Math.floor(remaining / unit.seconds);
    if (value > 0) {
      if (format === 'short') {
        parts.push(`${value}${unit.short}`);
      } else {
        parts.push(`${value} ${unit.name}${value !== 1 ? 's' : ''}`);
      }
      remaining %= unit.seconds;
    }
  }

  return parts.length > 0 ? parts.join(format === 'short' ? ' ' : ', ') : '0s';
};

export const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return diffInSeconds <= 1 ? 'just now' : `${diffInSeconds} seconds ago`;
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return diffInMinutes === 1 ? '1 minute ago' : `${diffInMinutes} minutes ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return diffInHours === 1 ? '1 hour ago' : `${diffInHours} hours ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return diffInDays === 1 ? '1 day ago' : `${diffInDays} days ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return diffInWeeks === 1 ? '1 week ago' : `${diffInWeeks} weeks ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return diffInMonths === 1 ? '1 month ago' : `${diffInMonths} months ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return diffInYears === 1 ? '1 year ago' : `${diffInYears} years ago`;
};

// Number formatting utilities
export const formatNumber = (num: number, options: {
  decimals?: number;
  separator?: boolean;
  currency?: string;
  compact?: boolean;
} = {}): string => {
  const { decimals = 2, separator = true, currency, compact = false } = options;

  let formatted: string;

  if (compact) {
    formatted = compactNumber(num);
  } else {
    formatted = num.toFixed(decimals);
  }

  if (separator) {
    formatted = addNumberSeparator(formatted);
  }

  if (currency) {
    formatted = `${currency} ${formatted}`;
  }

  return formatted;
};

export const formatPercentage = (value: number, decimals: number = 1): string => {
  return `${(value * 100).toFixed(decimals)}%`;
};

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const compactNumber = (num: number): string => {
  if (num < 1000) return num.toString();

  const units = ['K', 'M', 'B', 'T'];
  let unitIndex = -1;
  let compactNum = num;

  while (compactNum >= 1000 && unitIndex < units.length - 1) {
    compactNum /= 1000;
    unitIndex++;
  }

  return `${compactNum.toFixed(1)}${units[unitIndex]}`;
};

const addNumberSeparator = (numStr: string): string => {
  const parts = numStr.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

// Text formatting utilities
export const capitalize = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const titleCase = (str: string): string => {
  return str.split(' ')
    .map(word => capitalize(word))
    .join(' ');
};

export const camelCase = (str: string): string => {
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) =>
      index === 0 ? word.toLowerCase() : word.toUpperCase()
    )
    .replace(/\s+/g, '');
};

export const kebabCase = (str: string): string => {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
};

export const snakeCase = (str: string): string => {
  return str
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
};

export const truncate = (str: string, length: number, suffix: string = '...'): string => {
  if (str.length <= length) return str;
  return str.substring(0, length - suffix.length) + suffix;
};

export const slugify = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Traffic-specific formatting
export const formatSpeed = (speed: number, unit: 'kmh' | 'mph' = 'kmh'): string => {
  const convertedSpeed = unit === 'mph' ? speed * 0.621371 : speed;
  const unitLabel = unit === 'mph' ? 'mph' : 'km/h';
  return `${Math.round(convertedSpeed)} ${unitLabel}`;
};

export const formatDistance = (meters: number, unit: 'km' | 'miles' = 'km'): string => {
  const convertedDistance = unit === 'miles' ? meters * 0.000621371 : meters / 1000;
  const unitLabel = unit === 'miles' ? 'mi' : 'km';

  if (convertedDistance < 1) {
    return `${Math.round(meters)} m`;
  }

  return `${convertedDistance.toFixed(1)} ${unitLabel}`;
};

export const formatCongestionLevel = (level: 'low' | 'medium' | 'high' | 'severe'): string => {
  const labels = {
    low: 'Light Traffic',
    medium: 'Moderate Traffic',
    high: 'Heavy Traffic',
    severe: 'Severe Congestion'
  };

  return labels[level] || level;
};

export const formatAirQualityIndex = (aqi: number): { label: string; color: string; description: string } => {
  if (aqi <= 50) {
    return {
      label: 'Good',
      color: 'green',
      description: 'Air quality is satisfactory'
    };
  } else if (aqi <= 100) {
    return {
      label: 'Moderate',
      color: 'yellow',
      description: 'Air quality is acceptable'
    };
  } else if (aqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      color: 'orange',
      description: 'Sensitive individuals may experience issues'
    };
  } else if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      color: 'red',
      description: 'Everyone may experience health effects'
    };
  } else if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      color: 'purple',
      description: 'Health alert for everyone'
    };
  } else {
    return {
      label: 'Hazardous',
      color: 'maroon',
      description: 'Emergency conditions'
    };
  }
};

export const formatTemperature = (celsius: number, unit: 'celsius' | 'fahrenheit' = 'celsius'): string => {
  const converted = unit === 'fahrenheit' ? (celsius * 9/5) + 32 : celsius;
  const unitLabel = unit === 'fahrenheit' ? '°F' : '°C';
  return `${Math.round(converted)}${unitLabel}`;
};

export const formatIncidentSeverity = (severity: 'low' | 'medium' | 'high' | 'critical'): { label: string; color: string; icon: string } => {
  const configs = {
    low: { label: 'Low', color: 'blue', icon: 'info-circle' },
    medium: { label: 'Medium', color: 'yellow', icon: 'exclamation-triangle' },
    high: { label: 'High', color: 'orange', icon: 'exclamation-circle' },
    critical: { label: 'Critical', color: 'red', icon: 'times-circle' }
  };

  return configs[severity] || configs.low;
};

// API response formatting
export const formatAPIResponse = (data: any, message?: string): any => {
  return {
    success: true,
    message: message || 'Request completed successfully',
    data,
    timestamp: new Date().toISOString()
  };
};

export const formatAPIError = (error: any, code?: string): any => {
  return {
    success: false,
    message: error.message || 'An error occurred',
    code: code || 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  };
};

export const formatPaginatedResponse = (
  data: any[],
  total: number,
  page: number,
  limit: number,
  message?: string
): any => {
  return {
    success: true,
    message: message || 'Data retrieved successfully',
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1
    },
    timestamp: new Date().toISOString()
  };
};

// Data export formatting
export const formatForCSV = (data: any[], headers?: string[]): string => {
  if (data.length === 0) return '';

  const csvHeaders = headers || Object.keys(data[0]);
  const csvRows = data.map(row =>
    csvHeaders.map(header => {
      const value = row[header];
      // Escape commas and quotes in CSV
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value || '';
    }).join(',')
  );

  return [csvHeaders.join(','), ...csvRows].join('\n');
};

export const formatForJSON = (data: any, pretty: boolean = false): string => {
  return JSON.stringify(data, null, pretty ? 2 : 0);
};

// Coordinate formatting
export const formatCoordinates = (lat: number, lng: number, precision: number = 6): string => {
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
};

export const formatDMS = (coordinate: number, isLatitude: boolean): string => {
  const direction = isLatitude ? (coordinate >= 0 ? 'N' : 'S') : (coordinate >= 0 ? 'E' : 'W');
  const absCoord = Math.abs(coordinate);

  const degrees = Math.floor(absCoord);
  const minutes = Math.floor((absCoord - degrees) * 60);
  const seconds = ((absCoord - degrees - minutes / 60) * 3600).toFixed(2);

  return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
};

// Address formatting
export const formatAddress = (components: {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}): string => {
  const parts = [];

  if (components.streetNumber && components.streetName) {
    parts.push(`${components.streetNumber} ${components.streetName}`);
  } else if (components.streetName) {
    parts.push(components.streetName);
  }

  if (components.city) parts.push(components.city);
  if (components.state) parts.push(components.state);
  if (components.postalCode) parts.push(components.postalCode);
  if (components.country) parts.push(components.country);

  return parts.join(', ');
};

// File and path formatting
export const formatFileSize = (bytes: number): string => {
  return formatBytes(bytes);
};

export const formatFileName = (originalName: string, prefix?: string, timestamp?: boolean): string => {
  const timestampStr = timestamp ? `_${Date.now()}` : '';
  const prefixStr = prefix ? `${prefix}_` : '';

  // Remove extension and clean the name
  const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
  const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9-_]/g, '_');

  return `${prefixStr}${cleanName}${timestampStr}`;
};

// URL formatting
export const formatURL = (baseUrl: string, params: Record<string, any>): string => {
  const url = new URL(baseUrl);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, String(value));
    }
  });

  return url.toString();
};

export const extractDomain = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};

// Performance formatting
export const formatLatency = (ms: number): string => {
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  } else {
    return `${(ms / 1000).toFixed(2)}s`;
  }
};

export const formatThroughput = (requests: number, timeWindow: number): string => {
  const perSecond = requests / (timeWindow / 1000);
  return `${perSecond.toFixed(1)} req/s`;
};
