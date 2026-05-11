import { ChevronLeft, ChevronRight } from 'lucide-react';

interface FooterProps {
  onBack?: () => void;
  onContinue?: () => void;
}

export default function Footer({ onBack, onContinue }: FooterProps) {
  return (
    <footer className="fixed bottom-0 left-0 w-full z-50 glass-footer py-4 px-6">
      <div className="max-w-4xl mx-auto w-full flex justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 px-6 py-3 font-display text-sm font-semibold hover:bg-slate-50 rounded-xl transition-all active:translate-y-0.5 duration-150"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <button
          onClick={onContinue}
          className="flex items-center gap-2 bg-primary text-white rounded-xl px-8 py-3 font-display text-sm font-bold shadow-lg shadow-primary/20 hover:bg-primary-hover transition-all active:translate-y-0.5 duration-150"
        >
          Continue
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </footer>
  );
}
