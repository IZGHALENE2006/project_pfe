import { ArrowLeft, HelpCircle } from 'lucide-react';

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-100 shadow-ambient h-16">
      <div className="flex justify-between items-center w-full h-full px-5 max-w-7xl mx-auto">
        <div className="flex items-center gap-4">
          <button className="p-2 rounded-full hover:bg-slate-50 transition-colors active:scale-95 duration-200">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <span className="font-display text-xl font-bold tracking-tight text-primary">
            TrimTime
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-full hover:bg-slate-50 transition-colors active:scale-95 duration-200">
            <HelpCircle className="w-5 h-5 text-slate-500" />
          </button>
        </div>
      </div>
    </header>
  );
}
