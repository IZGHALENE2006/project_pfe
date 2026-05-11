import { useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Map as MapIcon,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { AllOwnerProfiles } from "../../slices/ownereSlice";
import { clearReservationFeedback, createReservation } from "../../slices/resirvationslice";
import {
  clearReviewFeedback,
  createSalonReview,
  fetchSalonReviews,
} from "../../slices/reviewSlice";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../utils/mediaUrl";
import AddReviewModal from "../AddReviewmodel";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DEFAULT_SALON_LATITUDE = 33.5731;
const DEFAULT_SALON_LONGITUDE = -7.5898;

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const FALLBACK_HOURS = {
  Monday: { label: "9:00 AM - 8:00 PM", closed: false },
  Tuesday: { label: "9:00 AM - 8:00 PM", closed: false },
  Wednesday: { label: "9:00 AM - 8:00 PM", closed: false },
  Thursday: { label: "9:00 AM - 8:00 PM", closed: false },
  Friday: { label: "9:00 AM - 9:00 PM", closed: false },
  Saturday: { label: "10:00 AM - 6:00 PM", closed: false },
  Sunday: { label: "Closed", closed: true },
};

const normalizeDayKey = (value) => String(value ?? "").trim().toLowerCase();

const normalizeTimeLabel = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const timeMatch = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!timeMatch) return raw;

  const hours = String(timeMatch[1]).padStart(2, "0");
  const minutes = timeMatch[2];
  return `${hours}:${minutes}`;
};

const normalizeDateValue = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const dateMatch = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) {
    return dateMatch[1];
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
};

const to24HourTime = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const normalized = normalizeTimeLabel(raw);
  if (/^\d{2}:\d{2}$/.test(normalized)) {
    return normalized;
  }

  const match = raw.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
  if (!match) return "";

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = String(match[3]).toLowerCase();

  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return "";
  }

  const normalizedHours = period === "pm" ? (hours % 12) + 12 : hours % 12;
  return `${String(normalizedHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const parseTimeToMinutes = (value) => {
  const formatted = to24HourTime(value);
  if (!formatted) return null;

  const [hours, minutes] = formatted.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;

  return (hours * 60) + minutes;
};

const formatMinutesToTime = (minutes) => {
  const normalized = ((minutes % (24 * 60)) + (24 * 60)) % (24 * 60);
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

const formatPrice = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "Price N/A";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(numeric);
};

const formatDuration = (value) => {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return `${numeric} min`;

  const raw = String(value ?? "").trim();
  return raw ? raw : "Duration N/A";
};

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const Badge = ({ children, className = "" }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${className}`}>
    {children}
  </span>
);

const SectionHeading = ({ children, id }) => (
  <h2 id={id} className="text-2xl text-on-surface mb-4 scroll-mt-32">
    {children}
  </h2>
);

const PlaceholderCard = ({ title, text }) => (
  <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm">
    <div className="flex items-center gap-3 mb-3">
      <ShieldCheck className="w-5 h-5 text-primary" />
      <h3 className="text-lg font-bold text-on-surface">{title}</h3>
    </div>
    <p className="text-sm text-on-surface-variant leading-relaxed">{text}</p>
  </div>
);

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const isValidLatitude = (value) => Number.isFinite(value) && value >= -90 && value <= 90;
const isValidLongitude = (value) => Number.isFinite(value) && value >= -180 && value <= 180;

const extractSalonCoordinates = (salon) => {
  const rawLatitude =
    salon?.latitude ??
    salon?.lat ??
    salon?.location_latitude ??
    salon?.location?.latitude ??
    salon?.location?.lat;

  const rawLongitude =
    salon?.longitude ??
    salon?.lng ??
    salon?.location_longitude ??
    salon?.location?.longitude ??
    salon?.location?.lng;

  const latitude = toNumber(rawLatitude);
  const longitude = toNumber(rawLongitude);

  if (isValidLatitude(latitude) && isValidLongitude(longitude)) {
    return { latitude, longitude, hasCoordinates: true };
  }

  return {
    latitude: DEFAULT_SALON_LATITUDE,
    longitude: DEFAULT_SALON_LONGITUDE,
    hasCoordinates: false,
  };
};

const SalonLocationMap = ({ latitude, longitude, salonName, address }) => (
  <div className="relative z-0 h-[320px] rounded-2xl overflow-hidden border border-slate-100">
    <MapContainer className="z-0" center={[latitude, longitude]} zoom={15} style={{ height: "100%", width: "100%" }}>
      <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[latitude, longitude]}>
        <Popup>
          <div className="text-sm">
            <p className="font-semibold">{salonName}</p>
            <p>{address}</p>
          </div>
        </Popup>
      </Marker>
    </MapContainer>
  </div>
);

