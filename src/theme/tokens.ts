// Design tokens for Redi Rental. Colours live in ThemeContext (light/dark); everything else is here.

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const radius = {
  sm: 10,   // chips, small tags
  md: 14,   // buttons, inputs
  lg: 20,   // cards
  xl: 28,   // sheets, hero tiles
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const BRAND = {
  name: 'Redi Rental',
  blue: '#1F5EFF',
  amber: '#FFB020',
} as const;

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';

export const typography: Record<TextVariant, { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing?: number }> = {
  display:    { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  title:      { fontFamily: fonts.bold,      fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  heading:    { fontFamily: fonts.bold,      fontSize: 18, lineHeight: 24 },
  body:       { fontFamily: fonts.regular,   fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold,  fontSize: 15, lineHeight: 22 },
  caption:    { fontFamily: fonts.medium,    fontSize: 13, lineHeight: 18 },
  label:      { fontFamily: fonts.semibold,  fontSize: 13, lineHeight: 18 },
};
