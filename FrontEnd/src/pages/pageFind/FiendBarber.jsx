import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AllOwnerProfiles } from '../../slices/ownereSlice';
import { AllFreelancerProfiles } from '../../slices/freelancerSlice';
import { DEFAULT_MEDIA_FALLBACK, resolveMediaUrl } from '../../utils/mediaUrl';
import FilterHero from './components/FilterHero';
import Sidebar from './components/Sidebar';
import BarberCard from './components/BarberCard';
import Footer from './components/Footer';
import MobileNav from './components/MobileNav';

const SEARCH_TYPES = {
  all: 'all',
  salons: 'salons',
  freelancers: 'freelancers',
};
const EXCLUDED_SERVICE_KEYS = new Set(['no services yet', 'mobile barber']);
const DEFAULT_MAP_CENTER = { latitude: 33.5731, longitude: -7.5898 };
const DEFAULT_MAP_RADIUS_KM = 8;

const normalizeText = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const normalizeLooseKey = (value) =>
  normalizeText(value).replace(/[^a-z0-9]/g, '');

const normalizeApprovalStatus = (value) => String(value ?? '').trim().toLowerCase();

const isApprovedEntity = (approvalStatus, activeValue) => {
  const normalizedApproval = normalizeApprovalStatus(approvalStatus);
  if (normalizedApproval) {
    return normalizedApproval === 'approved';
  }

  if (typeof activeValue === 'boolean') {
    return activeValue;
  }

  return true;
};

const isPubliclyVisibleOwner = (owner) =>
  isApprovedEntity(owner?.approval_status, owner?.active) &&
  isApprovedEntity(owner?.user?.approval_status, owner?.user?.active);

const isPubliclyVisibleSalon = (salon) =>
  isApprovedEntity(salon?.approval_status, salon?.active);

const isPubliclyVisibleFreelancer = (freelancer) =>
  isApprovedEntity(freelancer?.user?.approval_status, freelancer?.user?.active);

const CITY_ALIAS_GROUPS = [
  ['laayoune', 'laayoun', 'layoune', 'laayun', 'el aaiun', 'el-aaiun', 'elaaiun', 'elaiun', 'aaiun'],
];

const CITY_KEY_ALIASES = CITY_ALIAS_GROUPS.reduce((lookup, group) => {
  const normalizedGroup = Array.from(
    new Set(group.map((entry) => normalizeLooseKey(entry)).filter(Boolean))
  );

  normalizedGroup.forEach((entry) => {
    lookup[entry] = normalizedGroup;
  });

  return lookup;
}, {});

const buildCityKeys = (value) => {
  const primaryKey = normalizeLooseKey(value);
  if (!primaryKey) {
    return [];
  }

  const aliasSet = new Set([primaryKey, ...(CITY_KEY_ALIASES[primaryKey] || [])]);

  return Array.from(aliasSet);
};

const toSearchTokens = (value) => {
  if (value == null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry) => toSearchTokens(entry));
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const textValue = String(value).trim();
    return textValue ? [textValue] : [];
  }

  if (typeof value === 'object') {
    return Object.values(value).flatMap((entry) => toSearchTokens(entry));
  }

  return [];
};

const hasCityMatch = (city, fields) => {
  const normalizedCity = normalizeText(city);
  if (!normalizedCity) {
    return true;
  }

  const cityTokens = toSearchTokens(fields);
  const cityFields = cityTokens.map((entry) => normalizeText(entry)).filter(Boolean).join(' ');
  const looseCityFields = cityTokens.map((entry) => normalizeLooseKey(entry)).filter(Boolean).join(' ');
  const cityKeys = buildCityKeys(normalizedCity);
  const hasCityMatchByText = cityFields.includes(normalizedCity);
  const hasCityMatchByAlias = cityKeys.some((cityKey) => looseCityFields.includes(cityKey));

  return hasCityMatchByText || hasCityMatchByAlias;
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const isValidLatitude = (value) => Number.isFinite(value) && value >= -90 && value <= 90;
const isValidLongitude = (value) => Number.isFinite(value) && value >= -180 && value <= 180;

const getValidCoordinates = (latitudeValue, longitudeValue) => {
  const latitude = toNumber(latitudeValue);
  const longitude = toNumber(longitudeValue);

  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
    return null;
  }

  return { latitude, longitude };
};

