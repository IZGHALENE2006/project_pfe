import { NavLink, useNavigate } from 'react-router-dom';
import {
  BriefcaseBusiness,
  CalendarCheck,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Plus,
  Store,
  UserCircle,
  Users,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';
import { getEffectiveRole } from '../../../utils/dashboardPath';

const ROLE_LABELS = {
  superadmin: 'Super Admin',
  owner: 'Owner',
  freelancer: 'Freelancer',
  client: 'Client',
};

const NAV_BY_ROLE = {
  superadmin: [
    { icon: LayoutDashboard, label: 'Super Admin', path: '/my-profile/superadmin' },
    { icon: CalendarCheck, label: 'Reservations', path: '/my-profile/reservations' },
  ],
  owner: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/my-profile/Dashboard' },
    { icon: Store, label: 'My Salons', path: '/my-profile/salons' },
    { icon: Users, label: 'Barbers', path: '/my-profile/barbers' },
    { icon: BriefcaseBusiness, label: 'Offers', path: '/my-profile/offers' },
    { icon: CalendarCheck, label: 'Reservations', path: '/my-profile/reservations' },
  ],
  freelancer: [
    { icon: CalendarCheck, label: 'Reservations', path: '/my-profile/reservations' },
    { icon: BriefcaseBusiness, label: 'My Demandes', path: '/my-profile/demandes' },
    { icon: UserCircle, label: 'My Profile', path: '/my-profile/profile' },
  ],
  client: [
    { icon: CalendarCheck, label: 'Reservations', path: '/my-profile/reservations' },
    { icon: BriefcaseBusiness, label: 'My Demandes', path: '/my-profile/demandes' },
  ],
};

const ACTION_BY_ROLE = {
  superadmin: { icon: LayoutDashboard, label: 'Super Admin' },
  owner: { icon: Plus, label: 'Add Location' },
  freelancer: { icon: UserCircle, label: 'Edit Profile' },
  client: { icon: CalendarCheck, label: 'Book Reservation' },
};

export default function Sidebar() {
  const role = getEffectiveRole(useSelector((state) => state.auth.user));
  const roleLabel = ROLE_LABELS[role] || ROLE_LABELS.client;
  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.client;
  const primaryAction = ACTION_BY_ROLE[role] || ACTION_BY_ROLE.client;
  const nav = useNavigate();
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-slate-200 flex flex-col py-6 z-50">
      <div className="px-6 mb-8">
        <h1 className="text-2xl font-black text-primary tracking-tight font-display cursor-pointer" onClick={()=>nav('/')}>TrimTime</h1>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">{roleLabel} Dashboard</p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative',
                isActive ? 'text-primary bg-primary/5 font-semibold' : 'text-slate-500 hover:text-primary hover:bg-slate-50'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={cn('w-5 h-5', isActive ? 'text-primary' : 'text-slate-400 group-hover:text-primary')} />
                <span className="text-sm font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute left-full ml-2 w-1 h-8 bg-primary rounded-full"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 mt-auto pt-6 space-y-2">
        <button className="w-full bg-primary text-white py-3.5 px-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary-container transition-all shadow-sm shadow-primary/20 active:scale-[0.98]">
          <primaryAction.icon className="w-4 h-4" />
          <span>{primaryAction.label}</span>
        </button>

        <div className="pt-4 space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-500 hover:text-primary transition-colors text-sm font-medium text-left">
            <HelpCircle className="w-5 h-5" />
            <span>Help Center</span>
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-500 hover:text-red-500 transition-colors text-sm font-medium text-left">
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
