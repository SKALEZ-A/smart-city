// Mobile App Navigation Types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Onboarding: undefined;
  Emergency: undefined;
  Settings: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: { redirectTo?: string };
  Register: undefined;
  ForgotPassword: undefined;
  VerifyEmail: { email: string };
  ResetPassword: { token: string };
};

export type MainTabParamList = {
  Home: undefined;
  Traffic: undefined;
  Routes: undefined;
  Parking: undefined;
  Transit: undefined;
  Profile: undefined;
};

export type HomeStackParamList = {
  Dashboard: undefined;
  TrafficAlerts: undefined;
  WeatherInfo: undefined;
  EmergencyContacts: undefined;
  CityNews: undefined;
};

export type TrafficStackParamList = {
  Map: undefined;
  IntersectionDetail: { intersectionId: string };
  TrafficReport: undefined;
  CongestionZones: undefined;
  SensorStatus: undefined;
};

export type RoutesStackParamList = {
  RoutePlanner: undefined;
  RouteDetails: { routeId: string };
  RouteHistory: undefined;
  SavedRoutes: undefined;
  RoutePreferences: undefined;
};

export type ParkingStackParamList = {
  ParkingMap: undefined;
  ParkingSpotDetail: { spotId: string };
  ParkingReservation: { spotId: string };
  ParkingHistory: undefined;
  ParkingPreferences: undefined;
};

export type TransitStackParamList = {
  TransitMap: undefined;
  StopDetail: { stopId: string };
  RouteDetail: { routeId: string };
  Schedule: { routeId: string };
  TransitAlerts: undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
  EditProfile: undefined;
  Preferences: undefined;
  Notifications: undefined;
  Privacy: undefined;
  About: undefined;
  Help: undefined;
  Feedback: undefined;
};

export type SettingsStackParamList = {
  MainSettings: undefined;
  AccountSettings: undefined;
  PrivacySettings: undefined;
  NotificationSettings: undefined;
  LocationSettings: undefined;
  AccessibilitySettings: undefined;
  LanguageSettings: undefined;
  ThemeSettings: undefined;
  AdvancedSettings: undefined;
};

export type EmergencyStackParamList = {
  EmergencyDashboard: undefined;
  EmergencyCall: { type: 'police' | 'fire' | 'medical' | 'traffic' };
  EmergencyReport: undefined;
  EmergencyContacts: undefined;
  EmergencyRoutes: undefined;
  EmergencyResources: undefined;
};

export type OnboardingStackParamList = {
  Welcome: undefined;
  Permissions: undefined;
  LocationSetup: undefined;
  NotificationSetup: undefined;
  PreferencesSetup: undefined;
  Tutorial: undefined;
};

// Navigation helper types
export interface NavigationState {
  index: number;
  routes: Array<{
    key: string;
    name: string;
    params?: Record<string, any>;
    state?: NavigationState;
  }>;
}

export interface RouteProp<
  ParamList extends Record<string, object | undefined>,
  RouteName extends keyof ParamList = keyof ParamList
> {
  key: string;
  name: RouteName;
  params: ParamList[RouteName];
}

export interface NavigationProp<
  ParamList extends Record<string, object | undefined>,
  RouteName extends keyof ParamList = keyof ParamList
> {
  navigate<RouteName extends keyof ParamList>(
    ...args: ParamList[RouteName] extends undefined
      ? [RouteName] | [RouteName, ParamList[RouteName]]
      : [RouteName, ParamList[RouteName]]
  ): void;
  replace<RouteName extends keyof ParamList>(
    ...args: ParamList[RouteName] extends undefined
      ? [RouteName] | [RouteName, ParamList[RouteName]]
      : [RouteName, ParamList[RouteName]]
  ): void;
  reset(state: Partial<NavigationState> | NavigationState): void;
  goBack(): void;
  setParams(params: Partial<ParamList[RouteName]>): void;
  setOptions(options: Record<string, any>): void;
  isFocused(): boolean;
  canGoBack(): boolean;
  getParent<T = NavigationProp<Record<string, object | undefined>>>(): T | undefined;
  getState(): NavigationState;
  addListener(
    type: 'focus' | 'blur' | 'beforeRemove',
    callback: (e: any) => void
  ): () => void;
  removeListener(
    type: 'focus' | 'blur' | 'beforeRemove',
    callback: (e: any) => void
  ): void;
}

// Tab navigation types
export interface TabBarIconProps {
  focused: boolean;
  color: string;
  size: number;
}

export interface TabBarBadgeProps {
  value?: string | number;
  color?: string;
  size?: 'small' | 'large';
}

