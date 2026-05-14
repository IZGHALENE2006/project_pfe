import React from 'react';
import { 
  ArrowLeft, 
  Edit, 
  FileText, 
  BadgeCheck, 
  Wallet, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Users
} from 'lucide-react';
import { motion } from 'motion/react';

const candidates = [
  {
    id: 1,
    name: "Marco V.",
    time: "2h ago",
    status: "New",
    quote: "I've been following SalonPro for years. My expertise in classic razor shaves would be a perfect fit for your...",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuC_KOvKMcuuAxeRfqXZ3dPnOFLFJDwYPp1FMdESfLJK26vzY-tfUnYJYr6E-OkqdYTWW1SP1Almvm1gST6Ge5EOovcAyjrmzsFdz1zWUeEQfhw_64SW0wUjzVl3RtPmcX4cdZmnX16RLF0DBhN-mDb--gtTRWojXCltk2Y017fbU92p8UMOfzKz-pIqofPSxFWtrYwjGKLRt523xcqbmpX7aAAq0yOpdeSbgvzRH4Prg7ns0gn6QIc3eqbzXbiql-wcOZEUG_cNqkI",
    primary: true
  },
  {
    id: 2,
    name: "David L.",
    time: "Yesterday",
    status: "Reviewed",
    quote: "Senior barber with 8 years experience in high-end salons in London. Looking to relocate and join a stable...",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCLwS4BCQ_4pmDmOBjpTMtjNkeQvALfqAPhjUot9nEzO8bpKrI_JkmehhE6WUKRj4aD53bY3RwHTTG2KXSLpMv38XTKUcEXQ_LokIz9nM6JDv4SxN8YTAs7mkWDhLZFxSKUvyOmvlTUFiM7WgUCgtM6eCAiIn8pv2MH09GE0onYYsxZtYbyo3Ma-NI6ZCZlfwiTcIYHjJPcO10jV9yKrwm-Wznku4_PjGav7jbdaLkKpqWS6qsATDPQ-5S0TNwTD_kS6JKBadXnLZQ",
    primary: false
  },
  {
    id: 3,
    name: "Sarah J.",
    time: "3 days ago",
    status: "Reviewed",
    quote: "Specialist in scissor work and texturing. I've heard great things about the team at SalonPro and would love to...",
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBI_wNniCf6_7nnfOo2blyfb7eQCq5_WZqoIn63YrvC5p__0spja0o-pJrTO6brAvn6W8F6fYqbipYms4hMbnLsmpayz1Fy2IJQALuoOUQAPq2drxQM57IgSKaYQoXd47I84HqYM7wvnik_CYjIM0SM4UYm3kVPdCEv1q10FbPIEdXUjIzdI4OGaOBYeguTiAJBmfGz2TfPBNXOpOeYXIL7uoyOQvskC5zBhKbe0cDqri0SAamZzbGAPwGQp1DTpdhQn9osKlQCmzU",
    primary: false
  }
];

