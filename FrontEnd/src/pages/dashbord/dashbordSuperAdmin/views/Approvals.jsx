import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  Phone,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import api from "../../../../services/api";
import { cn } from "../../lib/utils";
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from "../../../../utils/mediaUrl";

const formatDate = (value) => {
  const parsed = new Date(String(value ?? ""));
  if (Number.isNaN(parsed.getTime())) return "Inconnu";
  return parsed.toLocaleDateString("fr-FR", { month: "short", day: "numeric", year: "numeric" });
};

const toNonEmptyString = (value, fallback = "Non renseigne") => {
  const normalized = String(value ?? "").trim();
  return normalized.length > 0 ? normalized : fallback;
};

const normalizeArray = (value) =>
  (Array.isArray(value) ? value : [])
    .map((entry) => String(entry ?? "").trim())
    .filter(Boolean);

const isImageLike = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("data:image/") ||
    /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/.test(trimmed) ||
    trimmed.includes("/storage/")
  );
};

const getProfileType = (user) => {
  if (user?.owner) return "owner";
  if (user?.freelancer) return "freelancer";
  return "client";
};

const getUserPrimaryCity = (user) => {
  if (user?.owner) {
    const salons = Array.isArray(user.owner?.salons) ? user.owner.salons : [];
    return toNonEmptyString(salons[0]?.city, "Aucune ville");
  }

  if (user?.freelancer) {
    return toNonEmptyString(user.freelancer?.city, "Aucune ville");
  }

  return "Aucune ville";
};

const PROFILE_LABELS = {
  owner: "Proprietaire",
  freelancer: "Freelance",
  client: "Client",
};

