import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import onboardingReducer from "../features/onboarding/onboardingSlice";
import freelancersReducer from "../slices/freelancerSlice";
import ownersReducer from "../slices/ownereSlice";
import salonReducer from "../slices/saloneSlice";
import reservationReducer from "../slices/resirvationslice";
import notificationReducer from "../slices/notificationSlice";
import reviewReducer from "../slices/reviewSlice";
import offersReducer from "../slices/offersSlice";
import myDemandesReducer from "../slices/myDemandesSlice";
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
    review: reviewReducer,
    offers: offersReducer,
    myDemandes: myDemandesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(toastMiddleware),
});
