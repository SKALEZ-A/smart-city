// Dashboard Screen Styles
import { StyleSheet, Dimensions, Platform } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from './theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  welcomeContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  welcomeText: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  locationText: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
  },
  mapContainer: {
    height: SCREEN_HEIGHT * 0.35,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  map: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  statCard: {
    width: (SCREEN_WIDTH - spacing.lg * 2 - spacing.md) / 2,
    marginBottom: spacing.md,
    marginRight: spacing.md,
  },
  alertsCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  weatherCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  quickActionsCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  emergencyContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  emergencyButton: {
    marginBottom: spacing.md,
  },
  emergencyText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  // Loading states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  // Error states
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    ...typography.button,
    color: colors.surface,
  },
  // Empty states
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    ...typography.h2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  emptySubtext: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  // Responsive styles
  '@media (max-width: 375px)': {
    welcomeContainer: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    mapContainer: {
      height: SCREEN_HEIGHT * 0.3,
      marginHorizontal: spacing.md,
    },
    statsGrid: {
      paddingHorizontal: spacing.md,
    },
    statCard: {
      width: (SCREEN_WIDTH - spacing.md * 2 - spacing.sm) / 2,
      marginRight: spacing.sm,
    },
  },
  '@media (min-width: 768px)': {
    container: {
      maxWidth: 768,
      alignSelf: 'center',
      width: '100%',
    },
    mapContainer: {
      height: SCREEN_HEIGHT * 0.4,
    },
    statsGrid: {
      justifyContent: 'space-between',
    },
    statCard: {
      width: (SCREEN_WIDTH - spacing.lg * 2 - spacing.md * 3) / 4,
      marginRight: 0,
    },
  },
});

// Dynamic styles based on theme
export const getDynamicStyles = (theme: 'light' | 'dark') => ({
  container: {
    backgroundColor: theme === 'dark' ? colors.backgroundDark : colors.background,
  },
  surface: {
    backgroundColor: theme === 'dark' ? colors.surfaceDark : colors.surface,
  },
  text: {
    color: theme === 'dark' ? colors.textDark : colors.text,
  },
  textSecondary: {
    color: theme === 'dark' ? colors.textSecondaryDark : colors.textSecondary,
  },
  border: {
    borderColor: theme === 'dark' ? colors.borderDark : colors.border,
  },
});

// Animation styles
export const animations = {
  fadeIn: {
    opacity: 1,
    transform: [{ translateY: 0 }],
  },
  fadeOut: {
    opacity: 0,
    transform: [{ translateY: 20 }],
  },
  slideInFromBottom: {
    transform: [{ translateY: 0 }],
  },
  slideOutToBottom: {
    transform: [{ translateY: 100 }],
  },
  scaleIn: {
    transform: [{ scale: 1 }],
  },
  scaleOut: {
    transform: [{ scale: 0.8 }],
  },
};

// Platform-specific styles
export const platformStyles = {
  ...Platform.select({
    ios: {
      container: {
        paddingTop: 0,
      },
      mapContainer: {
        borderRadius: borderRadius.lg,
        shadowColor: colors.shadow,
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
    },
    android: {
      container: {
        paddingTop: 0,
      },
      mapContainer: {
        elevation: 4,
        borderRadius: borderRadius.lg,
      },
    },
    web: {
      container: {
        minHeight: '100vh',
      },
      mapContainer: {
        boxShadow: shadows.md.boxShadow,
      },
    },
  }),
};

export default styles;
