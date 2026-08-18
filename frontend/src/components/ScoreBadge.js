import { View, Text, StyleSheet } from 'react-native';

import { COLORS, FONT_SIZES, SPACING, FONT_FAMILIES } from '../constants/theme';

const GRADE_COLORS = {
  A: '#2E7D32',
  B: '#5B8C3A',
  C: '#B08900',
  D: '#C4551F',
  E: '#BA1A1A',
};

function scoreColor(score, grade) {
  if (grade && GRADE_COLORS[grade]) return GRADE_COLORS[grade];
  if (score == null) return COLORS.textMuted;
  if (score >= 80) return GRADE_COLORS.A;
  if (score >= 65) return GRADE_COLORS.B;
  if (score >= 50) return GRADE_COLORS.C;
  if (score >= 35) return GRADE_COLORS.D;
  return GRADE_COLORS.E;
}

export default function ScoreBadge({ score, grade, label, size = 92 }) {
  const hasScore = typeof score === 'number' && !Number.isNaN(score);
  const value = hasScore ? Math.max(0, Math.min(100, Math.round(score))) : null;
  const color = scoreColor(value, grade);
  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.circleWrap,
          { width: size + 12, height: size + 12, borderRadius: (size + 12) / 2 },
        ]}
      >
        <View
          style={[
            styles.circle,
            { width: size, height: size, borderRadius: size / 2, borderColor: color },
          ]}
        >
          <Text style={[styles.value, { color }]}>{value ?? 'N/A'}</Text>
          {value != null ? <Text style={styles.outOf}>/ 100</Text> : null}
        </View>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  circleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  value: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    lineHeight: 30,
    fontFamily: FONT_FAMILIES.headline,
  },
  outOf: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.body,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.label,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
