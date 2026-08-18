/**
 * Personalized "Match Score" engine.
 *
 * Takes the user's saved health profile (age, goal, diet style, allergies,
 * conditions) and a scan result (nutrition + ingredients + allergens as
 * extracted by Gemini) and produces a 0-100 score for how well THIS
 * product fits THIS user — separate from the general Health Score, which
 * is the same for everyone.
 *
 * Fully deterministic and rule-based (no ML, no hidden weights) so every
 * point gained or lost can be shown to the user as a plain-English reason.
 * Thresholds mirror the bands already used by the backend's
 * NutritionEngine (ocr-service/backend/config/nutrition_rules.json) so the
 * two scores stay conceptually consistent.
 */

const ALLERGEN_ALIASES = {
  Peanuts: ['peanut'],
  'Tree Nuts': ['tree nut', 'almond', 'walnut', 'cashew', 'pistachio', 'hazelnut', 'pecan', 'macadamia'],
  Dairy: ['milk', 'dairy', 'cheese', 'butter', 'cream', 'whey', 'casein', 'lactose', 'yogurt', 'ghee'],
  Gluten: ['wheat', 'gluten', 'barley', 'rye', 'malt'],
  Soy: ['soy', 'soya'],
  Shellfish: ['shrimp', 'prawn', 'crab', 'lobster', 'shellfish', 'mollusc', 'mollusk'],
  Eggs: ['egg'],
};

const VEGAN_CONFLICT_KEYWORDS = [
  'milk', 'dairy', 'cheese', 'butter', 'cream', 'whey', 'casein', 'ghee', 'honey',
  'egg', 'gelatin', 'gelatine', 'meat', 'chicken', 'beef', 'pork', 'fish', 'shrimp', 'lard',
];
const VEGETARIAN_CONFLICT_KEYWORDS = [
  'meat', 'chicken', 'beef', 'pork', 'fish', 'shrimp', 'prawn', 'crab', 'lobster', 'gelatin', 'gelatine', 'lard',
];
const JAIN_EXTRA_CONFLICT_KEYWORDS = ['onion', 'garlic', 'potato'];

function textIncludesAny(text, keywords) {
  const lower = (text || '').toLowerCase();
  return keywords.filter((kw) => lower.includes(kw));
}

function num(value) {
  return typeof value === 'number' && !Number.isNaN(value) ? value : 0;
}

/**
 * @param {object} profile - result of getProfile(): { age, fitnessGoal, dietaryPreference, allergies, diseases, ... }
 * @param {object} result - scan result from uploadFoodLabel(): { parsed_label, ml_features, analysis }
 * @returns {{score:number, level:string, unsafe:boolean, positives:string[], negatives:string[]}}
 */
