import { Text, TouchableOpacity, StyleSheet } from 'react-native';

import { COLORS, RADIUS, SPACING, FONT_SIZES, FONT_FAMILIES } from '../constants/theme';

export default function Chip({ label, selected, onPress, danger = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[
        styles.chip,
        selected && (danger ? styles.chipSelectedDanger : styles.chipSelected),
      ]}
    >
      <Text
        style={[
          styles.label,
          selected && (danger ? styles.labelSelectedDanger : styles.labelSelected),
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  chipSelectedDanger: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.label,
  },
  labelSelected: {
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.label,
  },
  labelSelectedDanger: {
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.label,
  },
});
