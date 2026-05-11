import { MoreVertical, Clock } from 'lucide-react';
import { Service } from '../types';

interface ServiceCardProps {
  service: Service;
}

const ServiceCard = ({ service }: ServiceCardProps) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-50 hover:shadow-md transition-shadow group">
      <div className="flex justify-between mb-4">
        <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-100 shadow-sm">
          <img
            src={service.image}
            alt={service.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <button className="text-slate-400 hover:text-slate-600">
          <MoreVertical size={20} />
        </button>
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-1">{service.name}</h3>
      <p className="text-slate-500 text-sm mb-4 line-clamp-2 h-10">{service.description}</p>
      
      <div className="flex justify-between items-center pt-4 border-t border-slate-100">
        <span className="text-xl font-bold text-brand-primary">${service.price.toFixed(2)}</span>
        <span className="text-slate-400 text-xs flex items-center gap-1 font-medium bg-slate-50 px-2 py-1 rounded-full">
          <Clock size={14} />
          {service.duration} min
        </span>
      </div>
    </div>
  );
};

export default ServiceCard;