export default function Approvals() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [activeActionKey, setActiveActionKey] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFormError, setRejectFormError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadPendingUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/superadmin/approvals/users");
        if (cancelled) return;
        setPendingUsers(Array.isArray(response?.data?.users) ? response.data.users : []);
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError?.response?.data?.message ||
              "Impossible de charger les validations en attente. Veuillez reessayer."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPendingUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  const cityOptions = useMemo(() => {
    const citySet = new Set();
    pendingUsers.forEach((user) => {
      const city = getUserPrimaryCity(user);
      if (city !== "Aucune ville") citySet.add(city);
    });

    return ["all", ...Array.from(citySet).sort((a, b) => a.localeCompare(b))];
  }, [pendingUsers]);

  const filteredUsers = useMemo(() => {
    return pendingUsers.filter((user) => {
      const type = getProfileType(user);
      const city = getUserPrimaryCity(user);

      const typeMatch = selectedType === "all" || selectedType === type;
      const cityMatch = selectedCity === "all" || city === selectedCity;

      return typeMatch && cityMatch;
    });
  }, [pendingUsers, selectedCity, selectedType]);

  const closeRejectModal = () => {
    setRejectTarget(null);
    setRejectReason("");
    setRejectFormError("");
  };

  const handleReview = async (userId, status, reason = "") => {
    if (!userId) return;

    const actionKey = `${userId}:${status}`;
    setActiveActionKey(actionKey);
    setError("");
    setRejectFormError("");

    try {
      const payload =
        status === "rejected"
          ? { status, reason: String(reason || "").trim() }
          : { status };

      await api.patch(`/superadmin/approvals/users/${userId}`, payload);
      setPendingUsers((current) => current.filter((item) => String(item?.id) !== String(userId)));
      setSelectedUser((current) => (String(current?.id ?? "") === String(userId) ? null : current));

      if (status === "rejected") {
        closeRejectModal();
      }
    } catch (requestError) {
      const message =
        requestError?.response?.data?.message ||
        (status === "approved"
          ? "Impossible d'approuver ce compte."
          : "Impossible de refuser ce compte.");

      if (status === "rejected") {
        setRejectFormError(message);
      } else {
        setError(message);
      }
    } finally {
      setActiveActionKey("");
    }
  };

  const openRejectModal = (user) => {
    if (!user?.id) return;
    setRejectTarget(user);
    setRejectReason("");
    setRejectFormError("");
  };

  const submitReject = () => {
    if (!rejectTarget?.id) return;

    const normalizedReason = String(rejectReason || "").trim();
    if (!normalizedReason) {
      setRejectFormError("Le motif du refus est obligatoire.");
      return;
    }

    handleReview(rejectTarget.id, "rejected", normalizedReason);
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
      <div className="flex justify-between items-end gap-4 flex-wrap">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Validations en attente</h2>
          <p className="text-secondary mt-1">
            Approuvez ou refusez les nouveaux comptes avant l'acces au tableau de bord.
          </p>
        </div>
        <div className="bg-surface-container-low rounded-2xl px-5 py-4 border border-outline-variant/20">
          <p className="text-[11px] uppercase tracking-widest font-bold text-secondary">
            Comptes en attente
          </p>
          <p className="text-2xl font-bold">{pendingUsers.length}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/10 flex items-center gap-3">
          <MapPin className="w-4 h-4 text-outline" />
          <select
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
            className="bg-surface-container-low border-none rounded-xl px-4 py-2 text-sm font-medium outline-none"
          >
            {cityOptions.map((city) => (
              <option key={city} value={city}>
                {city === "all" ? "Toutes les villes" : city}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/10 flex items-center gap-3">
          <UserRound className="w-4 h-4 text-outline" />
          <select
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
            className="bg-surface-container-low border-none rounded-xl px-4 py-2 text-sm font-medium outline-none"
          >
            <option value="all">Tous les types</option>
            <option value="owner">Proprietaires</option>
            <option value="freelancer">Freelances</option>
            <option value="client">Clients</option>
          </select>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low/50">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Profil</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Nom</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Contact</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Lieu</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Creation</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Statut</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-sm text-secondary text-center">
                    Aucun compte en attente pour ce filtre.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const profileType = getProfileType(user);
                  const profileLabel = PROFILE_LABELS[profileType] ?? "Client";
                  const city = getUserPrimaryCity(user);
                  const userName = toNonEmptyString(user?.name, "Utilisateur");
                  const approving = activeActionKey === `${user?.id}:approved`;
                  const rejecting = activeActionKey === `${user?.id}:rejected`;
                  const isActionLoading = approving || rejecting;
                  const owner = user?.owner;
                  const freelancer = user?.freelancer;
                  const ownerFirstSalon = Array.isArray(owner?.salons) ? owner.salons[0] : null;
                  const avatarSource =
                    owner?.image_profile ||
                    freelancer?.image_profile ||
                    user?.avatar ||
                    user?.cover_image ||
                    "";

                  return (
                    <tr key={user?.id} className="hover:bg-surface-container-low/30 transition-colors">
                      <td className="px-6 py-5">
                        <img
                          src={resolveMediaUrl(avatarSource, DEFAULT_MEDIA_FALLBACK)}
                          alt={userName}
                          className="h-11 w-11 rounded-full object-cover border border-outline-variant/20"
                        />
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-bold text-on-surface">{userName}</p>
                        <p className="text-xs text-secondary mt-1">
                          {profileType === "owner"
                            ? toNonEmptyString(owner?.about, "Aucune presentation proprietaire")
                            : profileType === "freelancer"
                              ? toNonEmptyString(freelancer?.description, "Aucune presentation freelance")
                              : "Compte client"}
                        </p>
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-medium text-on-surface">{toNonEmptyString(user?.email)}</p>
                        <p className="text-xs text-secondary mt-1">{toNonEmptyString(user?.phone)}</p>
                      </td>
                      <td className="px-6 py-5">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider">
                          {profileLabel}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm text-secondary font-medium">{city}</p>
                        {ownerFirstSalon?.salon_name && (
                          <p className="text-xs text-secondary mt-1">{ownerFirstSalon.salon_name}</p>
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm text-secondary font-medium">{formatDate(user?.created_at)}</p>
                      </td>
                      <td className="px-6 py-5">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                          En attente
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(user)}
                            className="px-3 py-2 text-xs font-bold rounded-xl border border-outline-variant/20 hover:bg-surface-container-low transition-colors"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Eye className="w-4 h-4" />
                              Voir
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(user?.id, "approved")}
                            disabled={isActionLoading}
                            className={cn(
                              "px-3 py-2 text-xs font-bold rounded-xl transition-colors",
                              approving
                                ? "bg-emerald-200 text-emerald-800"
                                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                            )}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              {approving ? "Validation..." : "Approuver"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openRejectModal(user)}
                            disabled={isActionLoading}
                            className={cn(
                              "px-3 py-2 text-xs font-bold rounded-xl transition-colors",
                              rejecting
                                ? "bg-red-200 text-red-800"
                                : "bg-red-100 text-red-700 hover:bg-red-200"
                            )}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" />
                              {rejecting ? "Refus..." : "Refuser"}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedUser && <UserDetailsModal user={selectedUser} onClose={() => setSelectedUser(null)} />}

      {rejectTarget && (
        <RejectReasonModal
          user={rejectTarget}
          reason={rejectReason}
          error={rejectFormError}
          loading={activeActionKey === `${rejectTarget?.id}:rejected`}
          onReasonChange={(value) => {
            setRejectReason(value);
            if (rejectFormError) setRejectFormError("");
          }}
          onClose={closeRejectModal}
          onSubmit={submitReject}
        />
      )}
    </div>
  );
}

function UserDetailsModal({ user, onClose }) {
  const profileType = getProfileType(user);
  const owner = user?.owner;
  const freelancer = user?.freelancer;
  const ownerSalons = Array.isArray(owner?.salons) ? owner.salons : [];
  const ownerCertificates = normalizeArray(owner?.certificates);
  const freelancerCertificates = normalizeArray(freelancer?.certificates);
  const freelancerZones = normalizeArray(freelancer?.zones);
  const userName = toNonEmptyString(user?.name, "Utilisateur");
  const profileLabel = PROFILE_LABELS[profileType] ?? "Client";
  const profileImage =
    owner?.image_profile ||
    freelancer?.image_profile ||
    user?.avatar ||
    user?.cover_image ||
    "";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl border border-outline-variant/20">
        <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">Details du compte</h3>
            <p className="text-sm text-secondary mt-1">
              Verifiez toutes les informations avant de prendre une decision.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-surface-container-low transition-colors"
            aria-label="Fermer les details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <img
                src={resolveMediaUrl(profileImage, DEFAULT_MEDIA_FALLBACK)}
                alt={userName}
                className="w-full aspect-square object-cover rounded-2xl border border-outline-variant/20"
              />
            </div>
            <div className="md:col-span-2 space-y-4">
              <h4 className="text-2xl font-bold">{userName}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <p className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-secondary" />
                  {toNonEmptyString(user?.email)}
                </p>
                <p className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-secondary" />
                  {toNonEmptyString(user?.phone)}
                </p>
                <p className="inline-flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-secondary" />
                  Cree le : {formatDate(user?.created_at)}
                </p>
                <p className="inline-flex items-center gap-2">
                  <UserRound className="w-4 h-4 text-secondary" />
                  Type : {profileLabel}
                </p>
              </div>
            </div>
          </div>

          {profileType === "owner" && (
            <>
              <section className="space-y-3">
                <h5 className="text-lg font-bold">A propos du proprietaire</h5>
                <div className="bg-surface-container-low rounded-xl p-4 text-sm">
                  {toNonEmptyString(owner?.about, "Aucune presentation proprietaire fournie.")}
                </div>
              </section>

              <section className="space-y-3">
                <h5 className="text-lg font-bold">Certificats du proprietaire</h5>
                {ownerCertificates.length === 0 ? (
                  <p className="text-sm text-secondary">Aucun certificat televerse.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ownerCertificates.map((certificate, index) => (
                      <div
                        key={`${certificate}-${index}`}
                        className="rounded-xl border border-outline-variant/20 overflow-hidden bg-surface-container-low"
                      >
                        {isImageLike(certificate) ? (
                          <img
                            src={resolveMediaUrl(certificate, DEFAULT_MEDIA_FALLBACK)}
                            alt={`Certificat proprietaire ${index + 1}`}
                            className="w-full h-40 object-cover"
                          />
                        ) : (
                          <p className="text-xs p-4 break-all">{certificate}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-4">
                <h5 className="text-lg font-bold">Salons ({ownerSalons.length})</h5>
                {ownerSalons.length === 0 ? (
                  <p className="text-sm text-secondary">Aucune donnee de salon trouvee.</p>
                ) : (
                  ownerSalons.map((salon) => {
                    const gallery = Array.isArray(salon?.galleries) ? salon.galleries : [];
                    return (
                      <div key={salon?.id} className="rounded-2xl border border-outline-variant/20 p-4 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <img
                            src={resolveMediaUrl(salon?.cover_image || gallery?.[0]?.image || "", DEFAULT_MEDIA_FALLBACK)}
                            alt={toNonEmptyString(salon?.salon_name, "Salon")}
                            className="w-full h-44 object-cover rounded-xl border border-outline-variant/20"
                          />
                          <div className="md:col-span-2 space-y-2">
                            <h6 className="text-base font-bold">{toNonEmptyString(salon?.salon_name, "Salon")}</h6>
                            <p className="text-sm text-secondary">
                              {toNonEmptyString(salon?.description, "Aucune description")}
                            </p>
                            <p className="text-sm">
                              <span className="font-semibold">Ville :</span> {toNonEmptyString(salon?.city)}
                            </p>
                            <p className="text-sm">
                              <span className="font-semibold">Adresse :</span> {toNonEmptyString(salon?.address)}
                            </p>
                          </div>
                        </div>

                        {gallery.length > 0 && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {gallery.map((item) => (
                              <img
                                key={item?.id ?? item?.image}
                                src={resolveMediaUrl(item?.image || "", DEFAULT_MEDIA_FALLBACK)}
                                alt="Galerie du salon"
                                className="w-full h-24 object-cover rounded-lg border border-outline-variant/20"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </section>
            </>
          )}

          {profileType === "freelancer" && (
            <>
              <section className="space-y-3">
                <h5 className="text-lg font-bold">Details du freelance</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <p>
                    <span className="font-semibold">Ville :</span> {toNonEmptyString(freelancer?.city)}
                  </p>
                  <p>
                    <span className="font-semibold">Experience :</span> {toNonEmptyString(freelancer?.experience)}
                  </p>
                </div>
                <div className="bg-surface-container-low rounded-xl p-4 text-sm">
                  {toNonEmptyString(freelancer?.description, "Aucune description freelance fournie.")}
                </div>
              </section>

              <section className="space-y-3">
                <h5 className="text-lg font-bold">Zones de service</h5>
                {freelancerZones.length === 0 ? (
                  <p className="text-sm text-secondary">Aucune zone renseignee.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {freelancerZones.map((zone) => (
                      <span key={zone} className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                        {zone}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h5 className="text-lg font-bold">Certificats du freelance</h5>
                {freelancerCertificates.length === 0 ? (
                  <p className="text-sm text-secondary">Aucun certificat televerse.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {freelancerCertificates.map((certificate, index) => (
                      <div
                        key={`${certificate}-${index}`}
                        className="rounded-xl border border-outline-variant/20 overflow-hidden bg-surface-container-low"
                      >
                        {isImageLike(certificate) ? (
                          <img
                            src={resolveMediaUrl(certificate, DEFAULT_MEDIA_FALLBACK)}
                            alt={`Certificat freelance ${index + 1}`}
                            className="w-full h-40 object-cover"
                          />
                        ) : (
                          <p className="text-xs p-4 break-all">{certificate}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {profileType === "client" && (
            <section className="space-y-3">
              <h5 className="text-lg font-bold">Compte client</h5>
              <div className="bg-surface-container-low rounded-xl p-4 text-sm text-secondary">
                Ce compte est un profil client et ne contient pas de champs d'onboarding prestataire.
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function RejectReasonModal({ user, reason, error, loading, onReasonChange, onClose, onSubmit }) {
  const userName = toNonEmptyString(user?.name, "Utilisateur");

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm p-4 flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-outline-variant/20 shadow-2xl">
        <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Refuser le compte</h3>
            <p className="text-sm text-secondary mt-1">
              Saisissez le motif du refus. Ce message sera envoye par email.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-2 rounded-xl hover:bg-surface-container-low transition-colors disabled:opacity-60"
            aria-label="Fermer la fenetre de refus"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-700">
            Compte cible : <span className="font-semibold">{userName}</span> ({toNonEmptyString(user?.email)})
          </p>
          <div className="space-y-2">
            <label htmlFor="reject-reason" className="text-sm font-semibold text-on-surface">
              Motif du refus
            </label>
            <textarea
              id="reject-reason"
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              placeholder="Expliquez clairement les modifications a faire sur le profil."
              rows={5}
              disabled={loading}
              className="w-full rounded-xl border border-outline-variant/30 px-4 py-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
          </div>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-outline-variant/20 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-10 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={loading}
            className="h-10 px-4 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
          >
            {loading ? "Envoi..." : "Confirmer le refus"}
          </button>
        </div>
      </div>
    </div>
  );
}
