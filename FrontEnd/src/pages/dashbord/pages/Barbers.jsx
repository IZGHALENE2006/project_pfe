import { motion } from 'framer-motion';
import { BadgeCheck, CalendarCheck2, Clock3, Scissors } from 'lucide-react';
import { useSelector } from 'react-redux';
import { normalizeRole } from '../../../utils/dashboardPath';

const BARBERS = [
  {
    name: 'Alex Rivera',
    specialty: 'Skin Fade Expert',
    schedule: 'Mon - Fri',
    slots: '8 slots today',
    status: 'Available',
  },
  {
    name: 'Marcus King',
    specialty: 'Beard Sculpting',
    schedule: 'Tue - Sat',
    slots: '5 slots today',
    status: 'Busy',
  },
  {
    name: 'Yassine El M.',
    specialty: 'Classic Cuts',
    schedule: 'Mon - Sat',
    slots: '11 slots today',
    status: 'Available',
  },
];

export default function Barbers() {
  const role = normalizeRole(useSelector((state) => state.auth.user?.role));

  if (role !== 'owner') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-[1000px] mx-auto">
        <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">Barbers Panel</h2>
          <p className="text-slate-500">This section is only available for owner accounts.</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-8 space-y-8 max-w-[1300px] mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Barbers Team</h1>
        <p className="text-slate-500 mt-1">Manage your barbers availability and performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {BARBERS.map((barber) => (
          <div key={barber.name} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold">{barber.name}</h3>
                <p className="text-sm text-slate-500">{barber.specialty}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  barber.status === 'Available' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                {barber.status}
              </span>
            </div>

            <div className="space-y-2 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <Clock3 className="w-4 h-4 text-slate-400" />
                {barber.schedule}
              </p>
              <p className="flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-slate-400" />
                {barber.slots}
              </p>
            </div>

            <button className="w-full mt-5 py-3 bg-slate-50 hover:bg-primary hover:text-white text-primary rounded-xl font-semibold transition-colors flex items-center justify-center gap-2">
              <Scissors className="w-4 h-4" />
              Manage Barber
            </button>
          </div>
        ))}
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 flex items-center gap-3 text-primary">
        <BadgeCheck className="w-5 h-5" />
        <p className="text-sm font-semibold">UI only for now. Team management actions will be connected in backend later.</p>
      </div>
    </motion.div>
  );
}

