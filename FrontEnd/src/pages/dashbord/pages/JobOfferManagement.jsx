import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  clearOfferDetails,
  fetchOwnerOfferDetails,
  updateOwnerDemandeStatus,
} from '../../../slices/offersSlice';
import { normalizeRole } from '../../../utils/dashboardPath';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

const APPLICATION_STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-700',
  accepted: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
};

const OFFER_STATUS_STYLES = {
  open: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-slate-200 text-slate-700',
};

const normalizeApplicationStatus = (value) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'accepted' || normalized === 'rejected') return normalized;
  return 'pending';
};

const normalizeOfferStatus = (value) => {
  return String(value ?? '').trim().toLowerCase() === 'closed' ? 'closed' : 'open';
};

const formatSalary = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'Not specified';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(parsed);
};

const formatDateTime = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';

  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getInitials = (value) => {
  const words = String(value ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'N';

  return (words[0][0] ?? 'N').toUpperCase();
};

const titleCase = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return '';

  return text
    .split(/[\s_-]+/)
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1).toLowerCase()}` : ''))
    .join(' ');
};

const DETAIL_TABS = [
  { key: 'details', label: 'Details' },
  { key: 'demandes', label: 'Demandes' },
];

export default function JobOfferManagement() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { offerId } = useParams();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const {
    items,
    offerDetails,
    offerDetailsLoading,
    offerDetailsError,
    offerDetailsId,
    updatingDemande,
    updatingDemandeId,
    updatingDemandeError,
  } = useSelector((state) => state.offers);

  const [activeDetailTab, setActiveDetailTab] = useState('details');
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);

  useEffect(() => {
    if (role !== 'owner') return;
    const id = String(offerId ?? '').trim();
    if (!id) return;
    dispatch(fetchOwnerOfferDetails({ offerId: id }));
  }, [dispatch, offerId, role]);

  useEffect(() => {
    return () => {
      dispatch(clearOfferDetails());
    };
  }, [dispatch]);

  useEffect(() => {
    setActiveDetailTab('details');
    setSelectedApplicationId(null);
  }, [offerId]);

  const offer = useMemo(() => {
    const id = String(offerId ?? '').trim();
    if (!id) return null;

    if (offerDetails && String(offerDetails?.id ?? '') === id) {
      return offerDetails;
    }

    return (Array.isArray(items) ? items : []).find((item) => String(item?.id ?? '') === id) || null;
  }, [items, offerDetails, offerId]);

  const applications = useMemo(() => {
    return Array.isArray(offer?.demandes) ? offer.demandes : [];
  }, [offer]);

  useEffect(() => {
    if (applications.length === 0) {
      setSelectedApplicationId(null);
      return;
    }

    setSelectedApplicationId((previous) => {
      const exists = applications.some((application) => String(application?.id ?? '') === String(previous ?? ''));
      if (exists) return previous;
      return String(applications[0]?.id ?? '');
    });
  }, [applications]);

  const selectedApplication = useMemo(() => {
    if (applications.length === 0) return null;

    return (
      applications.find((application) => String(application?.id ?? '') === String(selectedApplicationId ?? '')) ||
      applications[0]
    );
  }, [applications, selectedApplicationId]);

  const handleDemandeStatusUpdate = async (nextStatus) => {
    const currentOfferId = String(offer?.id ?? offerId ?? '').trim();
    const currentDemandeId = String(selectedApplication?.id ?? '').trim();
    const status = String(nextStatus ?? '').trim().toLowerCase();

    if (!currentOfferId || !currentDemandeId || !['accepted', 'rejected'].includes(status)) {
      return;
    }

    if (normalizeApplicationStatus(selectedApplication?.status) === status) {
      return;
    }

    await dispatch(
      updateOwnerDemandeStatus({
        offerId: currentOfferId,
        demandeId: currentDemandeId,
        status,
      })
    );
  };

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Offer Details</h2>
          <p className="text-slate-500">Offer management is available for owner accounts only.</p>
          <button
            type="button"
            onClick={() => navigate('/my-profile/offers')}
            className="mt-5 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
          >
            Back to offers
          </button>
        </div>
      </motion.div>
    );
  }

  const status = normalizeOfferStatus(offer?.status);
  const salaryLabel = formatSalary(offer?.salary);
  const locationText =
    [String(offer?.address ?? '').trim(), String(offer?.city ?? '').trim()].filter(Boolean).join(', ') ||
    'Location not set';
  const contractType = String(offer?.contract_type ?? '').trim() || 'Not specified';
  const experience = String(offer?.experience ?? '').trim() || 'Not specified';
  const schedule = String(offer?.work_hours ?? '').trim() || 'Not specified';
  const workDays = Array.isArray(offer?.work_days)
    ? offer.work_days.map((day) => titleCase(day)).filter(Boolean)
    : [];
  const skills = Array.isArray(offer?.skills)
    ? offer.skills.map((skill) => String(skill ?? '').trim()).filter(Boolean)
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-8 max-w-[1400px] mx-auto space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/my-profile/offers')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to offers
          </button>
          <div>
            <h1 className="text-3xl font-bold text-on-surface">
              {String(offer?.title ?? '').trim() || 'Offer details'}
            </h1>
            <p className="text-slate-500 text-sm mt-1">ID #{offer?.id ?? '-'}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center self-start md:self-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
            OFFER_STATUS_STYLES[status] || OFFER_STATUS_STYLES.open
          }`}
        >
          {status}
        </span>
      </div>

      <div className="flex gap-2 border-b border-outline-variant/30 overflow-x-auto">
        {DETAIL_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveDetailTab(tab.key)}
            className={`px-4 py-3 text-sm font-semibold transition-all relative whitespace-nowrap ${
              activeDetailTab === tab.key
                ? 'text-primary border-b-2 border-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            {tab.label}
            {tab.key === 'demandes' && (
              <span className="ml-2 px-1.5 py-0.5 bg-primary text-white text-[10px] rounded-full inline-flex items-center justify-center">
                {applications.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {offerDetailsLoading && String(offerDetailsId ?? '') === String(offerId ?? '') ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-8 text-sm text-slate-500">
          Loading offer details...
        </div>
      ) : offerDetailsError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-sm font-semibold text-rose-700">
          {offerDetailsError}
        </div>
      ) : !offer ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-8">
          <p className="text-sm font-semibold text-slate-700">Offer not found.</p>
          <button
            type="button"
            onClick={() => navigate('/my-profile/offers')}
            className="mt-4 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
          >
            Back to offers
          </button>
        </div>
      ) : activeDetailTab === 'details' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-2xl border border-slate-100 p-6 shadow-[0px_2px_4px_rgba(15,23,42,0.04)]">
              <h2 className="text-lg font-bold text-on-surface">Offer Overview</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Location
                  </p>
                  <p className="font-semibold text-on-surface mt-1">{locationText}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5" />
                    Salary
                  </p>
                  <p className="font-semibold text-on-surface mt-1">
                    {salaryLabel === 'Not specified' ? salaryLabel : `${salaryLabel} / month`}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    Contract / Experience
                  </p>
                  <p className="font-semibold text-on-surface mt-1">{contractType}</p>
                  <p className="text-xs text-slate-500">{experience}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Clock3 className="w-3.5 h-3.5" />
                    Schedule
                  </p>
                  <p className="font-semibold text-on-surface mt-1">{schedule}</p>
                  <p className="text-xs text-slate-500">
                    {workDays.length > 0 ? workDays.join(' - ') : 'Work days not specified'}
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-100 p-6 shadow-[0px_2px_4px_rgba(15,23,42,0.04)]">
              <h2 className="text-lg font-bold text-on-surface">Description</h2>
              <p className="text-sm text-slate-700 mt-3 whitespace-pre-line">
                {String(offer?.description ?? '').trim() || 'No description provided.'}
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {skills.length > 0 ? (
                  skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">No specific skills listed.</span>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0px_2px_4px_rgba(15,23,42,0.04)]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Applications</p>
              <p className="text-3xl font-bold text-on-surface mt-1">{applications.length}</p>
              <p className="text-xs text-slate-500 mt-1">Total demandes on this offer</p>
              {applications.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveDetailTab('demandes')}
                  className="mt-4 w-full h-9 rounded-lg bg-primary text-white text-xs font-bold hover:bg-[#003ea8] transition-colors"
                >
                  Open Demandes
                </button>
              )}
            </div>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {applications.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-sm text-slate-600">
                No applications yet.
              </div>
            ) : (
              applications.map((application, index) => {
                const applicant = application?.applicant ?? {};
                const applicantName = String(applicant?.name ?? '').trim() || 'Unknown applicant';
                const statusKey = normalizeApplicationStatus(application?.status);
                const currentApplicationId = String(application?.id ?? `${applicantName}-${index}`);
                const isActive = String(selectedApplication?.id ?? '') === currentApplicationId;
                const messagePreview = String(application?.message ?? '').trim() || 'No message added.';

                return (
                  <button
                    key={currentApplicationId}
                    type="button"
                    onClick={() => setSelectedApplicationId(currentApplicationId)}
                    className={`w-full text-left rounded-2xl border p-4 transition-all ${
                      isActive
                        ? 'border-primary bg-primary/5 shadow-[0px_2px_8px_rgba(0,74,198,0.12)]'
                        : 'border-slate-100 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-on-surface">{applicantName}</p>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          APPLICATION_STATUS_STYLES[statusKey] || APPLICATION_STATUS_STYLES.pending
                        }`}
                      >
                        {statusKey}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Applied {formatDateTime(application?.created_at)}</p>
                    <p className="text-xs text-slate-600 mt-2">{messagePreview.slice(0, 120)}</p>
                  </button>
                );
              })
            )}
          </div>

          <div className="lg:col-span-7">
            {!selectedApplication ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-6 text-sm text-slate-600">
                Select a demande to view full details.
              </div>
            ) : (
              (() => {
                const applicant = selectedApplication?.applicant ?? {};
                const applicantName = String(applicant?.name ?? '').trim() || 'Unknown applicant';
                const applicantEmail = String(applicant?.email ?? '').trim();
                const applicantPhone =
                  String(selectedApplication?.phone ?? '').trim() || String(applicant?.phone ?? '').trim();
                const applicantAvatar = resolveMediaUrl(String(applicant?.avatar ?? '').trim(), '');
                const applicationImage = resolveMediaUrl(String(selectedApplication?.image ?? '').trim(), '');
                const statusKey = normalizeApplicationStatus(selectedApplication?.status);
                const selectedDemandeId = String(selectedApplication?.id ?? '');
                const isUpdatingSelected =
                  updatingDemande && String(updatingDemandeId ?? '') === selectedDemandeId;

                return (
                  <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-[0px_2px_4px_rgba(15,23,42,0.04)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-primary/10 text-primary font-bold flex items-center justify-center">
                          {applicantAvatar ? (
                            <img
                              src={applicantAvatar}
                              alt={applicantName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            getInitials(applicantName)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-bold text-on-surface">{applicantName}</p>
                          <p className="text-xs text-slate-500">Applied {formatDateTime(selectedApplication?.created_at)}</p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          APPLICATION_STATUS_STYLES[statusKey] || APPLICATION_STATUS_STYLES.pending
                        }`}
                      >
                        {statusKey}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                      <p className="inline-flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {applicantEmail || 'No email'}
                      </p>
                      <p className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {applicantPhone || 'No phone'}
                      </p>
                    </div>

                    <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Message</p>
                      <p className="text-sm text-slate-700 whitespace-pre-line">
                        {String(selectedApplication?.message ?? '').trim() || 'No message added.'}
                      </p>
                    </div>

                    {applicationImage && (
                      <div className="mt-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Attached Photo
                        </p>
                        <a
                          href={applicationImage}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-lg border border-slate-200 overflow-hidden"
                        >
                          <img
                            src={applicationImage}
                            alt={`${applicantName} attachment`}
                            className="w-28 h-28 object-cover"
                            loading="lazy"
                          />
                        </a>
                      </div>
                    )}

                    <div className="mt-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDemandeStatusUpdate('accepted')}
                        className={`flex-1 h-10 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          statusKey === 'accepted'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200/80 cursor-not-allowed opacity-70'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60 hover:bg-emerald-100'
                        }`}
                        disabled={isUpdatingSelected || statusKey === 'accepted'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {statusKey === 'accepted' ? 'Accepted' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDemandeStatusUpdate('rejected')}
                        className={`flex-1 h-10 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          statusKey === 'rejected'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200/80 cursor-not-allowed opacity-70'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/60 hover:bg-rose-100'
                        }`}
                        disabled={isUpdatingSelected || statusKey === 'rejected'}
                      >
                        <XCircle className="w-4 h-4" />
                        {statusKey === 'rejected' ? 'Rejected' : 'Reject'}
                      </button>
                    </div>
                    {isUpdatingSelected && (
                      <p className="mt-2 text-xs font-semibold text-slate-500">Updating application status...</p>
                    )}
                    {updatingDemandeError && (
                      <p className="mt-2 text-xs font-semibold text-rose-600">{updatingDemandeError}</p>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