const haversineDistanceKm = (from, to) => {
  const earthRadiusKm = 6371;
  const toRadians = (degree) => (degree * Math.PI) / 180;

  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const fromLatitude = toRadians(from.latitude);
  const toLatitude = toRadians(to.latitude);

  const a =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) * Math.sin(longitudeDelta / 2);

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const parseServicesParam = (rawValue) => {
  if (!rawValue) {
    return [];
  }

  const normalized = new Set();
  const services = [];

  String(rawValue)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .forEach((entry) => {
      const key = normalizeText(entry);
      if (!key || normalized.has(key)) {
        return;
      }

      normalized.add(key);
      services.push(entry);
    });

  return services;
};

const buildTopServices = (items, limit = 8) => {
  const frequency = new Map();

  items.forEach((item) => {
    const uniqueServices = Array.from(
      new Set((item.searchServices || []).map((entry) => String(entry ?? '').trim()).filter(Boolean))
    );

    uniqueServices.forEach((service) => {
      const key = normalizeText(service);
      if (!key || EXCLUDED_SERVICE_KEYS.has(key)) {
        return;
      }

      const current = frequency.get(key);
      if (current) {
        current.count += 1;
      } else {
        frequency.set(key, { label: service, count: 1 });
      }
    });
  });

  return Array.from(frequency.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map((entry) => entry.label);
};

const getNumericRating = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getRatingLabel = (value) => {
  const rating = getNumericRating(value);
  return rating > 0 ? rating.toFixed(1) : 'New';
};

const getPriceLevel = (services) => {
  const prices = services
    .map((service) => Number(service?.price))
    .filter((price) => Number.isFinite(price) && price > 0);

  if (prices.length === 0) {
    return '$$';
  }

  const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;

  if (average < 100) {
    return '$';
  }

  if (average < 250) {
    return '$$';
  }

  return '$$$';
};

const toServiceNames = (services) => {
  if (!Array.isArray(services)) {
    return [];
  }

  return services
    .map((service) => String(service?.name ?? '').trim())
    .filter(Boolean);
};

const deriveFreelancerServices = (freelancer) => {
  const explicit = [freelancer?.services, freelancer?.specialties, freelancer?.skills]
    .flat()
    .map((entry) => String(entry ?? '').trim())
    .filter(Boolean);

  if (explicit.length > 0) {
    return Array.from(new Set(explicit));
  }

  const descriptionParts = String(freelancer?.description ?? '')
    .split(/[,.|/]/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3 && part.length <= 30)
    .slice(0, 3);

  if (descriptionParts.length > 0) {
    return descriptionParts;
  }

  return ['Mobile Barber'];
};

const buildSalonResults = (owners) => {
  if (!Array.isArray(owners)) {
    return [];
  }

  return owners
    .filter((owner) => isPubliclyVisibleOwner(owner))
    .flatMap((owner) => {
      const salons = Array.isArray(owner?.salons)
        ? owner.salons.filter((salon) => isPubliclyVisibleSalon(salon))
        : [];

      return salons.map((salon) => {
        const services = Array.isArray(salon?.services) ? salon.services : [];
        const serviceNames = toServiceNames(services);
        const isOpenForBusiness = Boolean(
          salon?.is_open_for_business ??
          salon?.isOpenForBusiness ??
          salon?.is_open ??
          salon?.isOpen ??
          true
        );
        const coordinates =
          getValidCoordinates(salon?.latitude, salon?.longitude) ||
          getValidCoordinates(salon?.lat, salon?.lng) ||
          getValidCoordinates(salon?.location_latitude, salon?.location_longitude);

        return {
          id: `salon-${owner?.id ?? 'x'}-${salon?.id ?? 'x'}`,
          type: 'salon',
          name: salon?.salon_name || owner?.user?.name || 'Salon',
          imageUrl: resolveMediaUrl(
            salon?.cover_image || salon?.galleries?.[0]?.image || owner?.image_profile || owner?.user?.avatar || '',
            DEFAULT_MEDIA_FALLBACK
          ),
          rating: getRatingLabel(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating),
          ratingValue: getNumericRating(salon?.average_rating ?? salon?.rating ?? owner?.average_rating ?? owner?.rating),
          reviews: Number(salon?.reviews_count ?? owner?.reviews_count ?? 0) || 0,
          tagline: owner?.user?.name ? `Owner: ${owner.user.name}` : '',
          priceLevel: getPriceLevel(services),
          location: salon?.city || 'Unknown city',
          distance: salon?.address || 'Address unavailable',
          services: serviceNames.length > 0 ? serviceNames : ['No services yet'],
          isOpenForBusiness,
          nextAvailable: isOpenForBusiness ? 'Open for booking' : 'Closed right now',
          searchName: salon?.salon_name || '',
          searchServices: serviceNames,
          searchCity: salon?.city || '',
          searchExtra: [salon?.address, owner?.user?.name],
          latitude: coordinates?.latitude ?? null,
          longitude: coordinates?.longitude ?? null,
          to: owner?.id && salon?.id ? `/salon/${owner.id}/${salon.id}` : `/barber/${owner?.id ?? ''}`,
        };
      });
    });
};

const buildFreelancerResults = (freelancers) => {
  if (!Array.isArray(freelancers)) {
    return [];
  }

  return freelancers
    .filter((freelancer) => isPubliclyVisibleFreelancer(freelancer))
    .map((freelancer) => {
      const services = deriveFreelancerServices(freelancer);
      const zones = Array.isArray(freelancer?.zones) ? freelancer.zones : [];

      return {
        id: `freelancer-${freelancer?.id ?? freelancer?.user?.id ?? 'x'}`,
        type: 'freelancer',
        name: freelancer?.user?.name || 'Freelancer',
        imageUrl: resolveMediaUrl(
          freelancer?.user?.cover_image || freelancer?.image_profile || freelancer?.user?.avatar || '',
          DEFAULT_MEDIA_FALLBACK
        ),
        rating: getRatingLabel(freelancer?.average_rating ?? freelancer?.rating),
        ratingValue: getNumericRating(freelancer?.average_rating ?? freelancer?.rating),
        reviews: Number(freelancer?.reviews_count ?? 0) || 0,
        tagline: freelancer?.description ? String(freelancer.description).slice(0, 70) : 'Mobile barber service',
        priceLevel: '$$',
        location: freelancer?.city || 'Unknown city',
        distance: zones[0] || 'Mobile service',
        services,
        nextAvailable: 'Replies fast',
        searchName: freelancer?.user?.name || '',
        searchServices: services,
        searchCity: freelancer?.city || '',
        searchExtra: [freelancer?.description, ...zones],
        to: freelancer?.id ? `/freelancer/${freelancer.id}` : '/freelancer',
      };
    });
};

const matchesSearch = (item, query, city, selectedType) => {
  if (selectedType === SEARCH_TYPES.salons && item.type !== 'salon') {
    return false;
  }

  if (selectedType === SEARCH_TYPES.freelancers && item.type !== 'freelancer') {
    return false;
  }

  if (!hasCityMatch(city, [item.searchCity, item.location, item.distance, ...(item.searchExtra || [])])) {
    return false;
  }

  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) {
    return true;
  }

  const searchableText = [item.searchName, ...(item.searchServices || []), ...(item.searchExtra || [])]
    .map((entry) => normalizeText(entry))
    .join(' ');

  return searchableText.includes(normalizedQuery);
};

