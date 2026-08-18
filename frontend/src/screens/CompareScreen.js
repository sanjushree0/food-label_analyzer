import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ScoreBadge from '../components/ScoreBadge';
import { COLORS, SPACING, RADIUS, FONT_SIZES, FONT_FAMILIES, SHADOWS } from '../constants/theme';

const DEFAULT_PRODUCTS = [
  {
    id: 'p1',
    name: 'Organic Granola Bar',
    brand: 'Nature Valley',
    score: 85,
    calories: 190,
    protein: 4,
    carbs: 28,
    fat: 7,
    allergens: ['Tree Nuts', 'Soy'],
    tag: 'Best Overall',
    benefit: 'Balanced energy with a satisfying whole-grain base.',
    imageUri: 'https://images.unsplash.com/photo-1517093157656-b9eccef91cb1?auto=format&fit=crop&w=600&q=85',
  },
  {
    id: 'p2',
    name: 'Protein Energy Bar',
    brand: 'Quest Nutrition',
    score: 78,
    calories: 200,
    protein: 21,
    carbs: 22,
    fat: 8,
    allergens: ['Milk', 'Soy'],
    tag: 'High Protein',
    benefit: 'A stronger protein pick to help you stay full for longer.',
    imageUri: 'https://images.unsplash.com/photo-1622484212850-eb596c36b0f4?auto=format&fit=crop&w=600&q=85',
  },
  {
    id: 'p3',
    name: 'Almond Milk Original',
    brand: 'Silk',
    score: 74,
    calories: 80,
    protein: 1,
    carbs: 3,
    fat: 7,
    allergens: ['Tree Nuts'],
    tag: 'Low Calorie',
    benefit: 'A lighter option when you want fewer calories.',
    imageUri: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=85',
  },
];

