// Local nutrition-coach knowledge layer. This provides consistent, scoped
// guidance without pretending that the app has medically trained a model.
const DISCLAIMER = '\n\nThis is general nutrition guidance, not a diagnosis. For severe pain, missed periods, pregnancy, eating concerns, or a medical condition, please speak with a qualified clinician.';

export function getNutritionCoachReply(question, profile = {}) {
  const text = question.toLowerCase();
  const goal = profile.fitnessGoal || 'your goal';

  if (/pcos|pcod|polycystic/.test(text)) {
    return `For PCOS/PCOD, build meals around protein, fibre, and unsaturated fats: for example vegetables + dal/tofu/eggs + a whole grain. Choose less-added-sugar, higher-fibre carbs most often, and avoid skipping meals if it triggers overeating. Regular movement, sleep, and a plan tailored to your medicines matter too.${DISCLAIMER}`;
  }
  if (/period|menstrual|cramp|pms|cycle/.test(text)) {
    return `Around your period, prioritise iron-rich foods (lentils, beans, leafy greens, eggs, meat if you eat it) with vitamin-C foods to support absorption. Magnesium-rich nuts, seeds, cocoa, and whole grains may support comfort. Hydration and regular meals can help energy; avoid treating heavy bleeding or severe pain with food advice alone.${DISCLAIMER}`;
  }
  if (/muscle|bulk|strength|protein/.test(text)) {
    return `For muscle gain, aim for a small calorie surplus, strength training, and protein spread across meals. A practical starting range is about 1.2–1.6 g protein/kg/day for active adults, adjusted with a dietitian if needed. Pair a protein source with carbs after training—such as curd and fruit, eggs and toast, or dal with rice.`;
  }
  if (/weight loss|lose weight|fat loss|slim/.test(text)) {
    return `For sustainable weight loss, use a modest calorie deficit—not extreme restriction. Make half the plate vegetables, include protein at every meal, choose high-fibre carbs, and plan satisfying snacks. Track weekly trends rather than day-to-day scale changes; hydration, periods, and sodium can shift weight temporarily.`;
  }
  if (/weight gain|gain weight|underweight/.test(text)) {
    return `For healthy weight gain, add energy-dense nutritious foods: nuts, nut butter, dairy or fortified alternatives, avocado, olive oil, beans, and whole grains. Eat regular meals plus snacks, include protein, and add resistance training if muscle gain is your goal. Unintentional weight loss deserves medical review.${DISCLAIMER}`;
  }
  if (/cardio|run|running|endurance|workout/.test(text)) {
    return `For cardio, have an easy-to-digest carb snack 1–2 hours beforehand (banana, toast, oats) if you need it. After longer sessions, combine carbohydrates with protein and rehydrate. For workouts over an hour or in heat, pay attention to fluids and electrolytes.`;
  }
  if (/compare|brand|product|label|which.*better/.test(text)) {
    return `To compare brands, first match the serving size. Then prefer the option with more fibre and protein, less added sugar and sodium, and a shorter ingredient list that fits your allergies. In this app, the higher overall score is a helpful signal—but check the product benefit, your goal, and any allergen warnings before deciding.`;
  }
  if (/scale|weigh|weight track/.test(text)) {
    return `For weight tracking, weigh under similar conditions (for example, morning after using the bathroom) and look at a 2–4 week trend. Daily changes are normal from water, food, training, and menstrual-cycle shifts; they do not mean you gained or lost body fat overnight.`;
  }
  return `For ${goal}, start with a balanced plate: vegetables or fruit, a protein source, a high-fibre carbohydrate, and a healthy fat. I can help with PCOS/PCOD-friendly meals, period nutrition, muscle gain, cardio fuel, weight goals, or comparing two brands. What would you like to focus on?`;
}
