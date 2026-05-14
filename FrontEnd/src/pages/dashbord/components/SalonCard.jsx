import { Star, MapPin, Settings, User, Clock } from 'lucide-react';

export default function SalonCard({
  title,
  rating,
  address,
  image,
  barbers,
  services,
  status,
  onManageClick,
  manageLabel = 'Manage Salon',
  manageDisabledReason = '',
}) {
  const normalizedStatus = String(status ?? '').trim().toLowerCase();
  const isActive = normalizedStatus === 'active';
  const isClosed = normalizedStatus === 'closed';
  const isRejected = normalizedStatus === 'rejected';

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-50 group hover:shadow-[0px_10px_15px_rgba(15,23,42,0.08)] transition-all flex flex-col">
      <div className="relative h-48 overflow-hidden">
        <img 
          src={image} 
          alt={title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-4 right-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 backdrop-blur-md ${
            isActive
              ? "bg-green-100/90 text-green-700" 
              : (isClosed || isRejected)
                ? "bg-red-100/90 text-red-700" 
                : "bg-amber-100/90 text-amber-700"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              isActive ? "bg-green-500 animate-pulse" : (isClosed || isRejected) ? "bg-red-500" : "bg-amber-500"
            }`}></span>
            {status.toUpperCase()}
          </span>
        </div>
      </div>
      
      <div className="p-6 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h4 className="text-lg font-bold text-on-surface line-clamp-1">{title}</h4>
          <div className="flex items-center gap-1 text-amber-500">
            <Star className="w-3 h-3 fill-current" />
            <span className="text-slate-700 text-sm font-bold">{rating}</span>
          </div>
        </div>
        
        <p className="text-slate-500 text-sm mb-4 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5" />
          <span className="line-clamp-1">{address}</span>
        </p>
        
        <div className="flex items-center gap-3 mb-6">
          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider bg-slate-50 px-2 py-1 rounded flex items-center gap-1">
            <User className="w-2.5 h-2.5" />
            {barbers} Barbers
          </div>
          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider bg-slate-50 px-2 py-1 rounded flex items-center gap-1">
            <Clock className="w-2.5 h-2.5" />
            {services} Services
          </div>
        </div>
        
        <button
          type="button"
          onClick={onManageClick}
          disabled={typeof onManageClick !== 'function'}
          className="w-full mt-auto bg-slate-100 text-slate-900 py-3 rounded-xl font-bold hover:bg-primary hover:text-white transition-all flex items-center justify-center gap-2 group/btn disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{manageLabel}</span>
          <Settings className="w-4 h-4 transition-transform group-hover/btn:rotate-90" />
        </button>
        {manageDisabledReason && typeof onManageClick !== 'function' && (
          <p className="mt-2 text-xs text-amber-600 font-semibold">{manageDisabledReason}</p>
        )}
      </div>
    </div>
  );
}
