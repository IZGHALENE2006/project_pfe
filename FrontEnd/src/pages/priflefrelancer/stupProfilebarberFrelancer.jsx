import { useMemo, useRef, useState } from "react";
import { Camera, X, Plus, UploadCloud } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import { patchFreelancerProfile, selectOnboarding } from "../../features/onboarding/onboardingSlice";
import { optimizeImageFileToDataUrl } from "../../utils/imageUtils";
import { ensureCityOption } from "../../utils/moroccoCities";

export default function StupProfilebarberFrelancer() {
  const dispatch = useDispatch();
  const { freelancerProfile } = useSelector(selectOnboarding);
  const [newZone, setNewZone] = useState("");
  const [isAddingZone, setIsAddingZone] = useState(false);

  const profilePhotoInputRef = useRef(null);
  const certificateInputRef = useRef(null);
  const cityOptions = useMemo(
    () => ensureCityOption(freelancerProfile.primaryCity),
    [freelancerProfile.primaryCity]
  );

  const patchProfile = (partial) => {
    dispatch(patchFreelancerProfile(partial));
  };

  const removeZone = (zone) => {
    patchProfile({
      zones: freelancerProfile.zones.filter((z) => z !== zone),
    });
  };

  const addZone = () => {
    const trimmedZone = newZone.trim();
    if (!trimmedZone) return;

    const alreadyExists = freelancerProfile.zones.some(
      (z) => z.toLowerCase() === trimmedZone.toLowerCase()
    );

    if (!alreadyExists) {
      patchProfile({
        zones: [...freelancerProfile.zones, trimmedZone],
      });
    }

    setNewZone("");
    setIsAddingZone(false);
  };

  const handleProfilePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    const imageUrl = await optimizeImageFileToDataUrl(file, {
      maxWidth: 720,
      maxHeight: 720,
      quality: 0.8,
    });
    patchProfile({ profilePhoto: imageUrl });
    event.target.value = "";
  };

  const handleCertificateFilesChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const nextFiles = [...freelancerProfile.certificateFiles];
    files.forEach((file) => {
      const alreadyExists = nextFiles.some((item) => item.name === file.name && item.size === file.size);
      if (!alreadyExists) {
        nextFiles.push({ name: file.name, size: file.size });
      }
    });

    patchProfile({ certificateFiles: nextFiles });
    event.target.value = "";
  };

  return (
    <div className="space-y-8 w-full">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
        <h2 className="text-3xl font-bold mb-3">Freelancer Details</h2>
        <p className="text-base text-slate-500 max-w-2xl mx-auto">
          This information helps clients find you and trust your expertise.
        </p>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-8 shadow-l1 border border-slate-100"
      >
        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-shrink-0">
            <label className="block text-sm font-semibold text-slate-900 mb-3 uppercase tracking-wider">Profile Photo</label>
            <input
              ref={profilePhotoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfilePhotoChange}
            />
            <button
              type="button"
              onClick={() => profilePhotoInputRef.current?.click()}
              className="relative group cursor-pointer bg-transparent border-0 p-0"
            >
              <div className="w-32 h-32 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 group-hover:bg-slate-100 group-hover:border-primary transition-all overflow-hidden relative">
                <img
                  src={freelancerProfile.profilePhoto}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 group-hover:bg-black/15 transition-colors">
                  <Camera className="w-6 h-6 mb-1 text-slate-500" />
                  <span className="text-[10px] font-bold text-white">UPLOAD</span>
                </div>
              </div>
            </button>
          </div>

          <div className="flex-grow space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">Primary City</label>
                <select
                  value={freelancerProfile.primaryCity}
                  onChange={(event) => patchProfile({ primaryCity: event.target.value })}
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
                >
                  <option value="">Select city</option>
                  {cityOptions.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={freelancerProfile.phone}
                  onChange={(event) => patchProfile({ phone: event.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-2">Professional Bio</label>
              <textarea
                rows={4}
                value={freelancerProfile.bio}
                onChange={(event) => patchProfile({ bio: event.target.value })}
                placeholder="Briefly describe your style, specialty, and what makes your service unique..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400 resize-none"
              />
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl p-8 shadow-l1 border border-slate-100"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl font-bold mb-1">Service Mobility</h3>
            <p className="text-sm text-slate-500 font-medium">Do you travel to your clients' locations?</p>
          </div>
          <button
            onClick={() => patchProfile({ serviceMobility: !freelancerProfile.serviceMobility })}
            className={`w-14 h-7 rounded-full transition-colors relative cursor-pointer ${
              freelancerProfile.serviceMobility ? "bg-primary" : "bg-slate-200"
            }`}
          >
            <motion.div
              className="absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow-sm"
              animate={{ x: freelancerProfile.serviceMobility ? 28 : 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            />
          </button>
        </div>

        <AnimatePresence>
          {freelancerProfile.serviceMobility && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              <label className="block text-sm font-semibold text-slate-900">Service Zones</label>
              <div className="flex flex-wrap gap-3">
                {freelancerProfile.zones.map((zone) => (
                  <div
                    key={zone}
                    className="flex items-center gap-2 bg-blue-50 text-primary px-4 py-2 rounded-lg border border-blue-100 font-semibold text-sm"
                  >
                    {zone}
                    <button onClick={() => removeZone(zone)} className="hover:text-red-500 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {isAddingZone ? (
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus
                      type="text"
                      value={newZone}
                      onChange={(event) => setNewZone(event.target.value)}
                      onKeyDown={(event) => event.key === "Enter" && addZone()}
                      placeholder="Zone name..."
                      className="h-9 px-3 text-sm rounded-lg border border-primary outline-none"
                    />
                    <button onClick={addZone} className="text-primary hover:bg-blue-50 p-1.5 rounded-lg">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsAddingZone(true)}
                    className="flex items-center gap-1 text-primary hover:bg-blue-50 px-3 py-2 rounded-lg border border-dashed border-primary font-semibold text-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Zone
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl p-8 shadow-l1 border border-slate-100"
      >
        <h3 className="text-xl font-bold mb-6">Expertise & Validation</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-1">
            <label className="block text-sm font-semibold text-slate-900 mb-2">Years of Experience</label>
            <div className="relative">
              <input
                type="number"
                min="0"
                value={freelancerProfile.yearsExperience}
                onChange={(event) => patchProfile({ yearsExperience: event.target.value })}
                placeholder="5"
                className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">Years</span>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-900 mb-2">Major Achievements</label>
            <input
              type="text"
              value={freelancerProfile.achievements}
              onChange={(event) => patchProfile({ achievements: event.target.value })}
              placeholder="e.g. Master Barber Award 2022, Former salon manager"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-900 mb-3">Certificates & Licenses</label>
          <input
            ref={certificateInputRef}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            className="hidden"
            onChange={handleCertificateFilesChange}
          />
          <button
            type="button"
            onClick={() => certificateInputRef.current?.click()}
            className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-primary mb-3 shadow-sm group-hover:scale-110 transition-transform">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="font-semibold text-slate-900 mb-1">Choose from your device</p>
            <p className="text-sm text-slate-500 font-medium">PDF, JPG or PNG (max. 10MB)</p>
          </button>
          {freelancerProfile.certificateFiles.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {freelancerProfile.certificateFiles.map((file) => (
                <span key={`${file.name}-${file.size}`} className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                  {file.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.section>
    </div>
  );
}
