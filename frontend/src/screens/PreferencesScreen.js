import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { getPreferences, savePreferences } from '../services/api';
import Chip from '../components/Chip';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

function FoodListEditor({ title, hint, foods, onAdd, onRemove, danger = false }) {
  const [text, setText] = useState('');

  function add() {
    const value = text.trim();
    if (!value) return;
    onAdd(value);
    setText('');
  }

  return (
    <View style={styles.editorWrap}>
      <Text style={styles.editorTitle}>{title}</Text>
      <Text style={styles.editorHint}>{hint}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.editorInput}
          value={text}
          onChangeText={setText}
          placeholder="Type a food name"
          placeholderTextColor={COLORS.textMuted}
          onSubmitEditing={(e) => {
            if (e.nativeEvent?.isComposing || e.nativeEvent?.keyCode === 229) return;
            add();
          }}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addButton} onPress={add} accessibilityRole="button">
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.chips}>
        {foods.length === 0 ? (
          <Text style={styles.empty}>Nothing added yet</Text>
        ) : (
          foods.map((f) => (
            <Chip key={f} label={`${f}  \u00d7`} selected danger={danger} onPress={() => onRemove(f)} />
          ))
        )}
      </View>
    </View>
  );
}

export default function PreferencesScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [saved, setSaved] = useState(false);

  const [favouriteFoods, setFavouriteFoods] = useState([]);
  const [dislikedFoods, setDislikedFoods] = useState([]);
  const [recentlyScanned, setRecentlyScanned] = useState([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getPreferences();
        if (!mounted || !data) return;
        if (Array.isArray(data.favouriteFoods)) setFavouriteFoods(data.favouriteFoods);
        if (Array.isArray(data.dislikedFoods)) setDislikedFoods(data.dislikedFoods);
        if (Array.isArray(data.recentlyScanned)) setRecentlyScanned(data.recentlyScanned);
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

  async function handleSave() {
    setSaved(false);
    setSaving(true);
    try {
      await savePreferences({ favouriteFoods, dislikedFoods });
      setSaved(true);
      setOffline(false);
    } catch {
      setOffline(true);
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
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      {offline ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Backend unreachable. Changes need the server at /api/preferences to persist.
          </Text>
        </View>
      ) : null}
      {saved ? (
        <View style={styles.bannerOk}>
          <Text style={styles.bannerOkText}>Preferences saved successfully.</Text>
        </View>
      ) : null}

      <Text style={styles.pageTitle}>Food Preferences</Text>
      <Text style={styles.pageSubtitle}>Tailor recommendations to your taste.</Text>

      <FoodListEditor
        title="Favourite Foods"
        hint="Foods you enjoy - used to tailor recommendations. Tap a chip to remove it."
        foods={favouriteFoods}
        onAdd={(f) => setFavouriteFoods((prev) => (prev.includes(f) ? prev : [...prev, f]))}
        onRemove={(f) => setFavouriteFoods((prev) => prev.filter((x) => x !== f))}
      />

      <FoodListEditor
        title="Disliked Foods"
        hint="Foods you want excluded from suggestions. Tap a chip to remove it."
        foods={dislikedFoods}
        onAdd={(f) => setDislikedFoods((prev) => (prev.includes(f) ? prev : [...prev, f]))}
        onRemove={(f) => setDislikedFoods((prev) => prev.filter((x) => x !== f))}
        danger
      />

      {/* Recently scanned (read-only, from backend) */}
      <View style={styles.recentCard}>
        <Text style={styles.recentTitle}>Recently Scanned</Text>
        {recentlyScanned.length === 0 ? (
          <Text style={styles.recentEmpty}>
            Your scan history will appear here once you scan food labels.
          </Text>
        ) : (
          recentlyScanned.map((item, i) => (
            <View key={`${item.name ?? item}-${i}`} style={styles.recentRow}>
              <Text style={styles.recentName}>{item.name ?? String(item)}</Text>
              {item.scannedAt ? (
                <Text style={styles.recentDate}>
                  {new Date(item.scannedAt).toLocaleDateString()}
                </Text>
              ) : null}
            </View>
          ))
        )}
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
          <Text style={styles.saveButtonText}>Save Preferences</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const editorStyles = StyleSheet.create({
  wrap: {
    gap: SPACING.xs,
  },
  title: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  hint: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    lineHeight: 17,
    fontFamily: FONT_FAMILIES.body,
  },
  inputRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainer,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  addButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  addButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: FONT_SIZES.sm,
    fontFamily: FONT_FAMILIES.label,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  empty: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    fontFamily: FONT_FAMILIES.body,
  },
});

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
    paddingBottom: SPACING.xl,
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
  recentCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    ...SHADOWS.subtle,
  },
  recentTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
    marginBottom: SPACING.xs,
  },
  recentEmpty: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.sm,
  },
  recentName: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '600',
    fontFamily: FONT_FAMILIES.body,
  },
  recentDate: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
  },
  saveButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    alignItems: 'center',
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
});
