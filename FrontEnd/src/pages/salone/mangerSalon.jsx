import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Check,
  CircleCheck,
  CreditCard,
  Edit3,
  Eye,
  MapPin,
  MoreVertical,
  Plus,
  PlusCircle,
  Scissors,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { normalizeRole } from '../../utils/dashboardPath';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../utils/mediaUrl';
import { ensureCityOption } from '../../utils/moroccoCities';
import ServiceModal from './ServiceModal';
import PackageModal from './PackageModal';
import {
  addSalonGalleryImage,
  clearSalonFeedback,
  createSalonPack,
  createSalonService,
  deleteSalon,
  deleteSalonGalleryImage,
  deleteSalonPack,
  deleteSalonService,
  fetchOwnerSalons,
  setSelectedSalonId,
  updateSalonPack,
  updateSalonService,
  updateSalonGeneralInfo,
} from '../../slices/saloneSlice';

const TABS = ['Overview', 'General Info', 'Services', 'Packages', 'Gallery', 'Reservations'];
const DEFAULT_SALON_LATITUDE = 33.5731;
const DEFAULT_SALON_LONGITUDE = -7.5898;

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const formatPrice = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 'Price N/A';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(numeric);
};

const formatServiceDuration = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return `${value || 'N/A'} min`;
  return `${numeric} min`;
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const isValidLatitude = (value) => Number.isFinite(value) && value >= -90 && value <= 90;
const isValidLongitude = (value) => Number.isFinite(value) && value >= -180 && value <= 180;

const formatReservationDate = (dateValue, timeValue) => {
  if (!dateValue) {
    return { dayLabel: 'Date not set', timeLabel: '--:--' };
  }

  const hasDateOnlyFormat = /^\d{4}-\d{2}-\d{2}$/.test(String(dateValue));
  const parsed = hasDateOnlyFormat ? new Date(`${dateValue}T00:00:00`) : new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return { dayLabel: 'Date not set', timeLabel: '--:--' };
  }

  const normalizedTime = String(timeValue ?? '').trim();
  const timeMatch = normalizedTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  const fallbackTime = parsed.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const timeLabel = timeMatch
    ? `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
    : fallbackTime;

  return {
    dayLabel: parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    timeLabel,
  };
};

const getReservationStatusClasses = (status) => {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'confirmed' || normalized === 'accepted') {
    return 'bg-green-50 text-green-600';
  }

  if (normalized === 'cancelled' || normalized === 'rejected') {
    return 'bg-red-50 text-red-600';
  }

  return 'bg-yellow-50 text-yellow-600';
};

const StatsCard = ({ title, value, icon: Icon, trend, colorClass }) => (
  <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-level-1">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-2 rounded-lg ${colorClass}`}>
        <Icon size={20} />
      </div>
      {trend && <span className="text-green-600 text-xs font-bold">{trend}</span>}
    </div>
    <p className="text-slate-400 text-sm font-medium">{title}</p>
    <h3 className="font-display text-2xl font-bold mt-1 text-on-surface">{value}</h3>
  </div>
);

