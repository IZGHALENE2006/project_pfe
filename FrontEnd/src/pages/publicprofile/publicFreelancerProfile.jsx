import { useEffect, useMemo, useState } from 'react';
import { 
  Star, 
  MessageSquare, 
  Phone, 
  Smartphone, 
  MapPin, 
  Home,
  Search,
  Calendar,
  User as UserIcon
} from 'lucide-react';
import { motion } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { AllFreelancerProfiles } from "../../slices/freelancerSlice";
import { clearReservationFeedback, createFreelancerReservation } from "../../slices/resirvationslice";
import {
  clearReviewFeedback,
  createFreelancerReview,
  fetchFreelancerReviews,
} from "../../slices/reviewSlice";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../utils/mediaUrl";
import AddReviewModal from "../AddReviewmodel";

const AVATAR_URL = "https://lh3.googleusercontent.com/aida-public/AB6AXuCHOmzz5dXGx1l0n8KeHSD2WIfYOUf3YM8JWAD5G0g7ZHF6paGX_C4u5EaI9-F2yECGPgizGyAIY9QhJbfNVBv6ukRtnwp0lGyeDWlTS-D8R_EX4Ug4R_hMCE_Sxv7QgtZrJtiAWKA0Z7aDzq88QSX-cFDlDkd1Z76OGwsxilX9oF_jxxlxFjSLFkAXAFxOTwZOzHYSmZWEgjLqSS-c9---t6pRgWVdNw_MBHzxV3fsyckxYs-iLJ90L0R59GQkRcHtwCAVIx2pFFU";
const COVER_URL = "https://lh3.googleusercontent.com/aida-public/AB6AXuCPmLDFTr9AEphVrJudydgvHEnIop2qJsTR2Mk8gjYuFZWit6vmplWBxTuAv8IQoW-p6KALw4MCW7jHQJYapQd0SzPC3oc_ARZdav9Iy5YK7ilza65gn19CDQviFI-faPH8P6j-MPHaIkSZ77oYNvre69P4EbeJjFHypzI61HNMKreRKt2oj8g7ZvuFocZ9k8WHEElIOUBZx7IMPVNfNkTaN52ORfviFaifFmNuSrSGHzGcbEGXedefA4gRY05YlNuXKXoUwkb28UE";
const DEFAULT_ZONES = ['Upper East Side', 'Midtown', 'Chelsea', 'Manhattan'];

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

