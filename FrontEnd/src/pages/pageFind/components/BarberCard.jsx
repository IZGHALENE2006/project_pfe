import { Star, MapPin, Scissors } from 'lucide-react';

export default function BarberCard({ barber, actionLabel = 'Book Now', onAction }) {
  const visibleServices = barber.services.slice(0, 2);
  const hiddenServicesCount = Math.max(barber.services.length - visibleServices.length, 0);
  const isSalonOpen = barber.type === 'salon' ? Boolean(barber.isOpenForBusiness) : null;
  const statusClassName =
    isSalonOpen === null
      ? 'text-on-surface'
      : isSalonOpen
        ? 'text-green-600'
        : 'text-red-600';
  const statusDotClassName =
    isSalonOpen === null
      ? 'bg-slate-400'
      : isSalonOpen
        ? 'bg-green-500'
        : 'bg-red-500';

  return (
    <div className="group bg-white rounded-2xl overflow-hidden listing-card-shadow border border-outline-variant/30 flex flex-col h-full transition-all duration-300">
      <div className="relative h-56 overflow-hidden">
        <img
          alt={barber.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          src={barber.imageUrl}
        />
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-sm border border-black/5">
          <Star className="text-amber-500 w-4 h-4 fill-amber-500" />
          <span className="font-bold text-sm text-on-surface">{barber.rating}</span>
          <span className="text-xs text-on-surface-variant">({barber.reviews})</span>
        </div>
        <span className={`absolute top-4 left-4 px-2.5 py-1 rounded-lg text-white text-[10px] uppercase font-bold tracking-widest ${barber.type === 'salon' ? 'bg-primary' : 'bg-secondary'}`}>
          {barber.type}
        </span>
      </div>

      <div className="p-6 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-1">
          <div>
            <h3 className="text-xl text-on-surface group-hover:text-primary transition-colors leading-tight">{barber.name}</h3>
            {barber.tagline && <p className="text-primary text-sm font-semibold">{barber.tagline}</p>}
          </div>
          <span className="text-primary font-bold">{barber.priceLevel}</span>
        </div>

        <p className="text-sm text-on-surface-variant flex items-center gap-1.5 mb-4 my-1">
          {barber.type === 'salon' ? (
            <MapPin className="w-4 h-4 text-outline" />
          ) : (
            <Scissors className="w-4 h-4 text-outline" />
          )}
          {barber.location}
          {barber.distance ? ` - ${barber.distance}` : ''}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-6">
          {visibleServices.map((service) => (
            <span key={service} className="bg-surface-container px-2.5 py-1 rounded-md text-[11px] font-semibold text-on-surface-variant">
              {service}
            </span>
          ))}
          {hiddenServicesCount > 0 && (
            <span className="bg-surface-container px-2.5 py-1 rounded-md text-[11px] font-semibold text-on-surface-variant">
              +{hiddenServicesCount} more
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-outline-variant/30 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-outline tracking-wider">
              {barber.type === 'salon' ? 'Availability' : 'Response'}
            </span>
            <span className={`text-sm font-bold flex items-center gap-2 ${statusClassName}`}>
              {barber.type === 'salon' && <span className={`w-2 h-2 rounded-full ${statusDotClassName}`} />}
              {barber.nextAvailable}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onAction?.(barber)}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-md shadow-primary/10"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