const ServiceCard = ({ name, time, type, price, onEdit, onDelete, isDeleting }) => {
  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: 'var(--shadow-level-2)' }}
      className="bg-white p-5 rounded-xl border border-slate-100 shadow-level-1 group transition-all cursor-pointer hover:border-blue-200/80 hover:shadow-blue-100/80"
    >
      <div className="flex justify-between items-start gap-3">
        <h4 className="font-display font-bold text-on-surface line-clamp-1">{name}</h4>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            disabled={isDeleting}
            className="p-1 text-slate-400 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Edit service"
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            className="p-1 text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Delete service"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <p className="text-xs text-slate-400 mt-1">{time} - {type}</p>
      <p className="text-primary font-bold mt-2">{price}</p>
    </motion.div>
  );
};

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
        <Marker
          position={position}
          draggable
          eventHandlers={{ dragend: handleMarkerDragEnd }}
        >
          <Popup>{salonName || 'Salon location'}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default function ManagerSalon() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [generalInfo, setGeneralInfo] = useState({
    salon_name: '',
    city: '',
    address: '',
    description: '',
    latitude: '',
    longitude: '',
  });
  const [generalInfoValidationError, setGeneralInfoValidationError] = useState('');

  const [isServiceDialogOpen, setIsServiceDialogOpen] = useState(false);
  const [isPackageDialogOpen, setIsPackageDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [editingPack, setEditingPack] = useState(null);
  const [deletingServiceId, setDeletingServiceId] = useState(null);
  const [deletingPackId, setDeletingPackId] = useState(null);
  const [deletingGalleryId, setDeletingGalleryId] = useState(null);
  const galleryFileInputRef = useRef(null);
  const generalInfoCityOptions = useMemo(() => ensureCityOption(generalInfo.city), [generalInfo.city]);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { salonId } = useParams();

  const user = useSelector((state) => state.auth.user);
  const role = normalizeRole(user?.role);
  const {
    owner,
    salons,
    loading,
    error,
    saving,
    saveError,
    saveMessage,
    deleting,
    deleteError,
    creatingService,
    creatingPack,
    updatingService,
    deletingService,
    updatingPack,
    deletingPack,
    uploadingGallery,
    deletingGallery,
    serviceError,
    serviceMessage,
    packError,
    packMessage,
    galleryError,
    galleryMessage,
  } = useSelector((state) => state.salon);

  useEffect(() => {
    if (role === 'owner') {
      dispatch(fetchOwnerSalons());
    }
  }, [dispatch, role]);

  useEffect(() => {
    if (salonId) {
      dispatch(setSelectedSalonId(salonId));
    }
  }, [dispatch, salonId]);

  const salon = useMemo(() => {
    if (!Array.isArray(salons) || salons.length === 0) return null;

    if (!salonId) {
      return salons[0];
    }

    return salons.find((item) => String(item?.id) === String(salonId)) || null;
  }, [salons, salonId]);

  const rawRating = Number(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating ?? 0);
  const rating = Number.isFinite(rawRating) && rawRating > 0 ? rawRating.toFixed(1) : 'New';

  const reviewCount = parseCount(salon?.reviews_count ?? salon?.reviewsCount ?? owner?.reviews_count ?? owner?.reviewsCount);
  const salonName = salon?.salon_name || 'Salon';
  const city = salon?.city || 'No city available';
  const address = salon?.address || 'Address not available';
  const description = salon?.description || owner?.about || 'No description available yet.';

  const isOpen = Boolean(
    salon?.is_open_for_business ??
      salon?.isOpenForBusiness ??
      salon?.is_open ??
      salon?.isOpen ??
      true
  );

  const ownerId = owner?.id;
  const coverImage = resolveMediaUrl(
    salon?.galleries?.[0]?.image || owner?.user?.cover_image || owner?.image_profile || '',
    DEFAULT_MEDIA_FALLBACK
  );

  const services = Array.isArray(salon?.services) ? salon.services : [];
  const packs = Array.isArray(salon?.packs) ? salon.packs : [];
  const reservations = Array.isArray(salon?.reservations) ? salon.reservations : [];

  const galleryImages = useMemo(() => {
    const entries = Array.isArray(salon?.galleries) ? salon.galleries : [];
    return entries
      .map((item, index) => {
        const imageUrl = resolveMediaUrl(item?.image || '', '');
        if (!imageUrl) return null;

        return {
          id: item?.id ?? `gallery-${index}`,
          image: imageUrl,
        };
      })
      .filter(Boolean);
  }, [salon]);

  const mappedServices = useMemo(() => {
    if (services.length === 0) return [];

    return services.map((service, index) => ({
      key: service?.id ?? `${service?.name || 'service'}-${index}`,
      id: service?.id ?? null,
      name: service?.name || 'Unnamed Service',
      time: formatServiceDuration(service?.duration),
      type: service?.category || service?.type || 'Salon Service',
      price: formatPrice(service?.price),
      raw: {
        id: service?.id ?? null,
        name: service?.name ?? '',
        price: service?.price ?? '',
        duration: service?.duration ?? '',
        description: service?.description ?? '',
      },
    }));
  }, [services]);

  const reservationsCount = reservations.length || parseCount(salon?.reservations_count ?? salon?.reservationsCount);
  const servicesCount = services.length || parseCount(salon?.services_count ?? salon?.servicesCount);
  const packsCount = packs.length || parseCount(salon?.packs_count ?? salon?.packages_count ?? salon?.packsCount);

  const latitudeCandidate = toNumber(generalInfo.latitude);
  const longitudeCandidate = toNumber(generalInfo.longitude);
  const hasCoordinates = isValidLatitude(latitudeCandidate) && isValidLongitude(longitudeCandidate);

  const salonLatitude = toNumber(salon?.latitude);
  const salonLongitude = toNumber(salon?.longitude);
  const hasSalonCoordinates = isValidLatitude(salonLatitude) && isValidLongitude(salonLongitude);

  const latitude = hasCoordinates
    ? latitudeCandidate
    : hasSalonCoordinates
      ? salonLatitude
      : DEFAULT_SALON_LATITUDE;
  const longitude = hasCoordinates
    ? longitudeCandidate
    : hasSalonCoordinates
      ? salonLongitude
      : DEFAULT_SALON_LONGITUDE;

  useEffect(() => {
    setGeneralInfo({
      salon_name: salon?.salon_name || '',
      city: salon?.city || '',
      address: salon?.address || '',
      description: salon?.description || '',
      latitude: salon?.latitude !== undefined && salon?.latitude !== null ? String(salon.latitude) : '',
      longitude: salon?.longitude !== undefined && salon?.longitude !== null ? String(salon.longitude) : '',
    });
    setGeneralInfoValidationError('');
    dispatch(clearSalonFeedback());
  }, [dispatch, salon?.id]);

  const handleGeneralInfoChange = (field) => (event) => {
    const value = event.target.value;
    setGeneralInfo((prev) => ({ ...prev, [field]: value }));
  };

  const updateSalonLocation = (nextLatitude, nextLongitude) => {
    const parsedLatitude = Number(nextLatitude);
    const parsedLongitude = Number(nextLongitude);

    if (!Number.isFinite(parsedLatitude) || !Number.isFinite(parsedLongitude)) {
      return;
    }

    setGeneralInfo((prev) => ({
      ...prev,
      latitude: String(Number(parsedLatitude.toFixed(7))),
      longitude: String(Number(parsedLongitude.toFixed(7))),
    }));
    setGeneralInfoValidationError('');
  };

  const handleGeneralInfoSubmit = async (event) => {
    event.preventDefault();

    if (!salon?.id) return;

    const latitudeValue = String(generalInfo.latitude ?? '').trim();
    const longitudeValue = String(generalInfo.longitude ?? '').trim();

    const parsedLatitude = latitudeValue === '' ? null : Number(latitudeValue);
    const parsedLongitude = longitudeValue === '' ? null : Number(longitudeValue);

    const payload = {
      salon_name: generalInfo.salon_name.trim(),
      city: generalInfo.city.trim(),
      address: generalInfo.address.trim(),
      description: generalInfo.description.trim(),
    };

    if (!payload.salon_name || !payload.city || !payload.address) {
      setGeneralInfoValidationError('Name, city, and address are required.');
      return;
    }

    if (parsedLatitude !== null && !isValidLatitude(parsedLatitude)) {
      setGeneralInfoValidationError('Latitude must be a number between -90 and 90.');
      return;
    }

    if (parsedLongitude !== null && !isValidLongitude(parsedLongitude)) {
      setGeneralInfoValidationError('Longitude must be a number between -180 and 180.');
      return;
    }

    const currentLatitude = toNumber(salon?.latitude);
    const currentLongitude = toNumber(salon?.longitude);

    const latitudeChanged = (currentLatitude ?? null) !== (parsedLatitude ?? null);
    const longitudeChanged = (currentLongitude ?? null) !== (parsedLongitude ?? null);

    if (latitudeChanged || longitudeChanged) {
      payload.latitude = parsedLatitude;
      payload.longitude = parsedLongitude;
    }

    setGeneralInfoValidationError('');
    dispatch(clearSalonFeedback());
    await dispatch(updateSalonGeneralInfo({ salonId: salon.id, payload }));
  };

  const handleDeleteSalon = async () => {
    if (!salon?.id || deleting) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${salonName}"? This will remove its services, packs, and gallery.`
    );

    if (!confirmed) return;

    const resultAction = await dispatch(deleteSalon({ salonId: salon.id }));

    if (deleteSalon.fulfilled.match(resultAction)) {
      navigate('/my-profile/salons');
    }
  };

  const handleServiceAdd = async (serviceDraft) => {
    if (!salon?.id || creatingService || updatingService) return false;

    const payload = {
      name: String(serviceDraft?.name ?? '').trim(),
      price: Number(serviceDraft?.price),
      duration: Number(serviceDraft?.duration),
      description: String(serviceDraft?.description ?? '').trim(),
    };

    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      createSalonService({
        salonId: salon.id,
        payload,
      })
    );

    return createSalonService.fulfilled.match(resultAction);
  };

  const handleServiceUpdate = async (serviceDraft) => {
    if (!salon?.id || !editingService?.id || creatingService || updatingService) return false;

    const payload = {
      name: String(serviceDraft?.name ?? '').trim(),
      price: Number(serviceDraft?.price),
      duration: Number(serviceDraft?.duration),
      description: String(serviceDraft?.description ?? '').trim(),
    };

    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      updateSalonService({
        salonId: salon.id,
        serviceId: editingService.id,
        payload,
      })
    );

    const ok = updateSalonService.fulfilled.match(resultAction);
    if (ok) {
      setEditingService(null);
    }

    return ok;
  };

  const handleServiceSubmit = async (serviceDraft) => {
    if (editingService?.id) {
      return handleServiceUpdate(serviceDraft);
    }

    return handleServiceAdd(serviceDraft);
  };

  const handleServiceDelete = async (serviceDraft) => {
    if (!salon?.id || !serviceDraft?.id || creatingService || updatingService || deletingService) {
      return false;
    }

    const serviceName = String(serviceDraft?.name ?? 'this service').trim() || 'this service';
    const confirmed = window.confirm(`Delete "${serviceName}" from this salon?`);
    if (!confirmed) return false;

    setDeletingServiceId(serviceDraft.id);
    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      deleteSalonService({
        salonId: salon.id,
        serviceId: serviceDraft.id,
      })
    );

    setDeletingServiceId(null);

    const ok = deleteSalonService.fulfilled.match(resultAction);
    if (ok && String(editingService?.id ?? '') === String(serviceDraft.id)) {
      closeServiceDialog();
    }

    return ok;
  };

  const closeServiceDialog = () => {
    setIsServiceDialogOpen(false);
    setEditingService(null);
  };

  const buildPackagePayload = (packageDraft) => {
    const packageType = String(
      packageDraft?.type ?? packageDraft?.design_variant ?? packageDraft?.designVariant ?? 'classic'
    ).toLowerCase() === 'premium'
      ? 'premium'
      : 'classic';

    const selectedIdsFromPayload = Array.isArray(packageDraft?.service_ids)
      ? packageDraft.service_ids
          .map((item) => Number(item))
          .filter((value) => Number.isFinite(value))
      : [];

    const selectedIdsFromNames =
      selectedIdsFromPayload.length === 0 && Array.isArray(packageDraft?.includedServices)
        ? services
            .filter((service) =>
              packageDraft.includedServices.some(
                (name) => String(name).trim().toLowerCase() === String(service?.name ?? '').trim().toLowerCase()
              )
            )
            .map((service) => Number(service?.id))
            .filter((value) => Number.isFinite(value))
        : [];

    const uniqueServiceIds = Array.from(new Set([...selectedIdsFromPayload, ...selectedIdsFromNames]));
    const parsedOldPrice = Number(packageDraft?.old_price ?? packageDraft?.oldPrice);

    return {
      name: String(packageDraft?.name ?? '').trim(),
      price: Number(packageDraft?.price),
      old_price: Number.isFinite(parsedOldPrice) && parsedOldPrice > 0 ? parsedOldPrice : null,
      description: String(packageDraft?.description ?? '').trim(),
      type: packageType,
      service_ids: uniqueServiceIds,
    };
  };

  const handlePackageAdd = async (packageDraft) => {
    if (!salon?.id || creatingPack || updatingPack || deletingPack) return false;
    const payload = buildPackagePayload(packageDraft);

    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      createSalonPack({
        salonId: salon.id,
        payload,
      })
    );

    return createSalonPack.fulfilled.match(resultAction);
  };

  const handlePackageUpdate = async (packageDraft) => {
    if (!salon?.id || !editingPack?.id || creatingPack || updatingPack || deletingPack) return false;
    const payload = buildPackagePayload(packageDraft);

    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      updateSalonPack({
        salonId: salon.id,
        packId: editingPack.id,
        payload,
      })
    );

    const ok = updateSalonPack.fulfilled.match(resultAction);
    if (ok) {
      setEditingPack(null);
    }

    return ok;
  };

  const handlePackageSubmit = async (packageDraft) => {
    if (editingPack?.id) {
      return handlePackageUpdate(packageDraft);
    }

    return handlePackageAdd(packageDraft);
  };

  const closePackageDialog = () => {
    setIsPackageDialogOpen(false);
    setEditingPack(null);
  };

  const handlePackageDelete = async (packDraft) => {
    if (!salon?.id || !packDraft?.id || creatingPack || updatingPack || deletingPack) return false;

    const packName = String(packDraft?.name ?? 'this package').trim() || 'this package';
    const confirmed = window.confirm(`Delete "${packName}" from this salon?`);
    if (!confirmed) return false;

    setDeletingPackId(packDraft.id);
    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      deleteSalonPack({
        salonId: salon.id,
        packId: packDraft.id,
      })
    );

    setDeletingPackId(null);

    const ok = deleteSalonPack.fulfilled.match(resultAction);
    if (ok && String(editingPack?.id ?? '') === String(packDraft.id)) {
      closePackageDialog();
    }

    return ok;
  };

  const openGalleryPicker = () => {
    if (!salon?.id || uploadingGallery || deletingGallery) return;
    galleryFileInputRef.current?.click?.();
  };

  const handleGalleryFileChange = async (event) => {
    const selectedFile = event?.target?.files?.[0];
    event.target.value = '';

    if (!salon?.id || !selectedFile) return;

    dispatch(clearSalonFeedback());
    await dispatch(
      addSalonGalleryImage({
        salonId: salon.id,
        file: selectedFile,
      })
    );
  };

  const handleGalleryDelete = async (galleryItem) => {
    if (!salon?.id || !galleryItem?.id || uploadingGallery || deletingGallery) return false;

    const confirmed = window.confirm('Delete this photo from your gallery?');
    if (!confirmed) return false;

    setDeletingGalleryId(galleryItem.id);
    dispatch(clearSalonFeedback());

    const resultAction = await dispatch(
      deleteSalonGalleryImage({
        salonId: salon.id,
        galleryId: galleryItem.id,
      })
    );

    setDeletingGalleryId(null);
    return deleteSalonGalleryImage.fulfilled.match(resultAction);
  };

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Manage Salon</h2>
          <p className="text-slate-500">This section is only available for owner accounts.</p>
        </div>
      </motion.div>
    );
  }

  if (loading && !salon) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <p className="text-slate-500">Loading your salon info...</p>
        </div>
      </motion.div>
    );
  }

  if (!owner && !loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Manage Salon</h2>
          <p className="text-slate-500">{error || 'Owner profile not found for this account yet.'}</p>
        </div>
      </motion.div>
    );
  }

  if (!salon && !loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Manage Salon</h2>
          <p className="text-slate-500">This salon does not belong to your account or no longer exists.</p>
          <Link to="/my-profile/salons" className="inline-block mt-4 text-primary font-semibold hover:underline">
            Back to My Salons
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <main className="flex-1">
        <div className="p-4 sm:p-6 lg:p-8 space-y-8 pb-24">
          <section className="bg-white rounded-xl overflow-hidden shadow-level-1 border border-slate-50">
            <div className="h-48 w-full relative">
              <img src={coverImage} alt={salonName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-black/30" />
            </div>

            <div className="px-4 sm:px-8 pb-8 -mt-12 relative flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
              <div className="flex w-full items-end gap-4 sm:gap-6">
                <div className="mb-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface break-words">{salonName}</h1>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {isOpen ? 'Active' : 'Closed'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 mt-2 text-slate-400">
                    <p className="flex items-center gap-1 text-xs font-medium">
                      <MapPin size={14} />
                      {city} - {address}
                    </p>

                    <p className="flex items-center gap-1 text-xs font-medium">
                      <Star size={14} fill="currentColor" className="text-yellow-400 border-none" />
                      {rating} ({reviewCount} reviews)
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex w-full md:w-auto flex-col sm:flex-row gap-3 mb-2">
                <Link
                  to={ownerId && salon?.id ? `/salon/${ownerId}/${salon.id}` : '/my-profile/salons'}
                  className="px-6 py-2.5 border border-slate-200 rounded-lg text-on-surface text-sm font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Eye size={18} />
                  Preview Profile
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('General Info');
                    document.getElementById('general-info')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-6 py-2.5 bg-primary-container text-white rounded-lg text-sm font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                >
                  <Edit3 size={18} />
                  Edit Salon
                </button>

                <button
                  type="button"
                  onClick={handleDeleteSalon}
                  disabled={deleting}
                  className="px-6 py-2.5 border border-red-200 text-red-600 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {deleting ? 'Deleting...' : 'Delete Salon'}
                </button>
              </div>
            </div>
            {deleteError && (
              <p className="px-4 sm:px-8 pb-4 text-sm text-red-600">{deleteError}</p>
            )}
          </section>

          <nav className="flex border-b border-slate-200 gap-4 sm:gap-8 overflow-x-auto whitespace-nowrap">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-4 text-sm font-bold transition-all relative ${
                  activeTab === tab ? 'text-primary' : 'text-slate-400 hover:text-on-surface'
                }`}
              >
                {tab}
                {activeTab === tab && <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
              </button>
            ))}
          </nav>

          <section id="general-info" className="bg-white rounded-xl border border-slate-100 shadow-level-1 p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-on-surface">General Info</h2>
              <p className="text-slate-500 text-sm mt-1">
                Update salon name, city, address, and description.
              </p>
            </div>

            <form onSubmit={handleGeneralInfoSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                  Salon Name
                  <input
                    type="text"
                    value={generalInfo.salon_name}
                    onChange={handleGeneralInfoChange('salon_name')}
                    placeholder="Enter salon name"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                  City
                  <select
                    value={generalInfo.city}
                    onChange={handleGeneralInfoChange('city')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                  >
                    <option value="">Select city</option>
                    {generalInfoCityOptions.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                Address
                <input
                  type="text"
                  value={generalInfo.address}
                  onChange={handleGeneralInfoChange('address')}
                  placeholder="Enter address"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                Description
                <textarea
                  rows={4}
                  value={generalInfo.description}
                  onChange={handleGeneralInfoChange('description')}
                  placeholder="Enter description"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 resize-y"
                />
              </label>

              <div className="space-y-3">
                <label className="block text-sm font-semibold text-on-surface">Salon Location</label>
                <p className="text-xs text-slate-500">
                  Click on the map or drag the pin to choose the exact salon location.
                </p>
                <SalonLocationMap
                  key={`salon-map-${salon?.id || 'new'}-${latitude}-${longitude}`}
                  latitude={latitude}
                  longitude={longitude}
                  salonName={generalInfo.salon_name || salonName}
                  onChange={updateSalonLocation}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                  Latitude
                  <input
                    type="number"
                   
                    value={generalInfo.latitude}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setGeneralInfo((prev) => ({ ...prev, latitude: nextValue }));
                      setGeneralInfoValidationError('');
                    }}
                    placeholder="Ex: 34.052235"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-semibold text-on-surface">
                  Longitude
                  <input
                    type="number"
                
                    value={generalInfo.longitude}x
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setGeneralInfo((prev) => ({ ...prev, longitude: nextValue }));
                      setGeneralInfoValidationError('');
                    }}
                    placeholder="Ex: -118.243683"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40"
                  />
                </label>
              </div>

              {generalInfoValidationError && (
                <p className="text-sm text-red-600">{generalInfoValidationError}</p>
              )}

              {saveError && (
                <p className="text-sm text-red-600">{saveError}</p>
              )}

              {saveMessage && (
                <p className="text-sm text-green-600">{saveMessage}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save General Info'}
              </button>
            </form>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            <StatsCard
              title="Total Reservations"
              value={String(reservationsCount)}
              icon={CalendarCheck}
              colorClass="bg-blue-50 text-primary"
            />
            <StatsCard
              title="Active Services"
              value={String(servicesCount)}
              icon={Scissors}
              colorClass="bg-slate-50 text-slate-500"
            />
            <StatsCard
              title="Average Rating"
              value={rating}
              icon={Star}
              colorClass="bg-yellow-50 text-yellow-600"
            />
            <StatsCard
              title="Active Packages"
              value={String(packsCount)}
              icon={CreditCard}
              colorClass="bg-green-50 text-green-600"
            />
          </div>

          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <h2 className="font-display text-2xl font-bold text-on-surface">Service Management</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingService(null);
                  setIsServiceDialogOpen(true);
                }}
                disabled={creatingService || updatingService || deletingService}
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors group disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <PlusCircle className="text-primary transition-transform group-hover:scale-110" size={18} />
                Add New Service
              </button>
            </div>

            {serviceError && (
              <p className="text-sm text-red-600">{serviceError}</p>
            )}

            {serviceMessage && (
              <p className="text-sm text-green-600">{serviceMessage}</p>
            )}

            {mappedServices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {mappedServices.map((service) => (
                  <ServiceCard
                    key={service.key}
                    name={service.name}
                    time={service.time}
                    type={service.type}
                    price={service.price}
                    isDeleting={
                      deletingService &&
                      String(deletingServiceId ?? '') === String(service.id ?? '')
                    }
                    onEdit={() => {
                      setEditingService(service.raw);
                      setIsServiceDialogOpen(true);
                    }}
                    onDelete={() => handleServiceDelete(service.raw)}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-2xl p-6 text-sm text-slate-500">
                No services added yet for this salon.
              </div>
            )}
          </section>

          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <h2 className="font-display text-2xl font-bold text-on-surface">Exclusive Packages</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingPack(null);
                  setIsPackageDialogOpen(true);
                }}
                disabled={creatingPack || updatingPack || deletingPack}
                className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors group"
              >
                <PlusCircle className="text-primary transition-transform group-hover:scale-110" size={18} />
                Add Package
              </button>
            </div>

            {packError && (
              <p className="text-sm text-red-600">{packError}</p>
            )}

            {packMessage && (
              <p className="text-sm text-green-600">{packMessage}</p>
            )}

            {packs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {packs.map((pack, index) => (
                  (() => {
                    const oldPriceValue = Number(pack?.old_price ?? pack?.oldPrice);
                    const hasOldPrice = Number.isFinite(oldPriceValue) && oldPriceValue > 0;
                    const designVariant = String(pack?.design_variant ?? pack?.designVariant ?? pack?.type ?? 'classic').toLowerCase();
                    const isPremium = designVariant === 'premium';
                    const serviceNamesFromRelation = (Array.isArray(pack?.services) ? pack.services : [])
                      .map((service) => String(service?.name ?? '').trim())
                      .filter(Boolean);
                    const serviceNamesFallback = Array.isArray(pack?.includedServices)
                      ? pack.includedServices.map((name) => String(name ?? '').trim()).filter(Boolean)
                      : [];
                    const packServiceNames = Array.from(new Set([...serviceNamesFromRelation, ...serviceNamesFallback]));
                    const isDeletingThisPack =
                      deletingPack && String(deletingPackId ?? '') === String(pack?.id ?? '');

                    return (
                      <div
                        key={pack?.id ?? `${pack?.name || 'pack'}-${index}`}
                        className={`p-8 rounded-xl border shadow-level-1 flex flex-col justify-between gap-6 relative overflow-hidden transition-all duration-300 cursor-pointer hover:-translate-y-0.5 ${
                          isPremium
                            ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/90 border-amber-300/30 text-white shadow-xl group hover:shadow-amber-900/40'
                            : 'bg-white border-slate-100 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/70'
                        }`}
                      >
                        {isPremium && (
                          <>
                            <div className="absolute -top-16 -right-10 w-40 h-40 rounded-full bg-amber-300/20 blur-2xl pointer-events-none" />
                            <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-yellow-200/10 blur-2xl pointer-events-none" />
                          </>
                        )}
                        <div className={isPremium ? 'relative z-10 flex h-full flex-col justify-between gap-6' : 'flex h-full flex-col justify-between gap-6'}>
                          <div>
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isPremium
                                  ? 'bg-gradient-to-r from-amber-300 to-yellow-200 text-slate-900'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {isPremium && <Sparkles size={12} />}
                              {isPremium ? 'Premium Choice' : 'Classic'}
                            </span>
                            <h3 className={`font-display text-2xl font-bold mt-4 ${isPremium ? 'text-white' : 'text-on-surface'}`}>
                              {pack?.name || 'Package'}
                            </h3>
                            <p className={`mt-2 text-sm ${isPremium ? 'text-amber-100/80' : 'text-slate-400'}`}>
                              {pack?.description || 'No package description available.'}
                            </p>

                            {packServiceNames.length > 0 && (
                              isPremium ? (
                                <div className="mt-4 flex flex-wrap gap-2">
                                  {packServiceNames.map((serviceName) => (
                                    <span
                                      key={`${pack?.id ?? index}-${serviceName}`}
                                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/20 text-amber-50"
                                    >
                                      {serviceName}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <ul className="mt-4 space-y-2">
                                  {packServiceNames.map((serviceName) => (
                                    <li
                                      key={`${pack?.id ?? index}-${serviceName}`}
                                      className="flex items-center gap-2 text-sm text-slate-600"
                                    >
                                      <Check size={14} className="text-green-500 shrink-0" />
                                      {serviceName}
                                    </li>
                                  ))}
                                </ul>
                              )
                            )}
                          </div>

                          <div className="flex justify-between items-center gap-4">
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${isPremium ? 'text-amber-200' : 'text-on-surface'}`}>
                                {formatPrice(pack?.price)}
                              </span>
                              {hasOldPrice && (
                                <span className={`text-sm line-through ${isPremium ? 'text-amber-100/60' : 'text-slate-400'}`}>
                                  {formatPrice(oldPriceValue)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPack(pack);
                                  setIsPackageDialogOpen(true);
                                }}
                                disabled={creatingPack || updatingPack || deletingPack}
                                className={`px-5 py-2 font-bold text-xs rounded-lg transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                                  isPremium
                                    ? 'bg-white text-primary hover:bg-blue-50'
                                    : 'border border-slate-100 text-on-surface hover:bg-slate-50'
                                }`}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePackageDelete(pack)}
                                disabled={creatingPack || updatingPack || deletingPack}
                                className={`px-4 py-2 font-bold text-xs rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                  isPremium
                                    ? 'bg-red-500/15 text-red-200 border border-red-300/40 hover:bg-red-500/25'
                                    : 'bg-red-50 text-red-600 border border-red-100 hover:bg-red-100'
                                }`}
                              >
                                {isDeletingThisPack ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          </div>
                        </div>

                        {isPremium && (
                          <CircleCheck
                            size={120}
                            className="absolute -right-8 -bottom-8 opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-700"
                          />
                        )}
                      </div>
                    );
                  })()
                ))}
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-2xl p-6 text-sm text-slate-500">
                No packages added yet for this salon.
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl border border-slate-100 shadow-level-1 overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <h2 className="font-display text-xl font-bold text-on-surface">Recent Reservations</h2>
              <span className="text-slate-400 text-xs font-semibold">{reservationsCount} reservation(s)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Client</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date & Time</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-50">
                  {reservations.length > 0 ? (
                    reservations.map((reservation, index) => {
                      const clientName = reservation?.client?.name || reservation?.client_name || 'Client';
                      const targetName = reservation?.service?.name || reservation?.pack?.name || reservation?.target_name || 'Service';
                      const { dayLabel, timeLabel } = formatReservationDate(reservation?.date, reservation?.time);
                      const status = reservation?.status || 'pending';
                      const initials = clientName
                        .split(' ')
                        .map((part) => part[0])
                        .filter(Boolean)
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <tr key={reservation?.id ?? `reservation-${index}`} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                                {initials || 'CL'}
                              </div>
                              <div>
                                <p className="font-bold text-sm text-on-surface">{clientName}</p>
                                <p className="text-xs text-slate-400">{reservation?.client?.email || reservation?.client_email || 'No email'}</p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-600 font-medium">{targetName}</td>

                          <td className="px-6 py-4 font-semibold text-sm">
                            <p className="text-on-surface font-bold">{dayLabel}</p>
                            <p className="text-xs text-slate-400 font-normal">{timeLabel}</p>
                          </td>

                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${getReservationStatusClasses(status)}`}>
                              {String(status)}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-right">
                            <button className="p-2 text-slate-400 hover:text-on-surface transition-colors cursor-pointer">
                              <MoreVertical size={18} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-sm text-slate-500 text-center">
                        No reservations found for this salon yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <h2 className="font-display text-2xl font-bold text-on-surface">Portfolio & Gallery</h2>
              <button
                type="button"
                onClick={openGalleryPicker}
                disabled={uploadingGallery || deletingGallery}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors group disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Upload className="text-slate-400 group-hover:text-primary transition-colors" size={18} />
                {uploadingGallery ? 'Uploading...' : 'Upload Media'}
              </button>
            </div>

            {galleryError && (
              <p className="text-sm text-red-600">{galleryError}</p>
            )}

            {galleryMessage && (
              <p className="text-sm text-green-600">{galleryMessage}</p>
            )}

            {galleryImages.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {galleryImages.map((item, idx) => (
                  <motion.div
                    key={`${item.id}-${idx}`}
                    whileHover={{ scale: 1.02 }}
                    className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer shadow-level-1"
                  >
                    <img src={item.image} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleGalleryDelete(item)}
                        disabled={uploadingGallery || deletingGallery}
                        className="px-3 py-1.5 bg-white rounded-full text-red-600 text-xs font-bold shadow-xl hover:scale-105 transition-transform disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {deletingGallery && String(deletingGalleryId ?? '') === String(item.id) ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </motion.div>
                ))}

                <button
                  type="button"
                  onClick={openGalleryPicker}
                  disabled={uploadingGallery || deletingGallery}
                  className="relative aspect-square rounded-xl border-2 border-dashed border-slate-200 bg-surface flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50 hover:border-primary transition-all cursor-pointer group disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Plus className="group-hover:scale-110 transition-transform" size={32} />
                  <span className="text-[10px] uppercase font-bold mt-2 tracking-widest group-hover:text-primary transition-colors">Add Photo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openGalleryPicker}
                disabled={uploadingGallery || deletingGallery}
                className="w-full bg-white border-2 border-dashed border-slate-200 rounded-2xl p-10 text-sm text-slate-500 hover:border-primary hover:bg-slate-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {uploadingGallery ? 'Uploading photo...' : 'No gallery images yet. Click to add photo.'}
              </button>
            )}
          </section>

          <section className="bg-white rounded-xl border border-slate-100 p-6 shadow-level-1">
            <h2 className="font-display text-xl font-bold text-on-surface mb-2">About this salon</h2>
            <p className="text-slate-600 leading-relaxed">{description}</p>
          </section>
        </div>
      </main>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-white rounded-full flex items-center justify-center shadow-2xl z-50 hover:bg-primary-container transition-colors"
      >
        <Plus size={32} />
      </motion.button>

      <input
        ref={galleryFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleGalleryFileChange}
        className="hidden"
      />

      <ServiceModal
        isOpen={isServiceDialogOpen}
        onClose={closeServiceDialog}
        onSubmit={handleServiceSubmit}
        initialService={editingService}
      />

      <PackageModal
        isOpen={isPackageDialogOpen}
        onClose={closePackageDialog}
        onSubmit={handlePackageSubmit}
        initialPackage={editingPack}
        services={services}
      />
    </div>
  );
}
