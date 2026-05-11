import { useEffect, useMemo, useRef } from 'react';
import { Star, Store, ExternalLink } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AllOwnerProfiles } from '../../slices/ownereSlice';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../utils/mediaUrl';

const formatOwnerCard = (owner) => {
  const salons = Array.isArray(owner?.salons) ? owner.salons : [];
  const firstSalon = salons[0] ?? null;
  const rawRating = Number(owner?.average_rating ?? owner?.rating ?? 0);
  const hasRating = Number.isFinite(rawRating) && rawRating > 0;

  return {
    id: owner?.id ?? `${owner?.user?.id ?? 'owner'}-${firstSalon?.id ?? 'salon'}`,
    name: owner?.user?.name || 'Salon Owner',
    rating: hasRating ? rawRating.toFixed(1) : 'New',
    locations: salons.length,
    salon: firstSalon?.salon_name || 'No salon yet',
    image: resolveMediaUrl(owner?.image_profile || owner?.user?.avatar || '', DEFAULT_MEDIA_FALLBACK),
  };
};

export default function OwnerGrid() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hasFetchedRef = useRef(false);
  const { AllOwners, loading, error } = useSelector((state) => state.owners);

  const owners = useMemo(() => {
    if (!Array.isArray(AllOwners)) {
      return [];
    }

    return AllOwners.map(formatOwnerCard);
  }, [AllOwners]);

  useEffect(() => {
    if (hasFetchedRef.current || owners.length > 0) {
      return;
    }

    hasFetchedRef.current = true;
    dispatch(AllOwnerProfiles());
  }, [dispatch, owners.length]);

  return (
    <section className="max-w-7xl mx-auto px-5 mb-24">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-on-surface-main">Featured Salon Owners</h2>
          <p className="text-sm text-on-surface-subtle">Established entrepreneurs managing premium locations</p>
        </div>
        <a className="text-primary-brand font-semibold text-sm flex items-center gap-1 hover:underline" href="#">
          View All Owners <ExternalLink size={14} />
        </a>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {owners.map((owner) => (
          <div
            key={owner.id}
            className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100 hover:shadow-strong transition-all group cursor-pointer"
            onClick={() => navigate(`/barber/${owner.id}`)}
          >
            <div className="relative rounded-xl overflow-hidden aspect-square mb-4">
              <img
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                src={owner.image}
                alt={owner.name}
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = DEFAULT_MEDIA_FALLBACK;
                }}
              />
              <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                Owner
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="font-display font-semibold text-lg">{owner.name}</h3>
                <div className="flex items-center gap-0.5">
                  <Star size={14} className="fill-amber-500 text-amber-500" />
                  <span className="text-xs font-bold">{owner.rating}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <Store size={16} />
                <span className="text-sm">{owner.locations} Locations - {owner.salon}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!loading && owners.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">{error || 'No owner profiles available right now.'}</p>
      )}
    </section>
  );
}
