import { Search, SlidersHorizontal } from 'lucide-react';
import { MOROCCO_CITIES } from '../../../utils/moroccoCities';

const QUICK_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Salons', value: 'salons' },
  { label: 'Freelancers', value: 'freelancers' },
];

export default function FilterHero({
  searchValue,
  cityValue,
  typeFilter,
  onSearchValueChange,
  onCityValueChange,
  onTypeFilterChange,
  onSearch,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch();
  };

  return (
    <section className="mb-12 space-y-6">
      <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-grow space-y-2 w-full">
          <label className="font-semibold text-sm text-on-surface-variant block ml-1">Find salon or service</label>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline w-5 h-5" />
            <input
              value={searchValue}
              onChange={(event) => onSearchValueChange(event.target.value)}
              className="w-full h-14 pl-12 pr-4 bg-white border border-outline-variant rounded-xl focus:border-primary focus:ring-1 focus:ring-primary transition-all text-base outline-none"
              placeholder="Salon name or service (Skin Fade, Beard...)"
              type="text"
            />
          </div>
        </div>

        <div className="w-full md:w-60 space-y-2">
          <label className="font-semibold text-sm text-on-surface-variant block ml-1">City</label>
          <select
            value={cityValue}
            onChange={(event) => onCityValueChange(event.target.value)}
            className="w-full h-14 px-4 bg-white border border-outline-variant rounded-xl focus:border-primary focus:ring-1 focus:ring-primary transition-all text-base outline-none"
          >
            <option value="">All cities</option>
            {MOROCCO_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            type="button"
            className="h-14 px-6 flex items-center gap-2 bg-surface-container-high text-on-surface font-semibold rounded-xl hover:bg-surface-container-highest transition-colors flex-grow md:flex-grow-0 justify-center"
          >
            <SlidersHorizontal className="w-5 h-5" />
            Filters
          </button>
          <button className="h-14 px-8 flex items-center gap-2 bg-primary text-on-primary font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all flex-grow md:flex-grow-0 justify-center">
            Search
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2 items-center">
        {QUICK_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => onTypeFilterChange(filter.value)}
            className={`px-6 py-2 rounded-full font-semibold text-sm border transition-colors ${
              typeFilter === filter.value
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-white text-on-surface-variant border-outline-variant hover:border-primary'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>
    </section>
  );
}
