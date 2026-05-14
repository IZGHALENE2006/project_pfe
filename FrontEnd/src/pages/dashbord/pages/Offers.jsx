import { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import JobCard from './JobCard';
import JobModal from './JobModal';
import { fetchOwnerSalons } from '../../../slices/saloneSlice';
import {
  clearOffersFeedback,
  createOwnerOffer,
  deleteOwnerOffer,
  fetchOwnerOffers,
  updateOwnerOffer,
} from '../../../slices/offersSlice';
import { normalizeRole } from '../../../utils/dashboardPath';

const TABS = ['Published Offers', 'Applications'];
const FILTERS = ['All', 'Open', 'Closed'];

const parseCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const normalizeStatus = (value) => {
  return String(value ?? '').trim().toLowerCase() === 'closed' ? 'closed' : 'open';
};

const formatSalary = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'Salary not set';
  return `${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(parsed)} / month`;
};

const formatClosedDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const buildWorkHours = (startTime, endTime) => {
  const start = String(startTime ?? '').trim();
  const end = String(endTime ?? '').trim();
  if (!start || !end) return null;
  return `${start} - ${end}`;
};

export default function Offers() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const ownerSalons = useSelector((state) => state.salon.salons);
  const {
    items,
    loading,
    error,
    creating,
    updating,
    deleting,
    createError,
    updateError,
    deleteError,
  } = useSelector((state) => state.offers);

  const [activeTab, setActiveTab] = useState('Published Offers');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [modalSession, setModalSession] = useState(0);
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [deletingOfferId, setDeletingOfferId] = useState(null);

  useEffect(() => {
    if (role !== 'owner') return;
    dispatch(fetchOwnerOffers());
    dispatch(fetchOwnerSalons());
  }, [dispatch, role]);

  const salonOptions = useMemo(() => {
    return (Array.isArray(ownerSalons) ? ownerSalons : [])
      .map((salon) => ({
        id: String(salon?.id ?? '').trim(),
        name: String(salon?.salon_name ?? '').trim() || 'Salon',
        city: String(salon?.city ?? '').trim(),
        address: String(salon?.address ?? '').trim(),
      }))
      .filter((salon) => salon.id);
  }, [ownerSalons]);
  const hasSalons = salonOptions.length > 0;

  const mappedJobs = useMemo(() => {
    return (Array.isArray(items) ? items : []).map((offer) => {
      const status = normalizeStatus(offer?.status);
      const salonName = String(offer?.salon?.salon_name ?? '').trim();
      const salonCity = String(offer?.salon?.city ?? '').trim();
      const salonAddress = String(offer?.salon?.address ?? '').trim();
      const locationParts = [
        salonAddress || String(offer?.address ?? '').trim(),
        salonCity || String(offer?.city ?? '').trim(),
      ].filter(Boolean);
      const tags = Array.isArray(offer?.skills)
        ? offer.skills.map((skill) => String(skill ?? '').trim()).filter(Boolean)
        : [];

      return {
        id: String(offer?.id ?? ''),
        title: String(offer?.title ?? '').trim() || 'Untitled Offer',
        salonName: salonName || 'Salon not specified',
        status,
        location: locationParts.join(', ') || 'Location not set',
        salary: formatSalary(offer?.salary),
        experience: String(offer?.experience ?? '').trim() || 'Experience not specified',
        schedule: String(offer?.work_hours ?? '').trim() || 'Schedule not set',
        tags: tags.length > 0 ? tags : ['General'],
        applicationsCount: parseCount(offer?.demandes_count),
        applicantsPreviews: [],
        filledBy: status === 'closed' ? 'Position closed' : null,
        filledAt: status === 'closed' ? formatClosedDate(offer?.updated_at) : null,
      };
    });
  }, [items]);

  const filteredJobs = useMemo(() => {
    return mappedJobs.filter((job) => {
      const searchValue = searchQuery.toLowerCase().trim();
      const matchesSearch =
        job.title.toLowerCase().includes(searchValue) || job.location.toLowerCase().includes(searchValue);
      const matchesFilter = filter === 'All' || job.status === filter.toLowerCase();
      const matchesTab = activeTab !== 'Applications' || parseCount(job.applicationsCount) > 0;
      return matchesSearch && matchesFilter && matchesTab;
    });
  }, [activeTab, filter, mappedJobs, searchQuery]);

  const applicationsBadge = useMemo(() => {
    return mappedJobs.reduce((sum, job) => sum + parseCount(job.applicationsCount), 0);
  }, [mappedJobs]);

  const editingOffer = useMemo(() => {
    return (Array.isArray(items) ? items : []).find((offer) => String(offer?.id) === String(editingOfferId)) || null;
  }, [editingOfferId, items]);

  const isSubmitting = creating || updating;
  const feedbackError = createError || updateError || deleteError || error;

  const openCreateModal = () => {
    dispatch(clearOffersFeedback());
    setEditingOfferId(null);
    setModalSession((prev) => prev + 1);
    setActiveTab('Published Offers');
    setIsJobModalOpen(true);
  };

  const openEditModal = (job) => {
    dispatch(clearOffersFeedback());
    setEditingOfferId(job?.id ? String(job.id) : null);
    setModalSession((prev) => prev + 1);
    setActiveTab('Published Offers');
    setIsJobModalOpen(true);
  };

  const closeModal = () => {
    setIsJobModalOpen(false);
    setEditingOfferId(null);
    setActiveTab('Published Offers');
  };

  const openOfferDetails = (job) => {
    const offerId = String(job?.id ?? '');
    if (!offerId) return;

    navigate(`/my-profile/offers/${offerId}`);
  };

  const handleSubmitOffer = async (payload) => {
    const salaryValue = String(payload?.salary ?? '').trim();
    const parsedSalary = salaryValue === '' ? null : Number(salaryValue);
    const salonIdValue = Number(String(payload?.salonId ?? '').trim());

    const requestPayload = {
      title: String(payload?.title ?? '').trim(),
      salon_id: Number.isFinite(salonIdValue) && salonIdValue > 0 ? salonIdValue : null,
      description: String(payload?.description ?? '').trim() || null,
      contract_type: String(payload?.contractType ?? '').trim() || null,
      salary: parsedSalary !== null && Number.isFinite(parsedSalary) ? parsedSalary : null,
      experience: String(payload?.experience ?? '').trim() || null,
      skills: Array.isArray(payload?.skills)
        ? payload.skills.map((item) => String(item ?? '').trim()).filter(Boolean)
        : [],
      work_days: Array.isArray(payload?.days)
        ? payload.days.map((item) => String(item ?? '').trim().toLowerCase()).filter(Boolean)
        : [],
      work_hours: buildWorkHours(payload?.startTime, payload?.endTime),
      status: normalizeStatus(payload?.status),
    };

    dispatch(clearOffersFeedback());

    let action;
    if (editingOfferId) {
      action = await dispatch(
        updateOwnerOffer({
          offerId: editingOfferId,
          payload: requestPayload,
        })
      );
    } else {
      action = await dispatch(
        createOwnerOffer({
          payload: requestPayload,
        })
      );
    }

    const succeeded = updateOwnerOffer.fulfilled.match(action) || createOwnerOffer.fulfilled.match(action);
    if (succeeded) {
      closeModal();
    }
  };

  const handleDeleteOffer = async (job) => {
    const offerId = String(job?.id ?? '');
    if (!offerId || deleting) return;

    const confirmed = window.confirm(`Delete "${job?.title || 'this offer'}"?`);
    if (!confirmed) return;

    setDeletingOfferId(offerId);
    dispatch(clearOffersFeedback());
    await dispatch(deleteOwnerOffer({ offerId }));
    setDeletingOfferId(null);
  };

  const refreshOffers = () => {
    dispatch(fetchOwnerOffers());
  };

  const initialModalData = editingOffer
    ? {
        id: editingOffer.id,
        title: editingOffer.title,
        salon_id: editingOffer.salon_id,
        salon: editingOffer.salon,
        description: editingOffer.description,
        city: editingOffer.city,
        address: editingOffer.address,
        salary: editingOffer.salary,
        experience: editingOffer.experience,
        contract_type: editingOffer.contract_type,
        skills: editingOffer.skills,
        work_days: editingOffer.work_days,
        work_hours: editingOffer.work_hours,
        status: editingOffer.status,
      }
    : null;

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Job Offers</h2>
          <p className="text-slate-500">Offers management is available for owner accounts only.</p>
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
      <section className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl text-on-surface mb-1 font-display font-bold">Job Offers</h1>
          <p className="text-on-surface-variant">Manage your salon job offers and find qualified barbers.</p>
          {!hasSalons && (
            <p className="mt-2 text-xs font-semibold text-rose-600">
              Add a salon first to publish job offers.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={refreshOffers}
          className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </section>

      <section>
        <div className="flex gap-6 border-b border-outline-variant/30 mb-8 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-4 text-sm font-semibold transition-all relative whitespace-nowrap ${
                activeTab === tab
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              {tab}
              {tab === 'Applications' && (
                <span className="ml-2 px-1.5 py-0.5 bg-primary text-white text-[10px] rounded-full inline-flex items-center justify-center">
                  {applicationsBadge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center mb-8">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-4 h-4" />
              <input
                type="text"
                placeholder="Search offers..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="bg-white border border-outline-variant rounded-lg pl-9 pr-4 py-2 text-sm focus:ring-primary focus:border-primary outline-none"
              />
            </div>
            <div className="h-8 w-px bg-outline-variant mx-1"></div>
            {FILTERS.map((currentFilter) => (
              <button
                key={currentFilter}
                type="button"
                onClick={() => setFilter(currentFilter)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                  filter === currentFilter
                    ? 'bg-primary text-white'
                    : 'bg-white border border-outline-variant hover:bg-surface-container text-on-surface-variant'
                }`}
              >
                {currentFilter}
              </button>
            ))}
          </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={!hasSalons}
          className="bg-primary hover:bg-[#003ea8] text-white px-6 py-3 rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
        >
          <Plus size={20} />
          Publish New Offer
        </button>
        </div>

        {feedbackError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {feedbackError}
          </div>
        )}

        {loading && mappedJobs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-100 p-8 text-center text-sm text-slate-500">
            Loading offers...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-100 p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">No matching offers found.</p>
            <p className="text-xs text-slate-500 mt-1">Try another filter or create a new offer.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence>
              {filteredJobs.map((job) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <JobCard
                    job={job}
                    onEdit={openEditModal}
                    onDelete={handleDeleteOffer}
                    onViewDetails={openOfferDetails}
                    deleting={deleting && deletingOfferId === String(job.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      <motion.button
        type="button"
        onClick={openCreateModal}
        disabled={!hasSalons}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-8 right-8 bg-primary w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center z-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus size={28} />
      </motion.button>

      <JobModal
        key={`job-modal-${modalSession}`}
        isOpen={isJobModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmitOffer}
        initialData={initialModalData}
        salonOptions={salonOptions}
        submitting={isSubmitting}
      />
    </motion.div>
  );
}
