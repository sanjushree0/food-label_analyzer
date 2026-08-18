import { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Animated,
  Modal,
  Dimensions,
} from 'react-native';

import { getProfile, saveProfile, updatePassword, updateEmail, getStoredUser } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Chip from '../components/Chip';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

const GENDERS = ['Male', 'Female', 'Other'];
const GOALS = ['Weight Loss', 'Muscle Gain', 'Maintain Weight', 'General Health'];
const DIET_PREFS = ['Vegetarian', 'Vegan', 'Jain', 'Eggetarian', 'Non-Vegetarian'];
const ALLERGY_OPTIONS = ['Peanuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Shellfish', 'Tree Nuts'];
const DISEASE_OPTIONS = ['Diabetes', 'Blood Pressure', 'Obesity', 'High Cholesterol', 'Thyroid'];

function computeBmi(heightCm, weightKg) {
  const h = parseFloat(heightCm);
  const w = parseFloat(weightKg);
  if (!h || !w || h <= 0) return null;
  const m = h / 100;
  return Math.round((w / (m * m)) * 10) / 10;
}

function bmiCategory(bmi) {
  if (bmi == null) return null;
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function ProfileScreen() {
  const { logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState(false);
  
  const [menuVisible, setMenuVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [updating, setUpdating] = useState(false);
  
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').width)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const [age, setAge] = useState('');
  const [gender, setGender] = useState(null);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [fitnessGoal, setFitnessGoal] = useState(null);
  const [dietaryPreference, setDietaryPreference] = useState(null);
  const [allergies, setAllergies] = useState([]);
  const [diseases, setDiseases] = useState([]);

  const bmi = computeBmi(height, weight);
  const category = bmiCategory(bmi);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getProfile();
        if (!mounted || !data) return;
        if (data.age != null) setAge(String(data.age));
        if (data.gender) setGender(data.gender);
        if (data.height != null) setHeight(String(data.height));
        if (data.weight != null) setWeight(String(data.weight));
        if (data.fitnessGoal) setFitnessGoal(data.fitnessGoal);
        if (data.dietaryPreference) setDietaryPreference(data.dietaryPreference);
        if (Array.isArray(data.allergies)) setAllergies(data.allergies);
        if (Array.isArray(data.diseases)) setDiseases(data.diseases);
        
        const user = await getStoredUser();
        if (user && mounted) setCurrentUser(user);
      } catch {
        if (mounted) setOffline(true);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const openMenu = () => {
    setMenuVisible(true);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeMenu = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: Dimensions.get('window').width,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setMenuVisible(false));
  };

  const handleLogout = async () => {
    try {
      await logout();
      closeMenu();
    } catch (err) {
      console.log("Logout failed:", err);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'All password fields are required');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters');
      return;
    }

    setUpdating(true);
    try {
      await updatePassword(currentPassword, newPassword);
      Alert.alert('Success', 'Password updated successfully');
      setPasswordModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!newEmail || !newEmail.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setUpdating(true);
    try {
      const result = await updateEmail(newEmail);
      setCurrentUser({ ...currentUser, email: result.email });
      Alert.alert('Success', 'Email updated successfully');
      setEmailModalVisible(false);
      setNewEmail('');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setUpdating(false);
    }
  };

  async function handleSave() {
    setSaved(false);
    const profile = {
      age: age ? parseInt(age, 10) : null,
      gender,
      height: height ? parseFloat(height) : null,
      weight: weight ? parseFloat(weight) : null,
      bmi,
      fitnessGoal,
      dietaryPreference,
      allergies,
      diseases,
    };

    setSaving(true);
    try {
      await saveProfile(profile);
      setSaved(true);
      setOffline(false);
    } catch (e) {
      const msg = `Could not save profile: ${e.message}. Make sure the backend server is running.`;
      if (Platform.OS === 'web') {
        setOffline(true);
      } else {
        Alert.alert('Save failed', msg);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
        <TouchableOpacity style={styles.menuButton} onPress={openMenu}>
          <Text style={styles.menuButtonText}>Menu</Text>
        </TouchableOpacity>

        {offline ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Backend unreachable. You can fill the form; saving requires the server at /api/profile.
            </Text>
          </View>
        ) : null}
        {saved ? (
          <View style={styles.bannerOk}>
            <Text style={styles.bannerOkText}>Profile saved successfully.</Text>
          </View>
        ) : null}

        <Text style={styles.pageTitle}>Health Profile</Text>
        <Text style={styles.pageSubtitle}>Review and update your personalized baseline.</Text>

        {/* Personal Details Card */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Personal Details</Text>
          <View style={styles.rowInputs}>
            <View style={styles.inputHalf}>
              <Text style={styles.label}>Age</Text>
              <TextInput
                style={styles.input}
                value={age}
                onChangeText={setAge}
                keyboardType="numeric"
                placeholder="e.g. 25"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <View style={styles.inputHalf}>
              <Text style={styles.label}>Gender</Text>
              <View style={styles.chipRow}>
                {GENDERS.map((g) => (
                  <Chip key={g} label={g} selected={gender === g} onPress={() => setGender(g)} />
                ))}
              </View>
            </View>
          </View>
          <View style={styles.rowInputs}>
            <View style={styles.inputHalf}>
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput
                style={styles.input}
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
                placeholder="e.g. 170"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <View style={styles.inputHalf}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                placeholder="e.g. 65"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          {/* BMI */}
          <View style={styles.bmiCard}>
            <View>
              <Text style={styles.bmiLabel}>BMI (auto-calculated)</Text>
              <Text style={styles.bmiValue}>{bmi != null ? bmi : '--'}</Text>
            </View>
            {category ? (
              <View style={styles.bmiBadge}>
                <Text style={styles.bmiBadgeText}>{category}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Health Goals */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Health Goals</Text>
          <View style={styles.chipRow}>
            {GOALS.map((g) => (
              <Chip key={g} label={g} selected={fitnessGoal === g} onPress={() => setFitnessGoal(g)} />
            ))}
          </View>
        </View>

        {/* Dietary Preference */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Dietary Preference</Text>
          <View style={styles.chipRow}>
            {DIET_PREFS.map((d) => (
              <Chip
                key={d}
                label={d}
                selected={dietaryPreference === d}
                onPress={() => setDietaryPreference(d)}
              />
            ))}
          </View>
        </View>

        {/* Allergies */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Allergies & Sensitivities</Text>
          <Text style={styles.sectionHint}>Select all that apply</Text>
          <View style={styles.chipRow}>
            {ALLERGY_OPTIONS.map((a) => (
              <Chip
                key={a}
                label={a}
                danger
                selected={allergies.includes(a)}
                onPress={() => setAllergies((prev) => toggle(prev, a))}
              />
            ))}
          </View>
        </View>

        {/* Health Conditions */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Health Conditions</Text>
          <Text style={styles.sectionHint}>Used to flag risky ingredients on scanned labels</Text>
          <View style={styles.chipRow}>
            {DISEASE_OPTIONS.map((d) => (
              <Chip
                key={d}
                label={d}
                danger
                selected={diseases.includes(d)}
                onPress={() => setDiseases((prev) => toggle(prev, d))}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.saveButtonText}>Save Profile</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Sliding Menu */}
      {menuVisible && (
        <>
          <Animated.View style={[styles.overlay, { opacity: overlayAnim }]} />
          <Animated.View style={[styles.slidingMenu, { transform: [{ translateX: slideAnim }] }]}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Menu</Text>
              <TouchableOpacity onPress={closeMenu}>
                <Text style={styles.closeButton}>Close</Text>
              </TouchableOpacity>
            </View>
            
            {currentUser && (
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{currentUser.name || 'User'}</Text>
                <Text style={styles.userEmail}>{currentUser.email || 'No email'}</Text>
              </View>
            )}
            
            <View style={styles.menuItems}>
              <TouchableOpacity 
                style={styles.menuItem} 
                onPress={() => {
                  closeMenu();
                  setPasswordModalVisible(true);
                }}
              >
                <Text style={styles.menuItemText}>Change Password</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.menuItem} 
                onPress={() => {
                  closeMenu();
                  setEmailModalVisible(true);
                }}
              >
                <Text style={styles.menuItemText}>Update Email</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.menuItem, styles.logoutItem]} 
                onPress={handleLogout}
              >
                <Text style={[styles.menuItemText, styles.logoutText]}>Logout</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </>
      )}

      {/* Password Update Modal */}
      <Modal
        visible={passwordModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Password</Text>
            
            <Text style={styles.modalLabel}>Current Password</Text>
            <TextInput
              style={styles.modalInput}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholder="Enter current password"
              placeholderTextColor={COLORS.textMuted}
            />
            
            <Text style={styles.modalLabel}>New Password</Text>
            <TextInput
              style={styles.modalInput}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="Enter new password"
              placeholderTextColor={COLORS.textMuted}
            />
            
            <Text style={styles.modalLabel}>Confirm New Password</Text>
            <TextInput
              style={styles.modalInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Confirm new password"
              placeholderTextColor={COLORS.textMuted}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setPasswordModalVisible(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleUpdatePassword}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Update</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Email Update Modal */}
      <Modal
        visible={emailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEmailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Email</Text>
            
            <Text style={styles.modalLabel}>Current Email</Text>
            <Text style={styles.currentEmail}>{currentUser?.email || 'No email set'}</Text>
            
            <Text style={styles.modalLabel}>New Email</Text>
            <TextInput
              style={styles.modalInput}
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              placeholder="Enter new email"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setEmailModalVisible(false);
                  setNewEmail('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleUpdateEmail}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Update</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  container: {
    padding: SPACING.lg,
    paddingBottom: 100,
    gap: SPACING.lg,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    marginTop: SPACING.md,
  },
  pageSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  bentoCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.subtle,
  },
  bentoTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    marginBottom: SPACING.xs,
  },
  banner: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.errorContainer,
  },
  bannerText: {
    color: COLORS.primaryLight,
    fontSize: FONT_SIZES.xs,
    lineHeight: 18,
    fontFamily: FONT_FAMILIES.body,
  },
  bannerOk: {
    backgroundColor: COLORS.secondaryFixed,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  bannerOkText: {
    color: COLORS.primaryLight,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.body,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    marginTop: SPACING.md,
  },
  sectionHint: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
    marginBottom: SPACING.xs,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  inputHalf: {
    flex: 1,
    gap: SPACING.xs,
    minWidth: 140,
    maxWidth: 200,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.label,
  },
  input: {
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    width: '100%',
    fontFamily: FONT_FAMILIES.body,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  bmiCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bmiLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.label,
  },
  bmiValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.secondary,
    fontFamily: FONT_FAMILIES.headline,
  },
  bmiBadge: {
    backgroundColor: COLORS.secondaryFixed,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
  },
  bmiBadgeText: {
    color: COLORS.primaryLight,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
  saveButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    alignItems: 'center',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    ...SHADOWS.subtle,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
    letterSpacing: 0.5,
  },
  menuButton: {
    position: 'absolute',
    top: SPACING.lg,
    right: SPACING.lg,
    zIndex: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
  },
  menuButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 100,
  },
  slidingMenu: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 280,
    backgroundColor: COLORS.surfaceContainerLowest,
    zIndex: 101,
    shadowColor: '#3C2A21',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 40,
    elevation: 8,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  closeButton: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.label,
  },
  userInfo: {
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
  },
  menuItems: {
    padding: SPACING.sm,
  },
  menuItem: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.xs,
  },
  menuItemText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.body,
  },
  logoutItem: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.surfaceContainer,
  },
  logoutText: {
    color: COLORS.error,
    fontFamily: FONT_FAMILIES.body,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
    fontFamily: FONT_FAMILIES.headline,
  },
  modalLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
    fontFamily: FONT_FAMILIES.label,
  },
  modalInput: {
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    width: '100%',
    fontFamily: FONT_FAMILIES.body,
  },
  currentEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.md,
    fontFamily: FONT_FAMILIES.body,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelButtonText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.label,
  },
  confirmButton: {
    backgroundColor: COLORS.secondary,
  },
  confirmButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },
});
