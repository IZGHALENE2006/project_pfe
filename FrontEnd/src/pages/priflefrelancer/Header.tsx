/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowLeft, HelpCircle } from 'lucide-react';

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-100 sticky top-0 z-50 shadow-l1">
      <div className="flex justify-between items-center w-full h-16 px-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-4">
          <button className="hover:bg-slate-50 transition-colors p-2 rounded-lg active:scale-95 duration-200">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <span className="text-xl font-bold tracking-tight text-primary">TrimTime</span>
        </div>
        
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-8">
            <span className="text-slate-500 font-medium cursor-pointer hover:text-primary transition-colors">Role</span>
            <span className="text-primary font-semibold border-b-2 border-primary py-5">Details</span>
            <span className="text-slate-500 font-medium cursor-pointer hover:text-primary transition-colors">Finish</span>
          </nav>
          <button className="hover:bg-slate-50 transition-colors p-2 rounded-lg active:scale-95 duration-200">
            <HelpCircle className="w-5 h-5 text-slate-500" />
          </button>
        </div>
      </div>
    </header>
  );
}
