import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  CalendarCheck,
  LayoutDashboard, 
  CheckCircle, 
  Scissors, 
  Users, 
  BarChart3, 
  Settings,
  Megaphone
} from 'lucide-react';
import { cn } from '../../lib/utils';

const navItems = [
  { icon: LayoutDashboard, label: 'Overview', href: '/my-profile/superadmin' },
  { icon: CalendarCheck, label: 'Live Reservations', href: '/my-profile/reservations' },
  { icon: CheckCircle, label: 'Approvals', href: '/my-profile/superadmin/approvals' },
  { icon: Scissors, label: 'Salons', href: '/my-profile/superadmin/salons' },
  { icon: Users, label: 'Users', href: '/my-profile/superadmin/users' },
  { icon: BarChart3, label: 'History', href: '/my-profile/superadmin/history' },
  { icon: Settings, label: 'Settings', href: '/my-profile/superadmin/settings' },
];

export function Sidebar() {
  return (
    <aside className="w-64 border-r border-outline-variant/30 bg-surface-container-lowest h-screen fixed left-0 top-0 flex flex-col p-6 z-50">
      <div className="mb-10">
        <h1 className="text-2xl font-bold text-primary tracking-tight">TrimAdmin</h1>
        <p className="text-xs text-secondary font-medium mt-1">Super Admin Console</p>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.href}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
              isActive 
                ? "bg-primary-container/10 text-primary font-bold shadow-sm" 
                : "text-secondary hover:bg-surface-container/50 hover:text-on-surface"
            )}
          >
            <item.icon className="w-5 h-5" />
            <span className="text-sm font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto">
        <button className="w-full bg-primary text-on-primary py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-90 active:scale-[0.98] transition-all">
          <Megaphone className="w-4 h-4" />
          <span>New Announcement</span>
        </button>
      </div>
    </aside>
  );
}