export default function CompareScreen({ navigation, route }) {
  const suppliedProducts = Array.isArray(route.params?.products) && route.params.products.length
    ? route.params.products
    : DEFAULT_PRODUCTS;
  const products = suppliedProducts.map((product, index) => {
    const fallback = DEFAULT_PRODUCTS[index % DEFAULT_PRODUCTS.length];
    const useFallbackImage = Platform.OS === 'web' && product?.imageUri?.startsWith('file:');
    return {
      ...fallback,
      ...product,
      id: product?.id ?? `product-${index}`,
      name: product?.name ?? 'Unknown product',
      imageUri: useFallbackImage ? fallback.imageUri : (product?.imageUri ?? fallback.imageUri),
      allergens: Array.isArray(product?.allergens) ? product.allergens : [],
    };
  });
  const [selectedId, setSelectedId] = useState(products[0]?.id ?? null);
  const selectedProduct = products.find((p) => p.id === selectedId) ?? products[0];
  const scoreFor = (product) => Math.round(((product.healthScore ?? product.score ?? 0) + (product.nutrientScore ?? product.score ?? 0)) / 2);
  const bestProduct = products.reduce((best, product) => scoreFor(product) > scoreFor(best) ? product : best, products[0]);
  const selectedScore = scoreFor(selectedProduct);

  function ScoreBar({ value = 0, color = COLORS.secondary }) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    return (
      <View style={styles.barWrap}>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
        </View>
        <Text style={styles.barLabel}>{pct}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Compare Products</Text>
      <Text style={styles.subtitle}>Select a product to compare it with the scan result.</Text>

      <Text style={styles.selectHeading}>Choose a product to compare</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productPicker}>
        {products.map((product) => (
          <TouchableOpacity
            key={product.id}
            onPress={() => setSelectedId(product.id)}
            accessibilityRole="button"
            style={styles.productOption}
          >
            <LinearGradient
              colors={product.id === selectedId ? [COLORS.secondaryFixed, COLORS.surfaceContainerLowest] : [COLORS.surfaceContainerLowest, COLORS.surfaceContainerLow]}
              style={[styles.compareCard, product.id === selectedId && styles.compareCardSelected]}
            >
              {product.imageUri ? (
                <Image source={{ uri: product.imageUri }} style={styles.optionImage} resizeMode="cover" />
              ) : null}
              <View style={styles.compareCardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.compareName}>{product.name}</Text>
                  {product.brand ? <Text style={styles.compareBrand}>{product.brand}</Text> : null}
                </View>
                <ScoreBadge score={product.healthScore ?? product.score} label="Health" size={64} />
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.tag}>{product.tag}</Text>
                <Text style={styles.selectText}>{product.id === selectedId ? 'Selected' : 'Tap to select'}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.productCard}>
        {selectedProduct.imageUri ? <Image source={{ uri: selectedProduct.imageUri }} style={styles.heroImage} /> : null}
        <View style={styles.selectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.productLabel}>Your selected option</Text>
            <Text style={styles.productName}>{selectedProduct.name}</Text>
            {selectedProduct.brand ? <Text style={styles.productBrand}>{selectedProduct.brand}</Text> : null}
          </View>
          <ScoreBadge score={selectedScore} label="Overall" size={72} />
        </View>

        <View style={[styles.verdictCard, selectedProduct.id === bestProduct.id ? styles.bestVerdict : null]}>
          <Text style={styles.verdictTitle}>{selectedProduct.id === bestProduct.id ? 'Best choice in this comparison' : `Better option: ${bestProduct.name}`}</Text>
          <Text style={styles.verdictText}>{selectedProduct.benefit || 'Compare the scores and nutrition details to choose what suits your goal.'}</Text>
        </View>

        <View style={styles.nutritionGrid}>
          {[
            { label: 'Calories', value: selectedProduct.calories + ' kcal' },
            { label: 'Protein', value: selectedProduct.protein + ' g' },
            { label: 'Carbs', value: selectedProduct.carbs + ' g' },
            { label: 'Fat', value: selectedProduct.fat + ' g' },
          ].map((item) => (
            <View key={item.label} style={styles.nutritionCell}>
              <Text style={styles.nutritionLabel}>{item.label}</Text>
              <Text style={styles.nutritionValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Comparison Overview</Text>
          <Text style={styles.sectionSub}>Health and nutrient scores compared across products</Text>
          {products.map((p) => (
            <View key={p.id} style={[styles.compareRowItem, p.id === selectedId && styles.compareRowItemSelected]}>
              <Text style={styles.compareRowName}>{p.name}</Text>
              <View style={{ flex: 1, marginLeft: SPACING.sm }}>
                <ScoreBar value={p.healthScore ?? p.score} color={COLORS.secondary} />
                <ScoreBar value={p.nutrientScore ?? p.score} color={COLORS.primaryLight} />
              </View>
            </View>
          ))}
        </View>

        <View style={styles.allergenRow}>
          <Text style={styles.sectionTitle}>Allergens</Text>
          <View style={styles.allergenChips}>
            {selectedProduct.allergens.length ? selectedProduct.allergens.map((allergen) => (
              <View key={allergen} style={styles.allergenChip}>
                <Text style={styles.allergenText}>{allergen}</Text>
              </View>
            )) : <Text style={styles.sectionSub}>No allergen information available.</Text>}
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Back to Scan Result</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: {
    padding: SPACING.lg,
    gap: SPACING.lg,
    paddingBottom: 125,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    lineHeight: 20,
    fontFamily: FONT_FAMILIES.body,
  },
  selectHeading: { fontSize: FONT_SIZES.md, color: COLORS.text, fontWeight: '800', marginTop: SPACING.sm, fontFamily: FONT_FAMILIES.body },
  productPicker: { gap: SPACING.md, paddingRight: SPACING.lg, paddingBottom: SPACING.xs },
  productOption: { width: 230 },
  compareCard: {
    minHeight: 310,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.sm,
    gap: SPACING.sm,
  },
  compareCardSelected: {
    borderColor: COLORS.secondary,
    ...SHADOWS.subtle,
  },
  compareName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  compareBrand: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
  },
  productCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    ...SHADOWS.subtle,
  },
  productLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: FONT_FAMILIES.label,
  },
  productName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  productBrand: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  nutritionCell: {
    flexBasis: '48%',
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  nutritionLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.label,
  },
  nutritionValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.body,
  },
  section: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    fontFamily: FONT_FAMILIES.headline,
  },
  sectionSub: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
    fontFamily: FONT_FAMILIES.body,
  },
  barWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 6,
  },
  barTrack: {
    height: 8,
    backgroundColor: COLORS.borderLight,
    borderRadius: 8,
    overflow: 'hidden',
    flex: 1,
  },
  barFill: {
    height: 8,
    borderRadius: 8,
  },
  barLabel: {
    width: 36,
    textAlign: 'right',
    color: COLORS.textMuted,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.xs,
    fontFamily: FONT_FAMILIES.label,
  },
  compareCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  thumb: {
    display: 'none',
    borderRadius: 8,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  cardFooter: {
    marginTop: SPACING.sm,
    gap: 4,
  },
  tag: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.label,
  },
  optionImage: { width: '100%', height: 128, borderRadius: RADIUS.md, backgroundColor: COLORS.surfaceContainer },
  selectText: { fontSize: FONT_SIZES.xs, color: COLORS.secondary, fontWeight: '800', fontFamily: FONT_FAMILIES.label },
  heroImage: { width: '100%', height: 175, borderRadius: RADIUS.md, marginBottom: SPACING.sm, backgroundColor: COLORS.surfaceContainer },
  selectionHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  verdictCard: { backgroundColor: COLORS.surfaceContainerLow, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.md, padding: SPACING.md, gap: 5 },
  bestVerdict: { backgroundColor: COLORS.secondaryFixed, borderColor: COLORS.secondary },
  verdictTitle: { color: COLORS.primaryLight, fontWeight: '800', fontSize: FONT_SIZES.sm, fontFamily: FONT_FAMILIES.body },
  verdictText: { color: COLORS.textMuted, fontSize: FONT_SIZES.xs, lineHeight: 18, fontFamily: FONT_FAMILIES.body },
  compareRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  compareRowItemSelected: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  compareRowName: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '700',
    fontFamily: FONT_FAMILIES.body,
  },
  allergenRow: {
    gap: SPACING.sm,
  },
  allergenChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  allergenChip: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  allergenText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontFamily: FONT_FAMILIES.body,
    fontWeight: '600',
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
