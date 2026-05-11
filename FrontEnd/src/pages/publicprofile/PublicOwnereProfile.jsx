/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Star,
  MapPin,
  Mail,
  Phone,
  Share2,
  Award,
  Briefcase,
  ShieldCheck,
  Search,
  Calendar,
  User,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { AllOwnerProfiles } from "../../slices/ownereSlice";
import { resolveMediaUrl } from "../../utils/mediaUrl";

const IMAGES = {
  hero: "https://lh3.googleusercontent.com/aida-public/AB6AXuBEKsauVjOJspm1YNPiWcdZ8iNdDSVIsyWkddzjJeO-fBfmBcTWGRrfJgE9OY5g_SLA5S07tSKVey17zDbjQTwQDQ9AEf9N5TXIxSBneemr4TkL4y1Vyg3o7ZBJCEJ2XSppIwMF-CGrYK5OsV38zCb5jixnMfDqPkdG9QCYW_FDVZxTn6kCURYqJ5YiTWpmuD4P7_nvjXwKxslPpLP-akAV3arlvq99_25gbdjQFb4tnNuHaRfZo_h6nfFAju4mEi7CW19jOpaulKo",
  profile: "https://lh3.googleusercontent.com/aida-public/AB6AXuAS4R_NA2xQyyJEUMuwFAT8r1s3oolXs6UJ6IrIXcv0g94-1khwLsYYgWiPXqRHIQ9zf1uqcdSkdD5U3tFnYUQsdyIFiConyivSpMsXl2VMhmVZbybSDiagspUMGJa7OOOpELEZsMEucUCVUcJQn60qf3n9FF674VlqfE-tD1Akp2z1CDo6_ePS0d6FaHJe4KhRfaZmgG2lNBdlZAnth7tGuRGpbmofcilXg6j84zFkVPKYeEWanFptPHR_4sSoqpFBs6Mke_UwLjs",
  salon1: "https://lh3.googleusercontent.com/aida-public/AB6AXuBEKsauVjOJspm1YNPiWcdZ8iNdDSVIsyWkddzjJeO-fBfmBcTWGRrfJgE9OY5g_SLA5S07tSKVey17zDbjQTwQDQ9AEf9N5TXIxSBneemr4TkL4y1Vyg3o7ZBJCEJ2XSppIwMF-CGrYK5OsV38zCb5jixnMfDqPkdG9QCYW_FDVZxTn6kCURYqJ5YiTWpmuD4P7_nvjXwKxslPpLP-akAV3arlvq99_25gbdjQFb4tnNuHaRfZo_h6nfFAju4mEi7CW19jOpaulKo",
  salon2: "https://lh3.googleusercontent.com/aida-public/AB6AXuB24_Oq3sZrOKap5xUULAQpOKw6SBLBewCK6vI1PdK3V568rhJe1ThDa8qD043_i7kfxwfFd9vd62mVC2KiITqgYOtvsEjy9MNfVlfLGk__2lVHy96cs8trkKKe1HOuTFaqgcVfAxCAZKvjvZibyAPDmJEzeyd-mYAz0LIfpNUzIS_TUoZ6IpjuqWMjp5sDdxP1f8wSLhxLP4L_IKNCx9VwnoJaPykUL6wdcadbTpoSLcLFOXduGzXxjdzuI6_tkeLbFa-05da_T3A",
  salon3: "https://lh3.googleusercontent.com/aida-public/AB6AXuAlk_iX-6B2RPtFy1AOvXySbqH6jxJp0-cSInZWe3cMuU4st7xuOYqP19cNci2YPLaqGEJeDRsyyfdbUdOA4AH7p3QUEqqqadllgrp2qJ6_ykb7CwRSrsF2Szbh-Grbb-lWRk3b7g4TljO4WJH673FlPEHKp2bcok6ib_V1k7f-VTPZE5MzC-xCrj2roPnWoxdKT76jf0Gv8d8Yce7KarFtMOZmPdo5S9yJBYMr4eXNvlNO1RcIznKpFh55NHH5Gnw0SuziI3iqrhc",
  gallery: [
    "https://lh3.googleusercontent.com/aida-public/AB6AXuB24_Oq3sZrOKap5xUULAQpOKw6SBLBewCK6vI1PdK3V568rhJe1ThDa8qD043_i7kfxwfFd9vd62mVC2KiITqgYOtvsEjy9MNfVlfLGk__2lVHy96cs8trkKKe1HOuTFaqgcVfAxCAZKvjvZibyAPDmJEzeyd-mYAz0LIfpNUzIS_TUoZ6IpjuqWMjp5sDdxP1f8wSLhxLP4L_IKNCx9VwnoJaPykUL6wdcadbTpoSLcLFOXduGzXxjdzuI6_tkeLbFa-05da_T3A",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCdZHsurkPxEw81LX_P9HN6bdgz5ei_LQQXIiTG-5Hwx8zGoKm6SphigR4aMoDi87ysu8lkBcVrY5pM-aZw0RADq8cEKRVOi8_zZYG-VDIt8ILefsax5hN3StKCnZ_RiBrWHXvWAiODoVESPJpVsW9oCs_8yRsVn0Zvg4JT6ezNVKzW3Ua0vU25AEVfD19xvrn77n774VPeamm9aYKpbTfv72keEN3Et1ffCJeEZeZ68pBRVcEjVt05XReRNi_si0E3nXzgZ17cfMA",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDB3szAxy0elClG8ltIdEPvF_iVjVCFRSgJ-i104zg_AjS1jcwr0lpF_XwmeQxYJhfggg0hRmXjQDpud-kRBuvLL7rFFLZI93eThxU4EovdffLdbWWAKMYtF0l7np-G3EfuIs_dInWtpIPsQyNrXrilH0jALjuCjcAFc0ojFARmaMC-b0WtQgMbT86sxGGCzzoOQz9d23Ila0XRmZ0RpWQXNLCyMh-hrYR8w0AMXEzz-tqfQ67gG68SDCxdXEFo676BSSAvZqqTzKk",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAHONe1f0HCo8Yhcl3iBhg61kSeuOM3vDwOtcEea7Gey2yI-ntDHsTrQ0vDhvxgXPtVAdnj5V3Kuae6BkEeGpQkGRWYnSxDYCl8esMRrB3PYLTTMZToRC6FbxZM3Vja7nJGV4nENEMl52eTcCfPyoSKOcTAhYjfZ782qPv7sHiFGoMMoPZfr1BswxXpsn2FE0tUiXM0mvqsjWJl0BiAp464TLlAKBWwgyfHAy9poI7dW-KDS92Z6vMWrt358bnB7EKnBHLLxy2wInU",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAlk_iX-6B2RPtFy1AOvXySbqH6jxJp0-cSInZWe3cMuU4st7xuOYqP19cNci2YPLaqGEJeDRsyyfdbUdOA4AH7p3QUEqqqadllgrp2qJ6_ykb7CwRSrsF2Szbh-Grbb-lWRk3b7g4TljO4WJH673FlPEHKp2bcok6ib_V1k7f-VTPZE5MzC-xCrj2roPnWoxdKT76jf0Gv8d8Yce7KarFtMOZmPdo5S9yJBYMr4eXNvlNO1RcIznKpFh55NHH5Gnw0SuziI3iqrhc",
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDTvLroOGuvw-vxzKhwCn6WtFQcGrAJ768rISalihcyYSZw0_BUK8aNfeFbgOWsnUMart--m4VWHjZTvn9hPztQCG6oAqeJ3_tKGomnGJra8CWu9HUXoW-wGBYgDcWjC60BDL33c9xxLYQcsIxfg9cx8WFm21hlzLk6YTRbjxtR10Bzhgv9oziTTo7iJNhZriIP7EV3iL0A-x6i3RpdhKtzqun-GxE2MFABCiNp9RekiEgQUkn6LTlYEmHVTPWRjl_n6Caf3mkbeFg",
  ],
};