const buildOpeningHours = (rawHours) => {
  const recordsByDay = {};

  if (Array.isArray(rawHours)) {
    rawHours.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const key = normalizeDayKey(entry.day);
      if (!key) return;
      recordsByDay[key] = entry;
    });
  } else if (rawHours && typeof rawHours === "object") {
    Object.entries(rawHours).forEach(([key, value]) => {
      if (!value || typeof value !== "object") return;

      const dayKey = normalizeDayKey(value.day || key);
      if (!dayKey) return;

      recordsByDay[dayKey] = {
        ...(recordsByDay[dayKey] || {}),
        ...value,
        day: value.day || key,
      };
    });
  }

  return DAYS.map((day) => {
    const fallback = FALLBACK_HOURS[day];
    const record = recordsByDay[normalizeDayKey(day)];

    if (!record || typeof record !== "object") {
      return { day, ...fallback };
    }

    const isClosed = Boolean(record.isClosed ?? record.is_closed ?? record.closed);
    if (isClosed) {
      return { day, label: "Closed", closed: true };
    }

    const open = normalizeTimeLabel(record.open ?? record.open_time);
    const close = normalizeTimeLabel(record.close ?? record.close_time);
    const label = open && close ? `${open} - ${close}` : fallback.label;

    return { day, label, closed: false };
  });
};

const buildBookingSchedule = (rawHours) => {
  const schedule = DAYS.reduce((accumulator, day) => {
    accumulator[day] = { closed: true, open: "", close: "" };
    return accumulator;
  }, {});

  const entries = Array.isArray(rawHours)
    ? rawHours
    : rawHours && typeof rawHours === "object"
      ? Object.entries(rawHours).map(([day, value]) => ({
          day,
          ...(value && typeof value === "object" ? value : {}),
        }))
      : [];

  if (entries.length === 0) {
    DAYS.forEach((day) => {
      const fallback = FALLBACK_HOURS[day];
      if (!fallback || fallback.closed) {
        schedule[day] = { closed: true, open: "", close: "" };
        return;
      }

      const [fallbackOpen = "", fallbackClose = ""] = String(fallback.label).split("-").map((part) => part.trim());
      schedule[day] = {
        closed: false,
        open: to24HourTime(fallbackOpen),
        close: to24HourTime(fallbackClose),
      };
    });

    return schedule;
  }

  entries.forEach((entry) => {
    if (!entry || typeof entry !== "object") return;

    const rawDay = String(entry.day ?? "").trim();
    const matchedDay = DAYS.find((day) => normalizeDayKey(day) === normalizeDayKey(rawDay));
    if (!matchedDay) return;

    const isClosed = Boolean(entry.isClosed ?? entry.is_closed ?? entry.closed);
    const open = to24HourTime(entry.open ?? entry.open_time);
    const close = to24HourTime(entry.close ?? entry.close_time);

    if (isClosed || !open || !close) {
      schedule[matchedDay] = { closed: true, open: "", close: "" };
      return;
    }

    schedule[matchedDay] = { closed: false, open, close };
  });

  return schedule;
};

const buildDateOptions = (schedule, count = 7) => {
  const start = new Date();
  const items = [];

  for (let offset = 0; offset < count; offset += 1) {
    const dateValue = new Date(start);
    dateValue.setDate(start.getDate() + offset);

    const isoDate = `${dateValue.getFullYear()}-${String(dateValue.getMonth() + 1).padStart(2, "0")}-${String(
      dateValue.getDate()
    ).padStart(2, "0")}`;
    const dayName = dateValue.toLocaleDateString("en-US", { weekday: "long" });
    const monthLabel = dateValue.toLocaleDateString("en-US", { month: "short" });
    const dayNumber = dateValue.getDate();
    const slot = schedule[dayName];
    const disabled = !slot || slot.closed || !slot.open || !slot.close;

    items.push({
      key: isoDate,
      value: isoDate,
      dayName,
      monthLabel,
      dayNumber,
      disabled,
    });
  }

  return items;
};

const buildTimeOptions = (scheduleSlot, durationMinutes = 30) => {
  if (!scheduleSlot || scheduleSlot.closed || !scheduleSlot.open || !scheduleSlot.close) {
    return [];
  }

  const openMinutes = parseTimeToMinutes(scheduleSlot.open);
  const closeMinutes = parseTimeToMinutes(scheduleSlot.close);
  if (!Number.isFinite(openMinutes) || !Number.isFinite(closeMinutes) || openMinutes === closeMinutes) {
    return [];
  }

  const normalizedDuration = Number.isFinite(Number(durationMinutes)) && Number(durationMinutes) > 0
    ? Math.round(Number(durationMinutes))
    : 30;

  const stepMinutes = 30;
  let effectiveClose = closeMinutes;
  if (closeMinutes <= openMinutes) {
    effectiveClose += 24 * 60;
  }

  const latestStart = Math.max(openMinutes, effectiveClose - normalizedDuration);
  const options = [];

  for (let cursor = openMinutes; cursor <= latestStart; cursor += stepMinutes) {
    options.push(formatMinutesToTime(cursor));
  }

  return options;
};

