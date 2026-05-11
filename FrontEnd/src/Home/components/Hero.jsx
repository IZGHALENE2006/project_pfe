import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MOROCCO_CITIES } from '../../utils/moroccoCities';

export default function Hero() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const cityOptions = useMemo(() => MOROCCO_CITIES, []);
  const canSearch = searchTerm.trim() !== '' || selectedCity.trim() !== '';

  const handleSearch = (event) => {
    event.preventDefault();

    const term = searchTerm.trim();
    const city = selectedCity.trim();

    if (!term && !city) {
      return;
    }

    const params = new URLSearchParams();

    if (term) {
      params.set('q', term);
    }

    if (city) {
      params.set('city', city);
    }

    const queryString = params.toString();
    navigate(queryString ? `/Find?${queryString}` : '/test');
  };

  return (
    <section className="relative pt-12 md:pt-20 pb-16 px-5 overflow-hidden">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="z-10"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed font-medium text-xs mb-6 uppercase tracking-wider">
            The Professional's Choice
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold text-on-surface-main mb-6 leading-tight">
            Find your barber <br/>
            <span className="text-primary-brand">easily</span>
          </h1>
          <p className="text-lg text-on-surface-subtle max-w-lg mb-10 leading-relaxed">
            Premium grooming experiences at your fingertips. Book high-end barbers in your city with professional punctuality and effortless utility.
          </p>

          <form
            onSubmit={handleSearch}
            className="bg-white rounded-2xl shadow-strong p-2 flex flex-col md:flex-row gap-2 max-w-2xl border border-slate-100"
          >
            <div className="flex-1 flex items-center px-4 gap-3 border-b md:border-b-0 md:border-r border-slate-100 py-3 md:py-0">
              <Search className="text-slate-400" size={20} />
              <input 
                className="w-full border-none focus:ring-0 text-on-surface-main bg-transparent outline-none placeholder:text-slate-400" 
                placeholder="Salon or service (Fade, Beard, Trim...)" 
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="flex-1 flex items-center px-4 gap-3 py-3 md:py-0">
              <MapPin className="text-slate-400" size={20} />
              <select
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                className="w-full border-none focus:ring-0 text-on-surface-main bg-transparent outline-none"
              >
                <option value="">Select city</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <motion.button 
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={!canSearch}
              className="bg-primary-brand text-white h-12 md:h-14 px-8 rounded-xl font-semibold hover:bg-primary-hover transition-all whitespace-nowrap"
            >
              Search Now
            </motion.button>
          </form>
        </motion.div>

        <div className="relative hidden lg:block">
          <div className="absolute -top-12 -right-12 w-96 h-96 bg-primary-fixed opacity-20 blur-3xl rounded-full"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4 pt-12">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="rounded-xl overflow-hidden shadow-strong aspect-[4/5] bg-slate-200"
              >
                <img 
                  className="w-full h-full object-cover" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuC1vZcnYMGUN5fXXBXtxYsy-41uyxcXACZyqfhXdJ8XLWlAqpA1ren1S2aKTmzHx9m0Niee4E6CBeF_KftsjxwWoZO5I95htJWIOG_aUHNx-JQxBDVJ-WmtYZnoWJs73DmsZ4P75OEewbjxjX2pmRf-cdUbzYexGkt0VTGXBotUBvoslZtyiFoTgA7ybrnFNzV8Pz0FJPRVxutNUkZTrjxsp7n-BjqRRMezfsQ9f0pUdDw0-FHfSQWBuIqAyLFmRHvf-GKpnsK36tg" 
                  alt="Modern barbershop" 
                  referrerPolicy="no-referrer"
                />
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="rounded-xl overflow-hidden shadow-strong aspect-square bg-slate-200"
              >
                <img 
                  className="w-full h-full object-cover" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDEchOuu-b1Llo3ly4yQkVevPjnxff--jhYnB2VndxUsi4jnrsZ7nGvG96ixq8o7IeWHTL9e0dbWuGwjFfWxgxMXbn9_JbNBkHPFa68D2vCo7ToJq7Q9zge9lArpdHOAJsxXWLT9uxWHfWEy4zs0g6pNoOZObPHDD6hBm1ElIGVopwxSW6t3LHJ4FXp5Kp4Dq6-0txv5VXO-pWcMU9fgljjhJR8453wBFSZJcx-Z8_rt8HvnfloDdShal5BZV10Ouomh3saojTWufw" 
                  alt="Barber tools" 
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>
            <div className="space-y-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="rounded-xl overflow-hidden shadow-strong aspect-square bg-slate-200"
              >
                <img 
                  className="w-full h-full object-cover" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBAHrwGGrITOokXtFxx-sVN-BLivF5JO2OeZx5Uu1FMsLBn13zEH1zdUzWCDuM4PqRKE2Ud5RWnYYEhxx68rnE1ptztmnLjzQxdPVFjYHJzEK1sAh_9KiYivYqsPUCtsDMDXYVDk78-tZBIe84ajzcxOcfZEK_YwgmfQA0KXYJxlzJsATdN-cSFeKLtYoQ7TPdNC0UIl6JATXYphqVSDpP24GT4vHiOtlINW9vziPT9NBD2klch3oUb6FrhyfbjiDCnJ4tBAZ5MdjU" 
                  alt="Beard styling" 
                  referrerPolicy="no-referrer"
                />
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className="rounded-xl overflow-hidden shadow-strong aspect-[4/5] bg-slate-200"
              >
                <img 
                  className="w-full h-full object-cover" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCktw5MqdiekoUJSJTFZsdWslThQTMkAsVLdKQ4ujUgg0x4f3fm63JEuDNmcdLfQ1mQBrR3jkM1F5F9auo0nrtC9FNuZnwc4rhL07B7NlWyGwhEVEUMHBR-n3_f-QrekuAKuTCP1TCClESozPJFSzMWZ_pT2ebvbSkYX3e8rEHF5HeNHT8pZdnpRymUS2Lq288-eX0udm-YjM4Qm9chg9jxGU7h91UdJf38v4bR3HRQ-5rVSTQLlHPYVagT6wQGiKDlCVxXmL1QhXQ" 
                  alt="Side fade" 
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
