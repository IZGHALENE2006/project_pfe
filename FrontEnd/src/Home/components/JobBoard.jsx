import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, ChevronDown, Clock, MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { ensureCityOption } from '../../utils/moroccoCities';

const CONTRACT_FILTERS = ['All', 'Full-time', 'Part-time', 'Commission', 'Internship'];
const EXPERIENCE_FILTERS = ['All', 'Senior', 'Mid-Level', 'Junior'];

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const normalizeStatus = (value) => String(value ?? '').trim().toLowerCase();

const formatSalary = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'Salary not specified';
  return `${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(parsed)} / month`;
};

const getInitials = (title) => {
  const parts = String(title ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'JB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

function JobBoardCard({ offer, index, onView }) {
  const isOpen = normalizeStatus(offer?.status) !== 'closed';
  const title = String(offer?.title ?? '').trim() || 'Untitled Offer';
  const salonName = String(offer?.salon?.salon_name ?? '').trim() || 'Salon Opportunity';
  const city = String(offer?.salon?.city ?? offer?.city ?? '').trim();
  const address = String(offer?.salon?.address ?? offer?.address ?? '').trim();
  const location = [address, city].filter(Boolean).join(', ') || 'Location not specified';
  const salary = formatSalary(offer?.salary);
  const experience = String(offer?.experience ?? '').trim() || 'Experience not specified';
  const schedule = String(offer?.work_hours ?? '').trim() || 'Schedule not specified';
  const contractType = String(offer?.contract_type ?? '').trim() || 'Not specified';
  const applicationsCount = parseCount(offer?.demandes_count);
  const tags = Array.isArray(offer?.skills)
    ? offer.skills.map((item) => String(item ?? '').trim()).filter(Boolean)
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="bg-white p-6 rounded-xl job-card-shadow border border-transparent hover:border-primary/20 transition-all group flex flex-col h-full"
    >
      <div className="flex justify-between items-start mb-6">
        <div className="flex gap-4">
          <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
            {getInitials(title)}
          </div>
          <div>
            <h3 className="font-display font-semibold text-xl text-on-surface group-hover:text-primary transition-colors">
              {title}
            </h3>
            <p className="text-sm text-on-surface-variant">{salonName}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ring-1 ring-inset ${
            isOpen
              ? 'bg-green-50 text-green-700 ring-green-600/20'
              : 'bg-slate-100 text-slate-600 ring-slate-300/60'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-green-500' : 'bg-slate-500'}`}></span>
          {isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      <div className="space-y-3.5 mb-6 text-on-surface-variant">
        <div className="flex items-center gap-2.5 text-sm">
          <MapPin size={16} className="text-primary/70" />
          {location}
        </div>
        <div className="flex items-center gap-2.5 text-sm">
          <Briefcase size={16} className="text-primary/70" />
          {experience}
        </div>
        <div className="flex items-center gap-2.5 text-sm">
          <Clock size={16} className="text-primary/70" />
          {schedule}
        </div>
        <div className="text-sm font-semibold text-primary">{salary}</div>
      </div>

      <div className="flex flex-wrap gap-2 mb-8 mt-auto">
        {(tags.length > 0 ? tags : ['General']).map((tag) => (
          <span
            key={tag}
            className="px-2.5 py-1 rounded bg-surface-container text-on-surface-variant text-xs font-medium"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="pt-5 border-t border-outline-variant/30 flex items-center justify-between gap-4">
        <span className="px-3 py-1 rounded text-xs font-semibold bg-primary/10 text-primary">
          {contractType}
        </span>
        <button
          type="button"
          onClick={() => onView?.(offer?.id, offer)}
          className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-[#003f9b] transition-colors"
        >
          View Offer
        </button>
      </div>
      <span className="mt-3 block text-xs font-semibold text-on-surface-variant">
        {applicationsCount} applications
      </span>
    </motion.div>
  );
}

export default function JobBoard() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchValue, setSearchValue] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [contractFilter, setContractFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');

  useEffect(() => {
    let cancelled = false;

    const loadOffers = async () => {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get('/offers');
        if (cancelled) return;
        setOffers(Array.isArray(data?.offers) ? data.offers : []);
      } catch (requestError) {
        if (cancelled) return;
        const message =
          requestError?.response?.data?.message || 'Failed to load job offers.';
        setError(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadOffers();

    return () => {
      cancelled = true;
    };
  }, []);

  const cityOptions = useMemo(() => {
    return ensureCityOption(cityFilter);
  }, [cityFilter]);

  const filteredOffers = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return (Array.isArray(offers) ? offers : []).filter((offer) => {
      const title = String(offer?.title ?? '').toLowerCase();
      const salonName = String(offer?.salon?.salon_name ?? '').toLowerCase();
      const city = String(offer?.salon?.city ?? offer?.city ?? '').toLowerCase();
      const address = String(offer?.salon?.address ?? offer?.address ?? '').toLowerCase();
      const contractType = String(offer?.contract_type ?? '').toLowerCase();
      const experience = String(offer?.experience ?? '').toLowerCase();

      const matchesSearch =
        !normalizedSearch ||
        title.includes(normalizedSearch) ||
        salonName.includes(normalizedSearch) ||
        city.includes(normalizedSearch) ||
        address.includes(normalizedSearch);

      const matchesCity = !cityFilter || city === cityFilter.toLowerCase();
      const matchesContract =
        contractFilter === 'All' || contractType === contractFilter.toLowerCase();
      const matchesExperience =
        experienceFilter === 'All' || experience.includes(experienceFilter.toLowerCase());

      return matchesSearch && matchesCity && matchesContract && matchesExperience;
    });
  }, [cityFilter, contractFilter, experienceFilter, offers, searchValue]);

  const handleViewOffer = (offerId, offer) => {
    const id = String(offerId ?? '').trim();
    if (!id) return;
    navigate(`/offer/${id}`, { state: { offer } });
  };

  return (
    <div className="p-8 space-y-8 max-w-[1400px] mx-auto">
      <header>
        <h1 className="text-4xl font-display font-bold text-on-surface mb-2 tracking-tight">Job Board</h1>
        <p className="text-lg text-on-surface-variant max-w-3xl">
          Browse open salon opportunities across all cities.
        </p>
      </header>

      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-white p-4 rounded-xl job-card-shadow ring-1 ring-black/5">
          <div className="lg:col-span-5 relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors"
              size={20}
            />
            <input
              type="text"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search job offers..."
              className="w-full h-14 pl-12 pr-4 rounded-lg bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none text-base transition-all placeholder:text-on-surface-variant/50"
            />
          </div>

          <div className="lg:col-span-3 relative">
            <select
              value={cityFilter}
              onChange={(event) => setCityFilter(event.target.value)}
              className="w-full h-14 px-4 pr-10 rounded-lg bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none appearance-none text-base cursor-pointer"
            >
              <option value="">All cities</option>
              {cityOptions.map((cityName) => (
                <option key={cityName} value={cityName}>
                  {cityName}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              size={18}
            />
          </div>

          <div className="lg:col-span-2 relative">
            <select
              value={contractFilter}
              onChange={(event) => setContractFilter(event.target.value)}
              className="w-full h-14 px-4 pr-10 rounded-lg bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none appearance-none text-base cursor-pointer"
            >
              {CONTRACT_FILTERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              size={18}
            />
          </div>

          <div className="lg:col-span-2 relative">
            <select
              value={experienceFilter}
              onChange={(event) => setExperienceFilter(event.target.value)}
              className="w-full h-14 px-4 pr-10 rounded-lg bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none appearance-none text-base cursor-pointer"
            >
              {EXPERIENCE_FILTERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              size={18}
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading && filteredOffers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-8 text-center text-sm text-slate-500">
          Loading offers...
        </div>
      ) : filteredOffers.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 bg-surface-container rounded-full flex items-center justify-center mb-6">
            <Search size={32} className="text-on-surface-variant/40" />
          </div>
          <h2 className="text-2xl font-display font-bold text-on-surface mb-2">No job offers found</h2>
          <p className="text-on-surface-variant mb-8 max-w-sm">
            Try adjusting your filters to explore more opportunities.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchValue('');
              setCityFilter('');
              setContractFilter('All');
              setExperienceFilter('All');
            }}
            className="px-8 py-3 rounded-lg bg-primary/10 text-primary font-bold hover:bg-primary/20 transition-colors"
          >
            Clear All Filters
          </button>
        </motion.div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredOffers.map((offer, index) => (
            <JobBoardCard
              key={String(offer?.id ?? index)}
              offer={offer}
              index={index}
              onView={handleViewOffer}
            />
          ))}
        </section>
      )}
    </div>
  );
}
