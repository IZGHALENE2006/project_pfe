import { Verified, Bolt } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BentoBenefits() {
  return (
    <section className="max-w-7xl mx-auto px-5 mb-24">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-primary-brand rounded-2xl p-10 text-white flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="font-display text-3xl font-bold mb-4 leading-tight">Earn more as a barber</h3>
            <p className="text-lg opacity-80 max-w-md">Join thousands of professionals who have increased their booking efficiency by 35% using our specialized toolkit.</p>
          </div>
          <div className="flex items-center gap-6 mt-8">
            <motion.button 
              whileTap={{ scale: 0.95 }}
              className="bg-white text-primary-brand px-8 py-3 rounded-full font-bold text-sm hover:bg-slate-100 transition-colors shadow-strong"
            >
              List Your Business
            </motion.button>
            <span className="font-semibold text-sm underline cursor-pointer">Learn how it works</span>
          </div>
        </div>

        <div className="bg-primary-fixed/30 rounded-2xl p-8 flex flex-col items-center justify-center text-center border border-slate-100">
          <div className="w-16 h-16 rounded-full bg-primary-brand flex items-center justify-center mb-6 text-white shadow-strong">
            <Verified size={32} />
          </div>
          <h3 className="font-display text-xl font-bold mb-2">Verified Talent</h3>
          <p className="text-sm text-on-surface-subtle">Every barber on our platform is hand-vetted for quality and reliability.</p>
        </div>

        <div className="bg-slate-900 rounded-2xl p-8 flex flex-col justify-between text-white border border-slate-800">
          <Bolt size={40} className="text-primary-brand" />
          <div>
            <h3 className="font-display text-xl font-bold mb-2">Instant Booking</h3>
            <p className="text-sm text-slate-400">No more phone calls. Confirm your appointment in 3 taps.</p>
          </div>
        </div>

        <div className="md:col-span-2 bg-primary-fixed/30 rounded-2xl p-10 flex flex-col sm:flex-row items-center gap-10 border border-slate-100 border-dashed">
          <div className="hidden sm:block w-32 h-32 flex-none">
            <img 
              className="w-full h-full object-cover rounded-2xl shadow-strong" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBidDQn_syU6H7wSmbQFqoC70ujgQAyNSEos4kkynpij4MwDME6bz9drEA2r7uyO8O4O7ykw3YAWyotGkj1lC8S639y5-Kat6_lt0afWo5FyhhOLfWUl56U7fUYaEIghiQ6_3w7ayWqN6U1B5nmdijPi3XoLTWQBq2OF0vOFUC0NCSWkC7hPx2Pi85Q5VPvjsMypE9G-mAyddRX6MoLLCFW8c5J1IAL2XshxnQiOmfoBqV--Agqx7ieHZVpTjZRdBtZNg26kjMsgWI" 
              alt="Smart interface" 
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold mb-2">Smart Reminders</h3>
            <p className="text-sm text-on-surface-subtle leading-relaxed">
              Automated SMS and email reminders ensure you never miss your slot. Timely, professional, and reliable.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
