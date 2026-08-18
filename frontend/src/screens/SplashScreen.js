import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ActivityIndicator } from 'react-native';

import { COLORS, SPACING, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoEmblem}>N</Text>
        </View>
        <Text style={styles.title}>NutriScan</Text>
        <Text style={styles.subtitle}>Organic Precision</Text>
      </Animated.View>
      <View style={styles.footer}>
        <ActivityIndicator color={COLORS.secondaryFixed} />
        <Text style={styles.footerText}>Pure insight in every package.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  logoEmblem: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.primary,
    fontFamily: FONT_FAMILIES.headline,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
    fontFamily: FONT_FAMILIES.headline,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.secondaryFixed,
    fontFamily: FONT_FAMILIES.body,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  footerText: {
    color: COLORS.secondaryFixed,
    fontSize: FONT_SIZES.xs,
    fontFamily: FONT_FAMILIES.body,
  },
});