const TABS = ["My Salons", "Gallery", "Certificates & Licenses", "About"];

const CERTIFICATES = [
  { title: "NYS Master Barber License", desc: "Issued 2008 - Active", icon: Award },
  { title: "Salon Management Certification", desc: "Vidal Sassoon Academy", icon: Briefcase },
  { title: "Health & Safety Compliance", desc: "Board of Barbering 2024", icon: ShieldCheck },
];

export default function PublicOwnereProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("My Salons");
  const showSalons = activeTab === "My Salons";
  const showGallery = activeTab === "Gallery";
  const showCertificates = activeTab === "Certificates & Licenses";
  const showAbout = activeTab === "About";

  const { AllOwners, loading, error } = useSelector((state) => state.owners);
  const { id } = useParams();

  useEffect(() => {
    if (Array.isArray(AllOwners) && AllOwners.length === 0) {
      dispatch(AllOwnerProfiles());
    }
  }, [AllOwners, dispatch]);

  const owner = AllOwners.find((o) => o.id === Number(id));
  const salons = owner?.salons || [];
  const ownerName = owner?.user?.name || "Salon Owner";
  const ownerPhone = owner?.user?.phone || "N/A";
  const ownerCity = salons[0]?.city || "No city available";
  const ownerImage = resolveMediaUrl(owner?.image_profile || owner?.user?.avatar || IMAGES.profile, IMAGES.profile);
  const heroImage = resolveMediaUrl(
    salons[0]?.cover_image || owner?.user?.cover_image || salons[0]?.galleries?.[0]?.image || IMAGES.hero,
    IMAGES.hero
  );
  const galleryImages = salons
    .flatMap((salon) => (Array.isArray(salon?.galleries) ? salon.galleries : []))
    .map((galleryItem) => resolveMediaUrl(galleryItem?.image || "", ""))
    .filter(Boolean);

  if (!owner && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-slate-500">Loading owner profile...</p>
      </div>
    );
  }

  if (!owner && !loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-slate-500">{error || "Owner profile not found."}</p>
      </div>
    );
  }
  console.log(owner);
  
  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/10 selection:text-primary">
      {/* Header */}

      <main className="flex-grow pb-24 md:pb-32">
        {/* Banner Section */}
        <section className="relative w-full h-[240px] md:h-[360px] bg-slate-200 overflow-hidden">
          <img alt="Barber Shop Interior" className="w-full h-full object-cover" src={heroImage} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </section>

        <div className="max-w-7xl mx-auto px-5 md:px-10 relative">
          {/* Profile Header Overlap */}
          <div className="flex flex-col md:flex-row items-end md:items-center -mt-16 md:-mt-20 gap-4 md:gap-8 mb-8">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative">
              <img
                alt={ownerName}
                className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg object-cover"
                src={ownerImage}
              />
              <div className="absolute bottom-3 right-3 w-6 h-6 bg-green-500 border-4 border-white rounded-full" />
            </motion.div>

            <div className="flex-1 pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-2xl md:text-3xl font-bold text-white md:text-on-surface">{ownerName}</h1>
                <CheckCircle2 className="w-6 h-6 text-primary fill-primary/10" />
                <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ml-2">
                  Studio Owner
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-6 mt-3 text-sm">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>4.9</span>
                  <span className="text-slate-500 font-normal">(Studio Rating)</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <MapPin className="w-4 h-4" />
                  <span>{ownerCity}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mb-2 w-full md:w-auto">
              <button className="flex-1 md:flex-none px-6 py-3 bg-primary text-white rounded-2xl font-semibold shadow-lg shadow-primary/20 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2">
                <Mail className="w-4 h-4" /> Send Message
              </button>
              <button className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl font-semibold shadow-sm hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center gap-2">
                <Phone className="w-4 h-4" /> {ownerPhone}
              </button>
              <button className="p-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-semibold shadow-sm hover:bg-slate-50 active:scale-95 transition-all">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="sticky top-16 z-40 bg-background/95 backdrop-blur-sm border-b border-slate-200 flex gap-8 overflow-x-auto hide-scrollbar mb-10">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 border-b-2 font-display text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-on-surface"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-16">
            {showSalons && (
              <section id="salons" className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="font-display text-2xl font-bold">My Salons</h2>
                  <p className="text-slate-500 text-sm">Managing {salons.length} locations</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {salons.map((salon, i) => (
                    <motion.div
                      key={salon.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => {
                        if (!owner?.id || !salon?.id) return;
                        navigate(`/salon/${owner.id}/${salon.id}`);
                      }}
                      className="group bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                    >
                      <div className="h-56 overflow-hidden relative">
                        <img
                          alt={salon.salon_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          src={resolveMediaUrl(salon?.cover_image || salon?.galleries?.[0]?.image || ownerImage, ownerImage)}
                        />
                      </div>
                      <div className="p-6">
                        <h3 className="font-display text-xl font-bold mb-2">{salon.salon_name}</h3>
                        <div className="flex items-center gap-1.5 text-slate-500 text-sm mb-6">
                          <MapPin className="w-4 h-4" />
                          <span>{salon.city}</span>
                        </div>
                        <button
                          type="button"
                          disabled={!owner?.id || !salon?.id}
                          onClick={() => {
                            if (!owner?.id || !salon?.id) return;
                            navigate(`/salon/${owner.id}/${salon.id}`);
                          }}
                          className="w-full py-3 bg-slate-50 text-primary font-bold rounded-xl group-hover:bg-primary group-hover:text-white transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-50 disabled:hover:text-primary"
                        >
                          View Salon
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {showGallery && (
              <section id="gallery" className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-50">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="font-display text-2xl font-bold">Studio Gallery</h2>
                  <button className="text-primary text-sm font-bold flex items-center gap-1 group">
                    View All <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {galleryImages.map((img, i) => (
                    <motion.div key={i} whileHover={{ scale: 0.98 }} className="aspect-square rounded-2xl overflow-hidden cursor-pointer">
                      <img alt={`Gallery ${i + 1}`} className="w-full h-full object-cover" src={img} />
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {(showAbout || showCertificates) && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {showAbout && (
                  <div className={`${showCertificates ? "lg:col-span-8" : "lg:col-span-12"} flex flex-col`}>
                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-50 flex-grow">
                      <h2 className="font-display text-2xl font-bold mb-6">About {ownerName}</h2>
                      <div className="space-y-4 text-slate-600 leading-relaxed font-sans text-base">
                        <p>
                          {owner?.about || "No bio available yet."}
                        </p>
                 
                      </div>
                    </div>
                  </div>
                )}

                {showCertificates && (
                  <div className={`${showAbout ? "lg:col-span-4" : "lg:col-span-12"}`}>
                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-50 h-full">
                      <h2 className="font-display text-2xl font-bold mb-6">Certificates & Licenses</h2>
                      <div className="space-y-4">
                        {CERTIFICATES.map((cert, i) => (
                          <div key={i} className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100/50 hover:bg-slate-100/80 transition-colors">
                            <cert.icon className="w-6 h-6 text-primary flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-on-surface text-sm">{cert.title}</p>
                              <p className="text-xs text-slate-500 mt-1">{cert.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}


      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around items-end pt-3 pb-8 px-4 bg-white/90 backdrop-blur-xl border-t border-slate-100 z-50 rounded-t-[2.5rem] shadow-2xl">
        {[
          { label: "Explore", icon: Search, active: true },
          { label: "Bookings", icon: Calendar },
          { label: "Jobs", icon: Briefcase },
          { label: "Profile", icon: User },
        ].map((item) => (
          <a
            key={item.label}
            href="#"
            className={`flex flex-col items-center gap-1 px-4 py-1 rounded-2xl transition-all ${
              item.active ? "text-primary bg-primary/5" : "text-slate-400 hover:text-on-surface"
            }`}
          >
            <item.icon className="w-6 h-6" />
            <span className="text-[10px] font-bold tracking-tight uppercase">{item.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
