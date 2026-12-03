import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import { fonts, radius } from '../../theme/tokens';

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  onClose: () => void;
  type?: 'success' | 'error' | 'warning' | 'info';
}

export default function CustomAlert({ visible, title, message, buttons, onClose, type = 'info' }: CustomAlertProps) {
  const { colors } = useTheme();

  const icon: Record<string, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
    success: { name: 'checkmark-circle', color: colors.success },
    error: { name: 'alert-circle', color: colors.error },
    warning: { name: 'warning', color: '#E08A00' },
    info: { name: 'information-circle', color: colors.primary },
  };
  const tone = icon[type] ?? icon.info;
  const row = buttons.length > 2 ? 'column' : 'row';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]} accessibilityViewIsModal>
          <View style={[styles.iconWrap, { backgroundColor: tone.color + '1F' }]}>
            <Ionicons name={tone.name} size={30} color={tone.color} />
          </View>
          <AppText variant="heading" style={styles.title}>{title}</AppText>
          {message ? <AppText color="textSecondary" style={styles.message}>{message}</AppText> : null}

          <View style={[styles.buttons, { flexDirection: row }]}>
            {buttons.map((button, index) => {
              const cancel = button.style === 'cancel';
              const destructive = button.style === 'destructive';
              const bg = cancel ? colors.inputBg : destructive ? colors.error : colors.primary;
              const fg = cancel ? colors.text : colors.onPrimary;
              return (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: pressed ? 0.85 : 1 }, row === 'row' && styles.rowButton]}
                  onPress={() => {
                    button.onPress?.();
                    onClose();
                  }}
                >
                  <AppText style={[styles.buttonText, { color: fg }]}>{button.text}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  card: { borderRadius: radius.xl, padding: 24, width: '100%', maxWidth: 360, alignItems: 'center' },
  iconWrap: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { textAlign: 'center', marginBottom: 6 },
  message: { textAlign: 'center', marginBottom: 22 },
  buttons: { width: '100%', gap: 10 },
  button: { height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  rowButton: { flex: 1 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15 },
});
