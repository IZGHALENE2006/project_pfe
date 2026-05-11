import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import onboardingReducer from "../features/onboarding/onboardingSlice";
import freelancersReducer from "../slices/freelancerSlice";
import ownersReducer from "../slices/ownereSlice";
import salonReducer from "../slices/saloneSlice";
import reservationReducer from "../slices/resirvationslice";
import notificationReducer from "../slices/notificationSlice";
import { toastMiddleware } from "../utils/toastMiddleware";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    onboarding: onboardingReducer,
    freelancers: freelancersReducer,
    owners: ownersReducer,
    salon: salonReducer,
    reservation: reservationReducer,
    notification: notificationReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(toastMiddleware),
});
