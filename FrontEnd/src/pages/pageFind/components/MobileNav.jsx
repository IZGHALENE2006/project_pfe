import { Search, Calendar, Heart, User } from 'lucide-react';

export default function MobileNav() {
  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-3 md:hidden bg-white/80 backdrop-blur-md shadow-[0_-4px_12px_rgba(0,0,0,0.05)] border-t border-outline-variant rounded-t-3xl">
      <div className="flex flex-col items-center justify-center bg-primary-container/10 text-primary rounded-2xl px-5 py-2">
        <Search className="w-5 h-5 mb-0.5" />
        <span className="text-[10px] uppercase font-bold tracking-wider">Explore</span>
      </div>
      <div className="flex flex-col items-center justify-center text-on-surface-variant p-2">
        <Calendar className="w-5 h-5 mb-0.5" />
        <span className="text-[10px] uppercase font-bold tracking-wider">Bookings</span>
      </div>
      <div className="flex flex-col items-center justify-center text-on-surface-variant p-2">
        <Heart className="w-5 h-5 mb-0.5" />
        <span className="text-[10px] uppercase font-bold tracking-wider">Favorites</span>
      </div>
      <div className="flex flex-col items-center justify-center text-on-surface-variant p-2">
        <User className="w-5 h-5 mb-0.5" />
        <span className="text-[10px] uppercase font-bold tracking-wider">Profile</span>
      </div>
    </nav>
  );
}

