import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  CheckCircle,
  Edit3,
  Eye,
  ImageIcon,
  Info,
  Lightbulb,
  Map as MapIcon,
  MapPin,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useSelector } from "react-redux";
import api from "../../../services/api";
import { optimizeImageFileToDataUrl } from "../../../utils/imageUtils";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../../utils/mediaUrl";
import { ensureCityOption } from "../../../utils/moroccoCities";

const COVER_FALLBACK =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCPmLDFTr9AEphVrJudydgvHEnIop2qJsTR2Mk8gjYuFZWit6vmplWBxTuAv8IQoW-p6KALw4MCW7jHQJYapQd0SzPC3oc_ARZdav9Iy5YK7ilza65gn19CDQviFI-faPH8P6j-MPHaIkSZ77oYNvre69P4EbeJjFHypzI61HNMKreRKt2oj8g7ZvuFocZ9k8WHEElIOUBZx7IMPVNfNkTaN52ORfviFaifFmNuSrSGHzGcbEGXedefA4gRY05YlNuXKXoUwkb28UE";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  city: "",
  experience: "",
  description: "",
  zones: [],
  imageProfile: "",
  coverImage: "",
  certificates: [],
};

const getErrorMessage = (error) => {
  const responseData = error?.response?.data;

  if (responseData?.message) {
    return responseData.message;
  }

  if (responseData?.errors) {
    return Object.values(responseData.errors).flat().join(" ");
  }

  return "Something went wrong. Please try again.";
};

const normalizeStringArray = (value) =>
  Array.isArray(value)
    ? value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];

const buildProfileState = (freelancer, fallbackUser = null) => {
  const user = freelancer?.user || fallbackUser || {};

  return {
    name: typeof user?.name === "string" ? user.name : "",
    email: typeof user?.email === "string" ? user.email : "",
    phone: typeof user?.phone === "string" ? user.phone : "",
    city: typeof freelancer?.city === "string" ? freelancer.city : "",
    experience: typeof freelancer?.experience === "string" ? freelancer.experience : "",
    description: typeof freelancer?.description === "string" ? freelancer.description : "",
    zones: normalizeStringArray(freelancer?.zones),
    imageProfile:
      typeof freelancer?.image_profile === "string" && freelancer.image_profile.trim()
        ? freelancer.image_profile
        : typeof user?.avatar === "string"
          ? user.avatar
          : "",
    coverImage: typeof user?.cover_image === "string" ? user.cover_image : "",
    certificates: normalizeStringArray(freelancer?.certificates),
  };
};

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-3 mb-6">
    <Icon className="text-primary" size={24} />
    <h3 className="text-xl font-display font-semibold text-on-surface">{title}</h3>
  </div>
);

const Card = ({ children, className = "" }) => (
  <section className={`bg-white rounded-xl p-8 shadow-ambient ${className}`}>{children}</section>
);

