import React, { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  Ban,
  CalendarDays,
  CheckCircle,
  Clock,
  Eye,
  Filter,
  History,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Star,
  Store,
  Trash2,
  User,
  X,
} from "lucide-react";
import api from "../../../../services/api";
import { cn } from "../../lib/utils";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../../../utils/mediaUrl";

const toText = (value, fallback = "Non renseigne") => {
  const normalized = String(value ?? "").trim();
  return normalized.length > 0 ? normalized : fallback;
};

const toApproval = (value) => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "approved" || normalized === "rejected" || normalized === "pending") {
    return normalized;
  }

  return "pending";
};

const toFloat = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const countServices = (salon) => {
  const explicitCount = Number(salon?.services_count ?? salon?.servicesCount);
  if (Number.isFinite(explicitCount) && explicitCount >= 0) {
    return explicitCount;
  }

  const services = Array.isArray(salon?.services) ? salon.services : [];
  return services.length;
};

const getBusinessStatus = (salon) => {
  const isOpen = Boolean(salon?.is_open_for_business ?? salon?.is_open);
  return isOpen ? "Open" : "Closed";
};

const getRatingValue = (salon) => {
  const value = toFloat(salon?.reviews_avg_rating ?? salon?.rating_avg);
  return value !== null && value > 0 ? value : null;
};

