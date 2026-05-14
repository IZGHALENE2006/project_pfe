import { Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { getEffectiveRole } from '../../utils/dashboardPath';

const TITLES_BY_ROLE = {
  superadmin: {
    '/my-profile': 'Platform Reservations',
    '/my-profile/reservations': 'Platform Reservations',
  },
  owner: {
    '/my-profile': 'Dashboard',
    '/my-profile/Dashboard': 'Dashboard',
    '/my-profile/salons': 'My Salons',
    '/my-profile/salons/add': 'Add New Salon',
    '/my-profile/barbers': 'Barbers',
    '/my-profile/offers': 'Job Offers',
    '/my-profile/reservations': 'Reservations',
  },
  freelancer: {
    '/my-profile': 'Reservations',
    '/my-profile/reservations': 'Incoming Reservations',
    '/my-profile/demandes': 'My Demandes',
    '/my-profile/profile': 'My Profile',
  },
  client: {
    '/my-profile': 'My Reservations',
    '/my-profile/reservations': 'My Reservations',
    '/my-profile/demandes': 'My Demandes',
  },
};

function getPageTitle(pathname, role) {
  const roleMap = TITLES_BY_ROLE[role] || TITLES_BY_ROLE.client;
  if (role === 'owner' && pathname.startsWith('/my-profile/offers/')) {
    return 'Offer Details';
  }
  return roleMap[pathname] || roleMap['/my-profile'] || 'Dashboard';
}

function AppContent() {
  const location = useLocation();
  const role = getEffectiveRole(useSelector((state) => state.auth.user));

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar />

      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <TopBar title={getPageTitle(location.pathname, role)} />

        <div className="flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <Outlet />
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function Myaccount() {
  return <AppContent />;
}
