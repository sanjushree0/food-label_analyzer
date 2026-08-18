import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// ---------------------------------------------------------------------------
// API Configuration
// ---------------------------------------------------------------------------
// Backend is running on:
// http://localhost:5000
//
// API routes are under:
// http://localhost:5000/api/v1
//
// Since the frontend is running in Chrome on the same PC, localhost is correct.
// ---------------------------------------------------------------------------

export const API_BASE_URL = "http://localhost:5000/api/v1";

// Keep API_URL available in case other files import it.
export const API_URL = API_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60 seconds
});

// ---------------------------------------------------------------------------
// Storage Keys
// ---------------------------------------------------------------------------

const TOKEN_KEY = "nutriscan_token";
const USER_KEY = "nutriscan_user";
const PROFILE_KEY = "nutriscan_profile";
const PREFS_KEY = "nutriscan_prefs";
const CHECKINS_KEY = "nutriscan_checkins";

// ---------------------------------------------------------------------------
// Helper for simulated delay
// ---------------------------------------------------------------------------

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setSession(token, user) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getStoredUser() {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearSession() {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

// ---------------------------------------------------------------------------
// Auth API (with seamless offline/local fallback)
// ---------------------------------------------------------------------------

const LOCAL_USERS_KEY = "nutriscan_local_users";

async function getLocalUsers() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

async function saveLocalUsers(users) {
  try {
    await AsyncStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch (e) {
    console.warn("Failed to save local users:", e);
  }
}

export async function loginRequest(email, password) {
  const cleanEmail = (email || "").toLowerCase().trim();
  try {
    const response = await api.post("/auth/login", {
      email: cleanEmail,
      password,
    });

    return response.data.data;
  } catch (error) {
    console.log("LOGIN ERROR:", error.response?.data || error.message);

    // Explicit error from backend (e.g. invalid credentials)
    if (error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }

    // Network / server unavailable fallback
    const users = await getLocalUsers();
    const existing = users.find((u) => u.email === cleanEmail);

    if (existing && existing.password === password) {
      const user = { id: existing.id, name: existing.name, email: existing.email, createdAt: existing.createdAt };
      const token = "local_token_" + existing.id;
      return { token, user };
    }

    if (existing && existing.password !== password) {
      throw new Error("Invalid email or password.");
    }

    throw new Error("Invalid email or password.");
  }
}

export async function registerRequest(name, email, password) {
  const cleanName = (name || "").trim();
  const cleanEmail = (email || "").toLowerCase().trim();
  try {
    const response = await api.post("/auth/register", {
      name: cleanName,
      email: cleanEmail,
      password,
    });

    return response.data.data;
  } catch (error) {
    console.log("REGISTER ERROR:", error.response?.data || error.message);

    if (error.response?.data?.message) {
      throw new Error(error.response.data.message);
    }

    // Network / server unavailable fallback
    const users = await getLocalUsers();
    const existing = users.find((u) => u.email === cleanEmail);
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    const id = "local_" + Date.now();
    const createdAt = new Date().toISOString();
    const newUser = { id, name: cleanName, email: cleanEmail, password, createdAt };
    users.push(newUser);
    await saveLocalUsers(users);

    const user = { id, name: cleanName, email: cleanEmail, createdAt };
    const token = "local_token_" + id;
    return { token, user };
  }
}


export async function updatePassword(currentPassword, newPassword) {
  await delay(800);

  if (!currentPassword || !newPassword) {
    throw new Error("Current and new password are required");
  }

  if (newPassword.length < 6) {
    throw new Error("New password must be at least 6 characters");
  }

  return { success: true };
}

export async function updateEmail(newEmail) {
  await delay(800);

  if (!newEmail || !newEmail.includes("@")) {
    throw new Error("Valid email is required");
  }

  const user = await getStoredUser();

  if (user) {
    user.email = newEmail;
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  return {
    success: true,
    email: newEmail,
  };
}

// ---------------------------------------------------------------------------
// Scan / OCR API
// ---------------------------------------------------------------------------

export async function uploadFoodLabel(imageAsset) {
  try {
    const token = await getToken();

    const formData = new FormData();

    if (Platform.OS === "web") {
      // Expo Web provides a real File object.
      if (!imageAsset?.file) {
        throw new Error("Image file is missing");
      }

      formData.append("image", imageAsset.file);
    } else {
      // Android / iOS
      formData.append("image", {
        uri: imageAsset.uri,
        name: imageAsset.fileName || "food.jpg",
        type: imageAsset.mimeType || "image/jpeg",
      });
    }

    console.log("UPLOAD URL:", `${API_BASE_URL}/scan/upload`);
    console.log("PLATFORM:", Platform.OS);
    console.log("IMAGE:", imageAsset);

    const response = await api.post("/scan/upload", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    });

    console.log("UPLOAD SUCCESS:", response.data);

    return response.data.data;
  } catch (error) {
    console.log("UPLOAD ERROR:", error.response?.data);
    console.log("STATUS:", error.response?.status);
    console.log("MESSAGE:", error.message);
    console.log("REQUEST URL:", error.config?.url);
    console.log("BASE URL:", error.config?.baseURL);

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Upload failed"
    );
  }
}

// ---------------------------------------------------------------------------
// Health Profile API
// ---------------------------------------------------------------------------

export async function getProfile() {
  await delay(500);

  const data = await AsyncStorage.getItem(PROFILE_KEY);

  if (data) {
    return JSON.parse(data);
  }

  return {
    age: 25,
    gender: "Other",
    height: 170,
    weight: 70,
    bmi: 24.2,
    fitnessGoal: "Balanced Diet",
    allergies: ["Tree Nuts"],
    dietaryPreference: "Plant-Based",
    diseases: ["Diabetes"],
  };
}

export async function setOnboardingComplete(value) {
  await AsyncStorage.setItem(
    "@nutriscan_onboarding_complete",
    JSON.stringify(value)
  );
}

export async function getOnboardingComplete() {
  const data = await AsyncStorage.getItem(
    "@nutriscan_onboarding_complete"
  );

  return data ? JSON.parse(data) : false;
}

export async function saveProfile(profile) {
  await delay(600);

  await AsyncStorage.setItem(
    PROFILE_KEY,
    JSON.stringify(profile)
  );

  return {
    success: true,
    profile,
  };
}

// ---------------------------------------------------------------------------
// Food Preferences API
// ---------------------------------------------------------------------------

export async function getPreferences() {
  await delay(400);

  const data = await AsyncStorage.getItem(PREFS_KEY);

  if (data) {
    return JSON.parse(data);
  }

  return {
    favouriteFoods: ["Apples", "Chicken Breast", "Broccoli"],
    dislikedFoods: ["Mushrooms", "Olives"],
    recentlyScanned: [],
  };
}

export async function savePreferences(preferences) {
  await delay(500);

  await AsyncStorage.setItem(
    PREFS_KEY,
    JSON.stringify(preferences)
  );

  return {
    success: true,
    preferences,
  };
}

// ---------------------------------------------------------------------------
// Diet Plan & Check-ins API
// ---------------------------------------------------------------------------

export async function getDietPlan() {
  await delay(700);

  // Mock diet plan data
  return {
    date: new Date().toISOString(),
    calorieTarget: 2200,
    meals: [
      {
        id: "1",
        type: "Breakfast",
        name: "Oatmeal & Berries",
        calories: 350,
        items: ["Oats", "Blueberries", "Almond Milk"],
      },
      {
        id: "2",
        type: "Lunch",
        name: "Grilled Chicken Salad",
        calories: 450,
        items: ["Chicken Breast", "Mixed Greens", "Olive Oil"],
      },
      {
        id: "3",
        type: "Dinner",
        name: "Salmon & Asparagus",
        calories: 550,
        items: ["Salmon fillet", "Asparagus", "Quinoa"],
      },
      {
        id: "4",
        type: "Snack",
        name: "Greek Yogurt",
        calories: 150,
        items: ["Yogurt", "Honey"],
      },
    ],
  };
}

export async function getCheckins() {
  await delay(400);

  const data = await AsyncStorage.getItem(CHECKINS_KEY);

  if (data) {
    return JSON.parse(data);
  }

  return {
    points: 150,
    streak: 3,
    todayChecked: false,
    history: [
      {
        date: new Date(Date.now() - 86400000).toISOString(),
        points: 10,
      },
    ],
  };
}

export async function postCheckin() {
  await delay(600);

  const data = await getCheckins();

  if (data.todayChecked) {
    return data;
  }

  const newData = {
    ...data,
    points: data.points + 10,
    streak: data.streak + 1,
    todayChecked: true,
    history: [
      ...data.history,
      {
        date: new Date().toISOString(),
        points: 10,
      },
    ],
  };

  await AsyncStorage.setItem(
    CHECKINS_KEY,
    JSON.stringify(newData)
  );

  return newData;
}