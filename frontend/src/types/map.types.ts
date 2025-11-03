// Frontend map type definitions
export interface MapViewport {
  center: {
    latitude: number;
    longitude: number;
  };
  zoom: number;
  bearing: number;
  pitch: number;
  bounds?: {
    northeast: {
      latitude: number;
      longitude: number;
    };
    southwest: {
      latitude: number;
      longitude: number;
    };
  };
  padding?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

export interface MapMarker {
  id: string;
  position: {
    latitude: number;
    longitude: number;
  };
  title?: string;
  description?: string;
  icon?: string | React.ReactNode;
  size?: 'small' | 'medium' | 'large';
  color?: string;
  opacity?: number;
  draggable?: boolean;
  onClick?: (marker: MapMarker) => void;
  onDragEnd?: (position: { latitude: number; longitude: number }) => void;
  metadata?: Record<string, any>;
}

export interface MapPolyline {
  id: string;
  coordinates: Array<{
    latitude: number;
    longitude: number;
  }>;
  strokeColor?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  geodesic?: boolean;
  clickable?: boolean;
  onClick?: (polyline: MapPolyline) => void;
  metadata?: Record<string, any>;
}

export interface MapPolygon {
  id: string;
  coordinates: Array<Array<{
    latitude: number;
    longitude: number;
  }>>;
  holes?: Array<Array<{
    latitude: number;
    longitude: number;
  }>>;
  strokeColor?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  clickable?: boolean;
  onClick?: (polygon: MapPolygon) => void;
  metadata?: Record<string, any>;
}

export interface MapCircle {
  id: string;
  center: {
    latitude: number;
    longitude: number;
  };
  radius: number; // meters
  strokeColor?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  clickable?: boolean;
  onClick?: (circle: MapCircle) => void;
  metadata?: Record<string, any>;
}

export interface MapHeatmap {
  id: string;
  data: Array<{
    latitude: number;
    longitude: number;
    weight: number;
    radius?: number;
  }>;
  gradient?: string[];
  opacity?: number;
  radius?: number;
  maxIntensity?: number;
  dissipating?: boolean;
  clickable?: boolean;
  onClick?: (point: { latitude: number; longitude: number; weight: number }) => void;
  metadata?: Record<string, any>;
}

export interface MapLayer {
  id: string;
  name: string;
  type: 'traffic' | 'weather' | 'incidents' | 'sensors' | 'infrastructure' | 'boundaries' | 'satellite' | 'terrain' | 'custom';
  visible: boolean;
  opacity: number;
  zIndex: number;
  source?: string;
  style?: Record<string, any>;
  filters?: Record<string, any>;
  clustering?: boolean;
  clusterRadius?: number;
  clusterMaxZoom?: number;
  interactive?: boolean;
  onFeatureClick?: (feature: any) => void;
  onFeatureHover?: (feature: any) => void;
  metadata?: Record<string, any>;
}

export interface MapPopup {
  id: string;
  position: {
    latitude: number;
    longitude: number;
  };
  content: React.ReactNode;
  closeButton?: boolean;
  closeOnClick?: boolean;
  closeOnEscapeKey?: boolean;
  onClose?: () => void;
  className?: string;
  style?: React.CSSProperties;
  offset?: [number, number];
}

export interface MapControl {
  id: string;
  type: 'zoom' | 'fullscreen' | 'geolocate' | 'navigation' | 'scale' | 'search' | 'layers' | 'legend' | 'custom';
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center' | 'bottom-center';
  visible?: boolean;
  enabled?: boolean;
  options?: Record<string, any>;
  onControlClick?: (control: MapControl) => void;
  render?: () => React.ReactNode;
}

export interface MapStyle {
  id: string;
  name: string;
  version: string;
  sources: Record<string, any>;
  layers: Array<{
    id: string;
    type: 'fill' | 'line' | 'symbol' | 'circle' | 'heatmap' | 'fill-extrusion' | 'raster' | 'hillshade' | 'background';
    source?: string;
    'source-layer'?: string;
    filter?: any[];
    layout?: Record<string, any>;
    paint?: Record<string, any>;
    metadata?: Record<string, any>;
  }>;
  glyphs?: string;
  sprite?: string;
  metadata?: Record<string, any>;
}

export interface MapEvent {
  type: 'click' | 'dblclick' | 'mousedown' | 'mouseup' | 'mouseover' | 'mouseout' | 'mousemove' | 'contextmenu' | 'touchstart' | 'touchend' | 'touchmove';
  point: {
    x: number;
    y: number;
  };
  lngLat: {
    lng: number;
    lat: number;
  };
  features?: any[];
  originalEvent?: any;
  target?: any;
}

export interface MapBounds {
  northeast: {
    latitude: number;
    longitude: number;
  };
  southwest: {
    latitude: number;
    longitude: number;
  };
  contains: (point: { latitude: number; longitude: number }) => boolean;
  extend: (point: { latitude: number; longitude: number }) => MapBounds;
  getCenter: () => { latitude: number; longitude: number };
  getNorthEast: () => { latitude: number; longitude: number };
  getSouthWest: () => { latitude: number; longitude: number };
}

export interface MapGeocoder {
  id: string;
  placeholder?: string;
  position?: 'top-left' | 'top-right';
  countries?: string[];
  types?: ('country' | 'region' | 'postcode' | 'district' | 'place' | 'locality' | 'neighborhood' | 'address' | 'poi')[];
  language?: string;
  limit?: number;
  proximity?: {
    latitude: number;
    longitude: number;
  };
  bbox?: [number, number, number, number];
  autocomplete?: boolean;
  fuzzyMatch?: boolean;
  routing?: boolean;
  worldview?: string;
  onResult?: (result: MapGeocoderResult) => void;
  onError?: (error: any) => void;
  onLoading?: (loading: boolean) => void;
}

export interface MapGeocoderResult {
  id: string;
  type: 'Feature';
  place_name: string;
  place_name_en?: string;
  place_type: string[];
  relevance: number;
  properties: Record<string, any>;
  text: string;
  text_en?: string;
  bbox?: [number, number, number, number];
  center: [number, number];
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  context?: Array<{
    id: string;
    text: string;
    text_en?: string;
    short_code?: string;
  }>;
}

export interface MapDirections {
  id: string;
  waypoints: Array<{
    coordinates: [number, number];
    approach?: 'unrestricted' | 'curb';
    bearing?: [number, number];
    radius?: number;
    waypointName?: string;
  }>;
  profile: 'driving' | 'walking' | 'cycling';
  alternatives?: boolean;
  annotations?: ('duration' | 'distance' | 'speed' | 'congestion')[];
  geometries?: 'geojson' | 'polyline' | 'polyline6';
  overview?: 'full' | 'simplified' | 'false';
  steps?: boolean;
  bearings?: boolean;
  continue_straight?: boolean;
  exclude?: string[];
  voice_instructions?: boolean;
  banner_instructions?: boolean;
  roundabout_exits?: boolean;
  voice_units?: 'imperial' | 'metric';
  approaches?: ('unrestricted' | 'curb')[];
  waypoints_per_route?: boolean;
  onResult?: (result: MapDirectionsResult) => void;
  onError?: (error: any) => void;
}

export interface MapDirectionsResult {
  routes: Array<{
    distance: number;
    duration: number;
    geometry: any;
    legs: Array<{
      distance: number;
      duration: number;
      steps: Array<{
        distance: number;
        duration: number;
        geometry: any;
        name: string;
        mode: string;
        maneuver: {
          bearing_after: number;
          bearing_before: number;
          location: [number, number];
          modifier?: string;
          type: string;
          instruction: string;
          exit?: number;
        };
        voiceInstructions?: Array<{
          distanceAlongGeometry: number;
          announcement: string;
          ssmlAnnouncement: string;
        }>;
        bannerInstructions?: Array<{
          distanceAlongGeometry: number;
          primary: {
            text: string;
            components: Array<{
              text: string;
              type: 'text' | 'icon' | 'delimiter';
              abbr?: string;
              abbr_priority?: number;
            }>;
            type?: string;
            modifier?: string;
            degrees?: number;
            driving_side?: string;
            mode?: string;
            rotary_name?: string;
            rotary_pronunciation?: string;
            exit_number?: string;
            exit_name?: string;
          };
          secondary?: any;
          then?: any;
          sub?: any;
        }>;
        driving_side: string;
        weight: number;
        intersections: Array<{
          location: [number, number];
          bearings: number[];
          entry: boolean[];
          in?: number;
          out?: number;
          lanes: Array<{
            indications: string[];
            valid: boolean;
            valid_indication?: string;
          }>;
          admin_index?: number;
          outlet_map_id?: string;
          geometry_index?: number;
          rest_stop?: any;
          toll_collection?: any;
          service?: any;
          is_urban?: boolean;
          classes?: string[];
          turn_weight?: number;
          turn_duration?: number;
          mapbox_streets_v8?: {
            class: string;
          };
          isochrone?: any;
          freeway?: any;
          surface?: string;
          bridge?: boolean;
          tunnel?: boolean;
        }>;
        destinations?: string;
        exits?: string;
        ref?: string;
        rotary_name?: string;
        rotary_pronunciation?: string;
        destination?: string;
        exits_name?: string;
        exits_destination?: string;
        destinations_name?: string;
        mode: string;
        pronunciation?: string;
        destinations_ref?: string;
        distance: number;
        name: string;
        weight: number;
        duration: number;
        type?: string;
        instruction?: string;
      }>;
      summary: string;
      weight: number;
      duration: number;
      distance: number;
    }>;
    weight_name: string;
    weight: number;
    duration: number;
    distance: number;
  }>;
  waypoints: Array<{
    distance: number;
    name: string;
    location: [number, number];
  }>;
  code: string;
  uuid: string;
}

export interface MapTraffic {
  id: string;
  congestion: 'low' | 'moderate' | 'heavy' | 'severe';
  speed: number;
  speedUnCapped?: number;
  travelTime: number;
  baseTime?: number;
  geometry: any;
  metadata?: Record<string, any>;
}

export interface MapWeather {
  id: string;
  type: 'precipitation' | 'temperature' | 'wind' | 'humidity' | 'pressure' | 'visibility' | 'air_quality';
  value: number;
  unit: string;
  timestamp: Date;
  geometry: any;
  metadata?: Record<string, any>;
}

export interface MapIncident {
  id: string;
  type: 'accident' | 'construction' | 'hazard' | 'weather' | 'emergency' | 'maintenance' | 'event' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  startTime: Date;
  endTime?: Date;
  geometry: any;
  impactRadius?: number;
  metadata?: Record<string, any>;
}

export interface MapSensor {
  id: string;
  type: 'traffic' | 'weather' | 'air_quality' | 'noise' | 'camera' | 'radar';
  status: 'online' | 'offline' | 'maintenance' | 'error';
  location: {
    latitude: number;
    longitude: number;
  };
  coverage?: number; // radius in meters
  lastReading?: {
    timestamp: Date;
    value: any;
    unit?: string;
  };
  metadata?: Record<string, any>;
}

export interface MapConfig {
  apiKey?: string;
  mapStyle?: string | MapStyle;
  center?: {
    latitude: number;
    longitude: number;
  };
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  maxBounds?: MapBounds;
  bearing?: number;
  pitch?: number;
  interactive?: boolean;
  scrollZoom?: boolean;
  dragRotate?: boolean;
  dragPan?: boolean;
  keyboard?: boolean;
  doubleClickZoom?: boolean;
  touchZoomRotate?: boolean;
  cooperativeGestures?: boolean;
  preserveDrawingBuffer?: boolean;
  antialias?: boolean;
  refreshExpiredTiles?: boolean;
  maxTileCacheSize?: number;
  localIdeographFontFamily?: string;
  showTileBoundaries?: boolean;
  showCollisionBoxes?: boolean;
  showOverdrawInspector?: boolean;
  fadeDuration?: number;
  crossSourceCollisions?: boolean;
  container?: string | HTMLElement;
  style?: string | MapStyle;
  hash?: boolean | string;
  locale?: Record<string, string>;
  RTLTextPlugin?: string;
  transformRequest?: (url: string, resourceType: string) => any;
  collectResourceTiming?: boolean;
  attributionControl?: boolean;
  customAttribution?: string | string[];
  logoPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  failIfMajorPerformanceCaveat?: boolean;
  performanceMetricsCollection?: boolean;
  maxCanvasSize?: [number, number];
  accessToken?: string;
}

export interface MapInstance {
  addMarker: (marker: MapMarker) => void;
  removeMarker: (id: string) => void;
  updateMarker: (id: string, updates: Partial<MapMarker>) => void;
  addPolyline: (polyline: MapPolyline) => void;
  removePolyline: (id: string) => void;
  updatePolyline: (id: string, updates: Partial<MapPolyline>) => void;
  addPolygon: (polygon: MapPolygon) => void;
  removePolygon: (id: string) => void;
  updatePolygon: (id: string, updates: Partial<MapPolygon>) => void;
  addCircle: (circle: MapCircle) => void;
  removeCircle: (id: string) => void;
  updateCircle: (id: string, updates: Partial<MapCircle>) => void;
  addHeatmap: (heatmap: MapHeatmap) => void;
  removeHeatmap: (id: string) => void;
  updateHeatmap: (id: string, updates: Partial<MapHeatmap>) => void;
  addLayer: (layer: MapLayer) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, updates: Partial<MapLayer>) => void;
  setViewport: (viewport: Partial<MapViewport>) => void;
  getViewport: () => MapViewport;
  fitBounds: (bounds: MapBounds, options?: { padding?: number; maxZoom?: number }) => void;
  addPopup: (popup: MapPopup) => void;
  removePopup: (id: string) => void;
  addControl: (control: MapControl) => void;
  removeControl: (id: string) => void;
  on: (event: string, handler: (event: MapEvent) => void) => void;
  off: (event: string, handler?: (event: MapEvent) => void) => void;
  destroy: () => void;
}
