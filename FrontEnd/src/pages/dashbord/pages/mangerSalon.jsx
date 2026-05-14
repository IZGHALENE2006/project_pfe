import { useEffect, useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import SalonCard from '../components/SalonCard';
import { normalizeRole } from '../../../utils/dashboardPath';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../../utils/mediaUrl';
import { MOROCCO_CITIES } from '../../../utils/moroccoCities';
import { fetchOwnerSalons } from '../../../slices/saloneSlice';

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const normalizeApprovalStatus = (value) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'approved' || normalized === 'pending' || normalized === 'rejected') {
    return normalized;
  }

  return 'approved';
};

export default function MangerSalon() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const { owner, salons: ownerSalons, loading, error } = useSelector((state) => state.salon);

  const [onlyActive, setOnlyActive] = useState(false);
  const [selectedCity, setSelectedCity] = useState('all');

  useEffect(() => {
    if (role === 'owner') {
      dispatch(fetchOwnerSalons());
    }
  }, [dispatch, role]);

  const salons = useMemo(() => {
    if (!owner || !Array.isArray(ownerSalons)) return [];

    return ownerSalons.map((salon, index) => {
      const rawRating = Number(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating ?? 0);
      const hasRating = Number.isFinite(rawRating) && rawRating > 0;

      const galleryImage = Array.isArray(salon?.galleries) ? salon.galleries[0]?.image : '';
      const image = resolveMediaUrl(
        salon?.cover_image || galleryImage || owner?.image_profile || owner?.user?.avatar || '',
        DEFAULT_MEDIA_FALLBACK
      );

      const barbers = Array.isArray(salon?.barbers)
        ? salon.barbers.length
        : parseCount(salon?.barbers_count ?? salon?.freelancers_count ?? salon?.barbersCount);

      const services = Array.isArray(salon?.services)
        ? salon.services.length
        : parseCount(salon?.services_count ?? salon?.servicesCount);

      const approvalStatus = normalizeApprovalStatus(salon?.approval_status);
      const isOpen = Boolean(salon?.is_open_for_business ?? salon?.isOpenForBusiness ?? true);
      const isApproved = approvalStatus === 'approved';
      const statusLabel = approvalStatus === 'pending'
        ? 'Pending Approval'
        : approvalStatus === 'rejected'
          ? 'Rejected'
          : (isOpen ? 'Active' : 'Closed');

      return {
        key: salon?.id ?? `${salon?.salon_name || 'salon'}-${index}`,
        ownerId: owner?.id ?? null,
        salonId: salon?.id ?? null,
        title: salon?.salon_name || 'Unnamed Salon',
        rating: hasRating ? rawRating.toFixed(1) : 'New',
        address: salon?.address || salon?.city || 'Address not available',
        city: salon?.city || 'Unknown',
        image,
        barbers,
        services,
        status: statusLabel,
        canManage: isApproved,
        manageLabel: isApproved ? 'Manage Salon' : 'Pending Approval',
        manageDisabledReason: isApproved
          ? ''
          : 'You can manage this salon after super admin approval.',
      };
    });
  }, [owner, ownerSalons]);

  const cityOptions = useMemo(() => {
    const values = salons.map((salon) => salon.city).filter(Boolean);

    return Array.from(new Set([...MOROCCO_CITIES, ...values])).sort((a, b) =>
      a.localeCompare(b, 'fr', { sensitivity: 'base' })
    );
  }, [salons]);

  const filteredSalons = useMemo(() => {
    return salons.filter((salon) => {
      if (onlyActive && salon.status !== 'Active') return false;
      if (selectedCity !== 'all' && salon.city !== selectedCity) return false;
      return true;
    });
  }, [onlyActive, selectedCity, salons]);

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">My Salons</h2>
          <p className="text-slate-500">This section is only available for owner accounts.</p>
        </div>
      </motion.div>
    );
  }

  if (loading && salons.length === 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <p className="text-slate-500">Loading your salons...</p>
        </div>
      </motion.div>
    );
  }

  if (!owner && !loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">My Salons</h2>
          <p className="text-slate-500">{error || 'Owner profile not found for this account yet.'}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold">Manage Salons</h1>
          <p className="text-slate-500 mt-1">
            Manage and monitor {salons.length} salon location{salons.length === 1 ? '' : 's'}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-100 flex">
            <button
              type="button"
              onClick={() => setOnlyActive(false)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                !onlyActive ? 'bg-primary text-white' : 'text-slate-500 hover:text-primary'
              }`}
            >
              All Locations
            </button>
            <button
              type="button"
              onClick={() => setOnlyActive(true)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                onlyActive ? 'bg-primary text-white' : 'text-slate-500 hover:text-primary'
              }`}
            >
              Active Only
            </button>
          </div>
          <div className="relative">
            <select
              value={selectedCity}
              onChange={(event) => setSelectedCity(event.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold pr-10 appearance-none outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">All Cities</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredSalons.map((salon, i) => (
          <motion.div key={salon.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <SalonCard
              {...salon}
              onManageClick={
                salon.canManage && salon.ownerId && salon.salonId
                  ? () => navigate(`/my-profile/salons/edit/${salon.ownerId}/${salon.salonId}`)
                  : undefined
              }
            />
          </motion.div>
        ))}
      </div>

      {filteredSalons.length === 0 && (
        <div className="bg-white border border-slate-100 rounded-2xl p-6 text-sm text-slate-500">
          No salons match the selected filters.
        </div>
      )}
    </motion.div>
  );
}
