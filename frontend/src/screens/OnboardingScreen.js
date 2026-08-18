import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
  Animated,
} from 'react-native';
import Chip from '../components/Chip';
import { saveProfile, setOnboardingComplete } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

const GOAL_OPTIONS = [
  {
    value: 'Weight Loss',
    description: 'Sustainable calorie awareness through smarter everyday choices.',
    photoId: 5103671,
  },
  {
    value: 'Muscle Gain',
    description: 'Prioritize protein-dense, strength-supporting nutrition.',
    photoId: 4162451,
  },
  {
    value: 'Maintain Weight',
    description: 'Stay steady with balanced, consistent nutrient intake.',
    photoId: 34227771,
  },
  {
    value: 'General Health',
    description: 'A well-rounded foundation across every food group.',
    photoId: 1640777,
  },
];

const DIET_PREFS = ['Vegetarian', 'Vegan', 'Jain', 'Eggetarian', 'Non-Vegetarian'];

const ALLERGEN_OPTIONS = [
  { value: 'Peanuts', subtitle: 'Legumes & groundnuts', photoId: 7717463 },
  { value: 'Tree Nuts', subtitle: 'Almonds, walnuts, cashews', photoId: 32107065 },
  { value: 'Dairy', subtitle: 'Milk, cheese, yogurt', photoId: 4324320 },
  { value: 'Gluten', subtitle: 'Wheat, barley, rye', photoId: 326082 },
  { value: 'Soy', subtitle: 'Tofu, soy milk, lecithin', photoId: 4518599 },
  { value: 'Shellfish', subtitle: 'Shrimp, crab, lobster', photoId: 20811001 },
  { value: 'Eggs', subtitle: 'Whole eggs & egg powder', photoId: 4110234 },
];

const DISEASE_OPTIONS = ['Diabetes', 'Blood Pressure', 'Obesity', 'High Cholesterol', 'Thyroid'];

const STEP_LABELS = ['Basic Info', 'Health Goal', 'Diet Style', 'Allergies', 'Conditions', 'Review'];

function pexelsUrl(id, width = 800) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}

