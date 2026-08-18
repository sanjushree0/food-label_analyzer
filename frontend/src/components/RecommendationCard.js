import { View, Text, StyleSheet } from 'react-native';

import { COLORS, RADIUS, SPACING, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

export default function RecommendationCard({ item, variant = 'recommend' }) {
  const isAvoid = variant === 'avoid';

  return (
    <View style={[styles.card, isAvoid && styles.cardAvoid]}>
      <View style={styles.row}>
        <View style={[styles.badge, isAvoid ? styles.badgeAvoid : styles.badgeRecommend]}>
          <Text style={[styles.badgeText, isAvoid ? styles.badgeTextAvoid : styles.badgeTextRecommend]}>
            {isAvoid ? 'Avoid' : 'Good'}
          </Text>
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
      </View>
      {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
      {item.tag ? <Text style={styles.tag}>{item.tag}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    padding: SPACING.md,
    gap: SPACING.xs,
    ...SHADOWS.subtle,
  },
  cardAvoid: {
    borderLeftColor: COLORS.error,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  badge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
  },
  badgeRecommend: {
    backgroundColor: COLORS.secondaryFixed,
  },
  badgeAvoid: {
    backgroundColor: COLORS.errorContainer,
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
  badgeTextRecommend: {
    color: COLORS.primaryLight,
  },
  badgeTextAvoid: {
    color: COLORS.error,
  },
  name: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  reason: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  tag: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.secondary,
    fontFamily: FONT_FAMILIES.label,
  },
});
