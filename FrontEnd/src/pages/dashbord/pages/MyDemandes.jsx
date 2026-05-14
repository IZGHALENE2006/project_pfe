import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { BriefcaseBusiness, CalendarDays, Mail, MapPin, Phone, RefreshCw } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchMyDemandes } from "../../../slices/myDemandesSlice";
import { normalizeRole } from "../../../utils/dashboardPath";
import { resolveMediaUrl } from "../../../utils/mediaUrl";

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

const normalizeStatus = (value) => {
  const status = String(value ?? "").trim().toLowerCase();
  if (status === "accepted" || status === "rejected") return status;
  return "pending";
};

const formatDateTime = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Unknown date";

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function MyDemandes() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const isApplicantRole = role === "client" || role === "freelancer";
  const userEmail = String(useSelector((state) => state.auth.user?.email) ?? "").trim();
  const userPhone = String(useSelector((state) => state.auth.user?.phone) ?? "").trim();
  const { items = [], loading, error } = useSelector((state) => state.myDemandes);

  useEffect(() => {
    if (!isApplicantRole) return;
    dispatch(fetchMyDemandes());
  }, [dispatch, isApplicantRole]);

  const rows = useMemo(() => {
    return (Array.isArray(items) ? items : []).map((demande) => {
      const offer = demande?.offer ?? {};
      const location = [String(offer?.address ?? "").trim(), String(offer?.city ?? "").trim()]
        .filter(Boolean)
        .join(", ") || "Location not specified";

      return {
        id: String(demande?.id ?? ""),
        status: normalizeStatus(demande?.status),
        message: String(demande?.message ?? "").trim() || "No message added.",
        submittedAt: formatDateTime(demande?.created_at),
        phone: String(demande?.phone ?? "").trim() || userPhone || "No phone",
        email: userEmail || "No email",
        image: resolveMediaUrl(String(demande?.image ?? "").trim(), ""),
        offer: {
          id: String(offer?.id ?? ""),
          title: String(offer?.title ?? "").trim() || "Offer",
          location,
        },
        rawOffer: offer,
      };
    });
  }, [items, userEmail, userPhone]);

  if (!isApplicantRole) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">My Demandes</h2>
          <p className="text-slate-500">This section is available for freelancer and client accounts only.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-8 space-y-8 max-w-[1400px] mx-auto">
      <section className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">My Demandes</h1>
          <p className="text-on-surface-variant mt-1">Track all applications you sent to job offers.</p>
        </div>
        <button
          type="button"
          onClick={() => dispatch(fetchMyDemandes())}
          className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </section>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-sm text-slate-500">Loading your demandes...</div>
      ) : error ? (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-8 text-sm font-semibold text-rose-700">{error}</div>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">No demandes yet.</p>
          <p className="text-xs text-slate-500 mt-1">When you apply to offers, they will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <div
              key={row.id}
              className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0px_2px_4px_rgba(15,23,42,0.04)]"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-on-surface">{row.offer.title}</p>
                  <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {row.offer.location}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center self-start px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    STATUS_STYLES[row.status] || STATUS_STYLES.pending
                  }`}
                >
                  {row.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">My Message</p>
                  <p className="text-sm text-slate-700 whitespace-pre-line">{row.message}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Application Info</p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                    {row.submittedAt}
                  </p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1.5 break-all">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {row.email}
                  </p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {row.phone}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {row.image && (
                  <a
                    href={row.image}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-lg border border-slate-200 overflow-hidden"
                  >
                    <img src={row.image} alt="Application attachment" className="w-20 h-20 object-cover" loading="lazy" />
                  </a>
                )}

                {row.offer.id && (
                  <button
                    type="button"
                    onClick={() => navigate(`/offer/${row.offer.id}`, { state: { offer: row.rawOffer } })}
                    className="h-10 px-4 rounded-lg bg-primary text-white text-xs font-bold hover:bg-[#003ea8] transition-colors inline-flex items-center gap-1.5"
                  >
                    <BriefcaseBusiness className="w-4 h-4" />
                    View Offer
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
