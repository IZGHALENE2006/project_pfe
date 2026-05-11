import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Scissors, 
  Check 
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearAuthError, updateUserRole } from '../features/auth/authSlice';

/**
 * Header component for TrimTime
 */


/**
 * Role selection card component
 */
const RoleCard = ({ id, title, description, icon, selected, onSelect }) => {
  return (
    <motion.button
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(id)}
      className={`
        relative flex flex-col items-start text-left p-8 rounded-xl transition-all duration-300 border-2
        ${selected 
          ? 'bg-white border-primary ring-4 ring-primary/5 shadow-md' 
          : 'bg-white border-transparent hover:border-outline-variant role-card-shadow'
        }
      `}
    >
      <div className={`
        mb-6 p-4 rounded-lg transition-transform duration-300
        ${selected ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-on-surface-variant'}
      `}>
        {icon}
      </div>
      
      <AnimatePresence>
        {selected && (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="absolute top-4 right-4 bg-primary text-white rounded-full p-1"
          >
            <Check className="w-3 h-3" strokeWidth={4} />
          </motion.div>
        )}
      </AnimatePresence>

      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-sm text-on-surface-variant font-sans leading-relaxed">{description}</p>
    </motion.button>
  );
};

/**
 * Social proof banner component
 */
const SocialProof = () => {
  const avatars = [
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCDXdsO_hoIjudmZg-jS-X7WqLF-8cK-ZtW2pBnLLY3eyr9ZCm_XehEkC96SEpfv5j-dxuCBlhpgkIOK0Ey7dAdAVhbGDTXKwwX3UzWUG5tcHiC68nsM56kwZs7VHzQbxtggBRTDrkaUHOHz2L4q4tnBHIpVhZbFRuT0_-VGtQBtpputsnXvdfetUTyOH8Wi13piHCJWTbDi1ZICz8uuC4H3fSy6_yH-VhMYABhdUgbX62XnQOiROsEKMTCfMk8HFVVM8aHp4Q24Og",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBqOz8NYfe_GC55rfyAzesUYyYyGatxSqGSWgXevwvtChjnnxj9ptyTJIDZiQM8RgDiLcgVxc5nc4v3Hg-NHAwXPe36N8aiFaVTsxEurCjiHB820QLsGivj4wpkvkBsLa2fzJ1LciPv2vsu-qWXnGH4Vq9PKJqxtO8YGLdJztwBBGgsT6qWPsYZeKVA5IzjMgh4B1xPJJgMg-knSvGKfRYCLNsj4lxcAMYsatEbNL7UOodNgMTS_56aoYGUgBvqM-GYSXOZRW2dqsA",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuC8DcU44Aspd1xJ4twxHK1zcSE8zXtZSoc5k7KG8yL32IvCDpY4b8yWHaCzrHbR_bocJo06_cThAKV2lpigBpllGeUZxlWP8yjCKR13Tkhs1RxVirBzFqaN4_lyRp5WOzLVPLE1gNJqpRpHbl9Z_0LkxphRVKAEHwVtnmO_HgBsCr6QGO4c6FTukOGDPfbD4LEb0fron44yuArFBEjvg0UG8ogvamntgFx9a3kniZ5MG7kgg6thaHv1Fo08yL3l9v0k-zVwlkUR47E"
  ];

  return (
    <div className="relative overflow-hidden bg-surface-container-high rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8 mb-12 border border-primary/5">
      <div className="flex-1 text-center md:text-left">
        <h4 className="text-xs font-semibold text-primary mb-2 uppercase tracking-widest font-sans">Trusted by professionals</h4>
        <p className="text-sm text-on-surface-variant font-sans">Join a community of over 5,000+ top-rated barbers and grooming specialists worldwide.</p>
      </div>
      <div className="flex items-center">
        <div className="flex -space-x-3 mr-4">
          {avatars.map((src, i) => (
            <img 
              key={i}
              className="w-11 h-11 rounded-full border-2 border-white object-cover shadow-sm" 
              src={src} 
              alt="Professional barber"
              referrerPolicy="no-referrer"
            />
          ))}
          <div className="w-11 h-11 rounded-full border-2 border-white bg-primary text-white flex items-center justify-center text-[10px] font-bold shadow-sm">
            +5k
          </div>
        </div>
      </div>
      <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
    </div>
  );
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: "easeOut"
    }
  }
};

export default function ChoiceRole() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);
  const [selectedRole, setSelectedRole] = useState('client');

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleContinue = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (selectedRole === 'barber') {
      navigate('/barber-choix');
      return;
    }

    try {
      await dispatch(updateUserRole({ role: 'client' })).unwrap();
      navigate('/');
    } catch {
      // Error handled in Redux state.
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface font-sans">
    
      
      <main className="flex-grow flex items-center justify-center px-6 py-12">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-2xl mx-auto"
        >
          {/* Hero Section */}
          <motion.div variants={itemVariants} className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-on-surface mb-6 tracking-tight">Choose your role</h1>
            <p className="text-lg text-on-surface-variant max-w-md mx-auto leading-relaxed">
              Tell us how you'll be using TrimTime so we can tailor the experience for your needs.
            </p>
          </motion.div>

          {/* Role Selection Grid */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <RoleCard 
              id="client"
              title="Client"
              description="Book barbers and manage your appointments effortlessly."
              icon={<User className="w-8 h-8" />}
              selected={selectedRole === 'client'}
              onSelect={setSelectedRole}
            />
            <RoleCard 
              id="barber"
              title="Barber"
              description="Offer your services and manage bookings in one place."
              icon={<Scissors className="w-8 h-8" />}
              selected={selectedRole === 'barber'}
              onSelect={setSelectedRole}
            />
          </motion.div>

          {/* Social Proof */}
          <motion.div variants={itemVariants}>
            <SocialProof />
          </motion.div>

          {/* Primary Action */}
          <motion.div variants={itemVariants} className="flex flex-col items-center gap-6">
            <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full h-16 bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all duration-200 text-lg"
              onClick={handleContinue}
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Continue'}
            </motion.button>
            {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
            <p className="text-sm font-medium text-outline">
              Already have an account? <Link className="text-primary font-bold hover:underline ml-1" to="/login">Sign In</Link>
            </p>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer Spacer */}
      <footer className="h-12"></footer>
    </div>
  );
}
