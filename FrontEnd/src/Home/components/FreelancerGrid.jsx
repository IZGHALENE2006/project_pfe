import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AllFreelancerProfiles } from '../../slices/freelancerSlice';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../utils/mediaUrl';

const formatFreelancerCard = (freelancer) => {
  const rawRating = Number(freelancer?.average_rating ?? freelancer?.rating ?? 0);
  const hasRating = Number.isFinite(rawRating) && rawRating > 0;
  const zones = Array.isArray(freelancer?.zones) ? freelancer.zones.filter(Boolean) : [];
  const tags = zones.length > 0 ? zones.slice(0, 2) : [freelancer?.city || "Unknown city"];

  return {
    id: freelancer?.id ?? `freelancer-${freelancer?.user?.id ?? freelancer?.user?.email ?? freelancer?.city ?? "x"}`,
    name: freelancer?.user?.name || "Freelancer",
    rating: hasRating ? rawRating.toFixed(1) : "New",
    tags,
    image: resolveMediaUrl(freelancer?.image_profile || freelancer?.user?.avatar || "", DEFAULT_MEDIA_FALLBACK),
  };
};

export default function FreelancerGrid() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hasFetchedRef = useRef(false);
  const { AllFreelancers, loading, error } = useSelector((state) => state.freelancers);

  const freelancers = useMemo(() => {
    if (!Array.isArray(AllFreelancers)) {
      return [];
    }

    return AllFreelancers.map(formatFreelancerCard);
  }, [AllFreelancers]);

  useEffect(() => {
    if (hasFetchedRef.current || freelancers.length > 0) {
      return;
    }

    hasFetchedRef.current = true;
    dispatch(AllFreelancerProfiles());
  }, [dispatch, freelancers.length]);

  return (
    <section className="max-w-7xl mx-auto px-5 mb-24">
      <div className="flex flex-col mb-10">
        <h2 className="font-display text-2xl font-bold text-on-surface-main">Top Rated Freelancers</h2>
        <p className="text-sm text-on-surface-subtle">Independent mobile professionals who come to you</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {freelancers.map((f) => (
          <div
            key={f.id}
            className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 flex gap-6 hover:shadow-strong transition-all group"
          >
            <div className="relative w-32 h-32 flex-none rounded-2xl overflow-hidden shadow-inner bg-slate-50">
              <img 
                className="w-full h-full object-cover" 
                src={f.image} 
                alt={f.name} 
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                }}
              />
              <div className="absolute top-1 right-1 bg-white/90 backdrop-blur-sm px-1.5 py-0.5 rounded-lg flex items-center gap-0.5 shadow-soft border border-slate-100">
                <Star size={10} className="fill-amber-500 text-amber-500" />
                <span className="text-[10px] font-bold">{f.rating}</span>
              </div>
            </div>
            <div className="flex flex-col justify-between flex-1 py-1">
              <div>
                <h3 className="font-display font-semibold text-xl mb-2">{f.name}</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  {f.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[11px] font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <motion.button 
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => navigate(`/freelancer/${f.id}`)}
                className="w-full py-2 bg-primary-brand/10 text-primary-brand hover:bg-primary-brand hover:text-white rounded-xl text-sm font-semibold transition-colors"
              >
                View Profile
              </motion.button>
            </div>
          </div>
        ))}
      </div>
      {!loading && freelancers.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">{error || "No freelancer profiles available right now."}</p>
      )}
    </section>
  );
}
