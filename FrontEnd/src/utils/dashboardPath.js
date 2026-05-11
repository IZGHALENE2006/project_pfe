const ROLE_OWNER = "owner";
const ROLE_FREELANCER = "freelancer";
const ROLE_CLIENT = "client";

export const normalizeRole = (role) => {
  const value = String(role || "").trim().toLowerCase();

  if (value === ROLE_OWNER || value === ROLE_FREELANCER || value === ROLE_CLIENT) {
    return value;
  }

  return ROLE_CLIENT;
};

export const getDashboardHomeByRole = (role) => {
  const normalizedRole = normalizeRole(role);
  return normalizedRole === ROLE_OWNER ? "/my-profile/Dashboard" : "/my-profile/reservations";
};

