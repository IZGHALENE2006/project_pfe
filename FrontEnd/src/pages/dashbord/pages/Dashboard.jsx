import { useEffect, useMemo } from 'react';
import { DollarSign, Store, Calendar, ArrowRight, PlusCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import StatCard from '../components/StatCard';
import SalonCard from '../components/SalonCard';
import ReservationRow from '../components/ReservationRow';
import { fetchOwnerSalons } from '../../../slices/saloneSlice';
import { fetchMyReservations } from '../../../slices/resirvationslice';
import { normalizeRole } from '../../../utils/dashboardPath';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../../utils/mediaUrl';

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const normalizeStatus = (value) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(STATUS_LABELS, normalized)) {
    return normalized;
  }

  return 'pending';
};

const formatCurrency = (value) => {
  const amount = Number(value);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(safeAmount);
};

const getInitials = (name) => {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

const parseReservationDate = (date, time) => {
  const rawDate = String(date ?? '').trim();
  const rawTime = String(time ?? '').trim();

  if (!rawDate) return null;

  const parsed = new Date(`${rawDate}T${rawTime || '00:00:00'}`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

const dateKey = (value) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatReservationTime = (date, time) => {
  const parsed = parseReservationDate(date, time);
  if (!parsed) {
    const rawDate = String(date ?? '').trim() || 'N/A';
    const rawTime = String(time ?? '').trim();
    return rawTime ? `${rawDate}, ${rawTime.slice(0, 5)}` : rawDate;
  }

  const dateLabel = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const timeLabel = parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${dateLabel}, ${timeLabel}`;
};

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const {
    owner,
    salons = [],
    loading: salonsLoading,
    error: salonsError,
  } = useSelector((state) => state.salon);
  const {
    reservations = [],
    listLoading: reservationsLoading,
    listError: reservationsError,
  } = useSelector((state) => state.reservation);

  useEffect(() => {
    if (role !== 'owner') return;
    dispatch(fetchOwnerSalons());
    dispatch(fetchMyReservations());
  }, [dispatch, role]);

  const mappedSalons = useMemo(() => {
    const ownerCover = owner?.user?.cover_image || owner?.image_profile || '';

    return (Array.isArray(salons) ? salons : []).map((salon, index) => {
      const rawRating = Number(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating ?? 0);
      const rating = Number.isFinite(rawRating) && rawRating > 0 ? rawRating.toFixed(1) : 'New';
      const serviceCount = Array.isArray(salon?.services)
        ? salon.services.length
        : parseCount(salon?.services_count ?? salon?.servicesCount);
      const barberCount = parseCount(salon?.barbers_count ?? salon?.barbersCount ?? salon?.staff_count ?? salon?.staffCount);
      const image = resolveMediaUrl(salon?.cover_image || salon?.galleries?.[0]?.image || ownerCover, DEFAULT_MEDIA_FALLBACK);
      const status = Boolean(
        salon?.is_open_for_business ??
          salon?.isOpenForBusiness ??
          salon?.is_open ??
          salon?.isOpen ??
          false
      )
        ? 'Active'
        : 'Closed';

      const addressParts = [salon?.address, salon?.city]
        .map((item) => String(item ?? '').trim())
        .filter(Boolean);

      return {
        id: String(salon?.id ?? `salon-${index}`),
        title: String(salon?.salon_name ?? '').trim() || 'Salon',
        rating,
        address: addressParts.join(', ') || 'Address not available',
        image,
        barbers: barberCount,
        services: serviceCount,
        status,
      };
    });
  }, [owner, salons]);

  const recentReservations = useMemo(() => {
    return (Array.isArray(reservations) ? reservations : [])
      .map((item, index) => {
        const statusKey = normalizeStatus(item?.status);
        const clientName = String(item?.client?.name ?? item?.counterpart?.name ?? '').trim() || 'Client';
        const clientPhone = String(item?.client?.phone ?? item?.counterpart?.phone ?? '').trim();
        const clientMeta = String(item?.client?.email ?? item?.counterpart?.email ?? '').trim() || 'Reservation client';
        const serviceName =
          String(item?.target_name ?? item?.service?.name ?? item?.pack?.name ?? '').trim() || 'Reservation';
        const durationValue = Number(item?.service?.duration);
        const duration = Number.isFinite(durationValue) && durationValue > 0 ? `${durationValue} mins` : 'N/A';

        return {
          id: String(item?.id ?? `reservation-${index}`),
          status: STATUS_LABELS[statusKey] ?? 'Pending',
          client: {
            name: clientName,
            type: clientMeta,
            phone: clientPhone,
            initials: getInitials(clientName),
          },
          location: String(item?.salon?.name ?? '').trim() || 'Salon',
          service: serviceName,
          barber: item?.target_type === 'pack' ? 'Package' : 'Service',
          time: formatReservationTime(item?.date, item?.time),
          duration,
        };
      })
      .slice(0, 6);
  }, [reservations]);

  const stats = useMemo(() => {
    const rows = Array.isArray(reservations) ? reservations : [];
    const totalRevenue = rows.reduce((sum, item) => {
      if (normalizeStatus(item?.status) !== 'completed') {
        return sum;
      }

      const price = Number(item?.service?.price ?? item?.pack?.price);
      return sum + (Number.isFinite(price) ? price : 0);
    }, 0);

    const now = new Date();
    const today = dateKey(now);

    const todayBookings = rows.filter((item) => {
      const parsed = parseReservationDate(item?.date, item?.time);
      if (!parsed) return false;
      return dateKey(parsed) === today;
    }).length;

    const nextReservation = rows
      .filter((item) => {
        const status = normalizeStatus(item?.status);
        if (status === 'cancelled' || status === 'completed') {
          return false;
        }

        const parsed = parseReservationDate(item?.date, item?.time);
        if (!parsed) return false;
        return parsed.getTime() >= now.getTime();
      })
      .sort((a, b) => {
        const left = parseReservationDate(a?.date, a?.time)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const right = parseReservationDate(b?.date, b?.time)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return left - right;
      })[0];

    const activeSalons = mappedSalons.filter((salon) => salon.status === 'Active').length;

    return {
      revenue: formatCurrency(totalRevenue),
      activeSalons,
      totalSalons: mappedSalons.length,
      todayBookings,
      nextBookingLabel: nextReservation
        ? formatReservationTime(nextReservation?.date, nextReservation?.time)
        : null,
    };
  }, [mappedSalons, reservations]);

  const refreshDashboard = () => {
    dispatch(fetchOwnerSalons());
    dispatch(fetchMyReservations());
  };

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Dashboard Overview</h2>
          <p className="text-slate-500">This overview is available for owners. Your role-focused data is available in the Reservations section.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 space-y-8 max-w-[1400px] mx-auto"
    >
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          label="Completed Revenue"
          value={stats.revenue}
          subtitle="From completed reservations"
          icon={DollarSign}
        />
        <StatCard
          label="Active Salons"
          value={String(stats.activeSalons)}
          subtitle={`${stats.totalSalons} total location(s)`}
          icon={Store}
        />
        <StatCard
          label="Today's Bookings"
          value={String(stats.todayBookings)}
          subtitle={stats.nextBookingLabel ? `Next: ${stats.nextBookingLabel}` : 'No upcoming booking'}
          icon={Calendar}
        />
      </section>

      <section>
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-2xl font-bold">My Salons</h2>
            <p className="text-slate-500 text-sm">Manage and monitor your barbershop locations.</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/my-profile/salons')}
            className="text-primary font-bold text-sm hover:underline flex items-center gap-1"
          >
            View All Locations
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {salonsLoading && mappedSalons.length === 0 && (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-6 text-sm text-slate-500">
              Loading salons...
            </div>
          )}

          {!salonsLoading && mappedSalons.length === 0 && (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-6">
              <p className="text-sm font-semibold text-slate-700">No salons found yet.</p>
              <p className="text-xs text-slate-500 mt-1">Create your first salon location to start receiving reservations.</p>
              {salonsError && <p className="text-xs text-red-600 mt-2">{salonsError}</p>}
            </div>
          )}

          {mappedSalons.slice(0, 3).map((salon, i) => (
            <motion.div
              key={salon.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
            >
              <SalonCard {...salon} onManageClick={() => navigate('/my-profile/salons')} />
            </motion.div>
          ))}

          <button
            type="button"
            onClick={() => navigate('/my-profile/salons/add')}
            className="bg-primary/5 rounded-2xl border-2 border-dashed border-primary/20 flex flex-col items-center justify-center p-8 min-h-[350px] text-center hover:bg-primary/10 transition-colors group cursor-pointer"
          >
            <div className="w-16 h-16 bg-white rounded-full shadow-lg shadow-primary/5 flex items-center justify-center text-primary mb-4 group-hover:scale-110 transition-transform">
              <PlusCircle className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-primary">Add New Location</h4>
            <p className="text-slate-500 text-xs mt-2 max-w-[200px]">Expand your business by adding a new salon branch to your dashboard.</p>
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-50 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
          <div>
            <h2 className="text-xl font-bold">Recent Reservations</h2>
            <p className="text-slate-500 text-xs mt-1">Latest reservation activity across your salons.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={refreshDashboard}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => navigate('/my-profile/reservations')}
              className="px-4 py-2 bg-primary/10 text-primary rounded-xl text-xs font-bold hover:bg-primary/20 transition-colors"
            >
              Manage
            </button>
          </div>
        </div>

        {reservationsLoading && recentReservations.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">Loading reservations...</div>
        ) : recentReservations.length === 0 ? (
          <div className="p-6">
            <p className="text-sm font-semibold text-slate-700">No reservations yet.</p>
            <p className="text-xs text-slate-500 mt-1">Reservations for your services and packages will appear here.</p>
            {reservationsError && <p className="text-xs text-red-600 mt-2">{reservationsError}</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Client</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Salon Location</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Service & Type</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Time</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentReservations.map((reservation) => (
                  <ReservationRow
                    key={reservation.id}
                    client={reservation.client}
                    location={reservation.location}
                    service={reservation.service}
                    barber={reservation.barber}
                    time={reservation.time}
                    duration={reservation.duration}
                    status={reservation.status}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 text-center border-t border-slate-100 bg-slate-50/30">
          <button
            type="button"
            onClick={() => navigate('/my-profile/reservations')}
            className="text-primary text-xs font-bold hover:underline"
          >
            See full schedule
          </button>
        </div>
      </section>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => navigate('/my-profile/salons')}
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl shadow-primary/40 flex items-center justify-center z-50 group transition-all"
      >
        <PlusCircle className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" />
      </motion.button>
    </motion.div>
  );
}
