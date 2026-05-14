import { useEffect, useState } from "react";
import { Scissors, Lock, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearAuthError, loginUser, loginWithGoogle } from "../features/auth/authSlice";
import { isApprovedUser, isSuperAdminUser } from "../utils/dashboardPath";

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error } = useSelector((state) => state.auth);
  const isVerifiedFromLink = searchParams.get("verified") === "1";
  const shouldShowVerifyHint =
    typeof error === "string" && error.toLowerCase().includes("verify your email");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleUiError, setGoogleUiError] = useState("");

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const redirectAfterAuth = (authenticatedUser) => {
    if (!authenticatedUser?.email_verified_at) {
      navigate("/verify-email");
      return;
    }

    if (!authenticatedUser?.role && !isSuperAdminUser(authenticatedUser)) {
      navigate("/choice-role");
      return;
    }

    if (!isApprovedUser(authenticatedUser)) {
      navigate("/pending-approval");
      return;
    }

    navigate("/");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGoogleUiError("");

    try {
      const payload = await dispatch(loginUser({ email, password })).unwrap();
      redirectAfterAuth(payload?.user);
    } catch {
      // Error is stored in Redux state.
    }
  };

  const handleGoogleSuccess = async (response) => {
    setGoogleUiError("");

    if (!response?.credential) {
      setGoogleUiError("Le jeton Google est manquant. Veuillez reessayer.");
      return;
    }

    try {
      const payload = await dispatch(loginWithGoogle({ token: response.credential })).unwrap();
      redirectAfterAuth(payload?.user);
    } catch {
      // Error is stored in Redux state.
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col">
      <main className="flex-1 flex items-center justify-center px-5 py-8 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-[440px]"
        >
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-container rounded-lg mb-4 shadow-lg shadow-primary-container/20 text-white">
              <Scissors size={32} strokeWidth={2.5} />
            </div>
            <h1 className="text-3xl font-bold text-on-surface mb-1">Bon retour</h1>
            <p className="text-on-surface-variant">Connectez-vous pour reserver votre prochaine seance</p>
          </div>

          <div className="bg-surface-container-lowest p-8 rounded-2xl shadow-level-1 border border-slate-100">
            <form action="#" className="space-y-6" onSubmit={handleSubmit}>
              {isVerifiedFromLink && (
                <p className="text-sm text-green-700 font-medium bg-green-50 border border-green-200 rounded-md px-3 py-2">
                  Email verifie avec succes. Vous pouvez maintenant vous connecter.
                </p>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-on-surface-variant px-1" htmlFor="email">
                  Email
                </label>
                <input
                  className="w-full h-[52px] px-4 bg-surface-container-low border border-outline-variant rounded-lg font-sans focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
                  id="email"
                  name="email"
                  placeholder="name@example.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-semibold text-on-surface-variant" htmlFor="password">
                    Mot de passe
                  </label>
                  <a className="text-xs font-semibold text-primary hover:underline" href="#">
                    Mot de passe oublie ?
                  </a>
                </div>
                <input
                  className="w-full h-[52px] px-4 bg-surface-container-low border border-outline-variant rounded-lg font-sans focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-400"
                  id="password"
                  name="password"
                  placeholder="........"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
              {googleUiError && <p className="text-sm text-red-600 font-medium">{googleUiError}</p>}
              {shouldShowVerifyHint && (
                <p className="text-sm text-on-surface-variant">
                  Connexion impossible tant que votre email n'est pas verifie.{" "}
                  <Link to="/verify-email" className="text-primary font-semibold hover:underline">
                    Aller a la page de verification
                  </Link>
                </p>
              )}

              <button
                className="w-full h-12 bg-primary-container text-white font-semibold rounded-lg shadow-md hover:bg-primary-container/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? "Connexion..." : "Se connecter"}
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-outline-variant/30"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase font-bold tracking-widest bg-surface-container-lowest px-4 text-slate-400">
                  ou
                </div>
              </div>

              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setGoogleUiError("Echec de la connexion Google. Veuillez reessayer.")}
              />
            </form>

            <div className="mt-8 text-center">
              <p className="text-sm text-on-surface-variant">
                Vous n'avez pas de compte ?{" "}
                <Link className="text-primary font-bold hover:underline" to="/register">
                  Creer un compte
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 opacity-100">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/50 rounded-full border border-slate-100 shadow-sm backdrop-blur-sm">
              <Lock size={16} className="text-primary" />
              <span className="text-xs font-semibold text-on-surface">Connexion securisee</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/50 rounded-full border border-slate-100 shadow-sm backdrop-blur-sm">
              <ShieldCheck size={16} className="text-primary" />
              <span className="text-xs font-semibold text-on-surface">Confidentialite d'abord</span>
            </div>
          </div>
        </motion.div>
      </main>

      <div className="fixed top-0 right-0 -z-10 w-1/3 h-full overflow-hidden opacity-20 pointer-events-none">
        <div className="absolute top-[10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-primary-container blur-[100px]"></div>
      </div>
      <div className="fixed bottom-0 left-0 -z-10 w-1/3 h-full overflow-hidden opacity-20 pointer-events-none">
        <div className="absolute bottom-[5%] left-[-5%] w-[400px] h-[400px] rounded-full bg-surface-dim blur-[80px]"></div>
      </div>
    </div>
  );
};

export default LoginPage;
