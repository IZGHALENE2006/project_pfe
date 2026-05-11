import { ChevronRight } from 'lucide-react';

const slots = [
  { day: 'MON', date: '12', active: true },
  { day: 'TUE', date: '13', active: false },
  { day: 'WED', date: '14', active: false },
  { day: 'THU', date: '15', active: false },
  { day: 'FRI', date: '16', active: false },
  { day: 'SAT', date: '17', active: false, disabled: true },
  { day: 'SUN', date: '18', active: false, disabled: true },
];

export default function CalendarStrip() {
  return (
    <section className="max-w-7xl mx-auto px-5 mb-16">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl font-bold text-on-surface-main">Quick Booking Slots</h2>
        <button className="text-primary-brand font-semibold text-sm flex items-center gap-1 hover:underline">
          View Calendar <ChevronRight size={16} />
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-4">
        {slots.map((slot, idx) => (
          <div 
            key={idx}
            className={`flex-none w-20 aspect-square flex flex-col items-center justify-center rounded-xl border transition-all cursor-pointer hover:scale-105 ${
              slot.active 
                ? 'border-primary-brand bg-primary-brand text-white shadow-strong' 
                : 'border-slate-200 bg-white text-on-surface-main'
            } ${slot.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${slot.active ? 'text-white/80' : 'text-slate-400'}`}>
              {slot.day}
            </span>
            <span className="text-xl font-bold">{slot.date}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