export function computePersonalizedMatch(profile, result) {
  if (!profile || !result) {
    return { score: null, level: 'Unavailable', unsafe: false, positives: [], negatives: [] };
  }

  const parsed = result.parsed_label || {};
  const features = result.ml_features || {};
  const ingredientsText = (parsed.ingredients || []).join(', ');
  const productAllergens = (parsed.allergens || []).join(', ').toLowerCase();

  const energy = num(features.energy_100g);
  const fat = num(features.fat_100g);
  const satFat = num(features['saturated-fat_100g']);
  const sugars = num(features.sugars_100g);
  const fiber = num(features.fiber_100g);
  const protein = num(features.proteins_100g);
  const sodium = num(features.sodium_100g);

  let score = 100;
  const positives = [];
  const negatives = [];
  let unsafe = false;

  // ---- 1. Allergy safety (dominates everything else) ----
  const userAllergies = profile.allergies || [];
  const matchedAllergens = [];
  userAllergies.forEach((allergy) => {
    const aliases = ALLERGEN_ALIASES[allergy] || [allergy.toLowerCase()];
    const foundInDeclared = aliases.some((alias) => productAllergens.includes(alias));
    const foundInIngredients = aliases.some((alias) => ingredientsText.toLowerCase().includes(alias));
    if (foundInDeclared || foundInIngredients) {
      matchedAllergens.push(allergy);
    }
  });
  if (matchedAllergens.length > 0) {
    unsafe = true;
    score = Math.min(score, 12);
    matchedAllergens.forEach((a) => negatives.push(`Contains ${a} — you flagged this as an allergy`));
  }

  // ---- 2. Health condition penalties ----
  const conditions = profile.diseases || [];
  if (conditions.includes('Diabetes')) {
    if (sugars > 22.5) {
      score -= 20;
      negatives.push('Very high sugar — a concern with diabetes');
    } else if (sugars > 5) {
      score -= 8;
      negatives.push('Moderate sugar — monitor with diabetes');
    } else {
      positives.push('Low sugar — diabetes-friendly');
    }
  }
  if (conditions.includes('Blood Pressure')) {
    if (sodium > 1.2) {
      score -= 20;
      negatives.push('High sodium — a concern with blood pressure');
    } else if (sodium > 0.3) {
      score -= 8;
      negatives.push('Moderate sodium — monitor with blood pressure');
    } else {
      positives.push('Low sodium — blood-pressure-friendly');
    }
  }
  if (conditions.includes('Obesity')) {
    if (energy > 400) {
      score -= 15;
      negatives.push('High calorie density for a weight-management goal');
    }
    if (fat > 17.5) {
      score -= 10;
      negatives.push('High fat content');
    }
  }
  if (conditions.includes('High Cholesterol')) {
    if (satFat > 5) {
      score -= 20;
      negatives.push('Very high saturated fat — a concern with high cholesterol');
    } else if (satFat > 1.5) {
      score -= 8;
      negatives.push('Moderate saturated fat — monitor with high cholesterol');
    } else {
      positives.push('Low saturated fat — heart-friendly');
    }
  }
  if (conditions.includes('Thyroid') && textIncludesAny(ingredientsText, ['soy', 'soya']).length > 0) {
    score -= 10;
    negatives.push('Contains soy — some thyroid guidance suggests limiting soy');
  }

  // ---- 3. Health goal alignment ----
  const goal = profile.fitnessGoal || 'General Health';
  if (goal === 'Weight Loss') {
    if (energy > 400) {
      score -= 15;
      negatives.push('High calorie density works against a weight-loss goal');
    }
    if (sugars > 22.5) {
      score -= 10;
      negatives.push('High sugar works against a weight-loss goal');
    }
    if (fiber >= 3) {
      score += 8;
      positives.push('Good fiber — supports satiety for weight loss');
    }
    if (protein >= 10) {
      score += 5;
      positives.push('Decent protein — supports weight-loss goals');
    }
  } else if (goal === 'Muscle Gain') {
    if (protein >= 15) {
      score += 15;
      positives.push('High protein — supports muscle-gain goals');
    } else if (protein < 5) {
      score -= 10;
      negatives.push('Low protein for a muscle-gain goal');
    }
  } else if (goal === 'Maintain Weight') {
    if (energy <= 400 && sugars <= 22.5 && fat <= 17.5) {
      score += 8;
      positives.push('Balanced macros — fits a weight-maintenance goal');
    }
  } else {
    // General Health
    if (fiber >= 3) {
      score += 5;
      positives.push('Good source of fiber');
    }
    if (sugars > 22.5) {
      score -= 8;
      negatives.push('High sugar for general health');
    }
    if (satFat > 5) {
      score -= 8;
      negatives.push('High saturated fat for general health');
    }
  }

  // ---- 4. Diet preference conflicts ----
  const diet = profile.dietaryPreference;
  if (diet === 'Vegan') {
    const hits = textIncludesAny(ingredientsText, VEGAN_CONFLICT_KEYWORDS);
    if (hits.length) {
      score -= 25;
      negatives.push(`Contains ${hits[0]} — conflicts with your Vegan preference`);
    }
  } else if (diet === 'Vegetarian' || diet === 'Eggetarian') {
    const hits = textIncludesAny(ingredientsText, VEGETARIAN_CONFLICT_KEYWORDS);
    if (hits.length) {
      score -= 25;
      negatives.push(`Contains ${hits[0]} — conflicts with your ${diet} preference`);
    }
  } else if (diet === 'Jain') {
    const meatHits = textIncludesAny(ingredientsText, VEGETARIAN_CONFLICT_KEYWORDS);
    const rootHits = textIncludesAny(ingredientsText, JAIN_EXTRA_CONFLICT_KEYWORDS);
    if (meatHits.length) {
      score -= 25;
      negatives.push(`Contains ${meatHits[0]} — conflicts with your Jain preference`);
    }
    if (rootHits.length) {
      score -= 15;
      negatives.push(`Contains ${rootHits[0]} — typically avoided in Jain diets`);
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let level = 'Fair Match';
  if (unsafe) level = 'Not Safe For You';
  else if (score >= 85) level = 'Excellent Match';
  else if (score >= 65) level = 'Good Match';
  else if (score >= 45) level = 'Fair Match';
  else if (score >= 25) level = 'Poor Match';
  else level = 'Not Recommended';

  return { score, level, unsafe, positives, negatives };
}