export default function FreelancerProfile() {
  const authUser = useSelector((state) => state.auth.user);

  const [form, setForm] = useState(INITIAL_FORM);
  const [initialForm, setInitialForm] = useState(INITIAL_FORM);
  const [hydratedUser, setHydratedUser] = useState(authUser || null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isAvailable, setIsAvailable] = useState(true);
  const [zoneInput, setZoneInput] = useState("");
  const [isAddingZone, setIsAddingZone] = useState(false);

  const profileImageInputRef = useRef(null);
  const coverImageInputRef = useRef(null);
  const certificateInputRef = useRef(null);

  const isGoogleAccount = useMemo(() => {
    const currentUser = hydratedUser || authUser || {};
    const provider = String(currentUser?.provider || "").toLowerCase();

    return provider === "google" || Boolean(currentUser?.google_id);
  }, [authUser, hydratedUser]);
  const cityOptions = useMemo(() => ensureCityOption(form.city), [form.city]);

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get("/freelancer/profile");
        const freelancer = data?.freelancer;
        const nextUser = freelancer?.user || authUser || null;
        const nextForm = buildProfileState(freelancer, nextUser);

        if (ignore) {
          return;
        }

        setHydratedUser(nextUser);
        setForm(nextForm);
        setInitialForm(nextForm);
      } catch (requestError) {
        if (!ignore) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      ignore = true;
    };
  }, [authUser]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSingleImageChange = async (event, field, options = {}) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !file.type.startsWith("image/")) {
      return;
    }

    setError("");

    try {
      const imageData = await optimizeImageFileToDataUrl(file, options);
      updateField(field, imageData);
    } catch {
      setError("Unable to load this image. Please try another file.");
    }
  };

  const handleCertificatesUpload = async (event) => {
    const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith("image/"));
    event.target.value = "";

    if (!files.length) {
      return;
    }

    setError("");

    try {
      const images = await Promise.all(
        files.map((file) =>
          optimizeImageFileToDataUrl(file, {
            maxWidth: 1400,
            maxHeight: 1000,
            quality: 0.84,
          })
        )
      );

      setForm((prev) => {
        const nextCertificates = [...prev.certificates];

        images.forEach((value) => {
          if (typeof value === "string" && value.trim() && !nextCertificates.includes(value)) {
            nextCertificates.push(value);
          }
        });

        return {
          ...prev,
          certificates: nextCertificates,
        };
      });
    } catch {
      setError("Unable to load one or more certificate images.");
    }
  };

  const removeCertificate = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((_, index) => index !== indexToRemove),
    }));
  };

  const addZone = () => {
    const trimmed = zoneInput.trim();

    if (!trimmed) {
      return;
    }

    setForm((prev) => {
      const exists = prev.zones.some((zone) => zone.toLowerCase() === trimmed.toLowerCase());

      if (exists) {
        return prev;
      }

      return {
        ...prev,
        zones: [...prev.zones, trimmed],
      };
    });

    setZoneInput("");
    setIsAddingZone(false);
  };

  const removeZone = (zoneToRemove) => {
    setForm((prev) => ({
      ...prev,
      zones: prev.zones.filter((zone) => zone !== zoneToRemove),
    }));
  };

  const resetChanges = () => {
    setForm(initialForm);
    setError("");
    setSuccess("");
    setZoneInput("");
    setIsAddingZone(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        experience: form.experience.trim() || null,
        description: form.description.trim() || null,
        zones: form.zones,
        image_profile: form.imageProfile || null,
        cover_image: form.coverImage || null,
        certificates: form.certificates,
      };

      const { data } = await api.patch("/freelancer/profile", payload);
      const freelancer = data?.freelancer;
      const nextUser = freelancer?.user || data?.user || hydratedUser || authUser || null;
      const nextForm = buildProfileState(freelancer, nextUser);

      setHydratedUser(nextUser);
      setForm(nextForm);
      setInitialForm(nextForm);
      setSuccess("Profile updated successfully.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const displayName = form.name || "Freelancer";
  const displayCity = form.city || "No city selected";
  const profileImage = resolveMediaUrl(form.imageProfile, DEFAULT_MEDIA_FALLBACK);
  const coverImage = resolveMediaUrl(form.coverImage, COVER_FALLBACK);
  const previewZones = form.zones.slice(0, 2);
  const hiddenZonesCount = Math.max(form.zones.length - previewZones.length, 0);

  if (loading) {
    return (
      <div className="p-8 max-w-[1400px] mx-auto">
        <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-sm">
          <p className="text-slate-500">Loading freelancer profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 pb-40 max-w-[1400px] mx-auto">
      {error ? (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 font-medium">
          {success}
        </div>
      ) : null}

      <input
        ref={profileImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) =>
          handleSingleImageChange(event, "imageProfile", {
            maxWidth: 900,
            maxHeight: 900,
            quality: 0.86,
          })
        }
      />
      <input
        ref={coverImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) =>
          handleSingleImageChange(event, "coverImage", {
            maxWidth: 1600,
            maxHeight: 620,
            quality: 0.86,
          })
        }
      />
      <input ref={certificateInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleCertificatesUpload} />

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-8 space-y-8">
          <Card className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full border-4 border-white shadow-lg overflow-hidden bg-slate-100">
                <img
                  referrerPolicy="no-referrer"
                  src={profileImage}
                  alt={displayName}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => profileImageInputRef.current?.click()}
                className="absolute bottom-1 right-1 bg-white p-2 rounded-full shadow-md text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <Edit3 size={16} />
              </button>
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
                <h2 className="text-3xl font-display font-bold text-on-surface tracking-tight">{displayName}</h2>
                <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-primary text-xs rounded-full font-bold">
                  Freelancer
                </span>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2 text-slate-500 mb-6 font-medium">
                <MapPin size={18} />
                <span>{displayCity}</span>
              </div>

              <div className="flex items-center justify-center md:justify-start gap-4">
                <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                  <span className="text-xs font-semibold text-slate-600">Availability Status</span>
                  <button
                    type="button"
                    onClick={() => setIsAvailable((prev) => !prev)}
                    className={`relative w-12 h-6 rounded-full transition-colors duration-200 outline-none ${
                      isAvailable ? "bg-primary" : "bg-slate-300"
                    }`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow-sm"
                      animate={{ x: isAvailable ? 24 : 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                  <span className={`text-xs font-bold ${isAvailable ? "text-primary" : "text-slate-400"}`}>
                    {isAvailable ? "Available" : "Busy"}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={ImageIcon} title="Cover Image" />
            <div className="space-y-6">
              <div className="relative w-full aspect-[3/1] bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex flex-col items-center justify-center gap-2 group transition-colors hover:bg-slate-200/50">
                {form.coverImage ? (
                  <img
                    src={coverImage}
                    alt="Cover"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = COVER_FALLBACK;
                    }}
                  />
                ) : (
                  <>
                    <ImageIcon size={48} className="text-slate-300" />
                    <p className="text-sm font-medium text-slate-400">No cover image selected</p>
                  </>
                )}
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => coverImageInputRef.current?.click()}
                    className="bg-primary hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-all active:scale-95 flex items-center gap-2"
                  >
                    <Upload size={18} />
                    Upload Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField("coverImage", "")}
                    className="px-6 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-all active:scale-95 flex items-center gap-2"
                  >
                    <Trash2 size={18} />
                    Remove
                  </button>
                </div>
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                  A high-quality cover photo makes your profile stand out.{" "}
                  <span className="font-semibold text-slate-700 underline">Recommended size: 1400x400px.</span>
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={Info} title="General Information" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Full Name</label>
                <input type="text" value={form.name} onChange={(e) => updateField("name", e.target.value)} className="w-full h-12 px-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium outline-none" />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  disabled={isGoogleAccount}
                  className="w-full h-12 px-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium outline-none disabled:bg-slate-50 disabled:text-slate-400"
                />
                {isGoogleAccount ? (
                  <p className="text-[11px] text-amber-600 font-semibold">Google login account: email cannot be changed from this app.</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Current City</label>
                <select
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className="w-full h-12 px-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium outline-none bg-white"
                >
                  <option value="">Select city</option>
                  {cityOptions.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Experience Details</label>
                <textarea
                  rows={3}
                  value={form.experience}
                  onChange={(e) => updateField("experience", e.target.value)}
                  placeholder="Write your experience paragraph..."
                  className="w-full p-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium leading-relaxed resize-none outline-none"
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Bio / Description</label>
                <textarea rows={4} value={form.description} onChange={(e) => updateField("description", e.target.value)} className="w-full p-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium leading-relaxed resize-none outline-none" />
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Phone Number</label>
                <input type="tel" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} className="w-full h-12 px-4 rounded-lg border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm font-medium outline-none" />
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-6">
              <SectionHeader icon={MapIcon} title="Service Areas" />
              <button type="button" onClick={() => setIsAddingZone(true)} className="text-primary font-bold text-sm flex items-center gap-1 hover:underline">
                <Plus size={16} /> Add Zone
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-6 font-medium">Select the neighborhoods where you are available to provide on-site services.</p>
            <div className="flex flex-wrap gap-3">
              <AnimatePresence>
                {form.zones.map((area) => (
                  <motion.div key={area} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="px-4 py-2 bg-blue-50 text-primary border border-blue-100 rounded-full flex items-center gap-2 text-sm font-bold group shadow-sm hover:shadow-md transition-shadow">
                    {area}
                    <button type="button" onClick={() => removeZone(area)} className="hover:text-red-600 transition-colors">
                      <X size={14} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isAddingZone ? (
                <div className="flex items-center gap-2">
                  <input
                    autoFocus
                    type="text"
                    value={zoneInput}
                    onChange={(e) => setZoneInput(e.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") addZone();
                      if (event.key === "Escape") {
                        setIsAddingZone(false);
                        setZoneInput("");
                      }
                    }}
                    placeholder="Type zone name"
                    className="h-10 px-3 rounded-lg border border-primary/30 text-sm outline-none focus:border-primary"
                  />
                  <button type="button" onClick={addZone} className="px-3 py-2 rounded-lg bg-primary text-white text-xs font-bold">Add</button>
                </div>
              ) : (
                <button type="button" onClick={() => setIsAddingZone(true)} className="px-4 py-2 border-2 border-dashed border-slate-200 text-slate-400 rounded-full text-sm font-bold hover:border-primary hover:text-primary transition-all active:scale-95">
                  + Add New
                </button>
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-8">
              <SectionHeader icon={BadgeCheck} title="Experience & Certificates" />
              <button type="button" onClick={() => certificateInputRef.current?.click()} className="bg-slate-50 hover:bg-slate-100 text-on-surface px-4 py-2 rounded-lg text-xs font-bold border border-slate-200 transition-all active:scale-95">
                Upload Certificate
              </button>
            </div>

            {form.certificates.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
                <p className="text-sm font-semibold text-slate-500">No certificate photos uploaded yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.certificates.map((certificate, index) => (
                  <div key={`${certificate}-${index}`} className="group relative overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50 hover:border-primary/30 hover:bg-white transition-all shadow-sm">
                    <img
                      src={resolveMediaUrl(certificate, DEFAULT_MEDIA_FALLBACK)}
                      alt={`Certificate ${index + 1}`}
                      className="w-full h-48 object-cover"
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                      }}
                    />
                    <button type="button" onClick={() => removeCertificate(index)} className="absolute top-2 right-2 bg-white/90 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all text-slate-500 hover:text-red-500 shadow-sm">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="mb-8">
            <SectionHeader icon={Camera} title="Profile Identity" />
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <button type="button" onClick={() => profileImageInputRef.current?.click()} className="w-48 h-48 rounded-2xl overflow-hidden border-2 border-dashed border-slate-200 hover:border-primary transition-all cursor-pointer group p-0 bg-slate-50">
                <img
                  src={profileImage}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                  }}
                />
              </button>
              <div className="flex-1 space-y-4">
                <p className="text-sm font-medium text-slate-500 leading-relaxed">
                  Your profile photo is the first thing clients see. Make sure it is clear, professional, and well-lit. We recommend a headshot where your face is clearly visible.
                </p>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5 text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-full">
                    <CheckCircle size={14} />
                    Quality Check Passed
                  </div>
                  <span className="text-slate-300">|</span>
                  <span className="text-slate-500 font-medium">Use JPG or PNG for best quality</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <aside className="col-span-12 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            <motion.div whileHover={{ y: -5 }} className="bg-white rounded-xl shadow-medium border border-slate-100 overflow-hidden">
              <div className="bg-primary px-6 py-4 flex justify-between items-center shadow-lg">
                <h4 className="text-white font-bold text-sm">Public Profile Preview</h4>
                <Eye size={18} className="text-white/70" />
              </div>
              <div className="p-8">
                <div className="flex flex-col items-center text-center mb-8">
                  <div className="w-24 h-24 rounded-full p-1 border-2 border-primary/20 mb-4 shadow-inner">
                    <img
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                      src={profileImage}
                      alt="Preview"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                      }}
                    />
                  </div>
                  <h3 className="text-xl font-display font-bold text-on-surface">{displayName}</h3>
                  <p className="text-slate-500 text-sm font-medium flex items-center gap-1 mt-1">
                    <MapPin size={14} /> {displayCity}
                  </p>
                  <div className="mt-4 inline-flex items-center px-4 py-1.5 bg-blue-50 text-primary text-xs rounded-full font-black uppercase tracking-wider">
                    Freelancer
                  </div>
                </div>

                <div className="space-y-6 border-t border-slate-50 pt-6">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em]">Experience</span>
                    <p className="text-sm text-slate-600 font-medium mt-2 line-clamp-3 leading-relaxed">
                      {form.experience || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em]">Service Zones</span>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {previewZones.length === 0 ? (
                        <span className="text-[10px] font-bold bg-slate-100 px-2.5 py-1 rounded-md text-slate-600 uppercase">No zones yet</span>
                      ) : (
                        previewZones.map((zone) => (
                          <span key={zone} className="text-[10px] font-bold bg-slate-100 px-2.5 py-1 rounded-md text-slate-600 uppercase">
                            {zone}
                          </span>
                        ))
                      )}
                      {hiddenZonesCount > 0 ? (
                        <span className="text-[10px] font-bold bg-slate-100 px-2.5 py-1 rounded-md text-slate-600 uppercase">+{hiddenZonesCount} more</span>
                      ) : null}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.1em]">Bio Preview</span>
                    <p className="text-sm text-slate-600 font-medium italic mt-2 line-clamp-3 leading-relaxed">{form.description ? `"${form.description}"` : "No description yet."}</p>
                  </div>
                </div>

                <button type="button" className="w-full mt-8 py-3 bg-slate-50 text-slate-400 font-bold text-sm rounded-lg border border-slate-100 cursor-not-allowed">
                  View Full Public Profile
                </button>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-blue-600 text-white rounded-xl p-6 shadow-lg shadow-blue-500/20">
              <div className="flex gap-4">
                <div className="p-2 bg-white/20 rounded-lg h-fit">
                  <Lightbulb size={24} className="text-white" />
                </div>
                <div>
                  <h5 className="font-bold text-sm mb-1">Profile Optimization Tip</h5>
                  <p className="text-xs text-white/90 leading-relaxed font-medium">
                    Profiles with clear, high-resolution headshots receive <span className="font-bold text-white uppercase tracking-wider">40% more</span> booking requests from new clients.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </aside>
      </div>

      <footer className="fixed bottom-0 left-64 right-0 bg-white/85 backdrop-blur-md border-t border-slate-100 p-4 z-30 transition-all duration-300">
        <div className="max-w-[1400px] mx-auto flex justify-end gap-4">
          <button type="button" onClick={resetChanges} className="px-8 py-3 rounded-lg border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50 transition-all active:scale-95">
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className="px-8 py-3 rounded-lg bg-primary text-white text-sm font-bold shadow-lg shadow-primary/20 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </footer>
    </div>
  );
}
