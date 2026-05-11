import citiesSource from "../Cities.json";

const normalizeLabel = (value) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

const buildCities = () => {
  const entries = Array.isArray(citiesSource?.cities?.data) ? citiesSource.cities.data : [];
  const byKey = new Map();

  entries.forEach((entry) => {
    const fr = normalizeLabel(entry?.names?.fr);
    const en = normalizeLabel(entry?.names?.en);
    const label = fr || en;

    if (!label) {
      return;
    }

    const key = label.toLowerCase();
    if (!byKey.has(key)) {
      byKey.set(key, label);
    }
  });

  return Array.from(byKey.values()).sort((a, b) =>
    a.localeCompare(b, "fr", { sensitivity: "base" })
  );
};

export const MOROCCO_CITIES = buildCities();

export const ensureCityOption = (value) => {
  const normalized = normalizeLabel(value);

  if (!normalized) {
    return MOROCCO_CITIES;
  }

  const exists = MOROCCO_CITIES.some(
    (city) => city.toLowerCase() === normalized.toLowerCase()
  );

  return exists ? MOROCCO_CITIES : [normalized, ...MOROCCO_CITIES];
};

