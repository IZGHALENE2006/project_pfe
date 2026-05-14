import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const DAY_OPTIONS = [
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
  { key: 'sun', label: 'S' },
];

const DEFAULT_FORM = {
  salonId: '',
  title: '',
  description: '',
  salary: '',
  experience: 'Senior (5+ years)',
  startTime: '09:00',
  endTime: '19:00',
  status: 'open',
};

const DEFAULT_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
const CONTRACT_TYPES = ['Full-time', 'Part-time', 'Commission', 'Internship'];

const parseWorkHours = (value) => {
  const normalized = String(value ?? '').trim();
  if (!normalized) {
    return { startTime: DEFAULT_FORM.startTime, endTime: DEFAULT_FORM.endTime };
  }

  const match = normalized.match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  if (!match) {
    return { startTime: DEFAULT_FORM.startTime, endTime: DEFAULT_FORM.endTime };
  }

  return {
    startTime: match[1],
    endTime: match[2],
  };
};

const buildInitialState = (initialData) => {
  const hours = parseWorkHours(initialData?.work_hours);
  const form = {
    ...DEFAULT_FORM,
    salonId: String(initialData?.salon_id ?? initialData?.salon?.id ?? initialData?.salonId ?? ''),
    title: String(initialData?.title ?? ''),
    description: String(initialData?.description ?? ''),
    salary:
      initialData?.salary !== null && initialData?.salary !== undefined
        ? String(initialData.salary)
        : '',
    experience: String(initialData?.experience ?? DEFAULT_FORM.experience),
    startTime: String(initialData?.startTime ?? hours.startTime),
    endTime: String(initialData?.endTime ?? hours.endTime),
    status: String(initialData?.status ?? 'open') === 'closed' ? 'closed' : 'open',
  };

  const nextContractType = String(initialData?.contract_type ?? initialData?.contractType ?? 'Full-time');
  const contractType = CONTRACT_TYPES.includes(nextContractType) ? nextContractType : 'Full-time';

  const skills = Array.isArray(initialData?.skills)
    ? initialData.skills.map((item) => String(item ?? '').trim()).filter(Boolean)
    : [];

  const nextDays = Array.isArray(initialData?.work_days)
    ? initialData.work_days
    : Array.isArray(initialData?.days)
      ? initialData.days
      : DEFAULT_DAYS;
  const normalizedDays = nextDays
    .map((item) => String(item ?? '').trim().toLowerCase())
    .filter((item) => DAY_OPTIONS.some((day) => day.key === item));
  const days = normalizedDays.length > 0 ? normalizedDays : DEFAULT_DAYS;

  return {
    form,
    contractType,
    skills,
    days,
  };
};

