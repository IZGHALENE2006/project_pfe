import React from 'react';
import { Search, Bell, HelpCircle } from 'lucide-react';

export function Header() {
  return (
    <header className="h-16 border-b border-outline-variant/30 bg-surface/80 backdrop-blur-md sticky top-0 flex items-center justify-between px-8 z-40 ml-64">
      <div className="flex-1 max-w-md">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline group-focus-within:text-primary transition-colors" />
          <input 
            type="text" 
            placeholder="Search applications, users, salons..." 
            className="w-full bg-surface-container-low border-none rounded-full pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
          />
        </div>
      </div>


    </header>
  );
}
