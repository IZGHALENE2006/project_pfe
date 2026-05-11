import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, HelpCircle, Store, Zap, CheckCircle2, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import StupProfilebarberSalon from "./ProfileSalone/stupProfilebarberSalon";
import StupProfilebarberFrelancer from "./priflefrelancer/stupProfilebarberFrelancer";
import { isSupportedImageValue } from "../utils/imageUtils";
import {
  clearAuthError,
  submitFreelancerOnboarding,
  submitOwnerOnboarding,
} from "../features/auth/authSlice";
import {
  resetOnboarding,
  selectOnboarding,
  setOnboardingRole,
  setOnboardingStep,
} from "../features/onboarding/onboardingSlice";

export default function BarberChoix() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const { role: selectedRole, step, freelancerProfile, salonProfile } = useSelector(selectOnboarding);

  const isRoleStep = step === 1;
  const isDetailsStep = step === 2;
  const isFinishStep = step === 3;

  const isFreelancerDetailsValid =
    Boolean(freelancerProfile.primaryCity.trim()) &&
    Boolean(freelancerProfile.phone.trim()) &&
    Boolean(freelancerProfile.bio.trim());

  const isSalonDetailsValid =
    Boolean(salonProfile.salonName.trim()) &&
    Boolean(salonProfile.city.trim()) &&
    Boolean(salonProfile.phone.trim()) &&
    Boolean(salonProfile.address.trim());

  const canContinue = isRoleStep
    ? Boolean(selectedRole)
    : isDetailsStep
    ? selectedRole === "owner"
      ? isSalonDetailsValid
      : isFreelancerDetailsValid
    : true;

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!selectedRole && step !== 1) {
      dispatch(setOnboardingStep(1));
    }
  }, [dispatch, selectedRole, step]);

  const handleBack = () => {
    if (step > 1) {
      dispatch(setOnboardingStep(step - 1));
      return;
    }

    navigate(-1);
  };

  const handleContinue = async () => {
    if (isRoleStep && !selectedRole) {
      return;
    }

    if (step < 3) {
      dispatch(setOnboardingStep(step + 1));
      return;
    }

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      if (selectedRole === "owner") {
        const serializableGallery = salonProfile.gallery.filter(isSupportedImageValue);
        const ownerProfileImage = isSupportedImageValue(salonProfile.profilePhoto)
          ? salonProfile.profilePhoto
          : null;

        const openingHours = Object.entries(salonProfile.openingHours)
          .filter(([, value]) => !value.isClosed && value.open && value.close)
          .map(([day, value]) => ({
            day,
            open_time: value.open,
            close_time: value.close,
          }));
        const rawLatitude = Number(salonProfile.latitude);
        const rawLongitude = Number(salonProfile.longitude);
        const latitude = Number.isFinite(rawLatitude) ? Number(rawLatitude.toFixed(7)) : null;
        const longitude = Number.isFinite(rawLongitude) ? Number(rawLongitude.toFixed(7)) : null;

        const ownerPayload = {
          phone: salonProfile.phone,
          about: salonProfile.ownerAbout || "",
          certificates: salonProfile.certificateFiles.map((file) => file.name),
          image_profile: ownerProfileImage,
          salon: {
            salon_name: salonProfile.salonName,
            city: salonProfile.city,
            address: salonProfile.address,
            description: salonProfile.description || "",
            cover_image: isSupportedImageValue(salonProfile.coverImage)
              ? salonProfile.coverImage
              : null,
            latitude,
            longitude,
            is_open: salonProfile.openForBusiness,
            opening_hours: openingHours,
            gallery: serializableGallery,
          },
        };

        await dispatch(submitOwnerOnboarding(ownerPayload)).unwrap();
      } else {
        const freelancerPayload = {
          city: freelancerProfile.primaryCity,
          phone: freelancerProfile.phone,
          description: freelancerProfile.bio,
          zones: freelancerProfile.zones,
          experience: [freelancerProfile.yearsExperience, freelancerProfile.achievements]
            .filter(Boolean)
            .join(" - "),
          certificates: freelancerProfile.certificateFiles.map((file) => file.name),
          image_profile: isSupportedImageValue(freelancerProfile.profilePhoto)
            ? freelancerProfile.profilePhoto
            : null,
        };

        await dispatch(submitFreelancerOnboarding(freelancerPayload)).unwrap();
      }

      dispatch(resetOnboarding());
      navigate("/");
    } catch {
      // Error handled in Redux state.
    }
  };

  const stepTitle = isRoleStep
    ? "How do you work?"
    : isDetailsStep
    ? selectedRole === "owner"
      ? "Complete your salon profile"
      : "Complete your freelancer profile"
    : "Profile setup almost done";

  const stepDescription = isRoleStep
    ? "Select the profile that best describes your barbering business."
    : isDetailsStep
    ? selectedRole === "owner"
      ? "Fill salon name, city, phone, and address to continue."
      : "Fill city, phone, and bio to continue."
    : "Review your information and complete onboarding.";

  const continueLabel = isRoleStep ? "Continue to Details" : isDetailsStep ? "Continue to Finish" : "Complete Setup";

  return (
    <div className="min-h-screen flex flex-col bg-brand-background">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50">
        <div className="flex justify-between items-center px-5 py-4 w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <button
              onClick={handleBack}
              className="text-slate-400 hover:bg-slate-50 p-2 rounded-full transition-colors active:scale-95"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xl font-bold tracking-tight text-brand-on-surface font-display">TrimTime</span>
          </div>
          <button className="text-slate-400 hover:bg-slate-50 p-2 rounded-full transition-colors active:scale-95">
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-grow flex flex-col items-center px-6 py-12 max-w-5xl mx-auto w-full">
        <div className="w-full mb-16 px-4">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 w-full h-[2px] bg-slate-200 -translate-y-1/2 z-0" />
            {[
              { id: 1, label: "Role" },
              { id: 2, label: "Details" },
              { id: 3, label: "Finish" },
            ].map((s) => (
              <div key={s.id} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 ${
                    s.id <= step
                      ? "bg-brand-primary text-white scale-110"
                      : "bg-slate-200 text-slate-500 border-2 border-white"
                  }`}
                >
                  {s.id}
                </div>
                <span
                  className={`absolute -bottom-7 text-xs font-medium whitespace-nowrap transition-colors duration-300 ${
                    s.id === step ? "text-brand-primary" : "text-slate-500"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-3xl font-bold text-brand-on-surface mb-3 leading-tight">{stepTitle}</h1>
          <p className="text-lg text-brand-on-surface-variant font-medium">{stepDescription}</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {isRoleStep && (
            <motion.div
              key="role-step"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-8">
                <button
                  onClick={() => dispatch(setOnboardingRole("owner"))}
                  className={`group relative flex flex-col text-left p-6 bg-white rounded-2xl border-2 transition-all duration-200 hover:shadow-md active:scale-[0.98] ${
                    selectedRole === "owner"
                      ? "border-brand-primary bg-blue-50 ring-2 ring-brand-primary ring-opacity-10"
                      : "border-transparent shadow-sm"
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 transition-colors duration-200 ${
                      selectedRole === "owner" ? "bg-brand-primary text-white" : "bg-brand-container text-brand-primary"
                    }`}
                  >
                    <Store className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-brand-on-surface mb-1" id="salon-owner-title">
                    Salon Owner
                  </h3>
                  <p className="text-sm text-brand-on-surface-variant leading-relaxed">
                    Manage a barber shop, multiple chairs, and staff schedules efficiently.
                  </p>
                  {selectedRole === "owner" && (
                    <motion.div layoutId="checkmark" className="absolute top-4 right-4 text-brand-primary">
                      <CheckCircle2 className="w-6 h-6 fill-current text-brand-primary bg-white rounded-full" />
                    </motion.div>
                  )}
                </button>

                <button
                  onClick={() => dispatch(setOnboardingRole("freelancer"))}
                  className={`group relative flex flex-col text-left p-6 bg-white rounded-2xl border-2 transition-all duration-200 hover:shadow-md active:scale-[0.98] ${
                    selectedRole === "freelancer"
                      ? "border-brand-primary bg-blue-50 ring-2 ring-brand-primary ring-opacity-10"
                      : "border-transparent shadow-sm"
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 transition-colors duration-200 ${
                      selectedRole === "freelancer" ? "bg-brand-primary text-white" : "bg-brand-container text-brand-primary"
                    }`}
                  >
                    <Zap className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-brand-on-surface mb-1" id="freelancer-title">
                    Freelancer
                  </h3>
                  <p className="text-sm text-brand-on-surface-variant leading-relaxed">
                    Work independently and offer home services or rent a single chair.
                  </p>
                  {selectedRole === "freelancer" && (
                    <motion.div layoutId="checkmark" className="absolute top-4 right-4 text-brand-primary">
                      <CheckCircle2 className="w-6 h-6 fill-current text-brand-primary bg-white rounded-full" />
                    </motion.div>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {isDetailsStep && (
            <motion.div
              key="details-step"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full mb-8"
            >
              {selectedRole === "owner" ? <StupProfilebarberSalon /> : <StupProfilebarberFrelancer />}
            </motion.div>
          )}

          {isFinishStep && (
            <motion.div
              key="finish-step"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full mb-8"
            >
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Everything looks good</h3>
                <p className="text-slate-500 max-w-xl mx-auto mb-6">
                  Your selected profile type is {" "}
                  <span className="font-semibold text-slate-700">{selectedRole === "owner" ? "Salon Owner" : "Freelancer"}</span>.
                </p>

                <div className="max-w-2xl mx-auto text-left bg-slate-50 rounded-2xl p-5 border border-slate-100 mb-6">
                  {selectedRole === "owner" ? (
                    <div className="space-y-2 text-sm text-slate-700">
                      <p>
                        <span className="font-semibold">Salon:</span> {salonProfile.salonName || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">City:</span> {salonProfile.city || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Phone:</span> {salonProfile.phone || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Owner About:</span> {salonProfile.ownerAbout || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Location:</span>{" "}
                        {Number.isFinite(Number(salonProfile.latitude)) && Number.isFinite(Number(salonProfile.longitude))
                          ? `${Number(salonProfile.latitude).toFixed(5)}, ${Number(salonProfile.longitude).toFixed(5)}`
                          : "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Profile Image:</span>{" "}
                        {isSupportedImageValue(salonProfile.profilePhoto) ? "Added" : "Not added"}
                      </p>
                      <p>
                        <span className="font-semibold">Salon Cover:</span>{" "}
                        {isSupportedImageValue(salonProfile.coverImage) ? "Added" : "Not added"}
                      </p>
                      <p>
                        <span className="font-semibold">Gallery:</span> {salonProfile.gallery.length} photos
                      </p>
                      <p>
                        <span className="font-semibold">Certificates:</span> {salonProfile.certificateFiles.length}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-sm text-slate-700">
                      <p>
                        <span className="font-semibold">City:</span> {freelancerProfile.primaryCity || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Phone:</span> {freelancerProfile.phone || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Mobility:</span> {freelancerProfile.serviceMobility ? "Travels" : "In-place only"}
                      </p>
                      <p>
                        <span className="font-semibold">Zones:</span> {freelancerProfile.zones.length}
                      </p>
                      <p>
                        <span className="font-semibold">Certificates:</span> {freelancerProfile.certificateFiles.length}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-6">
                  <button onClick={() => dispatch(setOnboardingStep(1))} className="text-primary font-semibold hover:underline">
                    Change role
                  </button>
                  <button onClick={() => dispatch(setOnboardingStep(2))} className="text-slate-600 font-semibold hover:underline">
                    Edit details
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full mt-auto md:mt-0 flex flex-col items-center">
          <button
            onClick={handleContinue}
            disabled={!canContinue || loading}
            className="w-full h-14 bg-brand-primary hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 mb-6 cursor-pointer"
          >
            {loading ? "Saving..." : continueLabel}
            <ArrowRight className="w-5 h-5" />
          </button>
          {error && <p className="text-sm text-red-600 font-medium mb-3">{error}</p>}
          <p className="text-center text-sm font-medium text-slate-500">
            {isRoleStep
              ? "You can change your professional type later in settings."
              : isDetailsStep
              ? "Complete required fields to continue to the final step."
              : "Click complete setup to finalize your onboarding."}
          </p>
        </div>
      </main>
    </div>
  );
}