const formatDateTime = (value) => {
  if (!value) return "Unknown";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

const statusLabel = {
  approved: "Approved",
  pending: "Pending",
  rejected: "Rejected",
};

export default function SalonManagement() {
  const [salons, setSalons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSalon, setSelectedSalon] = useState(null);
  const [activeActionKey, setActiveActionKey] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadSalons = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/superadmin/salons");
        if (cancelled) return;

        setSalons(Array.isArray(response?.data?.salons) ? response.data.salons : []);
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError?.response?.data?.message ||
              "Impossible de charger les salons. Veuillez reessayer."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadSalons();

    return () => {
      cancelled = true;
    };
  }, []);

  const computedStats = useMemo(() => {
    const total = salons.length;
    const pending = salons.filter((salon) => toApproval(salon?.approval_status) === "pending").length;
    const activeNow = salons.filter(
      (salon) =>
        toApproval(salon?.approval_status) === "approved" &&
        Boolean(salon?.is_open_for_business ?? salon?.is_open)
    ).length;

    const ratings = salons
      .map((salon) => getRatingValue(salon))
      .filter((value) => value !== null);

    const avgRating =
      ratings.length > 0
        ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1)
        : "0.0";

    return {
      total,
      pending,
      activeNow,
      avgRating,
    };
  }, [salons]);

  const handleReview = async (salonId, status) => {
    if (!salonId) return;

    let reason = "";
    if (status === "rejected") {
      const promptValue = window.prompt("Motif du refus (optionnel) :");
      if (promptValue === null) return;
      reason = String(promptValue || "").trim();
    }

    const actionKey = `${salonId}:${status}`;
    setActiveActionKey(actionKey);
    setError("");

    try {
      const payload = status === "rejected" ? { status, reason } : { status };
      const response = await api.patch(`/superadmin/salons/${salonId}/approval`, payload);
      const updatedSalon = response?.data?.salon;

      setSalons((current) =>
        current.map((item) =>
          String(item?.id) === String(salonId) ? { ...item, ...(updatedSalon || {}) } : item
        )
      );

      setSelectedSalon((current) =>
        String(current?.id ?? "") === String(salonId)
          ? { ...current, ...(updatedSalon || {}) }
          : current
      );
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          "Impossible de traiter cette validation."
      );
    } finally {
      setActiveActionKey("");
    }
  };

  const handleDelete = async (salonId) => {
    if (!salonId) return;

    const confirmed = window.confirm(
      "Supprimer ce salon de facon definitive ? Cette action est irreversible."
    );
    if (!confirmed) return;

    const actionKey = `${salonId}:delete`;
    setActiveActionKey(actionKey);
    setError("");

    try {
      await api.delete(`/superadmin/salons/${salonId}`);
      setSalons((current) => current.filter((item) => String(item?.id) !== String(salonId)));
      setSelectedSalon((current) =>
        String(current?.id ?? "") === String(salonId) ? null : current
      );
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          "Impossible de supprimer ce salon."
      );
    } finally {
      setActiveActionKey("");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-7xl">
        <div className="h-24 bg-slate-100/80 rounded-2xl animate-pulse" />
        <div className="h-72 bg-slate-100/80 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Salon Management</h2>
          <p className="text-secondary mt-1 font-medium">
            Review and manage salon registration approvals and status.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="flex bg-surface-container-high rounded-xl p-1 shadow-inner border border-outline-variant/10">
            <button className="p-2 bg-white shadow-sm rounded-lg text-primary transition-all">
              <LayoutGrid className="w-5 h-5" />
            </button>
            <button className="p-2 text-secondary hover:text-primary transition-colors">
              <List className="w-5 h-5" />
            </button>
          </div>
          <button className="bg-surface-container-highest border border-outline-variant/30 px-6 py-2.5 rounded-xl flex items-center gap-2 font-bold text-sm text-on-surface hover:bg-surface-container-high transition-colors shadow-sm">
            <Filter className="w-4 h-4" />
            Filter
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Salons"
          value={String(computedStats.total)}
          detail="All salons"
          icon={Store}
          color="text-primary"
        />
        <StatCard
          label="Pending Approval"
          value={String(computedStats.pending)}
          detail="Needs review"
          icon={Clock}
          color="text-orange-500"
        />
        <StatCard
          label="Active Now"
          value={String(computedStats.activeNow)}
          detail="Open and approved"
          icon={CheckCircle}
          color="text-green-600"
        />
        <StatCard
          label="Avg. Rating"
          value={computedStats.avgRating}
          detail="Across rated salons"
          icon={Star}
          color="text-secondary"
        />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-12 gap-4 px-6 py-2 font-bold text-[10px] text-secondary uppercase tracking-widest">
          <div className="col-span-4">Salon & Owner</div>
          <div className="col-span-2">Location</div>
          <div className="col-span-1 text-center">Status</div>
          <div className="col-span-2 text-center">Approval</div>
          <div className="col-span-1 text-center">Services</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {salons.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-surface-container-high text-center text-secondary">
            No salons found.
          </div>
        ) : (
          salons.map((salon) => {
            const approval = toApproval(salon?.approval_status);
            const business = getBusinessStatus(salon);
            const rating = getRatingValue(salon);
            const servicesCount = countServices(salon);
            const approving = activeActionKey === `${salon?.id}:approved`;
            const rejecting = activeActionKey === `${salon?.id}:rejected`;
            const deleting = activeActionKey === `${salon?.id}:delete`;
            const isBusy = approving || rejecting || deleting;
            const ownerName = toText(salon?.owner?.user?.name, "Owner");

            return (
              <div
                key={salon?.id}
                className={cn(
                  "grid grid-cols-12 gap-4 items-center bg-white p-4 rounded-2xl shadow-sm border transition-all hover:border-primary/30 group",
                  approval === "rejected"
                    ? "border-error-container/50 bg-error-container/5"
                    : "border-surface-container-high"
                )}
              >
                <div className="col-span-4 flex items-center gap-4">
                  <div className="relative group/image">
                    <img
                      src={resolveMediaUrl(salon?.cover_image || "", DEFAULT_MEDIA_FALLBACK)}
                      alt={toText(salon?.salon_name, "Salon")}
                      className={cn(
                        "w-14 h-14 rounded-xl object-cover shadow-sm transition-transform group-hover/image:scale-105",
                        approval === "rejected" && "grayscale opacity-50"
                      )}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-lg text-on-surface leading-tight">
                        {toText(salon?.salon_name, "Salon")}
                      </p>
                      {rating !== null && (
                        <span className="flex items-center gap-1 text-amber-500 font-bold text-xs bg-amber-50 px-1.5 py-0.5 rounded-md">
                          <Star className="w-3 h-3 fill-amber-500" />
                          {rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-secondary flex items-center gap-1.5 mt-1">
                      <User className="w-3 h-3" />
                      {ownerName}
                    </p>
                  </div>
                </div>

                <div className="col-span-2">
                  <p className="text-sm font-bold text-on-surface">{toText(salon?.city)}</p>
                  <p className="text-[10px] font-bold text-secondary mt-1 uppercase tracking-wider">
                    {toText(salon?.address)}
                  </p>
                </div>

                <div className="col-span-1 flex justify-center">
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider border",
                      business === "Open"
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-secondary-container/50 text-secondary border-outline-variant/30"
                    )}
                  >
                    {business}
                  </span>
                </div>

                <div className="col-span-2 flex justify-center">
                  <span
                    className={cn(
                      "px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 shadow-sm",
                      approval === "approved"
                        ? "bg-primary/10 text-primary"
                        : approval === "pending"
                          ? "bg-orange-50 text-orange-700"
                          : "bg-error-container/50 text-error"
                    )}
                  >
                    {approval === "approved" && <CheckCircle className="w-4 h-4" />}
                    {approval === "pending" && <Clock className="w-4 h-4" />}
                    {approval === "rejected" && <AlertOctagon className="w-4 h-4" />}
                    {statusLabel[approval]}
                  </span>
                </div>

                <div className="col-span-1 text-center">
                  <p className="text-xl font-black text-on-surface tabular-nums">
                    {String(servicesCount).padStart(2, "0")}
                  </p>
                  <p className="text-[9px] font-bold text-secondary uppercase tracking-widest">
                    Active
                  </p>
                </div>

                <div className="col-span-2 flex justify-end gap-1">
                  {approval === "pending" ? (
                    <button
                      type="button"
                      onClick={() => handleReview(salon?.id, "approved")}
                      disabled={isBusy}
                      className="p-2.5 text-primary hover:bg-primary/5 rounded-xl transition-all disabled:opacity-60"
                      title="Approve"
                    >
                      <CheckCircle className="w-5 h-5 font-bold" />
                    </button>
                  ) : approval === "rejected" ? (
                    <button
                      type="button"
                      onClick={() => handleReview(salon?.id, "approved")}
                      disabled={isBusy}
                      className="p-2.5 text-primary hover:bg-primary/5 rounded-xl transition-all disabled:opacity-60"
                      title="Restore"
                    >
                      <RotateCcw className="w-5 h-5 font-bold" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReview(salon?.id, "rejected")}
                      disabled={isBusy}
                      className="p-2.5 text-secondary hover:bg-surface-container-high rounded-xl transition-all disabled:opacity-60"
                      title="Block Salon"
                    >
                      <Ban className="w-5 h-5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedSalon(salon)}
                    className="p-2.5 text-secondary hover:bg-surface-container-high rounded-xl transition-all"
                    title={approval === "rejected" ? "View Logs" : "View Details"}
                  >
                    {approval === "rejected" ? <History className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(salon?.id)}
                    disabled={isBusy}
                    className="p-2.5 text-error hover:bg-error-container/50 rounded-xl transition-all disabled:opacity-60"
                    title="Delete Permanent"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between border-t border-outline-variant/20 pt-8 mt-12">
        <p className="text-xs font-bold text-secondary">
          Showing 1 to {salons.length} of {salons.length} results
        </p>
      </div>

      {selectedSalon && (
        <SalonDetailsModal
          salon={selectedSalon}
          onClose={() => setSelectedSalon(null)}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, detail, icon: Icon, color }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-surface-container-high group hover:shadow-md transition-all">
      <div className={cn("flex items-center gap-2 mb-6 uppercase tracking-widest font-bold text-[10px]", color)}>
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <p className="text-4xl font-bold text-on-surface tracking-tight">{value}</p>
      <p className="text-secondary font-bold text-xs mt-3 tracking-tight">{detail}</p>
    </div>
  );
}

function SalonDetailsModal({ salon, onClose }) {
  const approval = toApproval(salon?.approval_status);
  const rating = getRatingValue(salon);
  const coverImage = resolveMediaUrl(salon?.cover_image || "", DEFAULT_MEDIA_FALLBACK);
  const gallery = Array.isArray(salon?.galleries) ? salon.galleries : [];
  const ownerName = toText(salon?.owner?.user?.name, "Owner");
  const ownerEmail = toText(salon?.owner?.user?.email, "No email");
  const ownerPhone = toText(salon?.owner?.user?.phone, "No phone");
  const business = getBusinessStatus(salon);
  const servicesCount = countServices(salon);
  const rejectionReason = toText(salon?.rejection_reason, "None");

  const approvalTone =
    approval === "approved"
      ? "bg-primary/10 text-primary border-primary/20"
      : approval === "pending"
        ? "bg-orange-50 text-orange-700 border-orange-200"
        : "bg-error-container/50 text-error border-error/30";

  const businessTone =
    business === "Open"
      ? "bg-green-50 text-green-700 border-green-200"
      : "bg-secondary-container/50 text-secondary border-outline-variant/30";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-outline-variant/20 shadow-2xl overflow-hidden">
        <div className="px-6 py-5 md:px-8 border-b border-outline-variant/20 bg-slate-50/80">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold tracking-tight">{toText(salon?.salon_name, "Salon")}</h3>
              <p className="text-sm text-secondary">
                Owner: <span className="font-semibold text-on-surface">{ownerName}</span> ({ownerEmail})
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("px-3 py-1 rounded-full text-xs font-bold border", approvalTone)}>
                  {statusLabel[approval]}
                </span>
                <span className={cn("px-3 py-1 rounded-full text-xs font-bold border", businessTone)}>
                  {business}
                </span>
                {rating !== null && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold border border-amber-200 bg-amber-50 text-amber-700 inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    {rating.toFixed(1)} / 5
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl hover:bg-white transition-colors border border-outline-variant/20"
              aria-label="Close details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3">
              <img
                src={coverImage}
                alt={toText(salon?.salon_name, "Salon")}
                className="w-full h-72 md:h-80 object-cover rounded-2xl border border-outline-variant/20 shadow-sm"
              />
            </div>

            <div className="lg:col-span-2 space-y-3">
              <div className="rounded-2xl border border-outline-variant/20 bg-slate-50 p-4">
                <p className="text-[10px] uppercase tracking-widest font-bold text-secondary mb-2">Owner Contact</p>
                <div className="space-y-2 text-sm">
                  <p className="inline-flex items-center gap-2 text-on-surface">
                    <User className="w-4 h-4 text-secondary" />
                    {ownerName}
                  </p>
                  <p className="inline-flex items-center gap-2 text-on-surface">
                    <Mail className="w-4 h-4 text-secondary" />
                    {ownerEmail}
                  </p>
                  <p className="inline-flex items-center gap-2 text-on-surface">
                    <Phone className="w-4 h-4 text-secondary" />
                    {ownerPhone}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-outline-variant/20 p-4">
                <p className="text-[10px] uppercase tracking-widest font-bold text-secondary mb-3">Quick Facts</p>
                <div className="space-y-2.5 text-sm">
                  <p className="inline-flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-secondary" />
                    {toText(salon?.city)} - {toText(salon?.address)}
                  </p>
                  <p className="inline-flex items-center gap-2">
                    <Store className="w-4 h-4 text-secondary" />
                    Services: <span className="font-semibold">{servicesCount}</span>
                  </p>
                  <p className="inline-flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-secondary" />
                    Created: <span className="font-semibold">{formatDateTime(salon?.created_at)}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-outline-variant/20 p-5 space-y-3">
              <h4 className="text-base font-bold">Salon Description</h4>
              <p className="text-sm text-secondary leading-relaxed">
                {toText(salon?.description, "No description provided by the owner.")}
              </p>
            </section>

            <section className="rounded-2xl border border-outline-variant/20 p-5 space-y-3">
              <h4 className="text-base font-bold">Review Decision</h4>
              <p className="text-sm">
                <span className="font-semibold">Approval:</span> {statusLabel[approval]}
              </p>
              <p className="text-sm">
                <span className="font-semibold">Rejection reason:</span> {rejectionReason}
              </p>
            </section>
          </div>

          <section className="space-y-3">
            <h4 className="text-base font-bold">Gallery ({gallery.length})</h4>
            {gallery.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-outline-variant/40 bg-slate-50 px-4 py-8 text-center text-sm text-secondary">
                No gallery images available for this salon.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {gallery.map((item, index) => (
                  <img
                    key={item?.id ?? `${item?.image}-${index}`}
                    src={resolveMediaUrl(item?.image || "", DEFAULT_MEDIA_FALLBACK)}
                    alt={`Salon gallery ${index + 1}`}
                    className="w-full h-28 md:h-32 object-cover rounded-xl border border-outline-variant/20"
                  />
                ))}
              </div>
            )}
          </section>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl border border-outline-variant/30 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
