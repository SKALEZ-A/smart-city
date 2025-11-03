// UI and frontend constants
export const UI_CONSTANTS = {
  // Color schemes
  COLORS: {
    PRIMARY: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
      950: '#172554'
    },
    SECONDARY: {
      50: '#f0f9ff',
      100: '#e0f2fe',
      200: '#bae6fd',
      300: '#7dd3fc',
      400: '#38bdf8',
      500: '#0ea5e9',
      600: '#0284c7',
      700: '#0369a1',
      800: '#075985',
      900: '#0c4a6e',
      950: '#082f49'
    },
    SUCCESS: {
      50: '#f0fdf4',
      100: '#dcfce7',
      200: '#bbf7d0',
      300: '#86efac',
      400: '#4ade80',
      500: '#22c55e',
      600: '#16a34a',
      700: '#15803d',
      800: '#166534',
      900: '#14532d',
      950: '#052e16'
    },
    WARNING: {
      50: '#fffbeb',
      100: '#fef3c7',
      200: '#fde68a',
      300: '#fcd34d',
      400: '#fbbf24',
      500: '#f59e0b',
      600: '#d97706',
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
      950: '#451a03'
    },
    ERROR: {
      50: '#fef2f2',
      100: '#fee2e2',
      200: '#fecaca',
      300: '#fca5a5',
      400: '#f87171',
      500: '#ef4444',
      600: '#dc2626',
      700: '#b91c1c',
      800: '#991b1b',
      900: '#7f1d1d',
      950: '#450a0a'
    },
    GRAY: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
      950: '#030712'
    }
  } as const,

  // Traffic status colors
  TRAFFIC_STATUS_COLORS: {
    NONE: '#22c55e',      // green-500
    LOW: '#84cc16',       // lime-500
    MEDIUM: '#eab308',    // yellow-500
    HIGH: '#f97316',      // orange-500
    SEVERE: '#ef4444',    // red-500
    CRITICAL: '#dc2626'   // red-600
  } as const,

  // Component sizes
  SIZES: {
    XS: 'xs',
    SM: 'sm',
    MD: 'md',
    LG: 'lg',
    XL: 'xl',
    XXL: '2xl'
  } as const,

  // Spacing scale
  SPACING: {
    0: '0px',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    16: '4rem',
    20: '5rem',
    24: '6rem',
    32: '8rem'
  } as const,

  // Font sizes
  FONT_SIZES: {
    XS: '0.75rem',
    SM: '0.875rem',
    BASE: '1rem',
    LG: '1.125rem',
    XL: '1.25rem',
    '2XL': '1.5rem',
    '3XL': '1.875rem',
    '4XL': '2.25rem',
    '5XL': '3rem',
    '6XL': '3.75rem'
  } as const,

  // Font weights
  FONT_WEIGHTS: {
    THIN: 100,
    LIGHT: 300,
    NORMAL: 400,
    MEDIUM: 500,
    SEMIBOLD: 600,
    BOLD: 700,
    EXTRABOLD: 800,
    BLACK: 900
  } as const,

  // Border radius
  BORDER_RADIUS: {
    NONE: '0px',
    SM: '0.125rem',
    MD: '0.375rem',
    LG: '0.5rem',
    XL: '0.75rem',
    '2XL': '1rem',
    '3XL': '1.5rem',
    FULL: '9999px'
  } as const,

  // Shadows
  SHADOWS: {
    SM: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    MD: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    LG: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    XL: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2XL': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
    INNER: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)'
  } as const,

  // Breakpoints
  BREAKPOINTS: {
    SM: '640px',
    MD: '768px',
    LG: '1024px',
    XL: '1280px',
    '2XL': '1536px'
  } as const,

  // Z-index layers
  Z_INDEX: {
    DROPDOWN: 1000,
    STICKY: 1020,
    FIXED: 1030,
    MODAL_BACKDROP: 1040,
    MODAL: 1050,
    POPOVER: 1060,
    TOOLTIP: 1070,
    TOAST: 1080
  } as const,

  // Animation durations
  ANIMATIONS: {
    FAST: '150ms',
    NORMAL: '300ms',
    SLOW: '500ms'
  } as const,

  // Map configurations
  MAP: {
    DEFAULT_ZOOM: 13,
    MIN_ZOOM: 3,
    MAX_ZOOM: 20,
    CENTER: {
      LAT: 40.7128,
      LNG: -74.0060
    },
    TILE_LAYER: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    ATTRIBUTION: '© OpenStreetMap contributors'
  } as const,

  // Chart configurations
  CHARTS: {
    COLORS: [
      '#3b82f6', // blue-500
      '#ef4444', // red-500
      '#22c55e', // green-500
      '#f59e0b', // amber-500
      '#8b5cf6', // violet-500
      '#06b6d4', // cyan-500
      '#f97316', // orange-500
      '#84cc16'  // lime-500
    ],
    FONT_FAMILY: 'Inter, system-ui, sans-serif',
    GRID_COLOR: '#e5e7eb',
    AXIS_COLOR: '#6b7280',
    TOOLTIP_BACKGROUND: 'rgba(0, 0, 0, 0.8)',
    TOOLTIP_TEXT_COLOR: '#ffffff'
  } as const,

  // Dashboard layouts
  DASHBOARD: {
    GRID_COLUMNS: 12,
    WIDGET_MIN_HEIGHT: 200,
    WIDGET_MAX_HEIGHT: 800,
    SIDEBAR_WIDTH: 280,
    HEADER_HEIGHT: 64
  } as const,

  // Form configurations
  FORMS: {
    INPUT_HEIGHT: '2.5rem',
    TEXTAREA_MIN_HEIGHT: '6rem',
    SELECT_HEIGHT: '2.5rem',
    CHECKBOX_SIZE: '1rem',
    RADIO_SIZE: '1rem',
    LABEL_MARGIN: '0.5rem',
    ERROR_COLOR: '#ef4444',
    SUCCESS_COLOR: '#22c55e'
  } as const,

  // Notification configurations
  NOTIFICATIONS: {
    POSITION: {
      TOP_LEFT: 'top-left',
      TOP_RIGHT: 'top-right',
      BOTTOM_LEFT: 'bottom-left',
      BOTTOM_RIGHT: 'bottom-right',
      TOP_CENTER: 'top-center',
      BOTTOM_CENTER: 'bottom-center'
    },
    TYPES: {
      SUCCESS: 'success',
      ERROR: 'error',
      WARNING: 'warning',
      INFO: 'info'
    },
    DURATION: {
      SHORT: 3000,
      MEDIUM: 5000,
      LONG: 10000,
      STICKY: 0
    },
    MAX_VISIBLE: 5
  } as const,

  // Loading states
  LOADING: {
    SPINNER_SIZE: {
      SM: '1rem',
      MD: '1.5rem',
      LG: '2rem',
      XL: '3rem'
    },
    SKELETON_HEIGHT: {
      TEXT_SM: '1rem',
      TEXT_MD: '1.25rem',
      TEXT_LG: '1.5rem',
      AVATAR_SM: '2rem',
      AVATAR_MD: '2.5rem',
      AVATAR_LG: '3rem'
    }
  } as const,

  // Table configurations
  TABLES: {
    ROW_HEIGHT: '3rem',
    HEADER_HEIGHT: '3rem',
    PAGE_SIZES: [10, 25, 50, 100],
    DEFAULT_PAGE_SIZE: 25,
    MAX_ROWS_PER_PAGE: 1000
  } as const,

  // Modal configurations
  MODALS: {
    SIZES: {
      SM: '20rem',
      MD: '28rem',
      LG: '36rem',
      XL: '48rem',
      FULL: '100vw'
    },
    Z_INDEX: 1050,
    BACKDROP_Z_INDEX: 1040,
    ANIMATION_DURATION: '300ms'
  } as const,

  // Tooltip configurations
  TOOLTIPS: {
    DELAY: 500,
    DURATION: 3000,
    MAX_WIDTH: '20rem',
    PLACEMENT: {
      TOP: 'top',
      BOTTOM: 'bottom',
      LEFT: 'left',
      RIGHT: 'right',
      AUTO: 'auto'
    }
  } as const,

  // Accessibility
  ACCESSIBILITY: {
    FOCUS_RING_COLOR: '#3b82f6',
    FOCUS_RING_WIDTH: '2px',
    HIGH_CONTRAST_MODE: true,
    REDUCED_MOTION: false,
    SCREEN_READER_ONLY: {
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: '0',
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: '0'
    }
  } as const,

  // Theme configurations
  THEMES: {
    LIGHT: {
      background: '#ffffff',
      surface: '#f9fafb',
      text: '#111827',
      textSecondary: '#6b7280',
      border: '#e5e7eb',
      shadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)'
    },
    DARK: {
      background: '#111827',
      surface: '#1f2937',
      text: '#f9fafb',
      textSecondary: '#d1d5db',
      border: '#374151',
      shadow: '0 1px 3px 0 rgb(0 0 0 / 0.3), 0 1px 2px -1px rgb(0 0 0 / 0.3)'
    }
  } as const,

  // Traffic visualization
  TRAFFIC_VISUALIZATION: {
    ROAD_WIDTH: {
      HIGHWAY: 8,
      ARTERIAL: 6,
      COLLECTOR: 4,
      LOCAL: 2
    },
    CONGESTION_OPACITY: {
      NONE: 0.3,
      LOW: 0.5,
      MEDIUM: 0.7,
      HIGH: 0.9,
      SEVERE: 1.0,
      CRITICAL: 1.0
    },
    SPEED_COLORS: [
      '#dc2626', // red-600 (slow)
      '#ea580c', // orange-600
      '#ca8a04', // yellow-600
      '#65a30d', // lime-600
      '#16a34a', // green-600
      '#0891b2'  // cyan-600 (fast)
    ],
    INCIDENT_ICONS: {
      ACCIDENT: '🚗',
      CONSTRUCTION: '🚧',
      HAZARD: '⚠️',
      WEATHER: '🌧️',
      EMERGENCY: '🚨',
      OTHER: '📍'
    }
  } as const,

  // Responsive design
  RESPONSIVE: {
    MOBILE_BREAKPOINT: '640px',
    TABLET_BREAKPOINT: '768px',
    DESKTOP_BREAKPOINT: '1024px',
    WIDE_BREAKPOINT: '1280px',
    CONTAINER_MAX_WIDTH: '1280px',
    GUTTER: '1rem'
  } as const
} as const;

// CSS custom properties for dynamic theming
export const CSS_CUSTOM_PROPERTIES = {
  // Colors
  '--color-primary': 'var(--color-primary-500)',
  '--color-secondary': 'var(--color-secondary-500)',
  '--color-success': 'var(--color-success-500)',
  '--color-warning': 'var(--color-warning-500)',
  '--color-error': 'var(--color-error-500)',

  // Spacing
  '--spacing-xs': '0.25rem',
  '--spacing-sm': '0.5rem',
  '--spacing-md': '1rem',
  '--spacing-lg': '1.5rem',
  '--spacing-xl': '2rem',

  // Typography
  '--font-size-xs': '0.75rem',
  '--font-size-sm': '0.875rem',
  '--font-size-base': '1rem',
  '--font-size-lg': '1.125rem',
  '--font-size-xl': '1.25rem',

  // Layout
  '--border-radius': '0.375rem',
  '--shadow': '0 1px 3px 0 rgb(0 0 0 / 0.1)',
  '--transition': 'all 0.2s ease-in-out'
} as const;
