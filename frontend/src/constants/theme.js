// Central design tokens for the app.
// Palette: Organic Precision - espresso, oak, cream, sage.
export const COLORS = {
  primary: '#25160E',
  primaryDark: '#3C2A21',
  primaryLight: '#574238',
  primaryContainer: '#3C2A21',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#AA9084',
  primaryFixed: '#FBDCCE',
  primaryFixedDim: '#DEC1B3',
  onPrimaryFixed: '#281810',
  onPrimaryFixedVariant: '#574238',
  inversePrimary: '#DEC1B3',
  inverseSurface: '#31312C',
  inverseOnSurface: '#F3F0EA',

  secondary: '#7D562D',
  secondaryContainer: '#FFCA98',
  secondaryFixed: '#FFDCBD',
  secondaryFixedDim: '#F0BD8B',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#7A532A',
  onSecondaryFixed: '#2C1600',
  onSecondaryFixedVariant: '#623F18',

  tertiary: '#171B06',
  tertiaryContainer: '#2C3018',
  tertiaryFixed: '#E1E6C2',
  tertiaryFixedDim: '#C5C9A7',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#949879',
  onTertiaryFixed: '#1A1D07',
  onTertiaryFixedVariant: '#45492F',

  background: '#FCF9F2',
  surface: '#FCF9F2',
  surfaceContainer: '#F0EEE7',
  surfaceContainerLow: '#F6F3EC',
  surfaceContainerHigh: '#EBE8E1',
  surfaceContainerHighest: '#E5E2DB',
  surfaceVariant: '#E5E2DB',
  surfaceBright: '#FCF9F2',
  surfaceDim: '#DCDAD3',
  surfaceContainerLowest: '#FFFFFF',

  onBackground: '#1C1C18',
  onSurface: '#1C1C18',
  onSurfaceVariant: '#4F4540',

  outline: '#81756F',
  outlineVariant: '#D2C3BD',

  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onError: '#FFFFFF',
  onErrorContainer: '#93000A',

  white: '#FFFFFF',
  text: '#1C1C18',
  textMuted: '#4F4540',
  textSecondary: '#4F4540',
  border: '#D2C3BD',
  borderLight: '#E5E2DB',
  accent: '#7D562D',
  accentLight: '#FFCA98',
  danger: '#BA1A1A',

  // Backward compatibility aliases for components still transitioning
  primaryDarkOld: '#67566F',
  primaryLightOld: '#E8DDF0',
  surfaceStrong: '#F6F3EC',
  glass: 'rgba(252,249,242,0.72)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
  xxl: 64,
  gutter: 20,
  marginMobile: 20,
  marginDesktop: 80,
  base: 8,
};

export const RADIUS = {
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  full: 999,
};

export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 32,
  display: 48,
};

// Keys map to the exact font names registered via expo-font in App.js.
export const FONT_FAMILIES = {
  headline: 'PlayfairDisplay_700Bold',
  body: 'PlusJakartaSans_400Regular',
  label: 'PlusJakartaSans_600SemiBold',
};

export const SHADOWS = {
  editorial: {
    shadowColor: '#3C2A21',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
    elevation: 4,
  },
  subtle: {
    shadowColor: '#3C2A21',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  nav: {
    shadowColor: '#3C2A21',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
    elevation: 8,
  },
};
