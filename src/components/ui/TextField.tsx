import React, { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { fonts, radius } from '../../theme/tokens';
import AppText from './AppText';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  prefix?: string;      // e.g. "+91"
  optional?: boolean;
}

export default function TextField({ label, error, prefix, optional, style, onFocus, onBlur, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.border;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <AppText variant="label" color="textSecondary">{label}</AppText>
        {optional ? <AppText variant="caption" color="textSecondary">Optional</AppText> : null}
      </View>
      <View style={[styles.field, { backgroundColor: colors.inputBg, borderColor, borderWidth: focused || error ? 1.5 : 1 }]}>
        {prefix ? (
          <View style={[styles.prefix, { borderRightColor: colors.border }]}>
            <AppText variant="bodyStrong">{prefix}</AppText>
          </View>
        ) : null}
        <TextInput
          {...rest}
          accessibilityLabel={label}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          style={[styles.input, { color: colors.text }, style]}
        />
      </View>
      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={15} color={colors.error} />
          <AppText variant="caption" color="error" style={styles.errorText}>{error}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, minHeight: 54 },
  prefix: { paddingHorizontal: 14, height: 28, justifyContent: 'center', borderRightWidth: 1 },
  input: { flex: 1, paddingHorizontal: 14, fontFamily: fonts.medium, fontSize: 16, paddingVertical: 12 },
  errorRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  errorText: { marginLeft: 5, flex: 1 },
});
