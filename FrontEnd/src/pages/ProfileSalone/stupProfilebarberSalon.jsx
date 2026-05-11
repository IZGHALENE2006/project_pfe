import { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Store, Clock3, Image, Plus, Trash2, CloudUpload } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { patchSalonProfile, selectOnboarding } from "../../features/onboarding/onboardingSlice";
import { isSupportedImageValue, optimizeImageFileToDataUrl } from "../../utils/imageUtils";
import { ensureCityOption } from "../../utils/moroccoCities";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DEFAULT_SALON_LATITUDE = 33.5731;
const DEFAULT_SALON_LONGITUDE = -7.5898;

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function SalonMap({ latitude, longitude, salonName, onChange }) {
  const position = [Number(latitude), Number(longitude)];
  const handleMarkerDragEnd = (event) => {
    const { lat, lng } = event.target.getLatLng();
    onChange(lat, lng);
  };

  return (
    <div className="h-[300px] rounded-2xl overflow-hidden">
      <MapContainer
        center={position}
        zoom={15}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onChange={onChange} />

        <Marker
          position={position}
          draggable
          eventHandlers={{ dragend: handleMarkerDragEnd }}
        >
          <Popup>{salonName}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
export default function StupProfilebarberSalon() {

  const dispatch = useDispatch();
  const { salonProfile } = useSelector(selectOnboarding);

  const profileImageInputRef = useRef(null);
  const coverImageInputRef = useRef(null);
  const certificateInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const cityOptions = useMemo(() => ensureCityOption(salonProfile.city), [salonProfile.city]);

  const patchProfile = (partial) => {
    dispatch(patchSalonProfile(partial));
  };

  const updateHours = (day, field, value) => {
    patchProfile({
      openingHours: {
        ...salonProfile.openingHours,
        [day]: {
          ...salonProfile.openingHours[day],
          [field]: value,
        },
      },
    });
  };

  const handleCertificateFilesChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const nextFiles = [...salonProfile.certificateFiles];
    files.forEach((file) => {
      const alreadyExists = nextFiles.some((item) => item.name === file.name && item.size === file.size);
      if (!alreadyExists) {
        nextFiles.push({ name: file.name, size: file.size });
      }
    });

    patchProfile({ certificateFiles: nextFiles });
    event.target.value = "";
  };

  const handleGalleryFilesChange = async (event) => {
    const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;

    const remainingSlots = Math.max(0, 8 - salonProfile.gallery.length);
    const filesToAdd = files.slice(0, remainingSlots);
    const urls = await Promise.all(
      filesToAdd.map((file) =>
        optimizeImageFileToDataUrl(file, {
          maxWidth: 1280,
          maxHeight: 1280,
          quality: 0.82,
        })
      )
    );

    patchProfile({
      gallery: [...salonProfile.gallery, ...urls].slice(0, 8),
    });

    event.target.value = "";
  };

  const removeGalleryImage = (index) => {
    patchProfile({
      gallery: salonProfile.gallery.filter((_, i) => i !== index),
    });
  };

  const handleCoverImageChange = async (event) => {
    const file = Array.from(event.target.files || []).find((item) => item.type.startsWith("image/"));
    if (!file) return;

    try {
      const optimized = await optimizeImageFileToDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 900,
        quality: 0.82,
      });
      patchProfile({ coverImage: optimized });
    } catch {
      // Keep previous cover image if optimization fails.
    }

    event.target.value = "";
  };

  const removeCoverImage = () => {
    patchProfile({ coverImage: "" });
  };

  const handleProfileImageChange = async (event) => {
    const file = Array.from(event.target.files || []).find((item) => item.type.startsWith("image/"));
    if (!file) return;

    try {
      const optimized = await optimizeImageFileToDataUrl(file, {
        maxWidth: 900,
        maxHeight: 900,
        quality: 0.82,
      });
      patchProfile({ profilePhoto: optimized });
    } catch {
      // Keep previous image if optimization fails.
    }

    event.target.value = "";
  };

  const removeProfileImage = () => {
    patchProfile({ profilePhoto: "" });
  };

  const latitude = Number.isFinite(Number(salonProfile.latitude))
    ? Number(salonProfile.latitude)
    : DEFAULT_SALON_LATITUDE;
  const longitude = Number.isFinite(Number(salonProfile.longitude))
    ? Number(salonProfile.longitude)
    : DEFAULT_SALON_LONGITUDE;

  const updateSalonLocation = (nextLatitude, nextLongitude) => {
    const parsedLatitude = Number(nextLatitude);
    const parsedLongitude = Number(nextLongitude);

    if (!Number.isFinite(parsedLatitude) || !Number.isFinite(parsedLongitude)) {
      return;
    }

    patchProfile({
      latitude: Number(parsedLatitude.toFixed(7)),
      longitude: Number(parsedLongitude.toFixed(7)),
    });
  };

  return (
    <div className="space-y-6 w-full">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-6">
        <h2 className="text-3xl font-bold mb-3">Salon Details</h2>
        <p className="text-base text-slate-500 max-w-2xl mx-auto">
          Tell us about your salon. This information will be shown on your public profile.
        </p>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="form-card"
      >
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <label className="text-sm font-bold text-slate-700">Salon Cover Image</label>
            <span className="text-xs font-semibold text-slate-400">Recommended: 16:9 banner</span>
          </div>
          <input
            ref={coverImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverImageChange}
          />

          {isSupportedImageValue(salonProfile.coverImage) ? (
            <div className="rounded-2xl border border-slate-100 p-4 bg-white shadow-sm">
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-slate-100">
                  <img
                    src={salonProfile.coverImage}
                    alt="Salon cover"
                    className="w-full h-44 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Cover image selected</p>
                    <p className="text-xs text-slate-500">This image will appear as your salon header.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coverImageInputRef.current?.click()}
                      className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:border-primary/40 hover:text-primary transition-colors"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={removeCoverImage}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                      aria-label="Remove salon cover image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => coverImageInputRef.current?.click()}
              className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all cursor-pointer group"
            >
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform duration-300">
                <CloudUpload className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
              <p className="text-slate-600 font-bold mb-1">Upload your salon cover image</p>
              <p className="text-xs text-slate-400">JPG, PNG, WEBP</p>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between mb-4">
          <label className="text-sm font-bold text-slate-700">Owner Profile Image</label>
          <span className="text-xs font-semibold text-slate-400">Recommended for your public card</span>
        </div>
        <input
          ref={profileImageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleProfileImageChange}
        />

        {isSupportedImageValue(salonProfile.profilePhoto) ? (
          <div className="rounded-2xl border border-slate-100 p-4 bg-white shadow-sm">
            <div className="flex items-center gap-4">
              <img
                src={salonProfile.profilePhoto}
                alt="Owner profile"
                className="w-20 h-20 rounded-xl object-cover border border-slate-100"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-700">Profile image selected</p>
                <p className="text-xs text-slate-500">This image will be saved to your owner profile.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => profileImageInputRef.current?.click()}
                  className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:border-primary/40 hover:text-primary transition-colors"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={removeProfileImage}
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  aria-label="Remove owner profile image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => profileImageInputRef.current?.click()}
            className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all cursor-pointer group"
          >
            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform duration-300">
              <CloudUpload className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
            </div>
            <p className="text-slate-600 font-bold mb-1">Upload your owner profile image</p>
            <p className="text-xs text-slate-400">JPG, PNG, WEBP</p>
          </button>
        )}

        <div className="mt-6">
          <label className="block text-sm font-bold text-slate-700 mb-2">About Owner</label>
          <textarea
            rows={4}
            value={salonProfile.ownerAbout}
            onChange={(event) => patchProfile({ ownerAbout: event.target.value })}
            className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-slate-400"
            placeholder="Tell clients about your experience and management style as an owner..."
          />
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="form-card"
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2.5 rounded-xl">
              <Store className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-on-surface">General Information</h3>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-full border border-slate-100">
            <span className="text-xs font-bold text-slate-600">Open for Business</span>
            <button
              onClick={() => patchProfile({ openForBusiness: !salonProfile.openForBusiness })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                salonProfile.openForBusiness ? "bg-primary" : "bg-slate-200"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  salonProfile.openForBusiness ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Salon Name</label>
            <input
              type="text"
              value={salonProfile.salonName}
              onChange={(event) => patchProfile({ salonName: event.target.value })}
              placeholder="e.g. The Gentleman's Club"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">City</label>
            <select
              value={salonProfile.city}
              onChange={(event) => patchProfile({ city: event.target.value })}
              className="input-field"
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
            <label className="block text-sm font-bold text-slate-700 mb-2">Phone Number</label>
            <input
              type="tel"
              value={salonProfile.phone}
              onChange={(event) => patchProfile({ phone: event.target.value })}
              placeholder="+44 20 7946 0000"
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Address</label>
            <input
              type="text"
              value={salonProfile.address}
              onChange={(event) => patchProfile({ address: event.target.value })}
              placeholder="123 Barber Street, Soho"
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Salon Location</label>
            <p className="mb-3 text-xs text-slate-500">
              Click on the map or drag the pin to choose the exact salon location.
            </p>
            <SalonMap
              latitude={latitude}
              longitude={longitude}
              salonName={salonProfile.salonName || "Salon location"}
              onChange={updateSalonLocation}
            />
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Latitude</label>
                <input
                  type="number"
                  min="-90"
                  max="90"
                  step="0.0000001"
                  value={latitude}
                  onChange={(event) => updateSalonLocation(event.target.value, longitude)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Longitude</label>
                <input
                  type="number"
                  min="-180"
                  max="180"
                  step="0.0000001"
                  value={longitude}
                  onChange={(event) => updateSalonLocation(latitude, event.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Salon Description</label>
            <textarea
              rows={4}
              value={salonProfile.description}
              onChange={(event) => patchProfile({ description: event.target.value })}
              className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-slate-400"
              placeholder="Briefly describe your salon's vibe and specialties..."
            />
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="form-card"
      >
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-primary/10 p-2.5 rounded-xl">
            <Clock3 className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-on-surface">Opening Hours</h3>
        </div>

        <div className="space-y-4">
          {DAYS.map((day) => (
            <div key={day} className="grid grid-cols-12 gap-4 items-center py-1">
              <div className="col-span-3 font-semibold text-slate-700">{day}</div>
              {salonProfile.openingHours[day].isClosed ? (
                <div className="col-span-9">
                  <button
                    onClick={() => updateHours(day, "isClosed", false)}
                    className="w-full h-11 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-primary/40 hover:text-primary transition-all text-sm font-bold tracking-tight"
                  >
                    Closed
                  </button>
                </div>
              ) : (
                <>
                  <div className="col-span-4">
                    <input
                      type="time"
                      value={salonProfile.openingHours[day].open}
                      onChange={(event) => updateHours(day, "open", event.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="col-span-1 text-center text-slate-400 font-medium">to</div>
                  <div className="col-span-4">
                    <input
                      type="time"
                      value={salonProfile.openingHours[day].close}
                      onChange={(event) => updateHours(day, "close", event.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button onClick={() => updateHours(day, "isClosed", true)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="form-card"
      >
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-primary/10 p-2.5 rounded-xl">
            <Image className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-on-surface">Media & Certificates</h3>
        </div>

        <div className="space-y-8">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-4">Business Certificates</label>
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
              className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all cursor-pointer group"
            >
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform duration-300">
                <CloudUpload className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
              <p className="text-slate-600 font-bold mb-1">Choose certificates from your device</p>
              <p className="text-xs text-slate-400">PDF, PNG, JPG (max. 10MB)</p>
            </button>
            {salonProfile.certificateFiles.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {salonProfile.certificateFiles.map((file) => (
                  <span key={`${file.name}-${file.size}`} className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                    {file.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-bold text-slate-700">Salon Gallery</label>
              <span className="text-xs font-semibold text-slate-400">{salonProfile.gallery.length} / 8 photos</span>
            </div>
            <input
              ref={galleryInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleGalleryFilesChange}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 gap-4">
              {salonProfile.gallery.map((url, index) => (
                <div key={index} className="aspect-square rounded-2xl overflow-hidden relative group cursor-pointer border border-slate-100 shadow-sm">
                  <img
                    src={url}
                    alt={`Gallery ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[2px]">
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(index)}
                      className="p-2.5 bg-white/20 rounded-xl hover:bg-red-500 transition-colors"
                    >
                      <Trash2 className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              ))}
              {salonProfile.gallery.length < 8 && (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all text-slate-400 hover:text-primary group"
                >
                  <div className="p-2 bg-slate-50 rounded-lg mb-1 group-hover:bg-primary/10 transition-colors">
                    <Plus className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest">Add Photo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );

  

}