export default function SaloneOwnerePublic() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { ownerId, salonId } = useParams();
  const [activeTab, setActiveTab] = useState("about");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedPack, setSelectedPack] = useState(null);
  const [bookingLocalError, setBookingLocalError] = useState("");
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const { AllOwners, loading, error } = useSelector((state) => state.owners);
  const {
    creating: isSubmittingReservation,
    error: bookingError,
    successMessage: bookingSuccess,
    reservation: latestCreatedReservation,
  } = useSelector((state) => state.reservation);
  const {
    reviews: reviewItems,
    loading: reviewsLoading,
    creating: isSubmittingReview,
    error: reviewError,
    targetType: reviewTargetType,
    targetId: reviewTargetId,
  } = useSelector((state) => state.review);
  const { isAuthenticated, token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (Array.isArray(AllOwners) && AllOwners.length === 0) {
      dispatch(AllOwnerProfiles());
    }
  }, [AllOwners, dispatch]);

  useEffect(() => {
    setBookingLocalError("");
    dispatch(clearReservationFeedback());
    dispatch(clearReviewFeedback());
    setIsReviewModalOpen(false);
  }, [dispatch, salonId]);

  const { owner, salon } = useMemo(() => {
    if (!Array.isArray(AllOwners) || AllOwners.length === 0) {
      return { owner: null, salon: null };
    }

    const ownerIdAsNumber = toNumber(ownerId);
    const salonIdAsNumber = toNumber(salonId);

    let ownerMatch =
      AllOwners.find((item) => item?.id === ownerIdAsNumber) ||
      AllOwners.find((item) => String(item?.id) === String(ownerId));

    let salonMatch = null;

    if (ownerMatch && Array.isArray(ownerMatch.salons)) {
      salonMatch =
        ownerMatch.salons.find((item) => item?.id === salonIdAsNumber) ||
        ownerMatch.salons.find((item) => String(item?.id) === String(salonId)) ||
        null;
    }

    if (!salonMatch) {
      for (const possibleOwner of AllOwners) {
        const salons = Array.isArray(possibleOwner?.salons) ? possibleOwner.salons : [];
        const foundSalon =
          salons.find((item) => item?.id === salonIdAsNumber) ||
          salons.find((item) => String(item?.id) === String(salonId));

        if (foundSalon) {
          ownerMatch = possibleOwner;
          salonMatch = foundSalon;
          break;
        }
      }
    }

    return { owner: ownerMatch || null, salon: salonMatch || null };
  }, [AllOwners, ownerId, salonId]);

  const salonIdAsNumber = useMemo(() => {
    const source = salon?.id ?? salonId;
    const parsed = Number(source);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [salon?.id, salonId]);

  useEffect(() => {
    if (!salonIdAsNumber) {
      return;
    }

    dispatch(fetchSalonReviews({ salonId: salonIdAsNumber }));
  }, [dispatch, salonIdAsNumber]);

  const reviews = useMemo(() => {
    if (reviewTargetType !== "salon") return [];
    if (Number(reviewTargetId) !== Number(salonIdAsNumber)) return [];
    return Array.isArray(reviewItems) ? reviewItems : [];
  }, [reviewItems, reviewTargetId, reviewTargetType, salonIdAsNumber]);

  useEffect(() => {
    const sections = ["about", "location", "hours", "services", "packages", "gallery"];
    const handleScroll = () => {
      const current = sections.find((section) => {
        const el = document.getElementById(section);
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.top <= 220;
      });
      if (current) setActiveTab(current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!salon && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-slate-500">Loading salon profile...</p>
      </div>
    );
  }

  if (!salon && !loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 gap-4 text-center">
        <p className="text-slate-500">{error || "Salon profile not found."}</p>
        <Link to={owner ? `/barber/${owner.id}` : "/"} className="text-primary font-semibold hover:underline">
          Go back
        </Link>
      </div>
    );
  }

  const fallbackRawRating = Number(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating ?? 0);
  const fallbackRatingLabel = Number.isFinite(fallbackRawRating) && fallbackRawRating > 0 ? fallbackRawRating.toFixed(1) : "New";
  const fallbackReviewCount = parseCount(salon?.reviews_count ?? salon?.reviewsCount ?? owner?.reviews_count ?? owner?.reviewsCount);
  const reviewStats = useMemo(() => {
    if (!Array.isArray(reviews) || reviews.length === 0) {
      return {
        averageLabel: fallbackRatingLabel,
        count: fallbackReviewCount,
      };
    }

    const ratings = reviews
      .map((review) => Number(review?.rating))
      .filter((value) => Number.isFinite(value) && value > 0);
    const average = ratings.length > 0
      ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
      : 0;

    return {
      averageLabel: average > 0 ? average.toFixed(1) : fallbackRatingLabel,
      count: reviews.length,
    };
  }, [fallbackRatingLabel, fallbackReviewCount, reviews]);
  const rating = reviewStats.averageLabel;
  const reviewCount = reviewStats.count;

  const salonName = salon?.salon_name || "Salon";
  const city = salon?.city || "No city available";
  const address = salon?.address || "Address not available";
  const phone = salon?.phone || owner?.user?.phone || "N/A";
  const description = salon?.description || owner?.about || "No description available yet.";
  const isOpen = Boolean(
    salon?.is_open_for_business ??
      salon?.isOpenForBusiness ??
      salon?.is_open ??
      salon?.isOpen ??
      true
  );

  const ownerName = owner?.user?.name || "Salon Owner";
  const ownerImage = resolveMediaUrl(owner?.image_profile || owner?.user?.avatar || "", DEFAULT_MEDIA_FALLBACK);
  const heroImage = resolveMediaUrl(
    salon?.cover_image || salon?.galleries?.[0]?.image || owner?.user?.cover_image || owner?.image_profile || "",
    DEFAULT_MEDIA_FALLBACK
  );

  const galleryImages = (Array.isArray(salon?.galleries) ? salon.galleries : [])
    .map((item) => resolveMediaUrl(item?.image || "", ""))
    .filter(Boolean);
  const services = Array.isArray(salon?.services) ? salon.services : [];
  const packs = Array.isArray(salon?.packs) ? salon.packs : [];

  const activeServiceId = selectedPack?.id
    ? ""
    : selectedServiceId || (services[0]?.id != null ? String(services[0].id) : "");
  const selectedService =
    services.find((service) => String(service?.id) === String(activeServiceId)) || null;
  const activeTargetType = selectedPack?.id ? "pack" : "service";
  const activeTargetId = selectedPack?.id ? Number(selectedPack.id) : Number(activeServiceId);

  const bookingSchedule = buildBookingSchedule(salon?.opening_hours || salon?.openingHours);
  const dateOptions = buildDateOptions(bookingSchedule, 7);
  const activeDate =
    dateOptions.find((item) => item.value === selectedDate && !item.disabled) ||
    dateOptions.find((item) => !item.disabled) ||
    null;
  const activeDateValue = activeDate?.value || "";
  const activeDateSlot = activeDate ? bookingSchedule[activeDate.dayName] : null;

  const durationForSlots = selectedPack?.id
    ? 60
    : Number.isFinite(Number(selectedService?.duration))
      ? Number(selectedService.duration)
      : 30;
  const timeOptions = buildTimeOptions(activeDateSlot, durationForSlots);
  const reservedTimesSet = useMemo(() => {
    if (!activeDateValue) {
      return new Set();
    }

    const activeReservations = Array.isArray(salon?.reservations) ? salon.reservations : [];
    const temporaryReservation = latestCreatedReservation && typeof latestCreatedReservation === "object"
      ? [latestCreatedReservation]
      : [];
    const reservedTimes = [...activeReservations, ...temporaryReservation]
      .filter((reservation) => {
        const status = String(reservation?.status ?? "").toLowerCase();
        if (!["pending", "accepted"].includes(status)) {
          return false;
        }

        return normalizeDateValue(reservation?.date) === activeDateValue;
      })
      .map((reservation) => normalizeTimeLabel(reservation?.time ?? ""))
      .filter(Boolean);

    return new Set(reservedTimes);
  }, [activeDateValue, latestCreatedReservation, salon?.reservations]);

  const timeOptionItems = timeOptions.map((time) => ({
    value: time,
    isReserved: reservedTimesSet.has(time),
  }));
  const availableTimeOptions = timeOptionItems
    .filter((item) => !item.isReserved)
    .map((item) => item.value);
  const activeTimeValue = availableTimeOptions.includes(selectedTime) ? selectedTime : availableTimeOptions[0] || "";
  const canReserveAsAuthenticatedUser = Boolean(isAuthenticated && token && user?.id);

  const openingHours = buildOpeningHours(salon?.opening_hours || salon?.openingHours);
  const todayDay = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const { latitude, longitude, hasCoordinates } = extractSalonCoordinates(salon);

  const navItems = [
    { id: "about", label: "About" },
    { id: "location", label: "Location" },
    { id: "hours", label: "Opening Hours" },
    { id: "services", label: "Services" },
    { id: "packages", label: "Packages" },
    { id: "gallery", label: "Gallery" },
  ];

  const handleReservePack = (pack) => {
    const normalizedName = String(pack?.name ?? "Package").trim() || "Package";
    setSelectedPack({
      id: pack?.id ?? null,
      name: normalizedName,
    });
    setBookingLocalError("");
    dispatch(clearReservationFeedback());

    if (typeof window === "undefined") return;
    const quickBookingPanel = document.getElementById("quick-booking-panel");
    if (quickBookingPanel) {
      quickBookingPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleServiceChange = (event) => {
    setSelectedServiceId(event.target.value);
    setSelectedPack(null);
    setBookingLocalError("");
    dispatch(clearReservationFeedback());
  };

  const handleReserve = async () => {
    setBookingLocalError("");
    dispatch(clearReservationFeedback());

    if (!canReserveAsAuthenticatedUser) {
      navigate("/login");
      return;
    }

    if (!activeDateValue || !activeTimeValue) {
      setBookingLocalError("Please select a valid date and time.");
      return;
    }

    if (timeOptions.length > 0 && availableTimeOptions.length === 0) {
      setBookingLocalError("All slots for this date are already booked. Please choose another date.");
      return;
    }

    const targetType = activeTargetType;
    const targetId = activeTargetId;

    if (!Number.isFinite(targetId) || targetId <= 0) {
      setBookingLocalError(`Please select a ${targetType === "pack" ? "package" : "service"} first.`);
      return;
    }

    const action = await dispatch(
      createReservation({
        salonId: salon.id,
        payload: {
          target_type: targetType,
          target_id: targetId,
          date: activeDateValue,
          time: activeTimeValue,
        },
      })
    );

    if (createReservation.fulfilled.match(action)) {
      dispatch(AllOwnerProfiles({ skipToast: true }));
    }
  };

  const openReviewModal = () => {
    if (!canReserveAsAuthenticatedUser) {
      navigate("/login");
      return;
    }

    dispatch(clearReviewFeedback());
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (payload) => {
    if (!salonIdAsNumber) {
      return false;
    }

    const action = await dispatch(
      createSalonReview({
        salonId: salonIdAsNumber,
        payload: {
          rating: payload?.rating,
          comment: payload?.comment ?? "",
          photo: payload?.photo ?? null,
        },
      })
    );

    return createSalonReview.fulfilled.match(action);
  };

  return (
    <div className="min-h-screen bg-surface selection:bg-primary/10">
      <main className="max-w-7xl mx-auto px-5 pt-6 pb-24 md:pb-12">
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="relative w-full aspect-[16/9] md:aspect-[21/7] rounded-2xl overflow-hidden shadow-lg group">
            <img alt={salonName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" src={heroImage} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 md:right-8 text-white">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Badge className={isOpen ? "bg-green-500 text-white" : "bg-red-500 text-white"}>{isOpen ? "Open now" : "Closed"}</Badge>
                    <div className="flex items-center gap-1 bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-full">
                      <Star size={10} className="fill-yellow-400 text-yellow-400" />
                      <span className="text-[10px] font-bold">{rating} Studio Rating</span>
                      <span className="text-[10px] font-semibold opacity-90">({reviewCount})</span>
                    </div>
                  </div>
                  <h1 className="text-3xl md:text-5xl mb-3">{salonName}</h1>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm opacity-90">
                    <span className="flex items-center gap-1.5"><MapPin size={14} /> {city}</span>
                    <span className="flex items-center gap-1.5"><MapIcon size={14} /> {address}</span>
                    <span className="flex items-center gap-1.5"><Phone size={14} /> {phone}</span>
                  </div>
                </div>
                <Link to={owner ? `/barber/${owner.id}` : "/"} className="px-6 py-3 bg-white text-primary rounded-xl font-bold hover:bg-slate-50 transition-colors shadow-lg text-sm">
                  View Owner
                </Link>
              </div>
            </div>
          </div>
        </motion.section>

        <nav className="sticky top-16 z-[1200] bg-white/90 backdrop-blur-md border-b border-slate-100 -mx-5 px-5 mb-8 overflow-x-auto hide-scrollbar">
          <div className="flex gap-8 max-w-7xl mx-auto">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`py-4 font-semibold text-sm whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === item.id ? "text-primary border-primary" : "text-on-surface-variant border-transparent hover:text-primary"
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-12">
            <section id="about" className="scroll-mt-32">
              <SectionHeading>About the Salon</SectionHeading>
              <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm">
                <p className="text-on-surface-variant leading-relaxed mb-8">{description}</p>
                <div className="flex flex-wrap items-center justify-between gap-6 pt-6 border-t border-slate-100">
                  <div className="flex items-center gap-4">
                    <img alt={ownerName} className="w-14 h-14 rounded-full object-cover border-2 border-surface-container" src={ownerImage} />
                    <div>
                      <h4 className="font-bold text-on-surface">{ownerName}</h4>
                      <p className="text-xs text-on-surface-variant">Owner</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-surface-container rounded-full text-primary">
                      <CheckCircle2 size={14} />
                      <span className="text-[10px] font-bold uppercase">Verified</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="location" className="scroll-mt-32">
              <SectionHeading>Location</SectionHeading>
              <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-5">
                <SalonLocationMap latitude={latitude} longitude={longitude} salonName={salonName} address={address} />
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                  <p className="font-medium">
                    <span className="text-slate-500">Address:</span> {address}
                  </p>
                  <p className="font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                    lat: {latitude.toFixed(6)} | lng: {longitude.toFixed(6)}
                  </p>
                </div>
                {!hasCoordinates && (
                  <p className="text-xs text-amber-600">
                    Exact salon coordinates are not saved yet. Showing default city center until location is updated.
                  </p>
                )}
              </div>
            </section>

            <section id="hours" className="scroll-mt-32">
              <SectionHeading>Opening Hours</SectionHeading>
              <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                  {openingHours.map((item) => (
                    <div
                      key={item.day}
                      className={`flex justify-between items-center py-2.5 border-b border-slate-50 px-2 text-sm ${
                        item.day === todayDay ? "bg-blue-50 border border-blue-200 rounded-xl px-3" : ""
                      }`}
                    >
                      <span
                        className={
                          item.day === todayDay
                            ? "text-primary font-bold"
                            : item.closed
                              ? "text-red-500 font-semibold"
                              : "text-on-surface-variant"
                        }
                      >
                        {item.day}
                      </span>
                      <div className="flex items-center gap-2">
                        {item.day === todayDay && (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-primary bg-blue-100 px-2 py-0.5 rounded-full">
                            Today
                          </span>
                        )}
                        <span className={item.closed ? "text-red-500 font-bold uppercase text-xs" : "text-on-surface font-medium"}>
                          {item.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="services" className="scroll-mt-32">
              <SectionHeading>Services</SectionHeading>
              {services.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {services.map((service, index) => (
                    <div
                      key={service?.id ?? `${service?.name || "service"}-${index}`}
                      className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm transition-all duration-300 cursor-pointer hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/60"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-bold text-on-surface">
                            {service?.name || "Service"}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {service?.category || service?.type || "Salon Service"}
                          </p>
                        </div>
                        <p className="text-base font-black text-primary">
                          {formatPrice(service?.price)}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-sm text-on-surface-variant">
                          {service?.description || "No description available."}
                        </p>
                        <span className="text-xs font-bold text-on-surface bg-slate-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                          {formatDuration(service?.duration)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <PlaceholderCard title="No services yet" text="This salon has not added services yet." />
              )}
            </section>

            <section id="packages" className="scroll-mt-32">
              <SectionHeading>Exclusive Packages</SectionHeading>
              {packs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {packs.map((pack, index) => {
                    const oldPriceValue = Number(pack?.old_price ?? pack?.oldPrice);
                    const hasOldPrice = Number.isFinite(oldPriceValue) && oldPriceValue > 0;
                    const isPremium = String(
                      pack?.design_variant ?? pack?.designVariant ?? pack?.type ?? "classic"
                    ).toLowerCase() === "premium";
                    const serviceNamesFromRelation = (Array.isArray(pack?.services) ? pack.services : [])
                      .map((service) => String(service?.name ?? "").trim())
                      .filter(Boolean);
                    const serviceNamesFallback = Array.isArray(pack?.includedServices)
                      ? pack.includedServices.map((name) => String(name ?? "").trim()).filter(Boolean)
                      : [];
                    const packServiceNames = Array.from(new Set([...serviceNamesFromRelation, ...serviceNamesFallback]));

                    return (
                      <div
                        key={pack?.id ?? `${pack?.name || "pack"}-${index}`}
                        className={`p-8 rounded-xl border shadow-level-1 relative overflow-hidden transition-all duration-300 cursor-pointer hover:-translate-y-0.5 ${
                          isPremium
                            ? "bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/90 border-amber-300/30 text-white shadow-xl group hover:shadow-amber-900/40"
                            : "bg-white border-slate-100 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/70"
                        }`}
                      >
                        {isPremium && (
                          <>
                            <div className="absolute -top-16 -right-10 w-40 h-40 rounded-full bg-amber-300/20 blur-2xl pointer-events-none" />
                            <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-yellow-200/10 blur-2xl pointer-events-none" />
                          </>
                        )}
                        <div className={isPremium ? "relative z-10 flex h-full flex-col justify-between gap-6" : "flex h-full flex-col justify-between gap-6"}>
                          <div>
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isPremium
                                  ? "bg-gradient-to-r from-amber-300 to-yellow-200 text-slate-900"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isPremium ? "Premium Choice" : "Classic"}
                            </span>
                            <h3 className={`font-display text-2xl font-bold mt-4 ${isPremium ? "text-white" : "text-on-surface"}`}>
                              {pack?.name || "Package"}
                            </h3>
                            <p className={`mt-2 text-sm ${isPremium ? "text-amber-100/80" : "text-slate-400"}`}>
                              {pack?.description || "No package description available."}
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
                                      <CheckCircle2 size={14} className="text-green-500 shrink-0" />
                                      {serviceName}
                                    </li>
                                  ))}
                                </ul>
                              )
                            )}
                          </div>

                          <div className="flex justify-between items-center gap-4">
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${isPremium ? "text-amber-200" : "text-on-surface"}`}>
                                {formatPrice(pack?.price)}
                              </span>
                              {hasOldPrice && (
                                <span className={`text-sm line-through ${isPremium ? "text-amber-100/60" : "text-slate-400"}`}>
                                  {formatPrice(oldPriceValue)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleReservePack(pack)}
                              className={`px-5 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors ${
                                isPremium
                                  ? "bg-white text-primary hover:bg-blue-50"
                                  : "bg-primary text-white hover:bg-blue-700"
                              }`}
                            >
                              Reserve Pack
                            </button>
                          </div>
                        </div>

                        {isPremium && (
                          <CheckCircle2
                            size={120}
                            className="absolute -right-8 -bottom-8 opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-700"
                          />
                        )}

                      </div>
                    );
                  })}
                </div>
              ) : (
                <PlaceholderCard title="No packages yet" text="This salon has not added packages yet." />
              )}
            </section>

            <section id="gallery" className="scroll-mt-32">
              <SectionHeading>Gallery</SectionHeading>
              {galleryImages.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {galleryImages.map((img, index) => (
                    <motion.div key={`${img}-${index}`} whileHover={{ scale: 1.02 }} className="overflow-hidden rounded-2xl cursor-pointer">
                      <img src={img} alt={`Gallery item ${index + 1}`} className="aspect-square object-cover w-full h-full hover:opacity-90 transition-opacity" />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <PlaceholderCard title="No gallery photos yet" text="Gallery photos will appear here once uploaded by the owner." />
              )}
            </section>

            <section id="reviews" className="scroll-mt-32">
              <SectionHeading>Client Reviews</SectionHeading>
              <div className="bg-white rounded-2xl border border-slate-100 p-6 md:p-8 shadow-sm">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-on-surface-variant">Share your experience with this salon.</p>
                    <div className="mt-2 flex items-center gap-2 text-slate-700">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-bold">{rating} Studio Rating</span>
                      <span className="text-xs font-semibold text-slate-500">({reviewCount} reviews)</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openReviewModal}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold uppercase tracking-wider shadow-sm hover:bg-primary-container transition-colors"
                  >
                    Add Review
                  </button>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  {reviewsLoading ? (
                    <p className="text-sm font-semibold text-slate-600">Loading reviews...</p>
                  ) : reviews.length === 0 ? (
                    <>
                      <p className="text-sm font-semibold text-slate-700">Public reviews will appear here.</p>
                      <p className="text-xs text-slate-500 mt-1">For now, you can start by adding the first review.</p>
                    </>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((review) => (
                        <SalonReviewCard key={review?.id ?? `${review?.created_at ?? "review"}`} review={review} />
                      ))}
                    </div>
                  )}
                  {reviewError && !reviewsLoading && (
                    <p className="mt-3 text-xs font-semibold text-red-700">{reviewError}</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          <aside className="hidden lg:block lg:col-span-4 sticky top-32 space-y-6">
            <motion.div
              id="quick-booking-panel"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-2xl p-8 border border-slate-100 shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.05)]"
            >
              <h3 className="text-xl text-on-surface mb-6">Quick Booking</h3>
              <p className="text-xs text-on-surface-variant mb-4">Choose service/package, date, and time to reserve instantly.</p>

              <div className="mb-5">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-2">Select Service</label>
                <select
                  value={activeServiceId}
                  onChange={handleServiceChange}
                  disabled={services.length === 0 || Boolean(selectedPack?.id)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                  {services.length === 0 ? (
                    <option value="">No services available</option>
                  ) : (
                    services.map((service) => (
                      <option key={service?.id ?? service?.name} value={String(service?.id ?? "")}>
                        {service?.name || "Service"} - {formatPrice(service?.price)}
                      </option>
                    ))
                  )}
                </select>
                {selectedPack?.id && (
                  <p className="mt-2 text-[11px] font-semibold text-primary">
                    Package mode active. Service selection is disabled.
                  </p>
                )}
              </div>

              {selectedPack?.name && (
                <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-primary">Selected Package</p>
                  <p className="text-sm font-bold text-on-surface mt-1">{selectedPack.name}</p>
                </div>
              )}

              <div className="mb-6">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-2">Select Date</label>
                <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                  {dateOptions.map((date) => (
                    <button
                      key={date.key}
                      disabled={date.disabled}
                      onClick={() => setSelectedDate(date.value)}
                      className={`flex-shrink-0 w-14 py-4 rounded-xl border-2 transition-all ${
                        activeDateValue === date.value
                          ? "border-primary bg-primary text-white shadow-lg shadow-blue-100"
                          : date.disabled
                            ? "border-slate-100 bg-white opacity-40 cursor-not-allowed"
                            : "border-slate-100 bg-white text-on-surface-variant hover:border-primary/50"
                      }`}
                    >
                      <span className="block text-[10px] font-extrabold uppercase tracking-widest mb-1">{date.monthLabel}</span>
                      <span className="block text-lg font-black">{date.dayNumber}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-8">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-2">Select Time</label>
                {timeOptionItems.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {timeOptionItems.map((timeItem) => (
                      <button
                        key={timeItem.value}
                        type="button"
                        disabled={timeItem.isReserved}
                        onClick={() => setSelectedTime(timeItem.value)}
                        className={`py-3 text-center border-2 rounded-xl text-sm font-bold transition-all ${
                          activeTimeValue === timeItem.value
                            ? "border-primary bg-surface-container text-primary shadow-sm"
                            : timeItem.isReserved
                              ? "border-red-200 bg-red-50 text-red-500 cursor-not-allowed opacity-70"
                            : "border-slate-100 bg-white hover:border-primary/50 text-on-surface-variant"
                        }`}
                      >
                        <span className="block">{timeItem.value}</span>
                        {timeItem.isReserved && (
                          <span className="block text-[10px] font-semibold mt-0.5">Booked</span>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    No available time slots for the selected day.
                  </p>
                )}
                {timeOptionItems.length > 0 && availableTimeOptions.length === 0 && (
                  <p className="mt-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    All slots for this day are already reserved.
                  </p>
                )}
              </div>

              {(bookingLocalError || bookingError) && (
                <p className="mb-3 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {bookingLocalError || bookingError}
                </p>
              )}
              {bookingSuccess && (
                <p className="mb-3 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                  {bookingSuccess}
                </p>
              )}

              <button
                type="button"
                onClick={handleReserve}
                disabled={
                  isSubmittingReservation ||
                  (canReserveAsAuthenticatedUser &&
                    (!activeDateValue ||
                      !activeTimeValue ||
                      (!selectedPack?.id && !activeServiceId)))
                }
                className="w-full py-4 bg-primary-container text-white rounded-xl font-black active:scale-95 duration-200 shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all uppercase tracking-widest text-xs disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmittingReservation
                  ? "Reserving..."
                  : canReserveAsAuthenticatedUser
                    ? "Reserve Now"
                    : "Login To Reserve"}
              </button>
            </motion.div>

            <div className="bg-surface-container-low p-6 rounded-2xl border border-slate-100 flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary shadow-sm flex-shrink-0">
                <User size={20} />
              </div>
              <div>
                <h4 className="font-bold text-on-surface mb-1 text-sm">{ownerName}</h4>
                <p className="text-xs text-on-surface-variant leading-relaxed font-medium">
                  Owner contact: {phone}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-6 left-5 right-5 z-[1300] bg-white/90 backdrop-blur-xl border border-slate-100 p-4 shadow-2xl rounded-2xl flex justify-around items-center">
        {[
          { label: "Explore", icon: MapPin, active: true },
          { label: "Bookings", icon: CalendarIcon },
          { label: "Saved", icon: Star },
          { label: "Profile", icon: User },
        ].map((item) => (
          <button key={item.label} className={`flex flex-col items-center gap-1.5 ${item.active ? "text-primary" : "text-slate-400"}`}>
            <item.icon size={20} />
            <span className="text-[9px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>

      <AddReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        subjectName={salonName}
        subjectSubtitle="How was your salon experience?"
        subjectAvatar={ownerImage}
        defaultServices={services.slice(0, 3).map((service) => service?.name).filter(Boolean)}
        onSubmit={handleReviewSubmit}
        submitting={isSubmittingReview}
      />
    </div>
  );
}

function SalonReviewCard({ review }) {
  const author = String(review?.client?.name ?? "").trim() || "Client";
  const avatar = resolveMediaUrl(review?.client?.avatar || "", "");
  const photo = resolveMediaUrl(review?.photo || "", "");
  const createdAtLabel = String(review?.created_human ?? "").trim() || "Recently";
  const comment = String(review?.comment ?? "").trim() || "No written comment.";
  const normalizedRating = Math.min(5, Math.max(1, Number(review?.rating) || 1));

  return (
    <article className="rounded-xl border border-slate-100 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-100 flex items-center justify-center">
            {avatar ? (
              <img
                src={avatar}
                alt={author}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                }}
              />
            ) : (
              <User size={18} className="text-slate-400" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-on-surface">{author}</p>
            <div className="mt-1 flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={`${review?.id ?? author}-star-${index}`}
                  className={`h-3.5 w-3.5 ${index < normalizedRating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                />
              ))}
            </div>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">{createdAtLabel}</span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-700 italic">"{comment}"</p>

      {photo && (
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-100">
          <img
            src={photo}
            alt={`${author} review`}
            className="h-44 w-full object-cover"
            referrerPolicy="no-referrer"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}
    </article>
  );
}
