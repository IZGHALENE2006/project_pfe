import { API_BASE_URL } from "../services/api";

export const DEFAULT_MEDIA_FALLBACK =
  "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80";

const BACKEND_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return "";
  }
})();

export const resolveMediaUrl = (value, fallback = DEFAULT_MEDIA_FALLBACK) => {
  if (!value || typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return fallback;
  }

  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith("data:image/") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  if (!BACKEND_ORIGIN) {
    return trimmed;
  }

  return `${BACKEND_ORIGIN}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
};