function toggle(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export default function OnboardingScreen({ onComplete }) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState('General Health');
  const [dietaryPreference, setDietaryPreference] = useState('');
  const [allergies, setAllergies] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [age, setAge] = useState('25');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('70');
  const [gender, setGender] = useState('Other');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const shouldUseNativeDriver = Platform.OS !== 'web';
  const totalSteps = 6;

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    progressAnim.setValue(((step - 1) / totalSteps) * 100);

    Animated.parallel([
      Animated.timing(progressAnim, {
        toValue: (step / totalSteps) * 100,
        duration: 450,
        useNativeDriver: false,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        useNativeDriver: shouldUseNativeDriver,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 420,
        useNativeDriver: shouldUseNativeDriver,
      }),
    ]).start();
  }, [step, shouldUseNativeDriver]);

  const title =
    step === 1
      ? 'Essential Profile'
      : step === 2
      ? 'What defines your path?'
      : step === 3
      ? 'How do you prefer to eat?'
      : step === 4
      ? 'Any food allergies?'
      : step === 5
      ? 'Health conditions to consider?'
      : 'Review your profile';

  const subtitle =
    step === 1
      ? 'To personalize your metabolic journey, we need your unique physiological signature.'
      : step === 2
      ? 'Select the health outcome you wish to prioritize — every scan will be scored against it.'
      : step === 3
      ? 'Choose the dietary style that best describes your everyday lifestyle.'
      : step === 4
      ? 'Select ingredients that cause sensitivities. We will flag these on every label you scan.'
      : step === 5
      ? 'These help us tailor recommendations and warnings to your health profile.'
      : 'Please confirm your details before we finalize your precision plan.';

  async function handleNext() {
    setError('');

    if (step < totalSteps) {
      setStep(step + 1);
      return;
    }

    setSubmitting(true);
    try {
      const parsedAge = parseInt(age.trim() || '25', 10);
      const parsedHeight = parseFloat(height.trim() || '170');
      const parsedWeight = parseFloat(weight.trim() || '70');
      const hMeters = parsedHeight / 100;
      const calculatedBmi = parseFloat((parsedWeight / (hMeters * hMeters)).toFixed(1));

      await saveProfile({
        age: parsedAge,
        gender: gender || 'Other',
        height: parsedHeight,
        weight: parsedWeight,
        fitnessGoal: goal || 'General Health',
        dietaryPreference: dietaryPreference || 'Balanced Diet',
        allergies: allergies || [],
        diseases: conditions || [],
        bmi: calculatedBmi,
      });

      await setOnboardingComplete(true);
      onComplete?.();
    } catch (err) {
      console.log('Error completing profile:', err);
      setError(err.message || 'Unable to save profile. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.flex}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
        <View style={styles.contentWrapper}>
          {/* Progress */}
          <View style={styles.progressContainer}>
            <Animated.View style={[styles.progressBar, { width: `${progressAnim}%` }]} />
          </View>
          <Text style={styles.stepCounter}>
            STEP {String(step).padStart(2, '0')} OF {String(totalSteps).padStart(2, '0')} · {STEP_LABELS[step - 1].toUpperCase()}
          </Text>

          <Animated.Text style={[styles.title, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {title}
          </Animated.Text>
          <Animated.Text style={[styles.subtitle, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {subtitle}
          </Animated.Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Step 1 — Basic Info */}
          {step === 1 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.fieldCard}>
                <Text style={styles.fieldLabel}>AGE</Text>
                <TextInput
                  style={styles.fieldInput}
                  keyboardType="numeric"
                  placeholder="25"
                  placeholderTextColor={COLORS.outline}
                  value={age}
                  onChangeText={setAge}
                />
              </View>

              <View style={styles.fieldCard}>
                <Text style={styles.fieldLabel}>BIOLOGICAL GENDER</Text>
                <View style={styles.chipRow}>
                  {['Male', 'Female', 'Other'].map((option) => (
                    <Chip key={option} label={option} selected={gender === option} onPress={() => setGender(option)} />
                  ))}
                </View>
              </View>

              <View style={styles.inputsRow}>
                <View style={[styles.fieldCard, styles.inputHalf]}>
                  <Text style={styles.fieldLabel}>HEIGHT (CM)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    keyboardType="numeric"
                    placeholder="170"
                    placeholderTextColor={COLORS.outline}
                    value={height}
                    onChangeText={setHeight}
                  />
                </View>
                <View style={[styles.fieldCard, styles.inputHalf]}>
                  <Text style={styles.fieldLabel}>WEIGHT (KG)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    keyboardType="numeric"
                    placeholder="70"
                    placeholderTextColor={COLORS.outline}
                    value={weight}
                    onChangeText={setWeight}
                  />
                </View>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoCardTitle}>Why we need this</Text>
                <Text style={styles.infoCardBody}>
                  Your baseline nutrition needs — how many calories, how much protein, how much
                  sodium is safe — are set by age, height, and body composition. Every score you
                  see is calibrated against this profile.
                </Text>
                <View style={styles.infoCardList}>
                  <Text style={styles.infoCardListItem}>✓  Personalized calorie thresholds</Text>
                  <Text style={styles.infoCardListItem}>✓  Allergen-aware label scanning</Text>
                  <Text style={styles.infoCardListItem}>✓  Condition-sensitive warnings</Text>
                </View>
              </View>

              <View style={styles.heroImageWrap}>
                <Image source={{ uri: pexelsUrl(8230033, 1000) }} style={styles.heroImage} resizeMode="cover" />
                <View style={styles.heroImageOverlay}>
                  <Text style={styles.heroImageCaption}>Precision is personal.</Text>
                </View>
              </View>
            </Animated.View>
          ) : null}

          {/* Step 2 — Health Goal (image cards) */}
          {step === 2 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.imageCardGrid}>
                {GOAL_OPTIONS.map((option) => {
                  const selected = goal === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.imageCard, selected && styles.imageCardSelected]}
                      onPress={() => setGoal(option.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Image source={{ uri: pexelsUrl(option.photoId) }} style={styles.imageCardPhoto} resizeMode="cover" />
                      {selected ? (
                        <View style={styles.imageCardCheck}>
                          <Text style={styles.imageCardCheckText}>✓</Text>
                        </View>
                      ) : null}
                      <View style={styles.imageCardBody}>
                        <Text style={styles.imageCardTitle}>{option.value}</Text>
                        <Text style={styles.imageCardSubtitle}>{option.description}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          ) : null}

          {/* Step 3 — Diet Preference (pills) */}
          {step === 3 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.pillGrid}>
                {DIET_PREFS.map((option) => (
                  <Chip
                    key={option}
                    label={option}
                    selected={dietaryPreference === option}
                    onPress={() => setDietaryPreference(option)}
                  />
                ))}
              </View>
            </Animated.View>
          ) : null}

          {/* Step 4 — Allergies (image cards, multi-select) */}
          {step === 4 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.imageCardGrid}>
                {ALLERGEN_OPTIONS.map((option) => {
                  const selected = allergies.includes(option.value);
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.imageCard, selected && styles.imageCardSelectedDanger]}
                      onPress={() => setAllergies((prev) => toggle(prev, option.value))}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Image source={{ uri: pexelsUrl(option.photoId) }} style={styles.imageCardPhoto} resizeMode="cover" />
                      {selected ? (
                        <View style={styles.imageCardCheckDanger}>
                          <Text style={styles.imageCardCheckText}>✓</Text>
                        </View>
                      ) : null}
                      <View style={styles.imageCardBody}>
                        <Text style={styles.imageCardTitle}>{option.value}</Text>
                        <Text style={styles.imageCardSubtitle}>{option.subtitle}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          ) : null}

          {/* Step 5 — Health Conditions (pills) */}
          {step === 5 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.pillGrid}>
                {DISEASE_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    label={option}
                    danger
                    selected={conditions.includes(option)}
                    onPress={() => setConditions((prev) => toggle(prev, option))}
                  />
                ))}
              </View>
            </Animated.View>
          ) : null}

          {/* Step 6 — Review */}
          {step === 6 ? (
            <Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <View style={styles.reviewDarkCard}>
                <Text style={styles.reviewDarkLabel}>MEMBER IDENTITY</Text>
                <Text style={styles.reviewDarkName}>{user?.name || 'Your Profile'}</Text>
                <View style={styles.reviewDarkRow}>
                  <View>
                    <Text style={styles.reviewDarkLabel}>AGE / GENDER</Text>
                    <Text style={styles.reviewDarkValue}>{age || '—'} / {gender}</Text>
                  </View>
                  <View>
                    <Text style={styles.reviewDarkLabel}>FOCUS AREA</Text>
                    <Text style={styles.reviewDarkValue}>{goal}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Biological Baseline</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Height / Weight</Text>
                  <Text style={styles.summaryValue}>{height || '—'} cm / {weight || '—'} kg</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Diet Style</Text>
                  <Text style={styles.summaryValue}>{dietaryPreference || 'Balanced Diet'}</Text>
                </View>
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Dietary Safety</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Allergies</Text>
                  <Text style={styles.summaryValue}>{allergies.length ? allergies.join(', ') : 'None'}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Conditions</Text>
                  <Text style={styles.summaryValue}>{conditions.length ? conditions.join(', ') : 'None'}</Text>
                </View>
              </View>

              <Text style={styles.reviewFooterText}>
                Confirming these details unlocks your personalized label scanning and health scoring.
              </Text>
            </Animated.View>
          ) : null}

          {/* Bottom navigation */}
          <View style={styles.navRow}>
            {step > 1 ? (
              <TouchableOpacity style={styles.backButton} onPress={() => setStep(step - 1)} accessibilityRole="button">
                <Text style={styles.backButtonText}>{'\u2039'} Back</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.backButtonSpacer} />
            )}

            <TouchableOpacity
              style={[styles.nextButton, submitting && styles.buttonDisabled]}
              onPress={handleNext}
              disabled={submitting}
              accessibilityRole="button"
            >
              <Text style={styles.nextButtonText}>
                {step === totalSteps ? 'Complete Setup' : 'Continue'} {'\u203A'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: 80,
    minHeight: '100%',
    flexGrow: 1,
    alignItems: 'center',
  },
  contentWrapper: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  progressContainer: {
    height: 4,
    backgroundColor: COLORS.borderLight,
    borderRadius: 2,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.secondary,
    borderRadius: 2,
  },
  stepCounter: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
    letterSpacing: 1.5,
    fontFamily: FONT_FAMILIES.label,
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    lineHeight: 21,
    fontFamily: FONT_FAMILIES.body,
    marginTop: SPACING.xs,
    maxWidth: 480,
  },
  section: {
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },

  // Step 1 field cards
  fieldCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 1,
    fontFamily: FONT_FAMILIES.label,
  },
  fieldInput: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
    paddingVertical: 4,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  inputHalf: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },

  // Dark "why we need this" info card
  infoCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    ...SHADOWS.editorial,
  },
  infoCardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.headline,
  },
  infoCardBody: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primaryFixed,
    lineHeight: 21,
    fontFamily: FONT_FAMILIES.body,
  },
  infoCardList: {
    gap: 6,
    marginTop: SPACING.xs,
  },
  infoCardListItem: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.secondaryFixed,
    fontFamily: FONT_FAMILIES.label,
  },

  // Bottom hero image (step 1)
  heroImageWrap: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    height: 160,
    ...SHADOWS.subtle,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.surfaceContainer,
  },
  heroImageOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: 'rgba(37,22,14,0.55)',
  },
  heroImageCaption: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontStyle: 'italic',
    fontFamily: FONT_FAMILIES.headline,
    fontWeight: '700',
  },

  // Image selection cards (goals / allergies)
  imageCardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    justifyContent: 'space-between',
  },
  imageCard: {
    width: '48%',
    minWidth: 220,
    flexGrow: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 2,
    borderColor: 'transparent',
    ...SHADOWS.subtle,
  },
  imageCardSelected: {
    borderColor: COLORS.secondary,
  },
  imageCardSelectedDanger: {
    borderColor: COLORS.error,
  },
  imageCardPhoto: {
    width: '100%',
    height: 110,
    backgroundColor: COLORS.surfaceContainer,
  },
  imageCardCheck: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCardCheckDanger: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCardCheckText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
  },
  imageCardBody: {
    padding: SPACING.md,
    gap: 4,
  },
  imageCardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  imageCardSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    lineHeight: 16,
    fontFamily: FONT_FAMILIES.body,
  },

  // Pill grids (diet preference / conditions)
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },

  // Review step
  reviewDarkCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.editorial,
  },
  reviewDarkLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondaryFixed,
    letterSpacing: 1,
    fontFamily: FONT_FAMILIES.label,
  },
  reviewDarkName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.headline,
    marginTop: 2,
  },
  reviewDarkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  reviewDarkValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.body,
    marginTop: 2,
  },
  summaryCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.subtle,
  },
  summaryTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    marginBottom: SPACING.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.label,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  reviewFooterText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
  },

  errorText: {
    color: COLORS.error,
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    marginVertical: SPACING.xs,
    fontFamily: FONT_FAMILIES.body,
  },

  // Bottom nav
  navRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xl,
    alignItems: 'center',
  },
  backButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLowest,
  },
  backButtonSpacer: {
    minWidth: 1,
  },
  backButtonText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
  nextButton: {
    flex: 1,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.subtle,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  nextButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
    letterSpacing: 0.5,
  },
});
