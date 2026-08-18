import { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Platform, Image, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 860;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    const shouldUseNativeDriver = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 850,
        useNativeDriver: shouldUseNativeDriver,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 40,
        useNativeDriver: shouldUseNativeDriver,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const firstName = user?.name ? (user.name.split(' ')[0] || 'there') : 'there';

  const navItems = [
    {
      key: 'profile',
      title: 'Health Profile',
      subtitle: 'Age, BMI, goals, allergies and conditions',
      onPress: () => navigation.getParent()?.navigate('Profile'),
    },
    {
      key: 'preferences',
      title: 'Food Preferences',
      subtitle: 'Favourites, dislikes and scan history',
      onPress: () => navigation.getParent()?.navigate('Preferences'),
    },
    {
      key: 'plan',
      title: 'Diet Plan & Check-ins',
      subtitle: 'Daily meal plan, points and streaks',
      onPress: () => navigation.navigate('MySpace'),
    },
  ];

  return (
    <View style={styles.flex}>
      <View style={[styles.greetingBanner, { paddingTop: insets.top + SPACING.md }]}>
        <View style={styles.greetingRow}>
          <View>
            <Text style={styles.greeting}>Hi, {firstName}</Text>
            <Text style={styles.greetingSub}>What are you eating today?</Text>
          </View>
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => navigation.navigate('Chat')}
            accessibilityRole="button"
          >
            <Text style={styles.chatButtonText}>Chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          style={[
            isDesktop ? styles.desktopLayout : styles.mobileLayout,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Left column: hero + primary scan action */}
          <View style={isDesktop ? styles.leftColumn : styles.fullWidth}>
            <View style={styles.heroWrap}>
              <Image
                source={{ uri: 'https://images.pexels.com/photos/1660027/pexels-photo-1660027.jpeg?auto=compress&cs=tinysrgb&w=1200' }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeLabel}>YOUR PLATE, DECODED</Text>
                <Text style={styles.heroBadgeValue}>Scan for a health score</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.scanCard}
              onPress={() => navigation.navigate('Scan')}
              accessibilityRole="button"
            >
              <View style={styles.scanIconCircle}>
                <Text style={styles.scanIconText}>Scan</Text>
              </View>
              <Text style={styles.scanTitle}>Scan a Food Label</Text>
              <Text style={styles.scanSubtitle}>
                Capture or upload a label photo and get a personalized health score
              </Text>
              <View style={styles.scanButton}>
                <Text style={styles.scanButtonText}>Start Scanning</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Right column: info + quick-access */}
          <View style={isDesktop ? styles.rightColumn : styles.fullWidth}>
            <View style={styles.infoRow}>
              <View style={styles.infoCard}>
                <Text style={styles.infoValue}>Gemini Vision</Text>
                <Text style={styles.infoLabel}>Reads ingredients and nutrition facts automatically</Text>
              </View>
              <View style={styles.infoCard}>
                <Text style={styles.infoValue}>For You</Text>
                <Text style={styles.infoLabel}>Advice based on your health profile and goals</Text>
              </View>
            </View>

            <View style={styles.navList}>
              {navItems.map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={styles.navCard}
                  onPress={item.onPress}
                  accessibilityRole="button"
                >
                  <View style={styles.navCardText}>
                    <Text style={styles.navTitle}>{item.title}</Text>
                    <Text style={styles.navSubtitle}>{item.subtitle}</Text>
                  </View>
                  <Text style={styles.navArrow}>{'\u203A'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  greetingBanner: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    ...SHADOWS.editorial,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
  },
  greeting: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.white,
    fontFamily: FONT_FAMILIES.headline,
  },
  greetingSub: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.secondaryFixed,
    marginTop: 4,
    fontWeight: '500',
    fontFamily: FONT_FAMILIES.body,
  },
  chatButton: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.label,
  },
  content: {
    padding: SPACING.lg,
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  mobileLayout: {
    gap: SPACING.lg,
    maxWidth: 500,
    width: '100%',
  },
  desktopLayout: {
    flexDirection: 'row',
    gap: SPACING.xl,
    maxWidth: 1100,
    width: '100%',
    alignItems: 'flex-start',
  },
  fullWidth: {
    width: '100%',
  },
  leftColumn: {
    flex: 5,
    gap: SPACING.lg,
  },
  rightColumn: {
    flex: 4,
    gap: SPACING.lg,
  },
  heroWrap: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.editorial,
    width: '100%',
  },
  heroImage: {
    width: '100%',
    height: 200,
    backgroundColor: COLORS.surfaceContainer,
  },
  heroBadge: {
    position: 'absolute',
    left: SPACING.md,
    bottom: SPACING.md,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    ...SHADOWS.subtle,
  },
  heroBadgeLabel: {
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.label,
    fontWeight: '600',
  },
  heroBadgeValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    fontWeight: '700',
  },
  scanCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
    ...SHADOWS.editorial,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    width: '100%',
  },
  scanIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.secondaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
    borderWidth: 2,
    borderColor: COLORS.secondary,
  },
  scanIconText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primaryLight,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
    letterSpacing: 0.5,
  },
  scanTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    fontFamily: FONT_FAMILIES.headline,
  },
  scanSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
    fontFamily: FONT_FAMILIES.body,
  },
  scanButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    paddingHorizontal: SPACING.xxl,
    marginTop: SPACING.md,
    ...SHADOWS.subtle,
  },
  scanButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  infoCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.xs,
    ...SHADOWS.subtle,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  infoValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.secondary,
    fontFamily: FONT_FAMILIES.headline,
  },
  infoLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    lineHeight: 18,
    fontFamily: FONT_FAMILIES.body,
  },
  navList: {
    gap: SPACING.md,
  },
  navCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    ...SHADOWS.subtle,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    width: '100%',
  },
  navCardText: {
    flex: 1,
  },
  navTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  navSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    marginTop: 4,
    fontFamily: FONT_FAMILIES.body,
  },
  navArrow: {
    fontSize: 24,
    color: COLORS.secondary,
    fontWeight: '400',
    fontFamily: FONT_FAMILIES.body,
  },
});