function ContractTypeButton({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-full border transition-all text-xs font-semibold ${
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-outline-variant text-on-surface-variant hover:bg-surface-variant'
      }`}
    >
      {label}
    </button>
  );
}

export default function JobModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  submitting,
  salonOptions = [],
}) {
  const initial = buildInitialState(initialData);
  const [contractType, setContractType] = useState(initial.contractType);
  const [activeDays, setActiveDays] = useState(initial.days);
  const [skillDraft, setSkillDraft] = useState('');
  const [skills, setSkills] = useState(initial.skills);
  const [form, setForm] = useState(initial.form);

  const isEditing = Boolean(initialData?.id);
  const normalizedSalonOptions = useMemo(() => {
    return (Array.isArray(salonOptions) ? salonOptions : []).map((salon) => ({
      id: String(salon?.id ?? '').trim(),
      name: String(salon?.name ?? '').trim() || 'Salon',
      city: String(salon?.city ?? '').trim(),
      address: String(salon?.address ?? '').trim(),
    }));
  }, [salonOptions]);

  const selectedSalon = useMemo(() => {
    const selectedSalonId = String(form.salonId ?? '').trim();
    if (!selectedSalonId) return null;
    return (
      normalizedSalonOptions.find((salon) => String(salon?.id ?? '') === selectedSalonId) || null
    );
  }, [form.salonId, normalizedSalonOptions]);

  const canSubmit = useMemo(() => {
    return Boolean(form.title.trim() && String(form.salonId ?? '').trim());
  }, [form.salonId, form.title]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleDay = (dayKey) => {
    setActiveDays((prev) =>
      prev.includes(dayKey) ? prev.filter((item) => item !== dayKey) : [...prev, dayKey]
    );
  };

  const addSkill = () => {
    const value = skillDraft.trim();
    if (!value) return;
    if (skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      setSkillDraft('');
      return;
    }
    setSkills((prev) => [...prev, value]);
    setSkillDraft('');
  };

  const removeSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((skill) => skill !== skillToRemove));
  };

  const handleSubmit = () => {
    if (!canSubmit || typeof onSubmit !== 'function') return;

    onSubmit({
      id: initialData?.id,
      salonId: String(form.salonId ?? '').trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      city: String(selectedSalon?.city ?? '').trim(),
      address: String(selectedSalon?.address ?? '').trim(),
      salary: String(form.salary ?? '').trim(),
      experience: form.experience,
      contractType,
      skills,
      days: activeDays,
      startTime: form.startTime,
      endTime: form.endTime,
      status: form.status,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white w-full max-w-3xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden z-10"
          >
            <div className="p-8 border-b border-outline-variant flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-on-surface">
                  {isEditing ? 'Update Job Offer' : 'Create New Job Offer'}
                </h2>
                <p className="text-base text-on-surface-variant">
                  Fill in the details to find the best talent for your salon.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-on-surface-variant hover:bg-surface-variant rounded-full p-2 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Basic Information</h3>
                <div className="grid gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-semibold text-on-surface-variant">Job Title</label>
                    <input
                      value={form.title}
                      onChange={(event) => updateField('title', event.target.value)}
                      className="h-12 px-4 border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                      placeholder="e.g. Master Barber & Salon Supervisor"
                      type="text"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-semibold text-on-surface-variant">Description</label>
                    <textarea
                      value={form.description}
                      onChange={(event) => updateField('description', event.target.value)}
                      className="p-4 border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low min-h-[120px]"
                      placeholder="Describe responsibilities and salon vibe..."
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Location</h3>
                  <div className="grid gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold text-on-surface-variant">Salon</label>
                      <select
                        value={form.salonId}
                        onChange={(event) => updateField('salonId', event.target.value)}
                        className="h-12 px-4 border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                      >
                        <option value="">Select your salon</option>
                        {normalizedSalonOptions.map((salon) => (
                          <option key={salon.id} value={salon.id}>
                            {salon.name}
                          </option>
                        ))}
                      </select>
                      {normalizedSalonOptions.length === 0 && (
                        <p className="text-xs font-semibold text-rose-600 mt-1">
                          You need to create a salon first before publishing offers.
                        </p>
                      )}
                    </div>
                    <div className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Work Location
                      </p>
                      <p className="text-sm font-semibold text-on-surface mt-1">
                        {selectedSalon
                          ? [selectedSalon.address, selectedSalon.city].filter(Boolean).join(', ') || 'Location not set'
                          : 'Select a salon to show location'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Contract Type</h3>
                  <div className="flex flex-wrap gap-2">
                    {CONTRACT_TYPES.map((type) => (
                      <ContractTypeButton
                        key={type}
                        label={type}
                        active={contractType === type}
                        onClick={() => setContractType(type)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Salary (Monthly)</h3>
                  <input
                    value={form.salary}
                    onChange={(event) => updateField('salary', event.target.value)}
                    className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                    placeholder="1200"
                    type="number"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Experience</h3>
                  <select
                    value={form.experience}
                    onChange={(event) => updateField('experience', event.target.value)}
                    className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                  >
                    <option>Senior (5+ years)</option>
                    <option>Mid-Level (2-5 years)</option>
                    <option>Junior (0-2 years)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Required Skills</h3>
                <div className="flex flex-col gap-4">
                  <div className="relative">
                    <input
                      value={skillDraft}
                      onChange={(event) => setSkillDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addSkill();
                        }
                      }}
                      className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                      placeholder="Type a skill and press Enter..."
                      type="text"
                    />
                    <button
                      type="button"
                      onClick={addSkill}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary text-white px-3 py-1.5 rounded-md text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="flex items-center gap-2 px-4 py-2 bg-surface-variant/50 rounded-lg text-sm font-semibold"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="text-slate-500 hover:text-slate-900"
                        >
                          x
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-primary">Work Schedule</h3>
                <div className="space-y-6">
                  <div className="flex gap-2">
                    {DAY_OPTIONS.map((day) => (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => toggleDay(day.key)}
                        className={`w-10 h-10 rounded-full border text-xs font-bold transition-all ${
                          activeDays.includes(day.key)
                            ? 'border-primary bg-primary text-white'
                            : 'border-outline-variant text-on-surface-variant hover:bg-surface-variant'
                        }`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold text-on-surface-variant">Start Time</label>
                      <input
                        value={form.startTime}
                        onChange={(event) => updateField('startTime', event.target.value)}
                        className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                        type="time"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold text-on-surface-variant">End Time</label>
                      <input
                        value={form.endTime}
                        onChange={(event) => updateField('endTime', event.target.value)}
                        className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                        type="time"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-on-surface-variant">Offer Status</label>
                <select
                  value={form.status}
                  onChange={(event) => updateField('status', event.target.value)}
                  className="h-12 px-4 w-full border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-surface-container-low"
                >
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="p-8 border-t border-outline-variant bg-surface-container-lowest flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-lg font-semibold text-on-surface-variant border border-outline hover:bg-surface-container-low transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit || submitting}
                className="px-6 py-3 rounded-lg font-semibold bg-primary text-white shadow-md hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Saving...' : isEditing ? 'Update Offer' : 'Publish Offer'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
