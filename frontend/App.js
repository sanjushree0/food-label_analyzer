import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts as usePlayfairDisplay, PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display';
import {
  useFonts as usePlusJakartaSans,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import { COLORS } from './src/constants/theme';

export default function App() {
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const orbMotion = useRef(new Animated.Value(0)).current;

  const [playfairLoaded] = usePlayfairDisplay({ PlayfairDisplay_700Bold });
  const [jakartaLoaded] = usePlusJakartaSans({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
  });
  const fontsLoaded = playfairLoaded && jakartaLoaded;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbMotion, { toValue: 1, duration: 5000, useNativeDriver: true }),
        Animated.timing(orbMotion, { toValue: 0, duration: 5000, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [orbMotion]);

  if (!fontsLoaded) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <LinearGradient colors={['#FCF9F2', '#FCF9F2', '#F6F3EC']} style={styles.appShell}>
          <Animated.View pointerEvents="none" style={[styles.orbOne, { transform: [{ translateY: orbMotion.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }] }]} />
          <Animated.View pointerEvents="none" style={[styles.orbTwo, { transform: [{ translateY: orbMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }] }]} />
          <View
            style={[
              styles.contentContainer,
              isWeb && width >= 900 ? styles.webContainer : null,
            ]}
          >
            <AppNavigator />
          </View>
        </LinearGradient>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appShell: {
    flex: 1,
    overflow: 'hidden',
  },
  contentContainer: {
    flex: 1,
  },
  webContainer: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(103,86,111,0.16)',
    backgroundColor: 'rgba(255,251,247,0.58)',
  },
  orbOne: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: 'rgba(125,86,45,0.06)',
    top: -170,
    right: -130,
  },
  orbTwo: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255,220,189,0.25)',
    bottom: -170,
    left: -120,
  },
});
