import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, CheckCircle2, Star, User, X } from "lucide-react";

const DEFAULT_SERVICES = [
  "Haircut",
  "Beard Grooming",
  "Package Service",
];

export default function AddReviewModal({
  isOpen = false,
  onClose,
  subjectName = "Provider",
  subjectSubtitle = "Recent appointment",
  subjectAvatar = "",
  defaultServices = DEFAULT_SERVICES,
  onSubmit,
  submitting = false,
}) {
  const services = useMemo(() => {
    if (!Array.isArray(defaultServices) || defaultServices.length === 0) {
      return DEFAULT_SERVICES;
    }

    return defaultServices
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);
  }, [defaultServices]);

  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [photoData, setPhotoData] = useState("");
  const [photoLabel, setPhotoLabel] = useState("");
  const [fileError, setFileError] = useState("");
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setRating(5);
    setReviewText("");
    setPhotoData("");
    setPhotoLabel("");
    setFileError("");
    setAvatarLoadError(false);
  }, [isOpen, services]);

  const avatarSrc = useMemo(() => {
    const raw = String(subjectAvatar ?? "").trim();
    if (!raw || avatarLoadError) {
      return "";
    }

    return raw;
  }, [subjectAvatar, avatarLoadError]);

  const closeModal = () => {
    if (submitting) return;

    if (typeof onClose === "function") {
      onClose();
    }
  };

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Failed to read image."));
    reader.readAsDataURL(file);
  });

  const handlePhotoChange = async (event) => {
    setFileError("");
    const file = event.target?.files?.[0];

    if (!file) {
      setPhotoData("");
      setPhotoLabel("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setFileError("Please select an image file.");
      setPhotoData("");
      setPhotoLabel("");
      return;
    }

    const maxFileBytes = 5 * 1024 * 1024;
    if (file.size > maxFileBytes) {
      setFileError("Image must be 5MB or smaller.");
      setPhotoData("");
      setPhotoLabel("");
      return;
    }

    try {
      const encoded = await readFileAsDataUrl(file);
      setPhotoData(encoded);
      setPhotoLabel(file.name || "Image selected");
    } catch (_error) {
      setFileError("Unable to read this image. Please try another one.");
      setPhotoData("");
      setPhotoLabel("");
    }
  };

  const handleSubmit = async () => {
    const payload = {
      rating,
      comment: reviewText.trim(),
      photo: photoData || null,
    };

    if (typeof onSubmit === "function") {
      const shouldClose = await onSubmit(payload);
      if (shouldClose === false) {
        return;
      }
    }

    closeModal();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[2500] bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center px-4"
          onClick={closeModal}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-[640px] bg-white rounded-2xl border border-slate-100 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={subjectName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={() => setAvatarLoadError(true)}
                    />
                  ) : (
                    <User className="w-5 h-5 text-slate-500" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-on-surface truncate">Add Review</h3>
                  <p className="text-xs text-slate-500 mt-1 truncate">{subjectSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-6">
              <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Reviewing</p>
                <p className="text-sm font-bold text-on-surface mt-1">{subjectName}</p>
                {services.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {services.slice(0, 3).map((service) => (
                      <span
                        key={service}
                        className="rounded-full border border-blue-100 bg-white px-2 py-0.5 text-[10px] font-semibold text-blue-700"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-on-surface mb-2">Rating</p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="active:scale-95 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          value <= rating ? "text-amber-400 fill-amber-400" : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

      

              <div>
                <p className="text-sm font-semibold text-on-surface mb-2">Your feedback</p>
                <textarea
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  placeholder="Tell us about your experience..."
                  className="w-full min-h-[120px] resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-on-surface mb-2">Photos (optional)</p>
                <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-5 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors">
                  <Camera className="w-5 h-5 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-600">
                    {photoLabel || "Upload photo"}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </label>
                {fileError && <p className="mt-2 text-xs font-semibold text-red-600">{fileError}</p>}
                {photoData && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <img src={photoData} alt="Selected review" className="h-40 w-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row gap-2 sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-primary text-white hover:bg-primary-container transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
