import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { typography, TextVariant } from '../../theme/tokens';

type ColorKey = 'text' | 'textSecondary' | 'primary' | 'error' | 'success' | 'onPrimary' | 'accent';

interface Props extends TextProps {
  variant?: TextVariant;
  color?: ColorKey | string;
}

/** Themed text using the Plus Jakarta Sans type scale. */
export default function AppText({ variant = 'body', color = 'text', style, ...rest }: Props) {
  const { colors } = useTheme();
  const resolved = (colors as Record<string, string>)[color] ?? color;
  const base: TextStyle = { ...typography[variant], color: resolved };
  return <Text {...rest} style={[base, style]} />;
}
