import { X, DollarSign, Clock, Info, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (service: any) => Promise<boolean> | boolean;
  initialService?: any;
}

const ServiceModal = ({ isOpen, onClose, onSubmit, initialService }: ServiceModalProps) => {
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration: '30',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');
  const isEditMode = Boolean(initialService?.id);

  useEffect(() => {
    if (!isOpen) return;

    setLocalError('');
    setFormData({
      name: String(initialService?.name ?? ''),
      price: initialService?.price !== undefined && initialService?.price !== null
        ? String(initialService.price)
        : '',
      duration: initialService?.duration !== undefined && initialService?.duration !== null
        ? String(initialService.duration)
        : '30',
      description: String(initialService?.description ?? ''),
    });
  }, [isOpen, initialService]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.price) return;
    if (isSubmitting) return;

    setLocalError('');
    setIsSubmitting(true);

    try {
      const handled = await Promise.resolve(
        onSubmit({
          id: initialService?.id,
          ...formData,
          price: parseFloat(formData.price),
          duration: parseInt(formData.duration, 10),
        })
      );

      if (handled === false) {
        setLocalError(
          isEditMode
            ? 'Could not update service. Please check your data and try again.'
            : 'Could not create service. Please check your data and try again.'
        );
        return;
      }

      setFormData({
        name: '',
        price: '',
        duration: '30',
        description: '',
      });
      onClose();
    } catch (_error) {
      setLocalError(isEditMode ? 'Could not update service. Please try again.' : 'Could not create service. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl relative overflow-hidden"
          >
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">
                {isEditMode ? 'Update Service' : 'Add New Service'}
              </h2>
              <button 
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-50 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <form id="service-create-form" onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 block">Service Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Haircut"
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium placeholder:text-slate-300 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 block">Price</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <DollarSign size={16} className="text-slate-400" />
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="0.00"
                      className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 block">Duration</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Clock size={16} className="text-slate-400" />
                    </div>
                    <input
                      type="number"
                      required
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      placeholder="30"
                      className="w-full h-12 pl-10 pr-12 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium outline-none"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">min</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 block">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe this service..."
                  rows={4}
                  className="w-full p-4 rounded-xl border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10 transition-all font-medium placeholder:text-slate-300 resize-none outline-none"
                />
                <p className="text-[10px] text-slate-400 flex items-center gap-1 font-bold uppercase tracking-widest">
                  <Info size={12} />
                  Brief descriptions help customers choose.
                </p>
              </div>

              {localError && (
                <p className="text-xs text-red-500 flex items-center gap-1 font-semibold">
                  <AlertCircle size={14} />
                  {localError}
                </p>
              )}
            </form>

            <div className="px-8 py-6 bg-slate-50 flex flex-row-reverse gap-4 items-center">
              <button 
                type="submit"
                form="service-create-form"
                disabled={isSubmitting}
                className="bg-brand-primary text-white h-12 px-8 rounded-xl font-bold hover:bg-brand-primary-dark transition-all active:scale-95 shadow-lg shadow-brand-primary/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (isEditMode ? 'Updating...' : 'Adding...') : (isEditMode ? 'Update Service' : 'Add Service')}
              </button>
              <button 
                onClick={onClose}
                disabled={isSubmitting}
                className="text-slate-600 font-bold px-6 py-2 hover:text-slate-900 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ServiceModal;

