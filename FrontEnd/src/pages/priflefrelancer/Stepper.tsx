/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Check } from 'lucide-react';
import { motion } from 'framer-motion';

interface StepperProps {
  currentStep: number;
}

export default function Stepper({ currentStep }: StepperProps) {
  const steps = [
    { label: 'Role Selection', id: 1 },
    { label: 'Freelancer Details', id: 2 },
    { label: 'Finish', id: 3 },
  ];

  return (
    <div className="flex items-center justify-center mb-12 gap-4">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center gap-2">
          {index > 0 && (
            <div 
              className={`w-12 h-[2px] transition-colors duration-500 ${
                currentStep >= step.id ? 'bg-primary' : 'bg-slate-200'
              }`} 
            />
          )}
          <div className="flex items-center gap-3">
            <div 
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-all duration-300 ${
                currentStep > step.id 
                  ? 'bg-green-500 text-white' 
                  : currentStep === step.id 
                    ? 'bg-primary text-white' 
                    : 'bg-slate-200 text-slate-500'
              }`}
            >
              {currentStep > step.id ? (
                <Check className="w-5 h-5" />
              ) : (
                step.id
              )}
            </div>
            <span 
              className={`font-semibold text-sm transition-colors duration-300 ${
                currentStep >= step.id ? 'text-primary' : 'text-slate-500'
              } ${currentStep > step.id ? 'text-green-600' : ''}`}
            >
              {step.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
