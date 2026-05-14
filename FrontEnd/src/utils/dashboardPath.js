const ROLE_OWNER = "owner";
const ROLE_FREELANCER = "freelancer";
const ROLE_CLIENT = "client";
const ROLE_SUPERADMIN = "superadmin";

const SUPER_ADMIN_EMAILS = new Set(["maehdimaehdi195@gmail.com"]);

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

export const isSuperAdminEmail = (email) => SUPER_ADMIN_EMAILS.has(normalizeEmail(email));

export const isSuperAdminUser = (user) => {
  const normalizedRole = String(user?.role || "").trim().toLowerCase();
  if (normalizedRole === ROLE_SUPERADMIN) {
    return true;
  }

  return isSuperAdminEmail(user?.email);
};

export const isApprovedUser = (user) => {
  if (!user) {
    return false;
  }

  if (isSuperAdminUser(user)) {
    return true;
  }

  const normalizedRole = String(user?.role || "").trim().toLowerCase();
  if (normalizedRole === ROLE_CLIENT) {
    return true;
  }

  const approvalStatus = String(user?.approval_status || "").trim().toLowerCase();
  if (approvalStatus) {
    return approvalStatus === "approved";
  }

  if (typeof user?.active === "boolean") {
    return user.active;
  }

  return true;
};

export const getEffectiveRole = (userOrRole, email) => {
  if (userOrRole && typeof userOrRole === "object") {
    if (isSuperAdminUser(userOrRole)) {
      return ROLE_SUPERADMIN;
    }

    return normalizeRole(userOrRole.role);
  }

  if (isSuperAdminEmail(email)) {
    return ROLE_SUPERADMIN;
  }

  return normalizeRole(userOrRole);
};

export const normalizeRole = (role) => {
  const value = String(role || "").trim().toLowerCase();

  if (value === ROLE_OWNER || value === ROLE_FREELANCER || value === ROLE_CLIENT || value === ROLE_SUPERADMIN) {
    return value;
  }

  return ROLE_CLIENT;
};

export const getDashboardHomeByRole = (role) => {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === ROLE_SUPERADMIN) {
    return "/my-profile/superadmin";
  }

  return normalizedRole === ROLE_OWNER ? "/my-profile/Dashboard" : "/my-profile/reservations";
};

export const getDashboardHomeByUser = (user) => getDashboardHomeByRole(getEffectiveRole(user));
