import { useEffect, useState } from "react";
import { MailCheck, RefreshCcw, ShieldCheck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  clearAuthError,
  getAuthUser,
  resendVerificationEmail,
} from "../features/auth/authSlice";
import { isApprovedUser, isSuperAdminUser } from "../utils/dashboardPath";

export default function VerifyEmailNotice() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [successMessage, setSuccessMessage] = useState("");
  const isVerifiedFromLink = searchParams.get("verified") === "1";

  useEffect(() => {
    if (isVerifiedFromLink) {
      setSuccessMessage("Email verifie avec succes. Cliquez sur Continuer.");
    }
  }, [isVerifiedFromLink]);

  const handleResend = async () => {
    setSuccessMessage("");
    dispatch(clearAuthError());

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      const data = await dispatch(resendVerificationEmail()).unwrap();
      setSuccessMessage(data?.message ?? "Lien de verification envoye.");
    } catch {
      // Error handled by Redux state.
    }
  };

  const handleRefreshStatus = async () => {
    setSuccessMessage("");
    dispatch(clearAuthError());

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      const authUser = await dispatch(getAuthUser()).unwrap();

      if (authUser?.email_verified_at) {
        if (!authUser?.role && !isSuperAdminUser(authUser)) {
          navigate("/choice-role");
          return;
        }

        if (!isApprovedUser(authUser)) {
          navigate("/pending-approval");
          return;
        }

        navigate("/");
        return;
      }

      setSuccessMessage("Votre email n'est pas encore verifie. Verifiez votre boite mail puis cliquez sur le lien.");
    } catch {
      // Error handled by Redux state.
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5 py-8">
      <div className="w-full max-w-[520px] bg-white border border-slate-100 rounded-2xl shadow-level-1 p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 w-16 h-16 rounded-xl bg-primary-container text-white flex items-center justify-center">
            <MailCheck size={30} />
          </div>
          <h1 className="text-2xl font-bold text-on-surface mb-2">Verifiez votre email</h1>
          <p className="text-on-surface-variant">
            Ouvrez votre boite email et cliquez sur le lien de verification pour terminer votre inscription.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mb-4">
          <p className="text-sm text-slate-700">
            {user?.email ? (
              <>Lien de verification envoye a : <span className="font-semibold">{user.email}</span></>
            ) : (
              <>Le lien de verification a ete envoye. Si vous ne le trouvez pas, verifiez le dossier spam.</>
            )}
          </p>
        </div>

        {successMessage && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2 mb-3">
            {successMessage}
          </p>
        )}

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2 mb-3">
            {error}
          </p>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={loading}
            className="w-full h-12 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <ShieldCheck size={18} />
            {loading ? "Verification..." : "Continuer"}
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={loading}
            className="w-full h-12 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <RefreshCcw size={18} />
            Renvoyer le lien de verification
          </button>

          {!isAuthenticated && (
            <p className="text-sm text-center text-on-surface-variant">
              Vous devez etre connecte pour renvoyer le lien.{" "}
              <Link to="/login" className="text-primary font-semibold hover:underline">
                Aller a la connexion
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
