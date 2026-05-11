import { useEffect, useMemo, useState } from 'react';
import { MapIcon, X, LocateFixed } from 'lucide-react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const PRICES = ['$', '$$', '$$$'];
const DEFAULT_RADIUS_KM = 8;

const normalizeText = (value) => String(value ?? '').toLowerCase().trim();

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const hasValidCoordinates = (latitude, longitude) => {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);

  return Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lng) && lng >= -180 && lng <= 180;
};

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function MapClickPicker({ onPick }) {
  useMapEvents({
    click(event) {
      onPick?.({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
}

function RecenterMap({ point }) {
  const map = useMap();

  useEffect(() => {
    if (!point) {
      return;
    }

    map.setView([point.latitude, point.longitude], map.getZoom(), { animate: true });
  }, [map, point]);

  return null;
}

function RefreshMapSize() {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

function MapPreview({ center, salons }) {
  const firstSalon = salons[0];
  const previewCenter = firstSalon
    ? [firstSalon.latitude, firstSalon.longitude]
    : [center.latitude, center.longitude];

  return (
    <MapContainer
      center={previewCenter}
      zoom={11}
      style={{ height: '100%', width: '100%' }}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {salons.slice(0, 25).map((salon) => (
        <Marker key={salon.id} position={[salon.latitude, salon.longitude]}>
          <Popup>
            <div className="text-sm">
              <p className="font-semibold">{salon.name}</p>
              <p>{salon.location}</p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default function Sidebar({
  mapCenter,
  mapSalons = [],
  mapSearchPoint,
  mapRadiusKm = DEFAULT_RADIUS_KM,
  mapSearchActive = false,
  onMapSearch,
  onClearMapSearch,
  availableServices = [],
  selectedServices = [],
  onServiceToggle,
  selectedPriceRange = '',
  onPriceRangeChange,
}) {
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [draftPoint, setDraftPoint] = useState(mapSearchPoint || mapCenter || null);
  const [draftRadiusKm, setDraftRadiusKm] = useState(mapRadiusKm || DEFAULT_RADIUS_KM);

  const isServiceSelected = (serviceName) =>
    selectedServices.some((entry) => normalizeText(entry) === normalizeText(serviceName));

  useEffect(() => {
    setDraftPoint(mapSearchPoint || mapCenter || null);
    setDraftRadiusKm(mapRadiusKm || DEFAULT_RADIUS_KM);
  }, [mapCenter, mapSearchPoint, mapRadiusKm]);

  const salonsWithCoordinates = useMemo(
    () =>
      mapSalons.filter((salon) => hasValidCoordinates(salon?.latitude, salon?.longitude)),
    [mapSalons]
  );

  const selectedPointLabel = draftPoint
    ? `${draftPoint.latitude.toFixed(5)}, ${draftPoint.longitude.toFixed(5)}`
    : 'Click on the map to choose a location';

  const openMapModal = () => {
    setDraftPoint(mapSearchPoint || mapCenter || null);
    setDraftRadiusKm(mapRadiusKm || DEFAULT_RADIUS_KM);
    setIsMapOpen(true);
  };

  const handleApplyMapSearch = () => {
    if (!draftPoint) {
      return;
    }

    onMapSearch?.({ point: draftPoint, radiusKm: draftRadiusKm });
    setIsMapOpen(false);
  };

  return (
    <>
      <aside className="hidden lg:block w-72 shrink-0 space-y-8">
        <div className="bg-white p-6 rounded-2xl listing-card-shadow border border-outline-variant/30">
          <h4 className="text-xl mb-4">Map View</h4>
          <div className="relative rounded-xl overflow-hidden h-40 mb-4 bg-surface-container">
            <MapPreview center={mapCenter} salons={salonsWithCoordinates} />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <button
                type="button"
                onClick={openMapModal}
                className="bg-white px-4 py-2 rounded-full shadow-lg font-semibold text-sm text-primary flex items-center gap-2 hover:scale-105 transition-transform"
              >
                <MapIcon className="w-4 h-4" />
                Expand Map
              </button>
            </div>
          </div>
          {mapSearchActive && (
            <button
              type="button"
              onClick={() => onClearMapSearch?.()}
              className="w-full py-2 rounded-lg border border-primary/30 text-primary text-sm font-semibold hover:bg-primary/5 transition-colors"
            >
              Clear Location Search
            </button>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h4 className="font-semibold text-sm text-on-surface-variant mb-3 px-1">Services</h4>
            {availableServices.length === 0 ? (
              <p className="text-xs text-on-surface-variant px-1">No service data yet.</p>
            ) : (
              <div className="space-y-1">
                {availableServices.map((service) => (
                  <label key={service} className="flex items-center gap-3 p-2 hover:bg-surface-container rounded-lg cursor-pointer transition-colors group">
                    <input
                      className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary accent-primary"
                      type="checkbox"
                      checked={isServiceSelected(service)}
                      onChange={() => onServiceToggle?.(service)}
                    />
                    <span className="text-sm text-on-surface-variant group-hover:text-on-surface">{service}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="font-semibold text-sm text-on-surface-variant mb-3 px-1">Price Range</h4>
            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={() => onPriceRangeChange?.('')}
                className={`flex-1 py-2 rounded-lg border transition-all text-sm font-medium ${
                  selectedPriceRange === ''
                    ? 'border-primary bg-primary-container/10 text-primary'
                    : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                All
              </button>
            </div>
            <div className="flex gap-2">
              {PRICES.map((price) => (
                <button
                  key={price}
                  type="button"
                  onClick={() => onPriceRangeChange?.(price)}
                  className={`flex-1 py-2 rounded-lg border transition-all text-sm font-medium ${
                    selectedPriceRange === price
                      ? 'border-primary bg-primary-container/10 text-primary'
                      : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  {price}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {isMapOpen && (
        <div className="fixed inset-0 z-[1400] bg-black/50 backdrop-blur-sm p-4 md:p-8 flex items-center justify-center">
          <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-outline-variant/30">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/30">
              <div>
                <h3 className="text-lg font-bold text-on-surface">Search Nearby Salons</h3>
                <p className="text-xs text-on-surface-variant">Click on map, choose radius, then search.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMapOpen(false)}
                className="p-2 rounded-full hover:bg-surface-container transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="h-[420px] rounded-xl overflow-hidden border border-outline-variant/30">
                <MapContainer
                  center={[
                    (draftPoint || mapCenter).latitude,
                    (draftPoint || mapCenter).longitude,
                  ]}
                  zoom={13}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <RefreshMapSize />
                  <MapClickPicker onPick={setDraftPoint} />
                  <RecenterMap point={draftPoint} />

                  {salonsWithCoordinates.map((salon) => (
                    <Marker
                      key={salon.id}
                      position={[salon.latitude, salon.longitude]}
                    >
                      <Popup>
                        <div className="text-sm">
                          <p className="font-semibold">{salon.name}</p>
                          <p>{salon.location}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}

                  {draftPoint && (
                    <>
                      <Marker position={[draftPoint.latitude, draftPoint.longitude]}>
                        <Popup>Selected search point</Popup>
                      </Marker>
                      <Circle
                        center={[draftPoint.latitude, draftPoint.longitude]}
                        radius={Math.max(draftRadiusKm, 0.5) * 1000}
                        pathOptions={{ color: '#2563eb', fillOpacity: 0.1 }}
                      />
                    </>
                  )}
                </MapContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="md:col-span-2 bg-surface-container-low rounded-xl px-4 py-3 border border-outline-variant/30">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-outline mb-1">Selected Point</p>
                  <p className="text-sm text-on-surface font-semibold">{selectedPointLabel}</p>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-outline">Radius (km)</label>
                  <div className="flex items-center gap-3 mt-2">
                    <input
                      type="range"
                      min="1"
                      max="30"
                      step="1"
                      value={draftRadiusKm}
                      onChange={(event) => setDraftRadiusKm(Number(event.target.value))}
                      className="w-full"
                    />
                    <span className="text-sm font-bold w-10 text-right">{draftRadiusKm}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-on-surface-variant flex items-center gap-2">
                  <LocateFixed className="w-4 h-4" />
                  {salonsWithCoordinates.length} salons with valid coordinates on map
                </p>
                <div className="flex items-center gap-2">
                  {mapSearchActive && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearMapSearch?.();
                        setIsMapOpen(false);
                      }}
                      className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container transition-colors"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleApplyMapSearch}
                    disabled={!draftPoint}
                    className="px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                  >
                    Search Nearby Salons
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
