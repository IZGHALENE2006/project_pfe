import { useEffect, useMemo } from 'react';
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
import { useParams } from "react-router-dom";
import { AllFreelancerProfiles } from "../../slices/freelancerSlice";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../utils/mediaUrl";

const AVATAR_URL = "https://lh3.googleusercontent.com/aida-public/AB6AXuCHOmzz5dXGx1l0n8KeHSD2WIfYOUf3YM8JWAD5G0g7ZHF6paGX_C4u5EaI9-F2yECGPgizGyAIY9QhJbfNVBv6ukRtnwp0lGyeDWlTS-D8R_EX4Ug4R_hMCE_Sxv7QgtZrJtiAWKA0Z7aDzq88QSX-cFDlDkd1Z76OGwsxilX9oF_jxxlxFjSLFkAXAFxOTwZOzHYSmZWEgjLqSS-c9---t6pRgWVdNw_MBHzxV3fsyckxYs-iLJ90L0R59GQkRcHtwCAVIx2pFFU";
const COVER_URL = "https://lh3.googleusercontent.com/aida-public/AB6AXuCPmLDFTr9AEphVrJudydgvHEnIop2qJsTR2Mk8gjYuFZWit6vmplWBxTuAv8IQoW-p6KALw4MCW7jHQJYapQd0SzPC3oc_ARZdav9Iy5YK7ilza65gn19CDQviFI-faPH8P6j-MPHaIkSZ77oYNvre69P4EbeJjFHypzI61HNMKreRKt2oj8g7ZvuFocZ9k8WHEElIOUBZx7IMPVNfNkTaN52ORfviFaifFmNuSrSGHzGcbEGXedefA4gRY05YlNuXKXoUwkb28UE";
const DEFAULT_ZONES = ['Upper East Side', 'Midtown', 'Chelsea', 'Manhattan'];

export default function PublicFreelancerProfile() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const { AllFreelancers, loading, error } = useSelector((state) => state.freelancers);

  useEffect(() => {
    if (Array.isArray(AllFreelancers) && AllFreelancers.length === 0) {
      dispatch(AllFreelancerProfiles());
    }
  }, [AllFreelancers, dispatch]);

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
  const rawRating = Number(freelancer?.average_rating ?? freelancer?.rating ?? 0);
  const displayRating = Number.isFinite(rawRating) && rawRating > 0 ? rawRating.toFixed(1) : "New";
  const profileImage = resolveMediaUrl(freelancer?.image_profile || freelancer?.user?.avatar || "", AVATAR_URL);
  const coverImage = resolveMediaUrl(freelancer?.user?.cover_image || "", COVER_URL);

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
                  <span className="text-xs text-outline">(Profile rating)</span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <button className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white shadow-md transition-all hover:bg-blue-700 active:scale-95">
                  Book Reservation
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
                <div className="text-right">
                  <div className="mb-1 flex items-center gap-1">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="text-2xl font-black">{displayRating}</span>
                  </div>
                  <p className="text-xs text-outline font-semibold">Latest public reviews</p>
                </div>
              </div>

              <div className="space-y-8">
                <ReviewItem 
                  author="Marcus Thompson" 
                  rating={5} 
                  date="2 days ago" 
                  comment="Julian is an absolute master of his craft. The convenience of having him come to my apartment in Chelsea is unbeatable, and the quality of the fade is better than most high-end shops."
                  image="https://lh3.googleusercontent.com/aida-public/AB6AXuAFRMFu4_maPMbqOhSCHiP7pJV3bgh-4QuU3u3crbXWWzqDwMVvnl5UEHhHkyQDD5a_qw2F02d3lYta0mexWJZ0DnidcIX_MV159S2Nlj48vZ9IUZjrC3ldRBf7ywqWLAV9s_rd-3GeAsldGJvBVF7eQJe5sWmae8iow9llCAHMkdDXd8DqccUORbGhX2mFl3sBLCyv6GjBRYj4NXN4X_AP9eedJ0lZtqHUR3FgLxywriH_PlX8d-w0-bSZ8D1hqSjZMoZMWp-LrfU"
                />
                <hr className="border-slate-50" />
                <ReviewItem 
                  author="David Chen" 
                  rating={5} 
                  date="1 week ago" 
                  comment="The beard sculpting was top-notch. Very professional, punctual, and he really listens to what you want. Highly recommend for any freelancer looking for a premium service."
                  image="https://lh3.googleusercontent.com/aida-public/AB6AXuBJAcxOBcpwLNRO8-gyzK9IkURv1PaPOEWDTIeXoTDKF4MGPqzY1BbSWMi3y_02nHF4WX78Dzp6UCmFbour2bqx5ztAqd61ct6ivG9BA9yQGkEzcbhbLmeU-vAN-QUM0Wap-iTytbf4NUP1yqEZZvIU9GfthzKn8vdXGswsPH4v3pWubpW7ISDcl1s1gYQqEL_WLwuHO7W_-lD2Z_5_cwWRe0s-nV8_Xrr0xXji_sYNPYsXfAj_3il2D57BJ6i-vI0JI-NIOKSHlck"
                />
              </div>
            </section>
          </div>
        </div>
      </main>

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

function ReviewItem({ author, rating, date, comment, image }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200">
            <img src={image} alt={author} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div>
            <h5 className="font-bold text-sm">{author}</h5>
            <div className="flex gap-0.5 mt-0.5">
              {[...Array(rating)].map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-outline">{date}</span>
      </div>
      <p className="text-sm leading-relaxed text-on-surface-variant italic">"{comment}"</p>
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
