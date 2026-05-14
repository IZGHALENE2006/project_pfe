import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Briefcase, Clock, Calendar } from 'lucide-react';
import { useSelector } from 'react-redux';
import { JobHero, InfoSection, SalonCard, ApplyForm } from './JobComponents';
import { Footer } from './Layout';
import api from '../../services/api';
import { optimizeImageFileToDataUrl } from '../../utils/imageUtils';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const formatSalaryLabel = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'Salary not specified';

  return `${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(parsed)} / month`;
};

const formatSalaryRangeText = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'Not specified';

  const minimum = Math.max(0, Math.round(parsed * 0.9));
  const maximum = Math.max(minimum, Math.round(parsed * 1.1));

  return `${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(minimum)} - ${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(maximum)}`;
};

const normalizeStatus = (value) => {
  return String(value ?? '').trim().toLowerCase() === 'closed' ? 'Closed' : 'Open';
};

const normalizeDemandeStatus = (value) => {
  const status = String(value ?? '').trim().toLowerCase();
  if (status === 'accepted' || status === 'rejected') return status;
  return 'pending';
};

const titleCase = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return '';

  return text
    .split(/[\s_-]+/)
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1).toLowerCase()}` : ''))
    .join(' ');
};

const formatRatingLabel = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 'New';
  return parsed.toFixed(1);
};

const toValidCount = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;
};

export default function JobOfferDetails() {
  const navigate = useNavigate();
  const authToken = useSelector((state) => state.auth?.token);
  const authRole = String(useSelector((state) => state.auth?.user?.role) ?? '').toLowerCase();
  const { offerId } = useParams();
  const location = useLocation();
  const navigationOffer = location?.state?.offer;
  const isNavigationOfferMatch =
    navigationOffer && String(navigationOffer?.id ?? '') === String(offerId ?? '');

  const [offer, setOffer] = useState(isNavigationOfferMatch ? navigationOffer : null);
  const [loading, setLoading] = useState(!isNavigationOfferMatch);
  const [error, setError] = useState('');
  const [applicationValues, setApplicationValues] = useState({
    message: '',
    phone: '',
    image: '',
    imageName: '',
  });
  const [isSubmittingApplication, setIsSubmittingApplication] = useState(false);
  const [isCancellingApplication, setIsCancellingApplication] = useState(false);
  const [myDemande, setMyDemande] = useState(null);
  const [myDemandeLoading, setMyDemandeLoading] = useState(false);
  const [myDemandeCanCancel, setMyDemandeCanCancel] = useState(false);
  const [applicationFeedback, setApplicationFeedback] = useState({
    type: '',
    message: '',
  });
  const [salonReviewStats, setSalonReviewStats] = useState({
    ratingLabel: 'New',
    reviewsCount: 0,
  });

  useEffect(() => {
    let cancelled = false;

    const loadOffer = async () => {
      if (isNavigationOfferMatch) {
        setOffer(navigationOffer);
        setError('');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const { data } = await api.get('/offers');
        if (cancelled) return;

        const offers = Array.isArray(data?.offers) ? data.offers : [];
        const foundOffer =
          offers.find((item) => String(item?.id ?? '') === String(offerId ?? '')) || null;

        if (!foundOffer) {
          setOffer(null);
          setError('Offer not found or unavailable.');
          return;
        }

        setOffer(foundOffer);
      } catch (requestError) {
        if (cancelled) return;
        const message = requestError?.response?.data?.message || 'Failed to load offer details.';
        setError(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadOffer();

    return () => {
      cancelled = true;
    };
  }, [isNavigationOfferMatch, navigationOffer, offerId]);

  useEffect(() => {
    let cancelled = false;

    const salonId = Number(offer?.salon?.id ?? 0);
    const fallbackCount = toValidCount(offer?.salon?.reviews_count);
    const fallbackAverage = Number(offer?.salon?.reviews_avg_rating ?? 0);

    const applyFallbackStats = () => {
      if (cancelled) return;
      setSalonReviewStats({
        ratingLabel: formatRatingLabel(fallbackAverage),
        reviewsCount: fallbackCount,
      });
    };

    if (!Number.isFinite(salonId) || salonId <= 0) {
      setSalonReviewStats({
        ratingLabel: 'New',
        reviewsCount: 0,
      });
      return () => {
        cancelled = true;
      };
    }

    applyFallbackStats();

    const loadSalonReviews = async () => {
      try {
        const { data } = await api.get(`/salons/${salonId}/reviews`);
        if (cancelled) return;

        const reviews = Array.isArray(data?.reviews) ? data.reviews : [];
        if (reviews.length === 0) {
          applyFallbackStats();
          return;
        }

        const ratings = reviews
          .map((review) => Number(review?.rating))
          .filter((ratingValue) => Number.isFinite(ratingValue) && ratingValue > 0);
        const average =
          ratings.length > 0
            ? ratings.reduce((sum, ratingValue) => sum + ratingValue, 0) / ratings.length
            : 0;

        setSalonReviewStats({
          ratingLabel: formatRatingLabel(average),
          reviewsCount: reviews.length,
        });
      } catch {
        applyFallbackStats();
      }
    };

    loadSalonReviews();

    return () => {
      cancelled = true;
    };
  }, [offer?.salon?.id, offer?.salon?.reviews_avg_rating, offer?.salon?.reviews_count]);

  const viewModel = useMemo(() => {
    if (!offer) return null;

    const salonId = Number(offer?.salon?.id ?? 0);
    const salonOwnerId = Number(offer?.salon?.owner_id ?? 0);
    const salonName = String(offer?.salon?.salon_name ?? '').trim() || 'Salon Opportunity';
    const city = String(offer?.salon?.city ?? offer?.city ?? '').trim();
    const address = String(offer?.salon?.address ?? offer?.address ?? '').trim();
    const salonDescription = String(offer?.salon?.description ?? '').trim();
    const salonCoverImage = resolveMediaUrl(String(offer?.salon?.cover_image ?? '').trim(), '');
    const salonViewPath =
      Number.isFinite(salonId) && salonId > 0 && Number.isFinite(salonOwnerId) && salonOwnerId > 0
        ? `/salon/${salonOwnerId}/${salonId}`
        : null;
    const locationText = [address, city].filter(Boolean).join(', ') || 'Location not specified';
    const description = String(offer?.description ?? '').trim() || 'No description provided.';
    const contractType = String(offer?.contract_type ?? '').trim() || 'Not specified';
    const experience = String(offer?.experience ?? '').trim() || 'Experience not specified';
    const scheduleHours = String(offer?.work_hours ?? '').trim() || 'Not specified';
    const workDays = Array.isArray(offer?.work_days)
      ? offer.work_days.map((day) => titleCase(day)).filter(Boolean)
      : [];
    const skills = Array.isArray(offer?.skills)
      ? offer.skills.map((skill) => String(skill ?? '').trim()).filter(Boolean)
      : [];
    const salaryLabel = formatSalaryLabel(offer?.salary);
    const salaryBase = formatSalaryRangeText(offer?.salary);
    const title = String(offer?.title ?? '').trim() || 'Untitled Offer';

    return {
      job: {
        id: String(offer?.id ?? ''),
        title,
        status: normalizeStatus(offer?.status),
        type: contractType,
        salon: {
          name: salonName,
          location: locationText,
          rating: salonReviewStats.ratingLabel,
          reviewsCount: salonReviewStats.reviewsCount,
          description: salonDescription || 'No salon description provided yet.',
          imageUrl: salonCoverImage ||
            'https://lh3.googleusercontent.com/aida-public/AB6AXuAGpg5UgLkl11tu4EhYYuN0H3mtbMFVsSAKxVu-ked61jr_nTjcrEYqraCevQr-IqJN07tK85rdlgA9kgmRtGltFC_AAs8_TDRHNeELqUtPqxvQl1KHaWMJjf0pWgubTra6Rc-y25FgVKlPpTn4VitkGsqHsQVtGbl6Nj0GvYyj3ak5FQItqyIqzBPp8SKCxZGDtcxRUhZymtmyfO9-JZE0HIIKWELB5HF1iR8sF3wdsHUwzMztD5IfhHzJ_hXN_OWszTgj_uGJt2s',
          viewPath: salonViewPath,
        },
        salary: {
          label: salaryLabel,
        },
        description,
        requirements: {
          experience,
          skills: skills.length > 0 ? skills : ['General'],
        },
        schedule: {
          days: workDays.length > 0 ? workDays.join(' - ') : 'Not specified',
          dayNotes: workDays.length > 0 ? `${workDays.length} day(s) selected` : 'Days not specified',
          hours: scheduleHours,
          notes: 'Work hours as provided by salon owner',
        },
        details: {
          contractType,
          salaryBase,
          commission: 'Not specified',
          benefits: 'Not specified',
        },
      },
      city,
      locationText,
    };
  }, [offer, salonReviewStats.ratingLabel, salonReviewStats.reviewsCount]);

  const hasKnownRole = authRole !== '';
  const isAllowedApplicantRole = authRole === 'freelancer' || authRole === 'client';
  const hasApplicantSession = Boolean(authToken) && (!hasKnownRole || isAllowedApplicantRole);
  const canApply =
    hasApplicantSession &&
    Boolean(offer?.id);
  const applyBlockedMessage = !authToken
    ? 'Please log in to submit an application.'
    : hasKnownRole && !isAllowedApplicantRole
      ? 'Only freelancer and client accounts can submit applications.'
      : '';
  const demandeStatus = normalizeDemandeStatus(myDemande?.status);
  const hasExistingDemande = Boolean(myDemande?.id);
  const isPendingDemande = hasExistingDemande && demandeStatus === 'pending';
  const isProcessedDemande = hasExistingDemande && !isPendingDemande;
  const canCancelDemande = isPendingDemande && myDemandeCanCancel;
  const demandeImage = resolveMediaUrl(String(myDemande?.image ?? '').trim(), '');

  useEffect(() => {
    let cancelled = false;

    const loadMyDemande = async () => {
      if (!hasApplicantSession || !offerId) {
        setMyDemande(null);
        setMyDemandeCanCancel(false);
        setMyDemandeLoading(false);
        return;
      }

      setMyDemandeLoading(true);

      try {
        const { data } = await api.get(`/offers/${offerId}/my-demande`);
        if (cancelled) return;
        setMyDemande(data?.demande ?? null);
        setMyDemandeCanCancel(Boolean(data?.can_cancel));
      } catch {
        if (cancelled) return;
        setMyDemande(null);
        setMyDemandeCanCancel(false);
      } finally {
        if (!cancelled) {
          setMyDemandeLoading(false);
        }
      }
    };

    loadMyDemande();

    return () => {
      cancelled = true;
    };
  }, [hasApplicantSession, offerId]);

  const handleApplicationMessageChange = (value) => {
    setApplicationValues((previous) => ({
      ...previous,
      message: value,
    }));
    if (applicationFeedback.message) {
      setApplicationFeedback({ type: '', message: '' });
    }
  };

  const handleApplicationPhoneChange = (value) => {
    setApplicationValues((previous) => ({
      ...previous,
      phone: value,
    }));
    if (applicationFeedback.message) {
      setApplicationFeedback({ type: '', message: '' });
    }
  };

  const handleApplicationImageSelect = async (file) => {
    if (!file) {
      setApplicationValues((previous) => ({
        ...previous,
        image: '',
        imageName: '',
      }));
      return;
    }

    if (!file.type.startsWith('image/')) {
      setApplicationFeedback({
        type: 'error',
        message: 'Please upload an image file.',
      });
      return;
    }

    try {
      const optimized = await optimizeImageFileToDataUrl(file, {
        maxWidth: 1400,
        maxHeight: 1400,
        quality: 0.85,
      });

      setApplicationValues((previous) => ({
        ...previous,
        image: typeof optimized === 'string' ? optimized : '',
        imageName: file.name || 'attachment',
      }));
      setApplicationFeedback({ type: '', message: '' });
    } catch {
      setApplicationFeedback({
        type: 'error',
        message: 'Unable to read selected image.',
      });
    }
  };

  const handleSubmitApplication = async (event) => {
    event.preventDefault();

    if (!offer?.id) return;

    if (!canApply) {
      setApplicationFeedback({
        type: 'error',
        message: applyBlockedMessage || 'You are not allowed to submit this application.',
      });
      return;
    }

    if (isPendingDemande) {
      setApplicationFeedback({
        type: 'error',
        message: 'You already have a pending application for this offer.',
      });
      return;
    }

    setIsSubmittingApplication(true);
    setApplicationFeedback({ type: '', message: '' });

    try {
      const payload = {
        message: String(applicationValues.message ?? '').trim() || null,
        phone: String(applicationValues.phone ?? '').trim() || null,
        image: applicationValues.image || null,
      };

      const { data } = await api.post(`/offers/${offer.id}/demandes`, payload);

      if (data?.offer) {
        setOffer(data.offer);
      }

      if (data?.demande) {
        setMyDemande(data.demande);
        setMyDemandeCanCancel(normalizeDemandeStatus(data.demande?.status) === 'pending');
      }

      setApplicationFeedback({
        type: 'success',
        message: data?.message || 'Application submitted successfully.',
      });

      setApplicationValues((previous) => ({
        ...previous,
        message: '',
        image: '',
        imageName: '',
      }));
    } catch (requestError) {
      const responseMessage =
        requestError?.response?.data?.message ||
        (requestError?.response?.data?.errors
          ? Object.values(requestError.response.data.errors).flat().join(' ')
          : '');

      setApplicationFeedback({
        type: 'error',
        message: responseMessage || 'Failed to submit application.',
      });
    } finally {
      setIsSubmittingApplication(false);
    }
  };

  const handleCancelApplication = async () => {
    if (!offer?.id || !canCancelDemande) return;

    setIsCancellingApplication(true);
    setApplicationFeedback({ type: '', message: '' });

    try {
      const { data } = await api.delete(`/offers/${offer.id}/demandes/my`);

      if (data?.offer) {
        setOffer(data.offer);
      }

      setMyDemande(null);
      setMyDemandeCanCancel(false);
      setApplicationValues((previous) => ({
        ...previous,
        image: '',
        imageName: '',
      }));
      setApplicationFeedback({
        type: 'success',
        message: data?.message || 'Application cancelled successfully.',
      });
    } catch (requestError) {
      const responseMessage =
        requestError?.response?.data?.message ||
        (requestError?.response?.data?.errors
          ? Object.values(requestError.response.data.errors).flat().join(' ')
          : '');

      setApplicationFeedback({
        type: 'error',
        message: responseMessage || 'Unable to cancel application.',
      });
    } finally {
      setIsCancellingApplication(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="flex-grow pt-28 md:pt-32 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-container-max mx-auto">
          <div className="flex items-center gap-2 text-sm text-on-surface-variant mb-6">
            <Link to="/offer" className="hover:text-primary cursor-pointer">
              Job Board
            </Link>
            <ChevronRight className="w-4 h-4" />
            <span className="hover:text-primary cursor-pointer">
              {viewModel?.city || 'City'}
            </span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-on-surface font-semibold">
              {viewModel?.job?.title || 'Offer'}
            </span>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl border border-slate-100 p-8 text-center text-sm text-slate-500">
              Loading offer details...
            </div>
          ) : error && !viewModel ? (
            <div className="bg-white rounded-xl border border-red-100 p-8 text-center space-y-4">
              <p className="text-sm font-semibold text-red-700">{error}</p>
              <Link
                to="/offer"
                className="inline-flex px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-semibold text-sm hover:bg-surface transition-colors"
              >
                Back to Job Board
              </Link>
            </div>
          ) : (
            viewModel && (
              <>
                <JobHero job={viewModel.job} />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    <InfoSection title="Job Description">
                      <div className="text-on-surface-variant leading-relaxed space-y-4 font-normal text-lg">
                        {viewModel.job.description.split('\n\n').map((paragraph, index) => (
                          <p key={`${paragraph.slice(0, 24)}-${index}`}>{paragraph}</p>
                        ))}
                      </div>
                    </InfoSection>

                    <InfoSection title="Requirements">
                      <div className="space-y-8">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                            <Briefcase className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-on-surface">Experience Required</p>
                            <p className="text-on-surface-variant">{viewModel.job.requirements.experience}</p>
                          </div>
                        </div>

                        <div>
                          <p className="font-bold text-on-surface mb-4">Technical Skills</p>
                          <div className="flex flex-wrap gap-3">
                            {viewModel.job.requirements.skills.map((skill) => (
                              <span
                                key={skill}
                                className="px-4 py-2 rounded-lg bg-white border border-outline-variant text-primary font-bold text-sm hover:border-primary transition-all cursor-default"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </InfoSection>

                    <InfoSection title="Schedule & Work Hours">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-xl border border-outline-variant group hover:border-primary transition-all">
                          <div className="flex items-center gap-2 mb-4 text-outline group-hover:text-primary transition-colors">
                            <Calendar className="w-4 h-4" />
                            <p className="text-[10px] font-extrabold uppercase tracking-widest">Work Days</p>
                          </div>
                          <p className="text-2xl font-display font-bold text-on-surface">{viewModel.job.schedule.days}</p>
                          <p className="text-sm text-on-surface-variant mt-1">{viewModel.job.schedule.dayNotes}</p>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-outline-variant group hover:border-primary transition-all">
                          <div className="flex items-center gap-2 mb-4 text-outline group-hover:text-primary transition-colors">
                            <Clock className="w-4 h-4" />
                            <p className="text-[10px] font-extrabold uppercase tracking-widest">Work Hours</p>
                          </div>
                          <p className="text-2xl font-display font-bold text-on-surface">{viewModel.job.schedule.hours}</p>
                          <p className="text-sm text-on-surface-variant mt-1">{viewModel.job.schedule.notes}</p>
                        </div>
                      </div>
                    </InfoSection>

                    <InfoSection title="Employment Details">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                        {[
                          { label: 'Contract Type', value: viewModel.job.details.contractType },
                          { label: 'Salary Base', value: viewModel.job.details.salaryBase },
                          { label: 'Commission', value: viewModel.job.details.commission },
                          { label: 'Benefits', value: viewModel.job.details.benefits },
                        ].map((item, index) => (
                          <div
                            key={`${item.label}-${index}`}
                            className="flex items-center justify-between py-4 border-b border-outline-variant last:border-0 md:last:border-b"
                          >
                            <span className="text-on-surface-variant font-medium">{item.label}</span>
                            <span className="text-on-surface font-bold">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </InfoSection>
                  </div>

                  <aside className="space-y-8">
                    <SalonCard
                      salon={viewModel.job.salon}
                      onView={() => {
                        const targetPath = String(viewModel?.job?.salon?.viewPath ?? '').trim();
                        if (!targetPath) return;
                        navigate(targetPath);
                      }}
                    />
                    {myDemandeLoading ? (
                      <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-soft border border-surface-container text-sm text-on-surface-variant">
                        Checking your application status...
                      </div>
                    ) : hasExistingDemande ? (
                      <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-soft border border-surface-container space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-xl font-display font-bold text-on-surface">Application Status</h3>
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                              demandeStatus === 'accepted'
                                ? 'bg-emerald-100 text-emerald-700'
                                : demandeStatus === 'rejected'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {demandeStatus}
                          </span>
                        </div>

                        <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-3 space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-outline">Message</p>
                          <p className="text-sm text-on-surface-variant whitespace-pre-line">
                            {String(myDemande?.message ?? '').trim() || 'No message added.'}
                          </p>
                        </div>

                        {String(myDemande?.phone ?? '').trim() && (
                          <p className="text-xs text-on-surface-variant">
                            Phone: {String(myDemande?.phone ?? '').trim()}
                          </p>
                        )}

                        {demandeImage && (
                          <a
                            href={demandeImage}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex rounded-lg border border-outline-variant/40 overflow-hidden"
                          >
                            <img src={demandeImage} alt="Application attachment" className="w-20 h-20 object-cover" />
                          </a>
                        )}

                        {canCancelDemande ? (
                          <button
                            type="button"
                            onClick={handleCancelApplication}
                            disabled={isCancellingApplication}
                            className="w-full h-11 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-sm hover:bg-rose-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {isCancellingApplication ? 'Cancelling...' : 'Cancel Application'}
                          </button>
                        ) : isProcessedDemande ? (
                          <p className="text-xs text-on-surface-variant">
                            Your application has already been reviewed by the owner.
                          </p>
                        ) : null}

                        {applicationFeedback.message ? (
                          <div
                            className={`text-xs font-semibold px-3 py-2 rounded-lg ${
                              applicationFeedback.type === 'error'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {applicationFeedback.message}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <ApplyForm
                        formValues={applicationValues}
                        onMessageChange={handleApplicationMessageChange}
                        onPhoneChange={handleApplicationPhoneChange}
                        onImageSelect={handleApplicationImageSelect}
                        onSubmit={handleSubmitApplication}
                        submitting={isSubmittingApplication}
                        disabled={!canApply}
                        feedbackMessage={applicationFeedback.message || applyBlockedMessage}
                        feedbackType={applicationFeedback.message ? applicationFeedback.type : 'error'}
                      />
                    )}
                  </aside>
                </div>
              </>
            )
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