export function JobBoard() {
  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Page Header Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button className="flex items-center gap-2 px-4 py-2 text-primary hover:bg-primary/5 rounded-xl transition-all font-bold text-sm group">
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            All Offers
          </button>
          <div className="h-6 w-[1px] bg-outline-variant/30"></div>
          <div className="flex items-center gap-4">
            <h1 className="font-display text-3xl font-bold text-on-background tracking-tight">Senior Barber</h1>
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-bold uppercase tracking-wider">Open</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-3 bg-secondary-container text-on-secondary-container rounded-xl font-bold text-sm hover:brightness-95 transition-all shadow-sm">
            Close Listing
          </button>
          <button className="px-6 py-3 bg-primary text-on-primary rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-primary/20 transition-all flex items-center gap-2">
            <Edit className="w-4 h-4" />
            Edit Offer
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Offer Info */}
        <div className="lg:col-span-2 space-y-8">
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-surface-container-lowest rounded-3xl custom-shadow-sm p-10 border border-outline-variant/10"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center">
                <FileText className="text-primary w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-bold text-on-surface">Job Description</h3>
            </div>
            
            <p className="text-lg text-on-surface-variant leading-relaxed mb-10 opacity-90">
              We are seeking an experienced Senior Barber to join our flagship urban grooming lounge. You will be responsible for providing high-end grooming services in a fast-paced, professional environment. The ideal candidate should have a deep understanding of traditional and modern techniques, ensuring every client leaves with a confidence-boosting experience.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-outline-variant/10 pt-10">
              <div>
                <h4 className="text-[10px] text-outline font-bold uppercase tracking-[0.2em] mb-6">Requirements & Skills</h4>
                <div className="flex items-center gap-3 mb-6 text-on-surface font-bold">
                  <BadgeCheck className="text-primary w-5 h-5" />
                  3+ Years Experience Required
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Shaving', 'Scissor Cut', 'Fade Expert', 'Beard Sculpting'].map((skill) => (
                    <span key={skill} className="px-4 py-2 bg-surface-container rounded-full text-xs font-bold border border-outline-variant/30 text-on-surface-variant">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-10">
                <div>
                  <h4 className="text-[10px] text-outline font-bold uppercase tracking-[0.2em] mb-6">Compensation</h4>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
                      <Wallet className="text-green-600 w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-on-surface">€3,500 - 4,500 <span className="text-sm font-normal text-on-surface-variant opacity-60">/ month</span></p>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-[10px] text-outline font-bold uppercase tracking-[0.2em] mb-6">Work Schedule</h4>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/5 flex items-center justify-center">
                      <Clock className="text-primary w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-on-surface">Tue - Sat</p>
                      <p className="text-sm text-on-surface-variant opacity-70">09:00 - 18:00 (1h break)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-surface-container-lowest rounded-3xl custom-shadow-sm overflow-hidden border border-outline-variant/10"
          >
            <div className="px-10 py-6 border-b border-outline-variant/10 flex justify-between items-center">
              <h3 className="font-display text-xl font-bold text-on-surface">Salon Environment</h3>
              <button className="text-primary font-bold text-sm hover:underline">View Gallery</button>
            </div>
            <div className="grid grid-cols-2 h-72">
              <div className="relative overflow-hidden group">
                <img 
                  alt="Salon Interior" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBznAw8XXW0N0_bmZz5MCdMV9q65ac8cRfLyOeifolKJVGJQmAgOstvFZP3_TjS3SUJyV4er5mJ9eSWiUlO27Xdxrgt0OxADJ7Jr5QnM_0Hfj87b-DltjFh4DPk5hslJLCBbwDfUWxUeKgNbgjBJEOEmQ6dlE4lnngUT_K5ZxlrQ9CuKKcq36n1Mg8DguHnfx3QJm2IbqSGwXrXRVPLqT3gt1Ko5MGXbDab-kBfQ8hn6RVpsBreoqREt4Tnb_o4jt-1Z1BBw-JZRlw"
                />
                <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
              <div className="relative overflow-hidden group border-l border-outline-variant/10">
                <img 
                  alt="Workstation Detail" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBsEPt_XAYPk6Y6p9kwF1lWCxLOinkk2Gej--C-ip_TrJdE2DFJsX6STWN_MAeZjpkHAvoQBxwTePrf6hJhKfBYT2aIDdG77M4Dhm4Dfkz703PwmY2jkF2QR73gkHNAKrBc4dOD6moZ-EiMp-JI6ZeFb6FNcrOejjTBTz2xvQ13Mw3pEuL-FqW12cAnU2ESChkpogH5Xn31CZYGxGW2J5rGPs3O_RrFptVyQMI9turObaA0LY7QZZHxMFfSEcQQ8bqmCyFToDpQn7g"
                />
                <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </div>
          </motion.section>
        </div>

        {/* Right Column: Applications List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-xl font-bold text-on-surface">Applications <span className="text-primary">(14)</span></h3>
            <span className="text-xs font-semibold text-outline">Sorted by Date</span>
          </div>

          <div className="space-y-4">
            {candidates.map((candidate, idx) => (
              <motion.div 
                key={candidate.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                className={`bg-surface-container-lowest p-6 rounded-2xl custom-shadow-sm border-l-4 transition-all hover:custom-shadow-md group relative overflow-hidden ${
                  candidate.primary ? 'border-primary' : 'border-transparent'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-4">
                    <img alt={candidate.name} src={candidate.image} className="w-12 h-12 rounded-full object-cover ring-2 ring-primary/10" />
                    <div>
                      <h4 className="font-bold text-on-surface group-hover:text-primary transition-colors">{candidate.name}</h4>
                      <p className="text-xs text-outline font-medium tracking-wide">{candidate.time}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider ${
                    candidate.status === 'New' ? 'bg-primary-container text-on-primary-container' : 'bg-secondary-container text-on-secondary-container'
                  }`}>
                    {candidate.status}
                  </span>
                </div>
                <p className="text-sm text-on-surface-variant line-clamp-2 mb-6 italic opacity-80 leading-relaxed">
                  "{candidate.quote}"
                </p>
                <div className="flex gap-2">
                  <button className="flex-grow py-2.5 bg-surface-container hover:bg-surface-container-high rounded-xl text-xs font-bold transition-all border border-outline-variant/20">
                    View Profile
                  </button>
                  <button className="w-10 h-10 flex items-center justify-center rounded-xl bg-green-50 text-green-700 hover:bg-green-100 transition-all border border-green-200/30">
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <button className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 text-red-700 hover:bg-red-100 transition-all border border-red-200/30">
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

          <button className="w-full py-4 text-primary font-bold text-sm bg-primary/5 hover:bg-primary/10 rounded-2xl transition-all border-2 border-dashed border-primary/20 flex items-center justify-center gap-2 group">
            <Users className="w-4 h-4 transition-transform group-hover:scale-110" />
            View All 14 Applications
          </button>
        </div>
      </div>
    </div>
  );
}
