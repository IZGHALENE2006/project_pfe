import { X, Clock, Info, Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';

type ServiceOption = {
  id?: string | number;
  name?: string;
};

interface PackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (pkg: any) => Promise<boolean> | boolean;
  initialPackage?: any;
  services?: ServiceOption[];
}

const PackageModal = ({ isOpen, onClose, onSubmit, initialPackage = null, services = [] }: PackageModalProps) => {
  const [formData, setFormData] = useState({
    name: 'Full Grooming',
    price: '50.00',
    oldPrice: '',
    duration: '45',
    description: '',
  });
  const [designVariant, setDesignVariant] = useState<'classic' | 'premium'>('classic');

  const normalizedServices = useMemo(
    () =>
      (Array.isArray(services) ? services : [])
        .map((service, index) => {
          const serviceName = String(service?.name ?? '').trim();
          if (!serviceName) return null;

          const fallbackId = `${serviceName}-${index}`;
          return {
            id: service?.id ?? fallbackId,
            name: serviceName,
          };
        })
        .filter(Boolean) as Array<{ id: string | number; name: string }>,
    [services]
  );

  const [selectedServiceIds, setSelectedServiceIds] = useState<Array<string | number>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditMode = Boolean(initialPackage?.id);

  useEffect(() => {
    if (!isOpen) return;

    const nextDesignVariant = String(
      initialPackage?.design_variant ??
      initialPackage?.designVariant ??
      initialPackage?.type ??
      'classic'
    ).toLowerCase() === 'premium'
      ? 'premium'
      : 'classic';

    const parsedOldPrice = Number(initialPackage?.old_price ?? initialPackage?.oldPrice);
    const relationServiceIds = Array.isArray(initialPackage?.services)
      ? initialPackage.services
          .map((service: any) => String(service?.id ?? '').trim())
          .filter(Boolean)
      : [];
    const includedServiceNames = Array.isArray(initialPackage?.includedServices)
      ? initialPackage.includedServices.map((name: any) => String(name ?? '').trim().toLowerCase()).filter(Boolean)
      : [];

    const preselectedIdsFromRelation = normalizedServices
      .filter((service) => relationServiceIds.includes(String(service.id)))
      .map((service) => service.id);

    const preselectedIdsFromNames =
      preselectedIdsFromRelation.length === 0 && includedServiceNames.length > 0
        ? normalizedServices
            .filter((service) => includedServiceNames.includes(String(service.name).trim().toLowerCase()))
            .map((service) => service.id)
        : [];

    setFormData({
      name: String(initialPackage?.name ?? 'Full Grooming'),
      price: String(initialPackage?.price ?? '50.00'),
      oldPrice: Number.isFinite(parsedOldPrice) && parsedOldPrice > 0 ? String(parsedOldPrice) : '',
      duration: String(initialPackage?.duration ?? '45'),
      description: String(initialPackage?.description ?? ''),
    });
    setDesignVariant(nextDesignVariant);
    setSelectedServiceIds(Array.from(new Set([...preselectedIdsFromRelation, ...preselectedIdsFromNames])));
  }, [initialPackage, isOpen, normalizedServices]);

  const selectedServices = normalizedServices.filter((service) =>
    selectedServiceIds.some((serviceId) => String(serviceId) === String(service.id))
  );

  const availableServices = normalizedServices.filter(
    (service) => !selectedServiceIds.some((serviceId) => String(serviceId) === String(service.id))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (normalizedServices.length > 0 && selectedServices.length === 0) {
      return;
    }

    const parsedPrice = parseFloat(formData.price || '0');
    const parsedOldPrice = parseFloat(formData.oldPrice || '0');
    const selectedServiceNames = selectedServices.map((service) => service.name);
    const selectedServiceNumericIds = selectedServices
      .map((service) => Number(service.id))
      .filter((value) => Number.isFinite(value));

    setIsSubmitting(true);

    let ok = false;
    try {
      ok = await onSubmit({
        ...formData,
        id: initialPackage?.id ?? Math.random().toString(36).substr(2, 9),
        price: parsedPrice,
        old_price: Number.isFinite(parsedOldPrice) && parsedOldPrice > 0 ? parsedOldPrice : null,
        oldPrice: Number.isFinite(parsedOldPrice) && parsedOldPrice > 0 ? parsedOldPrice : null,
        duration: parseInt(formData.duration, 10),
        includedServices: selectedServiceNames,
        service_ids: selectedServiceNumericIds,
        design_variant: designVariant,
        designVariant,
      });
    } finally {
      setIsSubmitting(false);
    }

    if (ok) {
      onClose();
    }
  };

  const toggleService = (serviceId: string | number) => {
    setSelectedServiceIds((prev) =>
      prev.some((item) => String(item) === String(serviceId))
        ? prev.filter((item) => String(item) !== String(serviceId))
        : [...prev, serviceId]
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl relative overflow-hidden flex flex-col md:flex-row min-h-[600px]"
          >
            {/* Left Column: Form */}
            <div className="flex-1 p-8 overflow-y-auto max-h-[90vh]">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900 mb-1">
                  {isEditMode ? 'Edit Package' : 'Add New Package'}
                </h2>
                <p className="text-sm text-slate-500">
                  {isEditMode
                    ? 'Update package details and included services.'
                    : 'Create a bundled service package for your clients.'}
                </p>
              </div>

              <form className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 block">Package Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 block">Price</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        className="w-full h-12 pl-4 pr-10 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 block">Old Price</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={formData.oldPrice}
                        onChange={(e) => setFormData({ ...formData, oldPrice: e.target.value })}
                        placeholder="Optional"
                        className="w-full h-12 pl-4 pr-10 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 block">Duration (min)</label>
                    <select 
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none appearance-none bg-white"
                    >
                      <option value="45">45</option>
                      <option value="60">60</option>
                      <option value="90">90</option>
                      <option value="120">120</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 block">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Tell your clients what's included..."
                    rows={3}
                    className="w-full p-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium resize-none outline-none"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] block">Included Services</label>
                  {normalizedServices.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">
                      You don't have services yet for this salon. Add services first, then create a package.
                    </div>
                  ) : (
                    <>
                  <div className="flex flex-wrap gap-2">
                    {selectedServices.map(service => (
                      <button
                        key={String(service.id)}
                        type="button"
                        onClick={() => toggleService(service.id)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-brand-primary text-white rounded-full text-xs font-bold transition-all active:scale-95 shadow-md shadow-brand-primary/10 group"
                      >
                        {service.name} <X size={14} className="group-hover:rotate-90 transition-transform" />
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableServices.map(service => (
                      <button
                        key={String(service.id)}
                        type="button"
                        onClick={() => toggleService(service.id)}
                        className="px-4 py-2 border border-slate-200 text-slate-500 rounded-full text-xs font-bold hover:border-brand-primary hover:text-brand-primary transition-all active:scale-95 bg-white"
                      >
                        + {service.name}
                      </button>
                    ))}
                  </div>
                    </>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] block">Package Design</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setDesignVariant('classic')}
                      className={`h-11 rounded-xl border text-sm font-bold transition-all ${
                        designVariant === 'classic'
                          ? 'bg-brand-primary text-white border-brand-primary shadow-md shadow-brand-primary/20'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-brand-primary hover:text-brand-primary'
                      }`}
                    >
                      Classic
                    </button>
                    <button
                      type="button"
                      onClick={() => setDesignVariant('premium')}
                      className={`h-11 rounded-xl border text-sm font-bold transition-all ${
                        designVariant === 'premium'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/20'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-700 hover:text-slate-900'
                      }`}
                    >
                      Premium
                    </button>
                  </div>
                </div>
              </form>

              <div className="mt-12 flex items-center justify-end gap-4">
                <button 
                  onClick={onClose}
                  className="h-12 px-6 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting || (normalizedServices.length > 0 && selectedServices.length === 0)}
                  className="h-12 px-8 bg-brand-primary text-white rounded-xl font-bold shadow-lg shadow-brand-primary/20 hover:bg-brand-primary-dark transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
                >
                  {isSubmitting ? (isEditMode ? 'Updating...' : 'Creating...') : (isEditMode ? 'Update Package' : 'Create Package')}
                </button>
              </div>
            </div>

            {/* Right Column: Live Preview */}
            <div className="w-full md:w-[380px] bg-slate-50 p-8 border-l border-slate-100 flex flex-col">
              <div className="mb-8">
                <span className="text-[10px] font-black uppercase tracking-widest text-brand-primary block mb-1">Live Preview</span>
                <p className="text-xs text-slate-500 italic font-medium">See how your package looks to clients.</p>
              </div>

              {/* Preview Card */}
              {designVariant === 'classic' ? (
                <div className="w-full bg-white p-8 rounded-xl border border-slate-100 shadow-level-1 flex flex-col justify-between gap-6">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-on-surface">{formData.name || 'Package Name'}</h3>
                    <p className="mt-2 text-slate-400 text-sm">{formData.description || 'No package description available.'}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Included Services</p>
                    <ul className="space-y-1.5">
                      {selectedServices.map((service) => (
                        <li key={String(service.id)} className="flex items-center gap-2 text-slate-700 text-sm font-medium">
                          <Check size={14} className="text-brand-primary" />
                          {service.name}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-end gap-2">
                      <span className="text-2xl font-display font-bold text-on-surface">${parseFloat(formData.price || '0').toFixed(2)}</span>
                      {parseFloat(formData.oldPrice || '0') > 0 && (
                        <span className="text-sm text-slate-400 line-through">
                          ${parseFloat(formData.oldPrice || '0').toFixed(2)}
                        </span>
                      )}
                    </div>
                    <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-primary text-xs font-bold flex items-center gap-1">
                      <Clock size={14} />
                      {formData.duration} mins
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/90 text-white p-7 border border-amber-300/30 shadow-xl shadow-amber-900/30 flex flex-col gap-6 relative overflow-hidden">
                  <div className="absolute -top-16 -right-10 w-40 h-40 rounded-full bg-amber-300/20 blur-2xl pointer-events-none" />
                  <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-yellow-200/10 blur-2xl pointer-events-none" />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-amber-300 to-yellow-200 text-slate-900">
                        <Sparkles size={12} />
                        Premium Choice
                      </span>
                      <h3 className="font-display text-2xl font-bold mt-3">{formData.name || 'Package Name'}</h3>
                      <p className="mt-2 text-amber-100/80 text-sm">
                        {formData.description || 'No package description available.'}
                      </p>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-amber-200/15 border border-amber-200/30 text-amber-100 text-xs font-bold flex items-center gap-1 shrink-0">
                      <Clock size={14} />
                      {formData.duration} min
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-amber-200/70 uppercase tracking-[0.2em]">Included Services</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedServices.map((service) => (
                        <span key={String(service.id)} className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-amber-50">
                          {service.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-end gap-2">
                    <span className="text-3xl font-display font-bold text-amber-200">${parseFloat(formData.price || '0').toFixed(2)}</span>
                    {parseFloat(formData.oldPrice || '0') > 0 && (
                      <span className="text-sm text-amber-100/60 line-through mb-1">${parseFloat(formData.oldPrice || '0').toFixed(2)}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Tip box */}
              <div className="mt-8 p-4 bg-white rounded-xl border border-blue-100 shadow-sm flex gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <Info size={16} className="text-brand-primary" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 mb-0.5">Pro Tip</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                    Bundled packages usually increase booking rates by 25%. Try adding a "Head Massage" to make it irresistible!
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default PackageModal;

