import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  MessageSquare,
  Plus,
  XCircle,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchMyReservations, updateReservationStatus } from "../../../slices/resirvationslice";
import { normalizeRole } from "../../../utils/dashboardPath";
import { cn } from "../lib/utils";

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-green-100 text-green-700",
  completed: "bg-slate-100 text-slate-700",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABELS = {
  pending: "Pending",
  accepted: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const VIEW_CONFIG = {
  owner: {
    title: "Reservations",
    subtitle: "Manage reservations requested by your clients.",
    actionLabel: "Manage Salons",
    counterpartHeader: "Client",
    insightTitle: "Owner Insight",
    insightText: "Track pending reservations often to keep your booking flow fast and reliable.",
  },
  client: {
    title: "My Reservations",
    subtitle: "Track all reservations you have booked.",
    actionLabel: "Book Now",
    counterpartHeader: "Salon",
    insightTitle: "Client Insight",
    insightText: "You can always review your reservation status here before going to the salon.",
  },
  freelancer: {
    title: "Incoming Reservations",
    subtitle: "Reservations are currently linked to salon services and packs.",
    actionLabel: "Explore",
    counterpartHeader: "Counterpart",
    insightTitle: "Freelancer Insight",
    insightText: "Freelancer-targeted reservations can be added later as a separate booking flow.",
  },
};

const OWNER_ACTIONS = [
  { value: "accepted", label: "Accept", className: "bg-green-600 hover:bg-green-700 text-white" },
  { value: "cancelled", label: "Cancel", className: "bg-red-600 hover:bg-red-700 text-white" },
  { value: "completed", label: "Complete", className: "bg-slate-700 hover:bg-slate-800 text-white" },
];

const normalizeStatus = (value) => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (["pending", "accepted", "completed", "cancelled"].includes(normalized)) {
    return normalized;
  }

  return "pending";
};

const getInitials = (name) => {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "NA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
};

