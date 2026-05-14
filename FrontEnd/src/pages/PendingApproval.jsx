import { useEffect, useState } from "react";
import { Clock3, LogOut, PencilLine, RefreshCcw, ShieldCheck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getAuthUser, logoutUser } from "../features/auth/authSlice";
import { getDashboardHomeByUser, isApprovedUser } from "../utils/dashboardPath";

export default function PendingApproval() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, isAuthenticated, user, loading } = useSelector((state) => state.auth);
  const [hint, setHint] = useState("");

  const isLoggedIn = Boolean(token || isAuthenticated);
  const approvalStatus = String(user?.approval_status || "pending").trim().toLowerCase();
  const isRejected = approvalStatus === "rejected";
  const rejectionReason = String(user?.rejection_reason || "").trim();
  const normalizedRole = String(user?.role || "").trim().toLowerCase();
  const canEditProfile = normalizedRole === "owner" || normalizedRole === "freelancer";

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login", { replace: true });
      return;
    }

    if (!user?.email_verified_at) {
      navigate("/verify-email", { replace: true });
      return;
    }

    if (!user?.role) {
      navigate("/choice-role", { replace: true });
      return;
    }

    if (isApprovedUser(user)) {
      navigate(getDashboardHomeByUser(user), { replace: true });
    }
  }, [isLoggedIn, navigate, user]);

  const handleRefreshStatus = async () => {
    setHint("");

    if (!isLoggedIn) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const authUser = await dispatch(getAuthUser()).unwrap();
      const latestStatus = String(authUser?.approval_status || "pending").trim().toLowerCase();
      const latestRejected = latestStatus === "rejected";

      if (!authUser?.email_verified_at) {
        navigate("/verify-email", { replace: true });
        return;
      }

      if (isApprovedUser(authUser)) {
        if (!authUser?.role) {
          navigate("/choice-role", { replace: true });
          return;
        }

        navigate(getDashboardHomeByUser(authUser), { replace: true });
        return;
      }

      setHint(
        latestRejected
          ? "Votre demande est refusee. Mettez a jour votre profil puis soumettez-le a nouveau."
          : "Votre compte est toujours en attente. Vous recevrez un email des qu'il sera valide."
      );
    } catch {
      // Error handled in auth slice.
    }
  };

  const handleEditProfile = () => {
    if (!user?.role) {
      navigate("/choice-role", { replace: true });
      return;
    }

    if (canEditProfile) {
      navigate("/barber-choix");
      return;
    }

    navigate("/", { replace: true });
  };

  const statusLabel =
    approvalStatus === "approved"
      ? "Approuve"
      : approvalStatus === "rejected"
        ? "Refuse"
        : "En attente";

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
    } catch {
      // Keep logout resilient.
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-[560px] bg-white border border-slate-100 rounded-2xl shadow-level-1 p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-xl bg-primary-container text-white flex items-center justify-center">
            <Clock3 size={30} />
          </div>
          <h1 className="text-2xl font-bold text-on-surface">
            {isRejected ? "Compte refuse" : "Compte en attente de validation"}
          </h1>
          <p className="text-on-surface-variant">
            {isRejected
              ? "Votre profil a ete refuse apres verification. Corrigez votre profil puis soumettez-le de nouveau."
              : "Votre compte est cree avec succes, mais il doit etre valide par un super administrateur avant l'acces au tableau de bord."}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700">
          <p>
            <span className="font-semibold">Email :</span>{" "}
            <span>{user?.email || "Inconnu"}</span>
          </p>
          <p className="mt-1">
            <span className="font-semibold">Statut :</span> {statusLabel}
          </p>
          {isRejected && rejectionReason && (
            <p className="mt-1">
              <span className="font-semibold">Motif du refus :</span> {rejectionReason}
            </p>
          )}
        </div>

        {hint && (
          <p className="text-sm text-on-surface-variant bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
            {hint}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={loading}
            className="h-12 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <RefreshCcw size={18} />
            {loading ? "Verification..." : "Actualiser le statut"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="h-12 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
          >
            <LogOut size={18} />
            Deconnexion
          </button>
        </div>

        {isRejected && (
          <button
            type="button"
            onClick={handleEditProfile}
            className="w-full h-12 bg-amber-100 text-amber-800 font-semibold rounded-xl hover:bg-amber-200 transition-all flex items-center justify-center gap-2"
          >
            <PencilLine size={18} />
            Modifier mon profil
          </button>
        )}

        <p className="text-xs text-slate-500 flex items-center justify-center gap-2">
          <ShieldCheck size={14} />
          Le super administrateur peut approuver ou refuser votre demande depuis le tableau de validation.
        </p>
      </div>
    </div>
  );
}
