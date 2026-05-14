import { CalendarCheck, PlusCircle, Search, UserCircle } from 'lucide-react';
import { useSelector } from 'react-redux';
import { getEffectiveRole } from '../../../utils/dashboardPath';

const COPY_BY_ROLE = {
  superadmin: {
    placeholder: 'Search all platform reservations...',
    actionLabel: 'Open Super Admin',
    ActionIcon: PlusCircle,
  },
  owner: {
    placeholder: 'Search reservations, salons, or barbers...',
    actionLabel: 'Add Location',
    ActionIcon: PlusCircle,
  },
  freelancer: {
    placeholder: 'Search incoming reservations...',
    actionLabel: 'Edit Profile',
    ActionIcon: UserCircle,
  },
  client: {
    placeholder: 'Search your reservations...',
    actionLabel: 'New Reservation',
    ActionIcon: CalendarCheck,
  },
};

export default function TopBar({ title }) {
  const role = getEffectiveRole(useSelector((state) => state.auth.user));
  const copy = COPY_BY_ROLE[role] || COPY_BY_ROLE.client;

  return (
    <header className="h-16 border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-40 flex justify-between items-center px-8 w-full">
      <div className="flex items-center gap-6 flex-1">
        <h1 className="text-xl font-bold text-on-surface">{title}</h1>

        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={copy.placeholder}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-primary/10 transition-all outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-6">
        <button className="bg-primary text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-primary-container transition-all flex items-center gap-2 shadow-sm shadow-primary/10 active:scale-[0.98]">
          <copy.ActionIcon className="w-4 h-4" />
          <span>{copy.actionLabel}</span>
        </button>
      </div>
    </header>
  );
}
