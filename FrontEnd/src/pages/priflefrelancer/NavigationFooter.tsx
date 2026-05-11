/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface NavigationFooterProps {
  onBack?: () => void;
  onContinue?: () => void;
}

export default function NavigationFooter({ onBack, onContinue }: NavigationFooterProps) {
  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 bg-white/80 backdrop-blur-md border-t border-slate-100 shadow-[0px_-2px_10px_rgba(15,23,42,0.04)] py-4 px-6">
      <div className="max-w-7xl mx-auto flex justify-between items-center w-full">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 font-display text-sm font-semibold hover:bg-slate-50 px-6 py-3 rounded-lg transition-all active:translate-y-0.5"
        >
          <ChevronLeft className="w-5 h-5" />
          Back
        </button>
        
        <button 
          onClick={onContinue}
          className="flex items-center gap-2 bg-primary text-white rounded-lg px-8 py-3 shadow-lg shadow-primary/20 font-display text-sm font-semibold hover:opacity-90 transition-all active:translate-y-0.5"
        >
          Continue
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </nav>
  );
}