const sortResults = (results, sortBy) => {
  const next = [...results];

  if (sortBy === 'rating') {
    return next.sort((a, b) => b.ratingValue - a.ratingValue);
  }

  if (sortBy === 'name') {
    return next.sort((a, b) => a.name.localeCompare(b.name));
  }

  return next.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'salon' ? -1 : 1;
    }

    return b.ratingValue - a.ratingValue;
  });
};

export default function FiendBarber() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedOwnersRef = useRef(false);
  const requestedFreelancersRef = useRef(false);

  const { AllOwners, loading: ownersLoading } = useSelector((state) => state.owners);
  const { AllFreelancers, loading: freelancersLoading } = useSelector((state) => state.freelancers);

  const [searchValue, setSearchValue] = useState(() => searchParams.get('q') || '');
  const [cityValue, setCityValue] = useState(() => searchParams.get('city') || '');
  const [typeFilter, setTypeFilter] = useState(() => searchParams.get('type') || SEARCH_TYPES.all);
  const [selectedPriceRange, setSelectedPriceRange] = useState(() => searchParams.get('price') || '');
  const [selectedServices, setSelectedServices] = useState(() => parseServicesParam(searchParams.get('services')));
  const [sortBy, setSortBy] = useState('recommended');

  useEffect(() => {
    if (!requestedOwnersRef.current && (!Array.isArray(AllOwners) || AllOwners.length === 0)) {
      requestedOwnersRef.current = true;
      dispatch(AllOwnerProfiles());
    }
  }, [AllOwners, dispatch]);

  useEffect(() => {
    if (!requestedFreelancersRef.current && (!Array.isArray(AllFreelancers) || AllFreelancers.length === 0)) {
      requestedFreelancersRef.current = true;
      dispatch(AllFreelancerProfiles());
    }
  }, [AllFreelancers, dispatch]);

  useEffect(() => {
    setSearchValue(searchParams.get('q') || '');
    setCityValue(searchParams.get('city') || '');
    setTypeFilter(searchParams.get('type') || SEARCH_TYPES.all);
    setSelectedPriceRange(searchParams.get('price') || '');
    setSelectedServices(parseServicesParam(searchParams.get('services')));
  }, [searchParams]);

  const salonResults = useMemo(() => buildSalonResults(AllOwners), [AllOwners]);
  const freelancerResults = useMemo(() => buildFreelancerResults(AllFreelancers), [AllFreelancers]);

  const allResults = useMemo(() => [...salonResults, ...freelancerResults], [salonResults, freelancerResults]);
  const availableServices = useMemo(() => {
    const sourceItems = allResults.filter((item) => {
      if (typeFilter === SEARCH_TYPES.salons) {
        return item.type === 'salon';
      }

      if (typeFilter === SEARCH_TYPES.freelancers) {
        return item.type === 'freelancer';
      }

      return true;
    });

    return buildTopServices(sourceItems, 10);
  }, [allResults, typeFilter]);

  const filteredResults = useMemo(() => {
    const currentQuery = searchParams.get('q') || '';
    const currentCity = searchParams.get('city') || '';
    const currentType = searchParams.get('type') || SEARCH_TYPES.all;
    const currentPrice = searchParams.get('price') || '';
    const currentServices = parseServicesParam(searchParams.get('services'));
    const normalizedServices = currentServices.map((service) => normalizeText(service));
    const mapPoint = searchParams.get('map') === '1'
      ? getValidCoordinates(searchParams.get('lat'), searchParams.get('lng'))
      : null;
    const mapRadiusKm = Math.max(toNumber(searchParams.get('radius')) ?? DEFAULT_MAP_RADIUS_KM, 0.5);

    const matched = allResults.filter((item) =>
      matchesSearch(item, currentQuery, currentCity, currentType) &&
      (!currentPrice || item.priceLevel === currentPrice) &&
      (
        normalizedServices.length === 0 ||
        (item.searchServices || []).some((serviceName) =>
          normalizedServices.includes(normalizeText(serviceName))
        )
      ) &&
      (
        !mapPoint ||
        (() => {
          if (item.type !== 'salon') {
            return false;
          }

          const salonPoint = getValidCoordinates(item.latitude, item.longitude);
          if (!salonPoint) {
            return false;
          }

          return haversineDistanceKm(mapPoint, salonPoint) <= mapRadiusKm;
        })()
      )
    );

    return sortResults(matched, sortBy);
  }, [allResults, searchParams, sortBy]);

  const currentCity = searchParams.get('city') || '';
  const isLoading = ownersLoading || freelancersLoading;
  const isMapFilterRequested = searchParams.get('map') === '1';
  const activeMapPoint = useMemo(
    () => (isMapFilterRequested ? getValidCoordinates(searchParams.get('lat'), searchParams.get('lng')) : null),
    [isMapFilterRequested, searchParams]
  );
  const activeMapRadiusKm = Math.max(toNumber(searchParams.get('radius')) ?? DEFAULT_MAP_RADIUS_KM, 0.5);
  const isMapFilterActive = Boolean(activeMapPoint);
  const salonsForMap = useMemo(
    () =>
      salonResults.filter((item) =>
        Boolean(getValidCoordinates(item.latitude, item.longitude))
      ),
    [salonResults]
  );

  const applySearchParams = ({
    query = searchValue,
    city = cityValue,
    type = typeFilter,
    price = selectedPriceRange,
    services = selectedServices,
    mapPoint = activeMapPoint,
    mapRadiusKm = activeMapRadiusKm,
    clearMap = false,
  } = {}) => {
    const params = new URLSearchParams(searchParams);

    const nextQuery = query.trim();
    const nextCity = city.trim();

    if (nextQuery) {
      params.set('q', nextQuery);
    } else {
      params.delete('q');
    }

    if (nextCity) {
      params.set('city', nextCity);
    } else {
      params.delete('city');
    }

    if (type !== SEARCH_TYPES.all) {
      params.set('type', type);
    } else {
      params.delete('type');
    }

    if (price) {
      params.set('price', price);
    } else {
      params.delete('price');
    }

    if (services.length > 0) {
      params.set('services', services.join(','));
    } else {
      params.delete('services');
    }

    if (clearMap) {
      params.delete('lat');
      params.delete('lng');
      params.delete('radius');
      params.delete('map');
    } else if (mapPoint) {
      params.set('lat', mapPoint.latitude.toFixed(6));
      params.set('lng', mapPoint.longitude.toFixed(6));
      params.set('radius', String(Math.max(mapRadiusKm, 0.5)));
      params.set('map', '1');
    } else {
      params.delete('lat');
      params.delete('lng');
      params.delete('radius');
      params.delete('map');
    }

    setSearchParams(params);
  };

  const handleSearchSubmit = () => {
    setTypeFilter(SEARCH_TYPES.all);
    setSelectedPriceRange('');
    setSelectedServices([]);
    applySearchParams({
      type: SEARCH_TYPES.all,
      price: '',
      services: [],
      clearMap: true,
    });
  };

  const handleTypeFilterChange = (nextType) => {
    setTypeFilter(nextType);
    applySearchParams({ type: nextType });
  };

  const handleCityValueChange = (nextCity) => {
    setCityValue(nextCity);
    setTypeFilter(SEARCH_TYPES.all);
    setSelectedPriceRange('');
    setSelectedServices([]);
    applySearchParams({
      city: nextCity,
      type: SEARCH_TYPES.all,
      price: '',
      services: [],
      clearMap: true,
    });
  };

  const handlePriceRangeChange = (nextPrice) => {
    const normalizedPrice = selectedPriceRange === nextPrice ? '' : nextPrice;
    setSelectedPriceRange(normalizedPrice);
    applySearchParams({ price: normalizedPrice });
  };

  const handleServiceToggle = (serviceName) => {
    const targetKey = normalizeText(serviceName);
    if (!targetKey) {
      return;
    }

    const exists = selectedServices.some((service) => normalizeText(service) === targetKey);
    const nextServices = exists
      ? selectedServices.filter((service) => normalizeText(service) !== targetKey)
      : [...selectedServices, serviceName];

    setSelectedServices(nextServices);
    applySearchParams({ services: nextServices });
  };

  const handleMapSearch = ({ point, radiusKm }) => {
    if (!point) {
      return;
    }

    const normalizedPoint = getValidCoordinates(point.latitude, point.longitude);
    if (!normalizedPoint) {
      return;
    }

    const normalizedRadius = Math.max(toNumber(radiusKm) ?? DEFAULT_MAP_RADIUS_KM, 0.5);

    setTypeFilter(SEARCH_TYPES.salons);
    applySearchParams({
      type: SEARCH_TYPES.salons,
      mapPoint: normalizedPoint,
      mapRadiusKm: normalizedRadius,
    });
  };

  const handleClearMapSearch = () => {
    applySearchParams({ clearMap: true });
  };

  const handleCardAction = (barber) => {
    if (barber?.to) {
      navigate(barber.to);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 md:px-6 py-8 md:py-12">
        <FilterHero
          searchValue={searchValue}
          cityValue={cityValue}
          typeFilter={typeFilter}
          onSearchValueChange={setSearchValue}
          onCityValueChange={handleCityValueChange}
          onTypeFilterChange={handleTypeFilterChange}
          onSearch={handleSearchSubmit}
        />

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          <Sidebar
            mapCenter={DEFAULT_MAP_CENTER}
            mapSalons={salonsForMap}
            mapSearchPoint={activeMapPoint}
            mapRadiusKm={activeMapRadiusKm}
            mapSearchActive={isMapFilterActive}
            onMapSearch={handleMapSearch}
            onClearMapSearch={handleClearMapSearch}
            availableServices={availableServices}
            selectedServices={selectedServices}
            onServiceToggle={handleServiceToggle}
            selectedPriceRange={selectedPriceRange}
            onPriceRangeChange={handlePriceRangeChange}
          />

          <div className="flex-grow">
            <div className="flex justify-between items-center mb-6 gap-3 flex-wrap">
              <p className="text-sm text-on-surface-variant">
                Showing{' '}
                <span className="font-bold text-on-surface">{filteredResults.length} results</span>
                {currentCity ? ` in ${currentCity}` : ' in all cities'}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-on-surface-variant hidden sm:inline">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="bg-transparent border-none text-sm font-bold focus:ring-0 cursor-pointer outline-none"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Rating (High to Low)</option>
                  <option value="name">Name (A to Z)</option>
                </select>
              </div>
            </div>

            {isLoading && allResults.length === 0 ? (
              <p className="text-sm text-on-surface-variant">Loading results...</p>
            ) : filteredResults.length === 0 ? (
              <div className="bg-white rounded-2xl border border-outline-variant/30 p-8">
                <h3 className="text-xl text-on-surface mb-2">No matches found</h3>
                <p className="text-sm text-on-surface-variant">
                  Try another salon name, service keyword, or city.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                {filteredResults.map((barber) => (
                  <div key={barber.id}>
                    <BarberCard
                      barber={barber}
                      actionLabel={barber.type === 'salon' ? 'View Salon' : 'View Profile'}
                      onAction={handleCardAction}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-16 flex justify-center items-center gap-2">
              <button
                className="w-11 h-11 rounded-xl border border-outline-variant flex items-center justify-center hover:bg-surface-container transition-colors disabled:opacity-50"
                disabled
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button className="w-11 h-11 rounded-xl bg-primary text-on-primary font-bold flex items-center justify-center shadow-lg shadow-primary/20">
                1
              </button>
              <button
                className="w-11 h-11 rounded-xl border border-outline-variant flex items-center justify-center hover:bg-surface-container transition-colors disabled:opacity-50"
                disabled
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <MobileNav />
    </div>
  );
}
