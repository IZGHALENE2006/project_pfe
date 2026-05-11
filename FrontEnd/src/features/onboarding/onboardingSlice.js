import { createSlice } from "@reduxjs/toolkit";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DEFAULT_SALON_LATITUDE = 33.5731;
const DEFAULT_SALON_LONGITUDE = -7.5898;

const createOpeningHours = () =>
  DAYS.reduce((acc, day) => {
    acc[day] = {
      open: "09:00",
      close: day === "Saturday" ? "16:00" : day === "Thursday" || day === "Friday" ? "20:00" : "18:00",
      isClosed: day === "Sunday",
    };
    return acc;
  }, {});

const createInitialFreelancerProfile = () => ({
  primaryCity: "",
  phone: "",
  bio: "",
  serviceMobility: true,
  zones: [],
  yearsExperience: "",
  achievements: "",
  profilePhoto:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=256&auto=format&fit=crop",
  certificateFiles: [],
});

const createInitialSalonProfile = () => ({
  salonName: "",
  city: "",
  phone: "",
  address: "",
  latitude: DEFAULT_SALON_LATITUDE,
  longitude: DEFAULT_SALON_LONGITUDE,
  ownerAbout: "",
  description: "",
  profilePhoto: "",
  coverImage: "",
  openForBusiness: true,
  openingHours: createOpeningHours(),
  gallery: [
    "https://images.unsplash.com/photo-1621605815971-fbc98d665033?q=80&w=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?q=80&w=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1582095133179-bfd08e2fc6b3?q=80&w=400&auto=format&fit=crop",
  ],
  certificateFiles: [],
});

const initialState = {
  step: 1,
  role: null,
  freelancerProfile: createInitialFreelancerProfile(),
  salonProfile: createInitialSalonProfile(),
};

const onboardingSlice = createSlice({
  name: "onboarding",
  initialState,
  reducers: {
    setOnboardingStep(state, action) {
      state.step = action.payload;
    },
    setOnboardingRole(state, action) {
      state.role = action.payload;
    },
    patchFreelancerProfile(state, action) {
      state.freelancerProfile = {
        ...state.freelancerProfile,
        ...action.payload,
      };
    },
    patchSalonProfile(state, action) {
      state.salonProfile = {
        ...state.salonProfile,
        ...action.payload,
      };
    },
    resetOnboarding(state) {
      state.step = 1;
      state.role = null;
      state.freelancerProfile = createInitialFreelancerProfile();
      state.salonProfile = createInitialSalonProfile();
    },
  },
});

export const {
  setOnboardingStep,
  setOnboardingRole,
  patchFreelancerProfile,
  patchSalonProfile,
  resetOnboarding,
} = onboardingSlice.actions;

export const selectOnboarding = (state) => state.onboarding;

export default onboardingSlice.reducer;
