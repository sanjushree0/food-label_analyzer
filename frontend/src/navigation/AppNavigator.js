import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { getOnboardingComplete } from '../services/api';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES } from '../constants/theme';

import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import ScanScreen from '../screens/ScanScreen';
import ResultScreen from '../screens/ResultScreen';
import CompareScreen from '../screens/CompareScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PreferencesScreen from '../screens/PreferencesScreen';
import DietPlanScreen from '../screens/DietPlanScreen';
import ChatScreen from '../screens/ChatScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ focused, name }) {
  const icons = {
    Chat: 'Chat',
    Home: 'Home',
    Scan: 'Scan',
    Compare: 'Compare',
    MySpace: 'Space',
  };
  return (
    <View style={styles.tabIcon}>
      <View style={[styles.tabIconDot, focused && styles.tabIconDotActive]} />
      <Text style={[styles.tabIconText, focused && styles.tabIconFocused]}>{icons[name] || ''}</Text>
    </View>
  );
}

function MainTabs({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const footerBottom = Platform.OS === 'web' ? 12 : Math.max(insets.bottom, 24);
  
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarShowLabel: false,
        tabBarStyle: [styles.tabBar, { bottom: footerBottom }],
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.textMuted,
        headerShown: true,
        headerStyle: { backgroundColor: 'rgba(252,249,242,0.94)' },
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700', fontFamily: FONT_FAMILIES.headline },
        animation: 'fade',
        headerRight: () => (
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
          >
            <View style={styles.profilePic}>
              <Text style={styles.profilePicText}>{user?.name?.[0]?.toUpperCase() || 'U'}</Text>
            </View>
          </TouchableOpacity>
        ),
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} name="Home" />,
          headerShown: true,
          title: 'Home',
        }}
      />
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          tabBarLabel: 'Scan',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} name="Scan" />,
          title: 'Scan Food Label',
        }}
      />
      <Tab.Screen
        name="Compare"
        component={CompareScreen}
        options={{
          tabBarLabel: 'Compare',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} name="Compare" />,
          title: 'Compare Products',
        }}
      />
      <Tab.Screen
        name="MySpace"
        component={DietPlanScreen}
        options={{
          tabBarLabel: 'My Space',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} name="MySpace" />,
          title: 'My Space',
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ focused }) => <TabIcon focused={focused} name="Chat" />,
          title: 'AI Nutrition Assistant',
        }}
      />
    </Tab.Navigator>
  );
}

const navTheme = {
  dark: false,
  colors: {
    primary: COLORS.secondary,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.secondaryFixed,
  },
  fonts: {
    regular: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    bold: { fontFamily: 'System', fontWeight: '700' },
    heavy: { fontFamily: 'System', fontWeight: '800' },
  },
};

export default function AppNavigator() {
  const { user, isLoading } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState(null);

  useEffect(() => {
  let mounted = true;

  async function loadStatus() {
    if (!user) {
      if (mounted) {
        setOnboardingComplete(false);
      }
      return;
    }

    const value = await getOnboardingComplete();

    if (mounted) {
      setOnboardingComplete(value);
    }
  }

  loadStatus();

  return () => {
    mounted = false;
  };
}, [user]);

  const shouldShowOnboarding = user && onboardingComplete === false;

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: 'rgba(252,249,242,0.94)' },
          headerTintColor: COLORS.primary,
          headerTitleStyle: { fontWeight: '700', fontFamily: FONT_FAMILIES.headline },
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'slide_from_right',
          animationDuration: 280,
        }}
      >
        {isLoading || onboardingComplete === null ? (
          <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        ) : user ? (
          shouldShowOnboarding ? (
            <Stack.Screen name="Onboarding" options={{ headerShown: false }}>
              {(props) => (
                <OnboardingScreen
                  {...props}
                  onComplete={() => setOnboardingComplete(true)}
                />
              )}
            </Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
              <Stack.Screen name="Result" component={ResultScreen} options={{ title: 'Scan Result' }} />
              <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Health Profile' }} />
              <Stack.Screen name="Preferences" component={PreferencesScreen} options={{ title: 'Food Preferences' }} />
              <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'AI Nutrition Assistant' }} />
            </>
          )
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(252,249,242,0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(125,86,45,0.12)',
    height: 70,
    paddingBottom: 9,
    paddingTop: 9,
    paddingHorizontal: 8,
    elevation: 0,
    borderRadius: 22,
    shadowColor: '#3C2A21',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    gap: 4,
  },
  tabIconDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.borderLight,
  },
  tabIconDotActive: {
    backgroundColor: COLORS.secondary,
  },
  tabIconText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.3,
  },
  tabIconFocused: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  profileButton: {
    marginRight: SPACING.md,
  },
  profilePic: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  profilePicText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});
