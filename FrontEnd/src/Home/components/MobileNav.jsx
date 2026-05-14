import { Search, Calendar, Briefcase, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getDashboardHomeByUser, isApprovedUser, isSuperAdminUser } from '../../utils/dashboardPath';

export default function MobileNav() {
  const { token, isAuthenticated, user } = useSelector((state) => state.auth);
  const isLoggedIn = Boolean(token || isAuthenticated);
  const isSuperAdmin = isSuperAdminUser(user);
  const dashboardPath = !isLoggedIn
    ? '/login'
    : !user?.email_verified_at
    ? '/verify-email'
    : !user?.role && !isSuperAdmin
    ? '/choice-role'
    : !isApprovedUser(user)
    ? '/pending-approval'
    : getDashboardHomeByUser(user);

  return (
    <nav className="md:hidden fixed bottom-6 left-5 right-5 h-16 flex justify-around items-center bg-white border border-slate-100 shadow-strong rounded-2xl z-50">
      <a className="flex flex-col items-center text-primary-brand bg-primary-brand/5 rounded-xl px-4 py-1.5" href="#">
        <Search size={22} />
        <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Explore</span>
      </a>
      <a className="flex flex-col items-center text-slate-400 hover:text-primary-brand transition-colors px-4 py-1.5" href="#">
        <Calendar size={22} />
        <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Bookings</span>
      </a>
      <a className="flex flex-col items-center text-slate-400 hover:text-primary-brand transition-colors px-4 py-1.5" href="#">
        <Briefcase size={22} />
        <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Jobs</span>
      </a>
      <Link className="flex flex-col items-center text-slate-400 hover:text-primary-brand transition-colors px-4 py-1.5" to={dashboardPath}>
        <User size={22} />
        <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">{isLoggedIn ? 'Dashboard' : 'Profile'}</span>
      </Link>
    </nav>
  );
}
