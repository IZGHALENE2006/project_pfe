import React, { useMemo, useState } from 'react';
import { Store, Clock, Image, CloudUpload, Trash2, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { SalonFormData, DAYS } from '../types';
import { ensureCityOption } from '../../utils/moroccoCities';

const INITIAL_DATA: SalonFormData = {
  name: '',
  city: '',
  phone: '',
  address: '',
  description: '',
  isOpenForBusiness: true,
  openingHours: DAYS.reduce((acc, day) => {
    acc[day] = {
      open: '09:00',
      close: day === 'Saturday' ? '16:00' : (day === 'Thursday' || day === 'Friday' ? '20:00' : '18:00'),
      isClosed: day === 'Sunday',
    };
    return acc;
  }, {} as Record<string, any>),
  gallery: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD15FMqdkPve5eKdpSn9YbU51eVQt_iu6hzu3n_TFPwE04_DFGFiSy0tuzWREiQ73NkEJNYqayr3HHpGpAdqMwaCUbHQRj2YlxYKAcNKH5Eblir5gSrxgu2HsIbNnfWAmBmR0XHGcR0Vnew01N2CRkQRcpz8hvHl5YJ4NgQEFTrYq-TlsdcPhb-i8fn9sG8hKVmUO9uO6U1qaB1UGOL4yJOlw_Hd-Fz4SBSkJpxVM-IA3aRr-BMt8dsuHqUBDj4aOIwptNsNdOlooo',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBUvtMOFL9ajGQrrZlefWo8XLWKBycrJl3hzmlhIYyO_MYYpKmbz395AlR6hxrIXn3NWpOJmjGlUt7Tv5gRsShlwCQdWIIriGe1TWcSo5qYdy0bUfa0_xWpoPz_DMubx6NyTj6svp3H_rZctPzDXz4IviZntTRdOSlzFjeqzFtoW_M4B91MQd5ryN9kgJUIaLBqFTN-B-xxFgj4yjgWcgJ2AljuvzwalisHJhMvlWHtksWz-GfAnN98az_XhymVG3vzASWX9YjaHC8',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCU_Y9TaFEFwvv0cznj-HMIjLaDIWp2pF2kpp0ishwBgJDlcLMrkSfcePSvJYg50WI0zS2LkYC1ILZc04cL6VUFIoTzEfaOS8WIoSJ4OQL3e_Q9hGNk6ShBGSoJG4di9eNszn28WMSq1tukbj3ieDB7b3EUffPl7tMQWsJEa-RJYwF5csfFxmcEOZp0fI5vNPIqgF8z_vf5MSwtEB6WnZRqOel1Pqs3v3Jc--w_J7FGQ7sDPnGJh_4eWToQI2ofKVRHjwnuwyP7q6w',
  ],
};

export default function SalonProfileForm() {
  const [formData, setFormData] = useState<SalonFormData>(INITIAL_DATA);
  const cityOptions = useMemo(() => ensureCityOption(formData.city), [formData.city]);

  const handleOpeningHoursChange = (day: string, field: 'open' | 'close' | 'isClosed', value: any) => {
    setFormData((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: {
          ...prev.openingHours[day],
          [field]: value,
        },
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-on-surface mb-3">Salon Profile</h1>
        <p className="text-slate-500 max-w-lg mx-auto">
          Tell us about your space. This information will be visible to your future clients.
        </p>
      </div>

      {/* General Information Card */}
      <section className="form-card">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2.5 rounded-xl">
              <Store className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">General Information</h2>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-full border border-slate-100">
            <span className="text-xs font-bold text-slate-600">Open for Business</span>
            <button
              onClick={() => setFormData(p => ({ ...p, isOpenForBusiness: !p.isOpenForBusiness }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                formData.isOpenForBusiness ? 'bg-primary' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  formData.isOpenForBusiness ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Salon Name</label>
            <input
              type="text"
              placeholder="e.g. The Gentleman's Club"
              className="input-field"
              value={formData.name}
              onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">City</label>
            <select
              className="input-field"
              value={formData.city}
              onChange={e => setFormData(p => ({ ...p, city: e.target.value }))}
            >
              <option value="">Select city</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Phone Number</label>
            <input
              type="tel"
              placeholder="+44 20 7946 0000"
              className="input-field"
              value={formData.phone}
              onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Address</label>
            <input
              type="text"
              placeholder="123 Barber Street, Soho"
              className="input-field"
              value={formData.address}
              onChange={e => setFormData(p => ({ ...p, address: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
            <textarea
              placeholder="Briefly describe your salon's vibe and specialties..."
              rows={4}
              className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50/50 transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-slate-400"
              value={formData.description}
              onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
            />
          </div>
        </div>
      </section>

      {/* Opening Hours Card */}
      <section className="form-card">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-primary/10 p-2.5 rounded-xl">
            <Clock className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-on-surface">Opening Hours</h2>
        </div>

        <div className="space-y-4">
          {DAYS.map((day) => (
            <div key={day} className="grid grid-cols-12 gap-4 items-center py-2">
              <div className="col-span-3 font-semibold text-slate-700">{day}</div>
              {formData.openingHours[day].isClosed ? (
                <div className="col-span-9">
                  <button
                    onClick={() => handleOpeningHoursChange(day, 'isClosed', false)}
                    className="w-full h-11 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-primary/40 hover:text-primary transition-all text-sm font-bold tracking-tight"
                  >
                    Closed
                  </button>
                </div>
              ) : (
                <>
                  <div className="col-span-4 translate-y-0.5">
                    <input
                      type="time"
                      value={formData.openingHours[day].open}
                      onChange={e => handleOpeningHoursChange(day, 'open', e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="col-span-1 text-center text-slate-400 font-medium">to</div>
                  <div className="col-span-4 translate-y-0.5">
                    <div className="relative flex items-center">
                      <input
                        type="time"
                        value={formData.openingHours[day].close}
                        onChange={e => handleOpeningHoursChange(day, 'close', e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button 
                         onClick={() => handleOpeningHoursChange(day, 'isClosed', true)}
                         className="absolute -right-10 p-2 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Media & Certificates Card */}
      <section className="form-card">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-primary/10 p-2.5 rounded-xl">
            <Image className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-on-surface">Media & Certificates</h2>
        </div>

        <div className="space-y-8">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-4">Business Certificates</label>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all cursor-pointer group">
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform duration-300">
                <CloudUpload className="w-7 h-7 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
              <p className="text-slate-600 font-bold mb-1">Drag and drop your certificates</p>
              <p className="text-xs text-slate-400">PDF, PNG, JPG (max. 10MB)</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-bold text-slate-700">Salon Gallery</label>
              <span className="text-xs font-semibold text-slate-400">{formData.gallery.length} / 8 photos</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 gap-4">
              {formData.gallery.map((url, i) => (
                <div key={i} className="aspect-square rounded-2xl overflow-hidden relative group cursor-pointer border border-slate-100 shadow-sm">
                  <img
                    src={url}
                    alt={`Gallery ${i}`}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[2px]">
                    <button 
                      onClick={() => setFormData(p => ({ ...p, gallery: p.gallery.filter((_, idx) => idx !== i) }))}
                      className="p-2.5 bg-white/20 rounded-xl hover:bg-red-500 transition-colors"
                    >
                      <Trash2 className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              ))}
              {formData.gallery.length < 8 && (
                <button className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center hover:border-primary/40 hover:bg-primary/[0.02] transition-all text-slate-400 hover:text-primary group">
                  <div className="p-2 bg-slate-50 rounded-lg mb-1 group-hover:bg-primary/10 transition-colors">
                    <Plus className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest">Add Photo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
