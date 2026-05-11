/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Eye, 
  ArrowRight,
  Star,
  Laptop
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearAuthError, registerUser } from '../features/auth/authSlice';

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!agreedToTerms) {
      return;
    }

    try {
      await dispatch(
        registerUser({
          name,
          email,
          password,
        })
      ).unwrap();

      navigate('/verify-email');
    } catch {
      // Error is stored in Redux state.
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}


      <main className="flex-1 flex">
        {/* Left Side: Form */}
        <div className="flex-1 flex items-center justify-center p-6 md:p-12 lg:p-24 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-[440px] flex flex-col gap-8"
          >
            {/* Hero Text */}
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-display font-bold text-on-surface">
                Create your account
              </h1>
              <p className="text-on-surface-variant text-base">
                Join our community of professionals and book your next fresh cut in seconds.
              </p>
            </div>

            {/* Registration Card */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100">
              <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-on-surface-variant px-1" htmlFor="full_name">
                    Full name
                  </label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors" size={20} />
                    <input 
                      id="full_name"
                      type="text" 
                      placeholder="John Doe"
                      className="w-full h-14 pl-12 pr-4 bg-white border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all outline-hidden placeholder:text-slate-300"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-on-surface-variant px-1" htmlFor="email">
                    Email
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors" size={20} />
                    <input 
                      id="email"
                      type="email" 
                      placeholder="john@example.com"
                      className="w-full h-14 pl-12 pr-4 bg-white border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all outline-hidden placeholder:text-slate-300"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-on-surface-variant px-1" htmlFor="phone">
                    Phone number
                  </label>
                  <div className="relative group">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors" size={20} />
                    <input 
                      id="phone"
                      type="tel" 
                      placeholder="+1 (555) 000-0000"
                      className="w-full h-14 pl-12 pr-4 bg-white border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all outline-hidden placeholder:text-slate-300"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-on-surface-variant px-1" htmlFor="password">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors" size={20} />
                    <input
                      id="password"
                      type="password"
                      placeholder="........"
                      className="w-full h-14 pl-12 pr-12 bg-white border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all outline-hidden placeholder:text-slate-300"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface transition-colors cursor-pointer">
                      <Eye size={20} />
                    </button>
                  </div>
                </div>

                {/* Terms */}
                <div className="flex gap-3 px-1">
                  <input
                    type="checkbox"
                    id="terms"
                    className="mt-1 h-5 w-5 rounded border-outline-variant text-primary focus:ring-primary/20 accent-primary"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                  />
                  <label htmlFor="terms" className="text-xs text-on-surface-variant leading-relaxed">
                    By creating an account, you agree to our <a href="#" className="font-bold text-primary hover:underline">Terms of Service</a> and <a href="#" className="font-bold text-primary hover:underline">Privacy Policy</a>.
                  </label>
                </div>

                {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

                {/* Continue Button */}
                <motion.button 
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full h-14 bg-primary-container text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  type="submit"
                  disabled={loading || !agreedToTerms}
                >
                  {loading ? 'Creating account...' : 'Continue'}
                  <ArrowRight size={20} />
                </motion.button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-4 my-8">
                <div className="flex-1 h-px bg-outline-variant"></div>
                <span className="text-xs font-bold text-outline uppercase tracking-widest">or</span>
                <div className="flex-1 h-px bg-outline-variant"></div>
              </div>

              {/* Social Buttons */}
              <div className="grid grid-cols-2 gap-4">
                <button className="h-12 flex items-center justify-center gap-2 bg-white border border-outline-variant rounded-xl text-sm font-semibold text-on-surface hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer">
                  <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCK1ym6xcj17nBW9j0bBkEKY33sjR4D4-SgSA02dGewciAg_6_fv2wXNGMM8m5X4jMeMtDqe2GpNSIrDHaNr_BoWVl8u2pnPR9Ufhy7IFPQIE4nHT8RflS4xJKVVMQsvuc9WXpoAK2yjscp5q5hQ90Or-oAvcsu4ruLMNMrGB8hqezbvXOILZi5PyUkxf1mSfHFUGj0kkkLBOD0ATZL4sHMbgtaJQr0i9kcgsa4tYuL1R-RxLCahSD-XlhQNvE2BbRGtJjGSjsNk1c" alt="Google" className="w-5 h-5" referrerPolicy="no-referrer" />
                  Google
                </button>
                <button className="h-12 flex items-center justify-center gap-2 bg-white border border-outline-variant rounded-xl text-sm font-semibold text-on-surface hover:bg-slate-50 active:bg-slate-100 transition-all cursor-pointer">
                  <Laptop className="w-5 h-5" />
                  Apple
                </button>
              </div>
            </div>

            {/* Footer */}
            <p className="text-center text-sm text-on-surface-variant">
              Already have an account? <Link to="/login" className="font-bold text-primary hover:underline">Log in</Link>
            </p>
          </motion.div>
        </div>

        {/* Right Side: Visual Group */}
        <div className="hidden lg:block w-[40%] relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/80 to-transparent z-10" />
          <img 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAR8RvBsSfrxVtr1SaMm7xHg8A4k1AUf-ORTjXQDQMlwbty0DdC_uNROwEdogl4KD46eaW9yHbFowsy2PhQ37sp7rlfGLQeXAckMMtKQ3S6e9xp2WDReF906UUtTDGKBoC1tVNTMcZnd6kDnGtx8TywiDFQmLLhKFUXA8Z-Gr5wgImjVKmB9QYOhrbJN1VwnnVv4qfYaX1kurK74DcYMb8CDa4yv0o_mf1CK7DSjhHPKLjRjD4RLnBZkAEi2BuEW5_dvoNM_S6flXc" 
            alt="Barbershop" 
            className="absolute inset-0 w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          
          {/* Testimonial Overlay */}
          <div className="absolute bottom-16 left-8 right-8 z-20">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="p-8 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 text-white"
            >
              <div className="flex gap-1 text-yellow-400 mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} size={18} fill="currentColor" />)}
              </div>
              <p className="text-xl md:text-2xl font-display font-semibold mb-6">
                "The best booking experience I've had. Clean, professional, and reliable."
              </p>
              <div className="flex items-center gap-4">
                <img 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBfRD2h_L3eItUlSGsJCiWWGA8EPPfNbEJWSSauwM_CfPbsmVdvH0f-fiTMOLmxD--P1AKmhpy2lhBuUF7T03UliZAV0L2lkA-QDA7riVBPSG7I-uRY7vb1rE2As_Mtxq_DU9BtMFNs5kbuiB8iKBe_9BQN_97rznaz9QlulF4lhWNLCBtARwqNbRvedNUfMRUWry9icEkyDaggVzPbMass5ZsCuz9dA5aBW0WJrLxw6Tfvc-YpqBFR6PaIqt_M88PcUWhudPABBUw" 
                  alt="Marcus Peterson" 
                  className="w-12 h-12 rounded-full object-cover border border-white/20"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="font-bold text-white">Marcus Peterson</div>
                  <div className="text-sm text-white/70">Software Engineer</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}

