import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Clock,
  CloudUpload,
  Image as ImageIcon,
  MapPin,
  Store,
  Trash2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { clearSalonFeedback, createSalon, fetchOwnerSalons } from '../../../slices/saloneSlice';
import { ensureCityOption } from '../../../utils/moroccoCities';
import { isSupportedImageValue, optimizeImageFileToDataUrl } from '../../../utils/imageUtils';

const DEFAULT_SALON_LATITUDE = 33.5731;
const DEFAULT_SALON_LONGITUDE = -7.5898;
const OPENING_HOUR_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const createDefaultOpeningHours = () =>
  OPENING_HOUR_DAYS.reduce((accumulator, day) => {
    accumulator[day] = {
      open: day === 'Saturday' ? '10:00' : '09:00',
      close: day === 'Saturday' ? '16:00' : '18:00',
      isClosed: day === 'Sunday',
    };
    return accumulator;
  }, {});

const DEFAULT_OPENING_HOURS = createDefaultOpeningHours();

const normalizeTimeInput = (value) => {
  const normalized = String(value ?? '').trim();
  const match = normalized.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return '';

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return '';
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return '';

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const isValidLatitude = (value) => Number.isFinite(value) && value >= -90 && value <= 90;
const isValidLongitude = (value) => Number.isFinite(value) && value >= -180 && value <= 180;

if (L?.Icon?.Default) {
  delete L.Icon.Default.prototype._getIconUrl;

  L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
  });
}

function MapClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function SalonLocationMap({ latitude, longitude, salonName, onChange }) {
  const position = [Number(latitude), Number(longitude)];

  const handleMarkerDragEnd = (event) => {
    const { lat, lng } = event.target.getLatLng();
    onChange(lat, lng);
  };

  return (
    <div className="h-[300px] rounded-2xl overflow-hidden border border-slate-200">
      <MapContainer center={position} zoom={15} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onChange={onChange} />
        <Marker position={position} draggable eventHandlers={{ dragend: handleMarkerDragEnd }}>
          <Popup>{salonName || 'Salon location'}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default function AddNewSalon() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { creating, createError } = useSelector((state) => state.salon);

  const [form, setForm] = useState({
    salon_name: '',
    city: '',
    phone: '',
    address: '',
    description: '',
    cover_image: '',
    latitude: String(DEFAULT_SALON_LATITUDE),
    longitude: String(DEFAULT_SALON_LONGITUDE),
  });
  const [openingHoursDraft, setOpeningHoursDraft] = useState(() => createDefaultOpeningHours());
  const [galleryImages, setGalleryImages] = useState([]);
  const [validationError, setValidationError] = useState('');

  const coverImageInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const cityOptions = useMemo(() => ensureCityOption(form.city), [form.city]);

  const latitude = Number.isFinite(Number(form.latitude))
    ? Number(form.latitude)
    : DEFAULT_SALON_LATITUDE;
  const longitude = Number.isFinite(Number(form.longitude))
    ? Number(form.longitude)
    : DEFAULT_SALON_LONGITUDE;

  const updateFormField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setValidationError('');
  };

  const updateSalonLocation = (nextLatitude, nextLongitude) => {
    const parsedLatitude = Number(nextLatitude);
    const parsedLongitude = Number(nextLongitude);

    if (!Number.isFinite(parsedLatitude) || !Number.isFinite(parsedLongitude)) {
      return;
    }

    setForm((prev) => ({
      ...prev,
      latitude: String(Number(parsedLatitude.toFixed(7))),
      longitude: String(Number(parsedLongitude.toFixed(7))),
    }));
    setValidationError('');
  };

  const handleCoverImageChange = async (event) => {
    const file = Array.from(event.target.files || []).find((item) => item.type.startsWith('image/'));
    if (!file) return;

    try {
      const optimized = await optimizeImageFileToDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 900,
        quality: 0.82,
      });

      updateFormField('cover_image', optimized);
    } catch {
      setValidationError('Unable to process the cover image. Try another file.');
    }

    event.target.value = '';
  };

  const removeCoverImage = () => {
    updateFormField('cover_image', '');
  };

  const handleGalleryImagesChange = async (event) => {
    const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith('image/'));
    if (!files.length) return;

    const remainingSlots = Math.max(0, 8 - galleryImages.length);
    const filesToAdd = files.slice(0, remainingSlots);

    try {
      const nextImages = await Promise.all(
        filesToAdd.map((file) =>
          optimizeImageFileToDataUrl(file, {
            maxWidth: 1280,
            maxHeight: 1280,
            quality: 0.82,
          })
        )
      );

      setGalleryImages((prev) => [...prev, ...nextImages].slice(0, 8));
      setValidationError('');
    } catch {
      setValidationError('Unable to process one or more gallery images.');
    }

    event.target.value = '';
  };

  const removeGalleryImage = (indexToRemove) => {
    setGalleryImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const updateHourValue = (day, field, value) => {
    setOpeningHoursDraft((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
    setValidationError('');
  };

  const toggleClosedDay = (day) => {
    setOpeningHoursDraft((prev) => ({
      ...prev,
        [day]: {
          ...prev[day],
          isClosed: !prev[day]?.isClosed,
        },
      }));
    setValidationError('');
  };

  const handleCreateSalon = async (event) => {
    event.preventDefault();

    const salonName = form.salon_name.trim();
    const city = form.city.trim();
    const address = form.address.trim();
    const description = form.description.trim();

    if (!salonName || !city || !address) {
      setValidationError('Salon name, city, and address are required.');
      return;
    }

    const latitudeValue = String(form.latitude ?? '').trim();
    const longitudeValue = String(form.longitude ?? '').trim();

    const parsedLatitude = latitudeValue === '' ? null : Number(latitudeValue);
    const parsedLongitude = longitudeValue === '' ? null : Number(longitudeValue);

    if (parsedLatitude !== null && !isValidLatitude(parsedLatitude)) {
      setValidationError('Latitude must be between -90 and 90.');
      return;
    }

    if (parsedLongitude !== null && !isValidLongitude(parsedLongitude)) {
      setValidationError('Longitude must be between -180 and 180.');
      return;
    }

    const invalidHoursDays = [];
    const openingHoursPayload = OPENING_HOUR_DAYS.reduce((accumulator, day) => {
      const current = openingHoursDraft[day] || DEFAULT_OPENING_HOURS[day];
      if (!current || current.isClosed) {
        return accumulator;
      }

      const open = normalizeTimeInput(current.open);
      const close = normalizeTimeInput(current.close);

      if (!open || !close) {
        invalidHoursDays.push(day);
        return accumulator;
      }

      accumulator.push({
        day,
        open_time: open,
        close_time: close,
      });

      return accumulator;
    }, []);

    if (invalidHoursDays.length > 0) {
      setValidationError(`Please set valid opening and closing times for: ${invalidHoursDays.join(', ')}.`);
      return;
    }

    const payload = {
      phone: String(form.phone ?? '').trim() || null,
      salon_name: salonName,
      city,
      address,
      description: description || null,
      cover_image: String(form.cover_image ?? '').trim() || null,
      latitude: parsedLatitude,
      longitude: parsedLongitude,
      is_open: true,
      opening_hours: openingHoursPayload,
      gallery: galleryImages,
    };

    setValidationError('');
    dispatch(clearSalonFeedback());

    const action = await dispatch(createSalon({ payload }));

    if (createSalon.fulfilled.match(action)) {
      dispatch(fetchOwnerSalons());
      navigate('/my-profile/salons');
    }
  };

  return (
    <form onSubmit={handleCreateSalon} className="pb-10">
      <div className="max-w-[1050px] mx-auto p-6 md:p-8 space-y-8">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold text-on-surface mb-2">Add New Salon</h1>
          <p className="text-slate-500 text-base">
            Create a new salon location and publish it to your dashboard.
          </p>
        </motion.div>

        <SectionCard icon={ImageIcon} title="Salon Cover Image">
          <input
            ref={coverImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverImageChange}
          />

          {isSupportedImageValue(form.cover_image) ? (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-slate-100">
                <img
                  src={form.cover_image}
                  alt="Salon cover"
                  className="h-52 w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => coverImageInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Change Cover
                </button>
                <button
                  type="button"
                  onClick={removeCoverImage}
                  className="px-4 py-2 rounded-xl border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => coverImageInputRef.current?.click()}
              className="w-full group relative border-2 border-dashed border-slate-200 hover:border-primary transition-all duration-300 rounded-xl bg-slate-50 p-12 text-center"
            >
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-level-1 mb-4 group-hover:scale-110 transition-transform">
                  <CloudUpload className="text-primary" size={32} />
                </div>
                <p className="font-semibold text-on-surface mb-1">Upload salon cover</p>
                <p className="text-xs text-slate-500">Recommended size: 1600 x 600</p>
              </div>
            </button>
          )}
        </SectionCard>

        <SectionCard icon={Store} title="General Information">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <Label>Salon Name</Label>
              <Input
                value={form.salon_name}
                onChange={(event) => updateFormField('salon_name', event.target.value)}
                placeholder="e.g. The Gentlemen Studio"
              />
            </div>

            <div>
              <Label>City</Label>
              <select
                value={form.city}
                onChange={(event) => updateFormField('city', event.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all font-medium text-on-surface bg-white"
              >
                <option value="">Select city</option>
                {cityOptions.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Phone Number</Label>
              <Input
                value={form.phone}
                onChange={(event) => updateFormField('phone', event.target.value)}
                placeholder="+212 6 00 00 00 00"
                type="tel"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Address</Label>
              <Input
                value={form.address}
                onChange={(event) => updateFormField('address', event.target.value)}
                placeholder="Street name and number"
              />
            </div>

            <div className="md:col-span-2">
              <Label>Salon Description</Label>
              <textarea
                value={form.description}
                onChange={(event) => updateFormField('description', event.target.value)}
                className="w-full p-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all resize-none min-h-[120px]"
                placeholder="Tell clients what makes this location special..."
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard icon={MapPin} title="Salon Location">
          <p className="text-sm text-slate-500 mb-4">
            Click on the map or drag the pin to choose the exact location.
          </p>

          <SalonLocationMap
            key={`add-salon-map-${latitude}-${longitude}`}
            latitude={latitude}
            longitude={longitude}
            salonName={form.salon_name || 'Salon location'}
            onChange={updateSalonLocation}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <Label>Latitude</Label>
              <Input
                type="number"
                step="0.0000001"
                value={form.latitude}
                onChange={(event) => updateFormField('latitude', event.target.value)}
              />
            </div>
            <div>
              <Label>Longitude</Label>
              <Input
                type="number"
                step="0.0000001"
                value={form.longitude}
                onChange={(event) => updateFormField('longitude', event.target.value)}
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard icon={Clock} title="Opening Hours">
          <div className="space-y-2">
            {OPENING_HOUR_DAYS.map((day) => {
              const dayState = openingHoursDraft[day] || DEFAULT_OPENING_HOURS[day];
              const isClosed = Boolean(dayState?.isClosed);

              return (
                <div
                  key={day}
                  className="flex flex-col sm:flex-row sm:items-center justify-between py-4 border-b border-slate-100 last:border-0 gap-4"
                >
                  <span className="w-32 font-semibold text-on-surface">{day}</span>

                  <div className={`flex flex-1 items-center gap-4 ${isClosed ? 'opacity-40 pointer-events-none' : ''}`}>
                    <input
                      type="time"
                      value={dayState?.open || ''}
                      onChange={(event) => updateHourValue(day, 'open', event.target.value)}
                      className="h-11 px-4 rounded-lg border border-slate-200 text-sm focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none font-medium"
                    />
                    <span className="text-slate-400 font-medium text-xs">to</span>
                    <input
                      type="time"
                      value={dayState?.close || ''}
                      onChange={(event) => updateHourValue(day, 'close', event.target.value)}
                      className="h-11 px-4 rounded-lg border border-slate-200 text-sm focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none font-medium"
                    />
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isClosed}
                      onChange={() => toggleClosedDay(day)}
                      className="h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-sm font-semibold text-slate-500">Closed</span>
                  </label>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          icon={Camera}
          title="Gallery Management"
          rightElement={<span className="text-sm text-slate-400 font-medium">{galleryImages.length} / 8 photos</span>}
        >
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleGalleryImagesChange}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {galleryImages.map((image, index) => (
              <div key={`${image.slice(0, 36)}-${index}`} className="relative aspect-square rounded-xl overflow-hidden group border border-slate-100">
                <img
                  src={image}
                  alt={`Gallery ${index + 1}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <button
                  type="button"
                  onClick={() => removeGalleryImage(index)}
                  className="absolute top-2 right-2 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-md hover:bg-red-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}

            {galleryImages.length < 8 && (
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="aspect-square border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-primary/5 transition-all group text-slate-400 hover:text-primary"
              >
                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-white shadow-sm transition-colors">
                  <Camera size={20} />
                </div>
                <span className="text-xs font-bold">Add Image</span>
              </button>
            )}
          </div>
        </SectionCard>

        {(validationError || createError) && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {validationError || createError}
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={() => navigate('/my-profile/salons')}
            className="px-6 py-3 rounded-xl border border-slate-200 text-on-surface font-semibold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={creating}
            className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {creating ? 'Creating...' : 'Create Salon'}
          </button>
        </div>
      </div>
    </form>
  );
}

function SectionCard({ icon: Icon, title, children, rightElement }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-white rounded-xl shadow-level-1 p-6 md:p-8 border border-slate-50"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/5 flex items-center justify-center text-primary">
            <Icon size={22} />
          </div>
          <h3 className="font-display text-xl font-semibold text-on-surface">{title}</h3>
        </div>
        {rightElement}
      </div>
      {children}
    </motion.section>
  );
}

function Label({ children }) {
  return (
    <label className="block text-sm font-semibold text-on-surface-variant mb-2">
      {children}
    </label>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all font-medium text-on-surface"
    />
  );
}