const formatDateTime = (date, time) => {
  const rawDate = String(date ?? "").trim();
  const rawTime = String(time ?? "").trim();
  if (!rawDate) {
    return { dateLabel: "N/A", timeLabel: "N/A" };
  }

  const isoValue = `${rawDate}T${rawTime || "00:00:00"}`;
  const parsed = new Date(isoValue);

  if (Number.isNaN(parsed.getTime())) {
    return {
      dateLabel: rawDate,
      timeLabel: rawTime ? rawTime.slice(0, 5) : "N/A",
    };
  }

  return {
    dateLabel: parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    timeLabel: parsed.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
};

export default function Reservations() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));
  const config = VIEW_CONFIG[role] || VIEW_CONFIG.client;
  const [selectedReservationId, setSelectedReservationId] = useState(null);

  const {
    reservations = [],
    listLoading,
    listError,
    updatingStatusId,
    statusUpdateError,
  } = useSelector((state) => state.reservation);

  useEffect(() => {
    dispatch(fetchMyReservations());
  }, [dispatch]);

  const rows = useMemo(() => {
    return (Array.isArray(reservations) ? reservations : []).map((item) => {
      const statusKey = normalizeStatus(item?.status);
      const dateTime = formatDateTime(item?.date, item?.time);
      const targetType = String(item?.target_type ?? "service").toLowerCase();

      const counterpartName = String(item?.counterpart?.name ?? "").trim() || (role === "owner" ? "Client" : "Salon Owner");
      const counterpartEmail = String(item?.counterpart?.email ?? "").trim();
      const counterpartPhone = String(item?.counterpart?.phone ?? "").trim();
      const counterpartMeta =
        counterpartEmail ||
        (role === "owner" ? "Client reservation" : "Owner contact");

      return {
        id: item?.id ?? `${counterpartName}-${item?.date ?? "date"}-${item?.time ?? "time"}`,
        raw: item,
        statusKey,
        statusLabel: STATUS_LABELS[statusKey] ?? "Pending",
        counterpart: {
          name: counterpartName,
          meta: counterpartMeta,
          phone: counterpartPhone,
          initials: getInitials(counterpartName),
        },
        salon: String(item?.salon?.name ?? "Salon").trim() || "Salon",
        service: String(item?.target_name ?? "Reservation").trim() || "Reservation",
        detail: targetType === "pack" ? "Package reservation" : "Service reservation",
        date: dateTime.dateLabel,
        time: dateTime.timeLabel,
      };
    });
  }, [reservations, role]);

  const selectedRow = useMemo(() => {
    if (selectedReservationId === null || selectedReservationId === undefined) {
      return null;
    }

    return rows.find((row) => String(row.id) === String(selectedReservationId)) || null;
  }, [rows, selectedReservationId]);

  const stats = useMemo(() => {
    const counts = {
      pending: 0,
      accepted: 0,
      completed: 0,
      cancelled: 0,
    };

    rows.forEach((row) => {
      counts[row.statusKey] = (counts[row.statusKey] ?? 0) + 1;
    });

    return [
      { label: "Pending", value: String(counts.pending), icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
      { label: "Confirmed", value: String(counts.accepted), icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
      { label: "Completed", value: String(counts.completed), icon: CheckSquare, color: "text-blue-600", bg: "bg-blue-50" },
      { label: "Cancelled", value: String(counts.cancelled), icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
    ];
  }, [rows]);

  const handlePrimaryAction = () => {
    if (role === "owner") {
      navigate("/my-profile/salons");
      return;
    }

    navigate("/Find");
  };

  const handleViewReservation = (reservationId) => {
    setSelectedReservationId(reservationId);
  };

  const handleCloseReservationDialog = () => {
    setSelectedReservationId(null);
  };

  const handleOwnerStatusUpdate = async (nextStatus) => {
    if (role !== "owner" || !selectedRow?.id) {
      return;
    }

    const action = await dispatch(
      updateReservationStatus({
        reservationId: selectedRow.id,
        status: nextStatus,
      })
    );

    if (updateReservationStatus.fulfilled.match(action)) {
      dispatch(fetchMyReservations({ skipToast: true }));
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 space-y-8 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold">{config.title}</h1>
          <p className="text-slate-500 mt-1">{config.subtitle}</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => dispatch(fetchMyReservations())}
            className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
          >
            <Filter className="w-4 h-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-container transition-all flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {config.actionLabel}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-2xl shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-50">
            <div className="flex justify-between items-start mb-2">
              <div className={cn("p-2 rounded-xl", stat.bg)}>
                <stat.icon className={cn("w-5 h-5", stat.color)} />
              </div>
              <span className={cn("text-[11px] font-bold px-2 py-1 rounded-lg", stat.bg, stat.color)}>Live</span>
            </div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
          <h2 className="text-lg font-bold">Recent Reservations</h2>
          <div className="flex rounded-xl border border-slate-200 p-1 bg-white">
            <button className="px-4 py-1.5 rounded-lg bg-slate-100 text-slate-900 font-bold text-xs">List</button>
            <button className="px-4 py-1.5 rounded-lg text-slate-400 font-bold text-xs hover:text-slate-600 transition-colors">Calendar</button>
          </div>
        </div>

        {listLoading ? (
          <div className="px-6 py-10 text-sm text-slate-500">Loading reservations...</div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-10">
            <p className="text-sm font-semibold text-slate-700">No reservations yet.</p>
            <p className="text-xs text-slate-500 mt-1">
              {role === "owner"
                ? "Reservations created for your salon services will appear here."
                : "Your booked reservations will appear here as soon as you reserve a slot."}
            </p>
            {listError && <p className="text-xs text-red-600 mt-2">{listError}</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{config.counterpartHeader}</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Salon</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Service</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date / Time</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 transition-colors group border-b border-slate-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center font-bold text-primary text-sm">
                          {row.counterpart.initials}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-on-surface">{row.counterpart.name}</p>
                          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-widest">{row.counterpart.meta}</p>
                          {role === "owner" && row.counterpart.phone && (
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">Phone: {row.counterpart.phone}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-700">{row.salon}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-on-surface font-semibold">{row.service}</p>
                      <p className="text-xs text-slate-400 font-medium">{row.detail}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-on-surface">{row.date}</p>
                      <p className="text-xs text-slate-400 font-medium">{row.time}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm",
                          STATUS_STYLES[row.statusKey] || "bg-slate-100 text-slate-700"
                        )}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewReservation(row.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-4 border-t border-slate-50 flex items-center justify-between bg-slate-50/30">
          <p className="text-xs text-slate-400 font-bold">Showing {rows.length} reservations</p>
          <div className="flex items-center gap-2">
            <button className="p-2 border border-slate-200 rounded-xl hover:bg-white transition-all disabled:opacity-30" disabled>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-xl bg-primary text-white font-bold text-xs shadow-sm shadow-primary/20">1</button>
            <button className="w-8 h-8 flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 font-bold text-xs hover:bg-white">
              1
            </button>
            <button className="p-2 border border-slate-200 rounded-xl hover:bg-white transition-all" disabled>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-primary rounded-2xl p-8 text-white relative overflow-hidden flex flex-col justify-between min-h-[200px]">
          <div className="relative z-10">
            <h4 className="text-xl font-bold mb-2">{config.insightTitle}</h4>
            <p className="text-blue-100/80 text-sm max-w-sm">{config.insightText}</p>
          </div>
          <button className="relative z-10 self-start px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl font-bold text-xs transition-all border border-white/10">
            View Analytics
          </button>
          <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-[0px_2px_4px_rgba(15,23,42,0.04)] flex flex-col justify-between min-h-[200px]">
          <div>
            <h4 className="text-xl font-bold mb-2">Need Help?</h4>
            <p className="text-slate-500 text-sm">Learn how to manage reservations, confirmations, and cancellations more efficiently.</p>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="text-primary font-bold text-sm hover:underline flex items-center gap-1.5">
              Read Guides <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a href="#" className="text-primary font-bold text-sm hover:underline flex items-center gap-1.5">
              Contact Support <MessageSquare className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {selectedRow && (
        <div
          className="fixed inset-0 z-[2200] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center px-4"
          onClick={handleCloseReservationDialog}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-white border border-slate-100 shadow-2xl p-6 md:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-on-surface">Reservation Details</h3>
                <p className="text-xs text-slate-500 mt-1">ID #{selectedRow.id}</p>
              </div>
              <button
                type="button"
                onClick={handleCloseReservationDialog}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{config.counterpartHeader}</p>
                <p className="font-semibold text-on-surface mt-1">{selectedRow.counterpart.name}</p>
                <p className="text-xs text-slate-500">{selectedRow.counterpart.meta}</p>
                {role === "owner" && selectedRow.counterpart.phone && (
                  <p className="text-xs text-slate-500 mt-1">Phone: {selectedRow.counterpart.phone}</p>
                )}
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Salon</p>
                <p className="font-semibold text-on-surface mt-1">{selectedRow.salon}</p>
                <p className="text-xs text-slate-500">{selectedRow.raw?.salon?.city || "N/A"}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Service / Pack</p>
                <p className="font-semibold text-on-surface mt-1">{selectedRow.service}</p>
                <p className="text-xs text-slate-500">{selectedRow.detail}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Date / Time</p>
                <p className="font-semibold text-on-surface mt-1">{selectedRow.date}</p>
                <p className="text-xs text-slate-500">{selectedRow.time}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span
                className={cn(
                  "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm",
                  STATUS_STYLES[selectedRow.statusKey] || "bg-slate-100 text-slate-700"
                )}
              >
                {selectedRow.statusLabel}
              </span>
              {String(updatingStatusId ?? "") === String(selectedRow.id) && (
                <p className="text-xs text-slate-500 font-semibold">Updating status...</p>
              )}
            </div>

            {role === "owner" && (
              <div className="mt-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Actions</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {OWNER_ACTIONS.map((action) => (
                    <button
                      key={action.value}
                      type="button"
                      disabled={
                        String(updatingStatusId ?? "") === String(selectedRow.id) ||
                        selectedRow.statusKey === action.value
                      }
                      onClick={() => handleOwnerStatusUpdate(action.value)}
                      className={cn(
                        "px-3 py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                        action.className
                      )}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
                {statusUpdateError && (
                  <p className="mt-2 text-xs text-red-600 font-semibold">{statusUpdateError}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