export interface TabBarProps {
  state: {
    index: number;
    routes: Array<{
      key: string;
      name: string;
      params?: Record<string, any>;
    }>;
  };
  descriptors: Record<
    string,
    {
      options: {
        tabBarLabel?: string;
        tabBarIcon?: (props: TabBarIconProps) => React.ReactNode;
        tabBarBadge?: string | number;
        tabBarBadgeStyle?: Record<string, any>;
        tabBarAccessibilityLabel?: string;
        tabBarTestID?: string;
      };
      navigation: NavigationProp<MainTabParamList>;
      route: RouteProp<MainTabParamList, keyof MainTabParamList>;
    }
  >;
  navigation: NavigationProp<MainTabParamList>;
  insets: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

// Drawer navigation types
export interface DrawerItemProps {
  label: string;
  icon?: React.ReactNode;
  onPress: () => void;
  focused?: boolean;
  activeTintColor?: string;
  inactiveTintColor?: string;
  activeBackgroundColor?: string;
  inactiveBackgroundColor?: string;
  labelStyle?: Record<string, any>;
  style?: Record<string, any>;
  pressOpacity?: number;
  pressColor?: string;
}

export interface DrawerContentProps {
  state: NavigationState;
  navigation: NavigationProp<Record<string, object | undefined>>;
  descriptors: Record<
    string,
    {
      options: {
        drawerLabel?: string;
        drawerIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
        drawerActiveTintColor?: string;
        drawerInactiveTintColor?: string;
        drawerActiveBackgroundColor?: string;
        drawerInactiveBackgroundColor?: string;
        drawerLabelStyle?: Record<string, any>;
        drawerItemStyle?: Record<string, any>;
      };
      navigation: NavigationProp<Record<string, object | undefined>>;
      route: RouteProp<Record<string, object | undefined>>;
    }
  >;
  progress: any;
}

// Modal navigation types
export interface ModalProps {
  visible: boolean;
  onRequestClose?: () => void;
  onShow?: () => void;
  onDismiss?: () => void;
  animationType?: 'none' | 'slide' | 'fade';
  presentationStyle?: 'fullScreen' | 'pageSheet' | 'formSheet' | 'overFullScreen';
  transparent?: boolean;
  statusBarTranslucent?: boolean;
  hardwareAccelerated?: boolean;
  children: React.ReactNode;
}

// Deep linking types
export interface DeepLinkConfig {
  prefixes: string[];
  config: {
    screens: Record<string, Record<string, string>>;
  };
  getInitialURL?: () => Promise<string | null>;
  subscribe?: (listener: (url: string) => void) => () => void;
  getStateFromPath?: (path: string, options?: any) => NavigationState | undefined;
  getPathFromState?: (state: NavigationState, options?: any) => string;
  getActionFromState?: (state: NavigationState, options?: any) => any;
}

// Navigation theme types
export interface NavigationTheme {
  dark: boolean;
  colors: {
    primary: string;
    background: string;
    card: string;
    text: string;
    border: string;
    notification: string;
  };
  fonts?: {
    regular: {
      fontFamily: string;
      fontWeight: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    };
    medium: {
      fontFamily: string;
      fontWeight: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    };
    bold: {
      fontFamily: string;
      fontWeight: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    };
    heavy: {
      fontFamily: string;
      fontWeight: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    };
  };
}

// Screen options types
export interface ScreenOptions {
  title?: string;
  headerShown?: boolean;
  headerTitle?: string;
  headerTitleStyle?: Record<string, any>;
  headerStyle?: Record<string, any>;
  headerTintColor?: string;
  headerBackTitle?: string;
  headerBackTitleStyle?: Record<string, any>;
  headerLeft?: (props: { tintColor?: string; pressColor?: string; pressOpacity?: number; canGoBack: boolean }) => React.ReactNode;
  headerRight?: (props: { tintColor?: string }) => React.ReactNode;
  headerBackground?: () => React.ReactNode;
  headerTransparent?: boolean;
  headerBlurEffect?: 'light' | 'dark' | 'default';
  headerShadowVisible?: boolean;
  animationTypeForReplace?: 'push' | 'pop';
  animation?: 'default' | 'fade' | 'slide_from_right' | 'slide_from_left' | 'none';
  presentation?: 'card' | 'modal' | 'transparentModal';
  gestureEnabled?: boolean;
  gestureDirection?: 'horizontal' | 'vertical' | 'horizontal-start' | 'horizontal-end' | 'vertical-start' | 'vertical-end';
  transitionSpec?: {
    open: any;
    close: any;
  };
  cardStyle?: Record<string, any>;
  cardOverlayEnabled?: boolean;
  cardOverlay?: () => React.ReactNode;
  cardShadowEnabled?: boolean;
  cardStyleInterpolator?: (props: any) => Record<string, any>;
  headerStyleInterpolator?: (props: any) => Record<string, any>;
}

// Navigation hook return types
export interface UseNavigationReturn {
  navigation: NavigationProp<any>;
  route: RouteProp<any>;
  goBack: () => void;
  navigate: (name: string, params?: Record<string, any>) => void;
  replace: (name: string, params?: Record<string, any>) => void;
  reset: (state: Partial<NavigationState>) => void;
  setParams: (params: Record<string, any>) => void;
  setOptions: (options: Record<string, any>) => void;
  isFocused: boolean;
  canGoBack: boolean;
}

export interface UseRouteReturn<T = Record<string, any>> {
  key: string;
  name: string;
  params: T;
}

// Navigation utilities
export interface NavigationUtils {
  createNavigationContainerRef: () => any;
  useNavigation: () => UseNavigationReturn;
  useRoute: <T = Record<string, any>>() => UseRouteReturn<T>;
  useFocusEffect: (effect: React.EffectCallback) => void;
  useIsFocused: () => boolean;
  useNavigationState: (selector?: (state: NavigationState) => any) => any;
  usePreventRemove: (preventRemove: boolean, callback?: () => void) => void;
  useScrollToTop: (ref: React.RefObject<any>) => void;
  CommonActions: {
    navigate: (name: string, params?: Record<string, any>) => any;
    replace: (name: string, params?: Record<string, any>) => any;
    reset: (state: NavigationState) => any;
    goBack: () => any;
    setParams: (params: Record<string, any>) => any;
  };
  DrawerActions: {
    openDrawer: () => any;
    closeDrawer: () => any;
    toggleDrawer: () => any;
  };
  TabActions: {
    jumpTo: (name: string, params?: Record<string, any>) => any;
  };
}