export default function PublicFreelancerProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [bookingLocalError, setBookingLocalError] = useState("");
  const { AllFreelancers, loading, error } = useSelector((state) => state.freelancers);
  const { isAuthenticated, token, user } = useSelector((state) => state.auth);
  const {
    creating: isSubmittingReservation,
    error: bookingError,
    successMessage: bookingSuccess,
  } = useSelector((state) => state.reservation);
  const {
    reviews: reviewItems,
    loading: reviewsLoading,
    creating: isSubmittingReview,
    error: reviewError,
    targetType: reviewTargetType,
    targetId: reviewTargetId,
  } = useSelector((state) => state.review);

  useEffect(() => {
    if (Array.isArray(AllFreelancers) && AllFreelancers.length === 0) {
      dispatch(AllFreelancerProfiles());
    }
  }, [AllFreelancers, dispatch]);

  useEffect(() => {
    setBookingLocalError("");
    setIsBookingModalOpen(false);
    setIsReviewModalOpen(false);
    setSelectedDate("");
    setSelectedTime("");
    dispatch(clearReservationFeedback());
    dispatch(clearReviewFeedback());
  }, [dispatch, id]);

  const freelancer = useMemo(() => {
    if (!Array.isArray(AllFreelancers)) {
      return null;
    }

    const numericId = Number(id);

    if (Number.isFinite(numericId)) {
      return AllFreelancers.find((item) => item?.id === numericId) || null;
    }

    return AllFreelancers.find((item) => String(item?.id) === String(id)) || null;
  }, [AllFreelancers, id]);

  const freelancerIdAsNumber = useMemo(() => {
    const source = freelancer?.id ?? id;
    const parsed = Number(source);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [freelancer?.id, id]);

  useEffect(() => {
    if (!freelancerIdAsNumber) {
      return;
    }

    dispatch(fetchFreelancerReviews({ freelancerId: freelancerIdAsNumber }));
  }, [dispatch, freelancerIdAsNumber]);

  const reviews = useMemo(() => {
    if (reviewTargetType !== "freelancer") return [];
    if (Number(reviewTargetId) !== Number(freelancerIdAsNumber)) return [];
    return Array.isArray(reviewItems) ? reviewItems : [];
  }, [freelancerIdAsNumber, reviewItems, reviewTargetId, reviewTargetType]);

  const minDate = new Date().toISOString().slice(0, 10);

  if (!freelancer && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-slate-500">Loading freelancer profile...</p>
      </div>
    );
  }

  if (!freelancer && !loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-slate-500">{error || "Freelancer profile not found."}</p>
      </div>
    );
  }

  const freelancerName = freelancer?.user?.name || "Freelancer";
  const freelancerPhone = freelancer?.user?.phone || "N/A";
  const freelancerCity = freelancer?.city || "No city available";
  const freelancerBio = freelancer?.description || "No bio available yet.";
  const freelancerExperience = freelancer?.experience || "No experience details available yet.";
  const freelancerZones = (Array.isArray(freelancer?.zones) && freelancer.zones.length > 0 ? freelancer.zones : DEFAULT_ZONES)
    .map((zone) => String(zone))
    .filter(Boolean);
  const freelancerCertificates = (Array.isArray(freelancer?.certificates) ? freelancer.certificates : [])
    .map((certificate) => (typeof certificate === "string" ? certificate.trim() : ""))
    .filter(Boolean);
  const fallbackRawRating = Number(freelancer?.average_rating ?? freelancer?.rating ?? 0);
  const fallbackRatingLabel = Number.isFinite(fallbackRawRating) && fallbackRawRating > 0 ? fallbackRawRating.toFixed(1) : "New";
  const fallbackReviewCount = parseCount(freelancer?.reviews_count ?? freelancer?.reviewsCount);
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
  const displayRating = reviewStats.averageLabel;
  const reviewCount = reviewStats.count;
  const profileImage = resolveMediaUrl(freelancer?.image_profile || freelancer?.user?.avatar || "", AVATAR_URL);
  const coverImage = resolveMediaUrl(freelancer?.user?.cover_image || "", COVER_URL);
  const canReserveAsAuthenticatedUser = Boolean(isAuthenticated && token && user?.id);

  const openBookingModal = () => {
    setBookingLocalError("");
    dispatch(clearReservationFeedback());
    setIsBookingModalOpen(true);
  };

  const closeBookingModal = () => {
    setBookingLocalError("");
    dispatch(clearReservationFeedback());
    setIsBookingModalOpen(false);
  };

  const handleReserveFreelancer = async () => {
    setBookingLocalError("");
    dispatch(clearReservationFeedback());

    if (!canReserveAsAuthenticatedUser) {
      navigate("/login");
      return;
    }

    if (!selectedDate || !selectedTime) {
      setBookingLocalError("Please select date and time.");
      return;
    }

    const selectedDateTime = new Date(`${selectedDate}T${selectedTime}:00`);
    if (Number.isNaN(selectedDateTime.getTime()) || selectedDateTime <= new Date()) {
      setBookingLocalError("Please choose a future date and time.");
      return;
    }

    const freelancerId = Number(freelancer?.id);
    if (!Number.isFinite(freelancerId) || freelancerId <= 0) {
      setBookingLocalError("Freelancer profile is not available.");
      return;
    }

    const action = await dispatch(
      createFreelancerReservation({
        freelancerId,
        payload: {
          date: selectedDate,
          time: selectedTime,
        },
      })
    );

    if (createFreelancerReservation.fulfilled.match(action)) {
      setSelectedDate("");
      setSelectedTime("");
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
    if (!freelancerIdAsNumber) {
      return false;
    }

    const action = await dispatch(
      createFreelancerReview({
        freelancerId: freelancerIdAsNumber,
        payload: {
          rating: payload?.rating,
          comment: payload?.comment ?? "",
          photo: payload?.photo ?? null,
        },
      })
    );

    return createFreelancerReview.fulfilled.match(action);
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      {/* Top App Bar */}
   

      <main className="mx-auto max-w-7xl px-5 py-6 lg:py-8">
        {/* Cover Image */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mb-6 h-48 overflow-hidden rounded-3xl shadow-sm md:h-64 lg:h-80"
        >
          <img
            src={coverImage}
            alt={`${freelancerName} cover`}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = COVER_URL;
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar */}
          <aside className="space-y-6 lg:col-span-4 lg:-mt-32">
            {/* Profile Card */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="relative rounded-3xl bg-white p-6 text-center shadow-lg"
            >
              <div className="relative mb-4 inline-block">
                <div className="mx-auto h-32 w-32 overflow-hidden rounded-full border-4 border-white shadow-md">
                  <img
                    src={profileImage}
                    alt={freelancerName}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                    }}
                  />
                </div>
                <div className="absolute right-2 bottom-2 h-6 w-6 rounded-full border-4 border-white bg-green-500 shadow-sm" />
              </div>

              <h1 className="text-2xl font-bold text-on-surface">{freelancerName}</h1>
              
              <div className="mb-4 mt-2 flex items-center justify-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-600">
                  Freelancer
                </span>
                <div className="flex items-center gap-1 text-on-surface-variant">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-bold">{displayRating}</span>
                  <span className="text-xs text-outline">({reviewCount} reviews)</span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <button
                  type="button"
                  onClick={openBookingModal}
                  className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white shadow-md transition-all hover:bg-blue-700 active:scale-95"
                >
                  {canReserveAsAuthenticatedUser ? "Book Reservation" : "Login to Book"}
                </button>
                <div className="flex gap-4">
                  <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-outline-variant py-3 text-sm font-semibold transition-colors hover:bg-slate-50">
                    <MessageSquare className="h-4 w-4" /> Message
                  </button>
                  <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-outline-variant py-3 text-sm font-semibold transition-colors hover:bg-slate-50">
                    <Phone className="h-4 w-4" /> Call
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Contact Info */}
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-bold">Contact Information</h3>
              <div className="space-y-4">
                <ContactItem icon={<Smartphone className="h-5 w-5" />} label="Phone" value={freelancerPhone} />
                <ContactItem icon={<MapPin className="h-5 w-5" />} label="City" value={freelancerCity} />
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold">Professional Bio</h2>
              <p className="leading-relaxed text-on-surface-variant">
                {freelancerBio}
              </p>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">Service Mobility</h2>
                <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                  Domicile Available: Yes
                </div>
              </div>
              <p className="mb-4 text-xs font-bold tracking-widest text-outline uppercase">Service Zones</p>
              <div className="flex flex-wrap gap-2">
                {freelancerZones.map((zone) => (
                  <span key={zone} className="rounded-full border border-outline-variant px-4 py-1.5 text-sm font-medium transition-colors hover:border-blue-600">
                    {zone}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold">Experience</h2>
              <p className="text-on-surface-variant leading-relaxed whitespace-pre-line">
                {freelancerExperience}
              </p>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold">Certificates & Licenses</h2>
              {freelancerCertificates.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-500">No certificate photos yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {freelancerCertificates.map((certificate, index) => (
                    <CertCard
                      key={`${certificate}-${index}`}
                      image={resolveMediaUrl(certificate, DEFAULT_MEDIA_FALLBACK)}
                      title={`Certificate ${index + 1}`}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="mb-1 text-xl font-bold">Client Reviews</h2>
                  <p className="text-sm text-on-surface-variant">Verified feedback from the last 12 months</p>
                </div>
                <div className="flex items-end gap-3">
                  <button
                    type="button"
                    onClick={openReviewModal}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-primary-container transition-colors"
                  >
                    Add Review
                  </button>
                  <div className="text-right">
                    <div className="mb-1 flex items-center gap-1 justify-end">
                      <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                      <span className="text-2xl font-black">{displayRating}</span>
                    </div>
                    <p className="text-xs text-outline font-semibold">Latest public reviews | {reviewCount} total</p>
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                {reviewsLoading ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
                    Loading reviews...
                  </p>
                ) : reviews.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-500">
                    No reviews yet. Be the first client to share your feedback.
                  </p>
                ) : (
                  reviews.map((review, index) => (
                    <div key={review?.id ?? `${review?.created_at ?? "review"}-${index}`} className="space-y-8">
                      <ReviewItem
                        author={review?.client?.name || "Client"}
                        rating={Number(review?.rating ?? 0)}
                        date={review?.created_human || "Recently"}
                        comment={review?.comment || "No written comment."}
                        avatar={resolveMediaUrl(review?.client?.avatar || "", "")}
                        photo={resolveMediaUrl(review?.photo || "", "")}
                      />
                      {index !== reviews.length - 1 && <hr className="border-slate-50" />}
                    </div>
                  ))
                )}
                {reviewError && !reviewsLoading && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {reviewError}
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {isBookingModalOpen && (
        <div
          className="fixed inset-0 z-[2200] flex items-center justify-center bg-slate-900/55 px-4 backdrop-blur-[1px]"
          onClick={closeBookingModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-on-surface">Reserve with {freelancerName}</h3>
                <p className="mt-1 text-xs text-slate-500">Choose date and time for your reservation request.</p>
              </div>
              <button
                type="button"
                onClick={closeBookingModal}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Date</label>
                <input
                  type="date"
                  min={minDate}
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Time</label>
                <input
                  type="time"
                  value={selectedTime}
                  onChange={(event) => setSelectedTime(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {(bookingLocalError || bookingError) && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {bookingLocalError || bookingError}
              </p>
            )}
            {bookingSuccess && (
              <p className="mt-4 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
                {bookingSuccess}
              </p>
            )}

            <button
              type="button"
              onClick={handleReserveFreelancer}
              disabled={isSubmittingReservation}
              className="mt-5 w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmittingReservation
                ? "Reserving..."
                : canReserveAsAuthenticatedUser
                  ? "Confirm Reservation"
                  : "Login to Reserve"}
            </button>
          </div>
        </div>
      )}

      <AddReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        subjectName={freelancerName}
        subjectSubtitle="How was your appointment with this freelancer?"
        subjectAvatar={profileImage}
        defaultServices={["Freelancer Appointment"]}
        onSubmit={handleReviewSubmit}
        submitting={isSubmittingReview}
      />

      {/* Mobile Nav */}
      <nav className="fixed bottom-0 left-0 z-50 flex w-full items-center justify-around border-t border-slate-100 bg-white/95 px-4 py-3 pb-safe backdrop-blur-md md:hidden">
        <NavItem icon={<Home className="h-6 w-6" />} label="Home" />
        <NavItem icon={<Search className="h-6 w-6" />} label="Explore" />
        <NavItem icon={<Calendar className="h-6 w-6" />} label="Bookings" />
        <NavItem icon={<UserIcon className="h-6 w-6" />} label="Profile" active />
      </nav>
    </div>
  );
}

function ContactItem({ icon, label, value }) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-blue-600">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold tracking-widest text-outline uppercase">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

function CertCard({ image, title }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="h-48 bg-slate-100">
        <img
          src={image}
          alt={title}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
          }}
        />
      </div>
      <div className="px-4 py-3">
        <h4 className="leading-tight text-sm font-semibold text-on-surface">{title}</h4>
      </div>
    </div>
  );
}

