import { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, useWindowDimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import ScoreBadge from '../components/ScoreBadge';
import { getProfile } from '../services/api';
import { computePersonalizedMatch } from '../utils/personalization';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

// Keys match the backend's parsed_label.nutrition shape exactly
// (see ocr-service/backend/app/services/gemini_adapter.py).
const NUTRIENT_ROWS = [
  { key: 'energy', label: 'Energy', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbohydrates', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars', label: 'Sugars', unit: 'g' },
  { key: 'added_sugar', label: 'Added Sugar', unit: 'g' },
  { key: 'fat', label: 'Total Fat', unit: 'g' },
  { key: 'saturated_fat', label: 'Saturated Fat', unit: 'g' },
  { key: 'trans_fat', label: 'Trans Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'g' },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg' },
];

function verdictFor(score) {
  if (score == null) return "We couldn't fully evaluate this label. Try a clearer photo.";
  if (score >= 80) return 'Excellent nutritional profile.';
  if (score >= 65) return 'Good choice — fits well into a balanced diet.';
  if (score >= 50) return 'Moderately healthy. Best enjoyed in moderation.';
  if (score >= 35) return 'Not an ideal everyday choice.';
  return 'Highly processed. Best treated as an occasional treat.';
}

function matchColor(level) {
  if (level === 'Not Safe For You') return COLORS.error;
  if (level === 'Excellent Match') return '#2E7D32';
  if (level === 'Good Match') return '#5B8C3A';
  if (level === 'Fair Match') return '#B08900';
  if (level === 'Poor Match') return '#C4551F';
  return COLORS.error;
}

export default function ResultScreen({ route, navigation }) {
  const { rawText = '', imageUri, result } = route.params ?? {};
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 860;

  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let mounted = true;
    getProfile().then((p) => {
      if (mounted) setProfile(p);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const parsed = result?.parsed_label ?? {};
  const analysis = result?.analysis ?? {};

  const productName = parsed.product_name || parsed.brand || 'Unidentified Product';
  const brand = parsed.brand || '';

  const nutrition = parsed.nutrition || {};
  const ingredients = parsed.ingredients || [];
  const allergens = parsed.allergens || [];
  const vitamins = parsed.vitamins || {};
  const minerals = parsed.minerals || {};

  const [showRaw, setShowRaw] = useState(false);

  const warnings = analysis?.warnings ?? [];
  const visibleNutrients = NUTRIENT_ROWS.filter((row) => nutrition[row.key]?.value != null);

  const match = useMemo(() => {
    if (!result || !profile) return null;
    return computePersonalizedMatch(profile, result);
  }, [result, profile]);

  const userAllergySet = new Set((profile?.allergies || []).map((a) => a.toLowerCase()));

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      {!result ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>No scan result</Text>
          <Text style={styles.emptyStateBody}>Scan a food label to see its health score here.</Text>
          <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Scan')} accessibilityRole="button">
            <Text style={styles.buttonText}>Scan a Label</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={isDesktop ? styles.topRow : undefined}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={[styles.image, isDesktop && styles.imageDesktop]}
                resizeMode="cover"
              />
            ) : null}

            {/* Hero: product + scores */}
            <View style={[styles.heroCard, isDesktop && styles.heroCardDesktop]}>
              <LinearGradient colors={[COLORS.primary, '#3C2A21']} style={styles.heroGradient}>
                <Text style={styles.productName}>{productName}</Text>
                {brand ? <Text style={styles.brandText}>{brand}</Text> : null}
                {parsed.serving?.size ? (
                  <Text style={styles.servingText}>
                    Serving: {parsed.serving.size}{parsed.serving.unit || 'g'} · {(parsed.serving.type || 'per serving').replace(/_/g, ' ')}
                  </Text>
                ) : null}

                <View style={styles.scoresRow}>
                  <View style={styles.scoreBlock}>
                    <ScoreBadge
                      score={analysis.general_score}
                      grade={analysis.nutrition_grade}
                      label="Health Score"
                      size={82}
                    />
                    <Text style={styles.verdictText}>{verdictFor(analysis.general_score)}</Text>
                  </View>

                  <View style={styles.scoreDivider} />

                  <View style={styles.scoreBlock}>
                    {match ? (
                      <>
                        <View style={styles.matchBadgeWrap}>
                          <View
                            style={[
                              styles.matchCircle,
                              { borderColor: matchColor(match.level) },
                            ]}
                          >
                            <Text style={[styles.matchValue, { color: matchColor(match.level) }]}>
                              {match.unsafe ? '!' : match.score}
                            </Text>
                            {!match.unsafe ? <Text style={styles.matchOutOf}>/ 100</Text> : null}
                          </View>
                          <Text style={styles.label}>Your Match</Text>
                        </View>
                        <Text style={[styles.verdictText, { color: matchColor(match.level) === COLORS.error ? '#FFB4A9' : COLORS.secondaryFixed }]}>
                          {match.level}
                        </Text>
                      </>
                    ) : (
                      <View style={styles.matchBadgeWrap}>
                        <View style={styles.matchCircle}>
                          <Text style={styles.matchPending}>…</Text>
                        </View>
                        <Text style={styles.label}>Your Match</Text>
                      </View>
                    )}
                  </View>
                </View>
              </LinearGradient>
            </View>
          </View>

          {/* Personalization breakdown */}
          {match ? (
            <View style={[styles.personalCard, match.unsafe && styles.personalCardUnsafe]}>
              <Text style={styles.personalTitle}>
                {match.unsafe ? '⚠ Not safe for your profile' : 'Personalized for you'}
              </Text>
              <View style={styles.tagRow}>
                {profile?.fitnessGoal ? <View style={styles.tag}><Text style={styles.tagText}>{profile.fitnessGoal}</Text></View> : null}
                {profile?.dietaryPreference ? <View style={styles.tag}><Text style={styles.tagText}>{profile.dietaryPreference}</Text></View> : null}
                {(profile?.allergies || []).map((a) => (
                  <View key={a} style={styles.tagDanger}><Text style={styles.tagDangerText}>{a} allergy</Text></View>
                ))}
                {(profile?.diseases || []).map((d) => (
                  <View key={d} style={styles.tag}><Text style={styles.tagText}>{d}</Text></View>
                ))}
              </View>
              {match.negatives.length > 0 ? (
                <View style={styles.personalList}>
                  {match.negatives.map((reason, i) => (
                    <Text key={i} style={styles.personalNegative}>✕ {reason}</Text>
                  ))}
                </View>
              ) : null}
              {match.positives.length > 0 ? (
                <View style={styles.personalList}>
                  {match.positives.map((reason, i) => (
                    <Text key={i} style={styles.personalPositive}>✓ {reason}</Text>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Warnings */}
          {warnings.length > 0 ? (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>Warnings</Text>
              {warnings.map((warning, i) => (
                <Text key={i} style={styles.warningText}>
                  ⚠ {warning}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Positive / Negative reasons (general) */}
          {(analysis?.positive_reasons?.length > 0 || analysis?.negative_reasons?.length > 0) && (
            <View style={styles.reasonsGrid}>
              {analysis?.positive_reasons?.length > 0 && (
                <View style={[styles.reasonsCard, styles.reasonsCardPositive]}>
                  <Text style={styles.reasonsTitlePositive}>What's good</Text>
                  {analysis.positive_reasons.map((reason, index) => (
                    <Text key={index} style={styles.reasonPositive}>
                      ✓ {reason}
                    </Text>
                  ))}
                </View>
              )}
              {analysis?.negative_reasons?.length > 0 && (
                <View style={[styles.reasonsCard, styles.reasonsCardNegative]}>
                  <Text style={styles.reasonsTitleNegative}>Watch out for</Text>
                  {analysis.negative_reasons.map((reason, index) => (
                    <Text key={index} style={styles.reasonNegative}>
                      ✕ {reason}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Nutrition breakdown */}
          {visibleNutrients.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Nutrition Breakdown</Text>
              <Text style={styles.sectionSubtitle}>
                {parsed.serving?.size
                  ? `Per serving (${parsed.serving.size}${parsed.serving.unit || 'g'})`
                  : 'As shown on the label'}
              </Text>
              <View style={styles.nutritionCard}>
                {visibleNutrients.map((row, i) => (
                  <View key={row.key} style={[styles.nutritionRow, i > 0 && styles.nutritionRowBorder]}>
                    <Text style={styles.nutritionLabel}>{row.label}</Text>
                    <Text style={styles.nutritionValue}>
                      {nutrition[row.key]?.value ?? '-'} {nutrition[row.key]?.unit || row.unit}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Vitamins & Minerals */}
          {(Object.keys(vitamins).length > 0 || Object.keys(minerals).length > 0) ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Vitamins & Minerals</Text>
              <View style={styles.microGrid}>
                {Object.entries(vitamins).map(([name, value]) => (
                  <View key={name} style={styles.microCard}>
                    <Text style={styles.microLabel}>{name}</Text>
                    <Text style={styles.microValue}>{String(value)}</Text>
                  </View>
                ))}
                {Object.entries(minerals).map(([name, value]) => (
                  <View key={name} style={styles.microCard}>
                    <Text style={styles.microLabel}>{name}</Text>
                    <Text style={styles.microValue}>{String(value)}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Ingredients */}
          {ingredients.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ingredients</Text>
              <View style={styles.chipWrap}>
                {ingredients.map((ing, i) => (
                  <View key={i} style={styles.ingredientChip}>
                    <Text style={styles.ingredientText}>{ing}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Allergens */}
          {allergens.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Allergens</Text>
              <View style={styles.chipWrap}>
                {allergens.map((allergen, index) => {
                  const isUserAllergy = userAllergySet.has(allergen.toLowerCase());
                  return (
                    <View key={index} style={styles.allergenChip}>
                      <Text style={styles.allergenText}>
                        ⚠ {allergen}{isUserAllergy ? ' · your allergy' : ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Scanned text toggle */}
          {rawText ? (
            <TouchableOpacity onPress={() => setShowRaw((v) => !v)} accessibilityRole="button" style={styles.rawToggle}>
              <Text style={styles.rawToggleText}>
                {showRaw ? 'Hide scanned ingredient text' : 'Show scanned ingredient text'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {showRaw && rawText ? (
            <View style={styles.textBox}>
              <Text style={styles.rawText}>{rawText}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Scan')} accessibilityRole="button">
            <Text style={styles.buttonText}>Scan Another Label</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: {
    padding: SPACING.lg,
    paddingBottom: 100,
    gap: SPACING.md,
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xxl,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  emptyStateBody: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
    textAlign: 'center',
  },
  topRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'stretch',
  },
  image: {
    height: 200,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  imageDesktop: {
    width: 220,
    height: 'auto',
    flexShrink: 0,
  },
  heroCard: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.editorial,
  },
  heroCardDesktop: {
    flex: 1,
  },
  heroGradient: {
    padding: SPACING.lg,
    height: '100%',
  },
  productName: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '800',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.headline,
  },
  brandText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.secondaryFixed,
    marginTop: 2,
    fontFamily: FONT_FAMILIES.body,
  },
  servingText: {
    fontSize: FONT_SIZES.xs,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
    fontFamily: FONT_FAMILIES.body,
    textTransform: 'capitalize',
  },
  scoresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  scoreBlock: {
    flex: 1,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  scoreDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginHorizontal: SPACING.sm,
  },
  matchBadgeWrap: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  matchCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    fontFamily: FONT_FAMILIES.headline,
  },
  matchOutOf: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.body,
  },
  matchPending: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textMuted,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.label,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  verdictText: {
    color: COLORS.secondaryFixed,
    fontSize: FONT_SIZES.xs,
    fontWeight: '500',
    lineHeight: 16,
    textAlign: 'center',
    fontFamily: FONT_FAMILIES.body,
  },

  personalCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.subtle,
  },
  personalCardUnsafe: {
    backgroundColor: COLORS.errorContainer,
    borderColor: COLORS.error,
  },
  personalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  tag: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  tagText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.label,
  },
  tagDanger: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  tagDangerText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.onErrorContainer,
    fontFamily: FONT_FAMILIES.label,
  },
  personalList: {
    gap: 4,
  },
  personalPositive: {
    color: '#2E7D32',
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  personalNegative: {
    color: COLORS.error,
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
    fontWeight: '600',
  },

  warningCard: {
    backgroundColor: COLORS.errorContainer,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  warningTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.onErrorContainer,
    fontFamily: FONT_FAMILIES.label,
    marginBottom: 2,
  },
  warningText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.onErrorContainer,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  reasonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  reasonsCard: {
    flex: 1,
    minWidth: 240,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 6,
  },
  reasonsCardPositive: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderColor: COLORS.borderLight,
  },
  reasonsCardNegative: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderColor: COLORS.borderLight,
  },
  reasonsTitlePositive: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: '#2E7D32',
    fontFamily: FONT_FAMILIES.label,
    marginBottom: 2,
  },
  reasonsTitleNegative: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.error,
    fontFamily: FONT_FAMILIES.label,
    marginBottom: 2,
  },
  reasonPositive: {
    color: '#2E7D32',
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  reasonNegative: {
    color: COLORS.error,
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  section: {
    gap: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  sectionSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
    marginBottom: SPACING.xs,
  },
  nutritionCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  nutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  nutritionRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  nutritionLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  nutritionValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  microGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  microCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    minWidth: 130,
  },
  microLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.label,
    fontWeight: '600',
  },
  microValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.body,
    marginTop: 2,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  ingredientChip: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  ingredientText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.label,
  },
  allergenChip: {
    backgroundColor: COLORS.errorContainer,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  allergenText: {
    color: COLORS.onErrorContainer,
    fontWeight: '700',
    fontSize: FONT_SIZES.sm,
    fontFamily: FONT_FAMILIES.body,
  },
  rawToggle: {
    alignSelf: 'flex-start',
  },
  rawToggleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.secondary,
    fontFamily: FONT_FAMILIES.label,
  },
  textBox: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
  },
  rawText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 22,
    fontFamily: FONT_FAMILIES.body,
  },
  button: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    alignItems: 'center',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    ...SHADOWS.subtle,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
});
