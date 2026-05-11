import { Check } from 'lucide-react';
import { motion } from 'framer-motion';

const steps = [
  { id: 1, name: 'Role' },
  { id: 2, name: 'Details' },
  { id: 3, name: 'Finish' },
];

export default function ProgressIndicator({ currentStep = 2 }: { currentStep?: number }) {
  return (
    <nav className="mb-12">
      <div className="flex items-center justify-center gap-4">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className="flex items-center gap-2 group">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-all ${
                  step.id < currentStep
                    ? 'bg-primary/10 text-primary'
                    : step.id === currentStep
                    ? 'bg-primary text-white'
                    : 'bg-slate-100 text-slate-400 border border-slate-200'
                }`}
              >
                {step.id < currentStep ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : (
                  step.id
                )}
              </div>
              <span
                className={`text-sm tracking-tight transition-all ${
                  step.id === currentStep ? 'font-bold text-on-surface' : 'font-semibold text-slate-400'
                }`}
              >
                {step.name}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className="w-12 h-[2px] mx-4 transition-all overflow-hidden bg-slate-200">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: step.id < currentStep ? '100%' : '0%' }}
                  className="h-full bg-primary"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}