function ReviewItem({ author, rating, date, comment, avatar, photo }) {
  const normalizedAuthor = String(author ?? "").trim() || "Client";
  const avatarInitial = normalizedAuthor.charAt(0).toUpperCase();
  const normalizedRating = Math.min(5, Math.max(1, Number(rating) || 1));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200">
            {avatar ? (
              <img
                src={avatar}
                alt={normalizedAuthor}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-600">
                {avatarInitial}
              </div>
            )}
          </div>
          <div>
            <h5 className="font-bold text-sm">{normalizedAuthor}</h5>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${i < normalizedRating ? "fill-yellow-400 text-yellow-400" : "text-slate-300"}`}
                />
              ))}
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-outline">{date}</span>
      </div>
      <p className="text-sm leading-relaxed text-on-surface-variant italic">"{comment}"</p>
      {photo && (
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
          <img
            src={photo}
            alt={`${normalizedAuthor} review`}
            className="h-52 w-full object-cover"
            referrerPolicy="no-referrer"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </div>
      )}
    </div>
  );
}

function NavItem({ icon, label, active = false }) {
  return (
    <div className={`flex flex-col items-center gap-1 px-4 py-1 transition-all active:scale-90 ${active ? 'text-blue-600' : 'text-slate-400'}`}>
      {icon}
      <span className="text-[10px] font-bold tracking-widest uppercase">{label}</span>
    </div>
  );
}
