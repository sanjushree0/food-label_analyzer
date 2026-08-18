import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { uploadFoodLabel } from '../services/api';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

export default function ScanScreen({ navigation }) {
  const [image, setImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function pickFromGallery() {
    setError('');

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length) {
      setImage(result.assets[0]);
    }
  }

  async function captureWithCamera() {
    setError('');

    if (Platform.OS === 'web') {
      return pickFromGallery();
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      setError('Camera permission is required to capture a label.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length) {
      setImage(result.assets[0]);
    }
  }

  async function handleUpload() {
    if (!image) return;

    setError('');
    setUploading(true);

    try {
      const data = await uploadFoodLabel(image);

      navigation.navigate("Result", {
          rawText: data?.ocr?.clean_text || data?.ocr?.raw_text || "",
          imageUri: image.uri,
          result: data,
      });

    } catch (e) {
      setError(
        e.message === "Failed to fetch" ||
        e.message === "Network request failed"
          ? "Could not reach the backend server. Make sure your Node.js API is running and API_BASE_URL in src/services/api.js is correct."
          : e.message || "Upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Capture or upload a food label</Text>
      <Text style={styles.subheading}>
        Make sure the ingredients and nutrition facts are clearly visible and well lit.
      </Text>

      <View style={styles.previewBox}>
        {image ? (
          <Image
            source={{ uri: image.uri }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.previewPlaceholder}>
            <View style={styles.uploadIconCircle}>
              <View style={styles.uploadIconArrow} />
              <View style={styles.uploadIconBase} />
            </View>
            <Text style={styles.placeholderTitle}>Drop a label photo here</Text>
            <Text style={styles.placeholderText}>or choose an option below</Text>
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={styles.sourceButton}
          onPress={captureWithCamera}
        >
          <Text style={styles.sourceButtonText}>Use Camera</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sourceButton}
          onPress={pickFromGallery}
        >
          <Text style={styles.sourceButtonText}>From Gallery</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[
          styles.uploadButton,
          (!image || uploading) && styles.uploadButtonDisabled,
        ]}
        onPress={handleUpload}
        disabled={!image || uploading}
      >
        {uploading ? (
          <View style={styles.uploadingRow}>
            <ActivityIndicator color={COLORS.white} />
            <Text style={styles.uploadButtonText}>Extracting text...</Text>
          </View>
        ) : (
          <Text style={styles.uploadButtonText}>Analyze Label</Text>
        )}
      </TouchableOpacity>

      {image ? (
        <TouchableOpacity onPress={() => setImage(null)}>
          <Text style={styles.clearText}>
            Choose a different image
          </Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  container: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 80,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },

  heading: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },

  subheading: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },

  previewBox: {
    height: 280,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewImage: {
    width: '100%',
    height: '100%',
  },

  previewPlaceholder: {
    alignItems: 'center',
    gap: SPACING.xs,
  },

  uploadIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.secondaryFixed,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  uploadIconArrow: {
    width: 2,
    height: 20,
    backgroundColor: COLORS.secondary,
    borderRadius: 1,
  },
  uploadIconBase: {
    position: 'absolute',
    bottom: 16,
    width: 24,
    height: 2,
    backgroundColor: COLORS.secondary,
    borderRadius: 1,
  },

  placeholderTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },

  placeholderText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },

  sourceButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 12,
    alignItems: 'center',
    minWidth: 140,
  },

  sourceButtonText: {
    color: COLORS.secondary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },

  error: {
    color: COLORS.error,
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },

  uploadButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.full,
    paddingVertical: 14,
    alignItems: 'center',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    ...SHADOWS.subtle,
  },

  uploadButtonDisabled: {
    opacity: 0.5,
  },

  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },

  uploadButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.label,
  },

  clearText: {
    color: COLORS.textMuted,
    fontSize: FONT_SIZES.sm,
    textAlign: 'center',
    textDecorationLine: 'underline',
    fontFamily: FONT_FAMILIES.body,
  },
});
