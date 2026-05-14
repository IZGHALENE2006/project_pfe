/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Store, MapPin, Banknote, Star, Upload, Phone } from 'lucide-react';

export const JobHero = ({ job }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface-container-lowest rounded-2xl p-8 shadow-soft border border-surface-container mb-8"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-xs font-bold ring-1 ring-primary/10">
              {job.status}
            </span>
            <span className="bg-surface-container text-on-surface-variant px-3 py-1 rounded-full text-xs font-semibold">
              {job.type}
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-display font-extrabold text-on-surface leading-tight">
            {job.title}
          </h1>

          <div className="flex flex-wrap items-center gap-6 text-on-surface-variant">
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-primary" />
              <span className="font-medium">{job.salon.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              <span className="font-medium">{job.salon.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Banknote className="w-5 h-5 text-primary" />
              <span className="font-medium">{job.salary.label}</span>
            </div>
          </div>
        </div>

        <button className="bg-primary text-white font-bold px-12 py-4 rounded-xl shadow-medium hover:bg-primary-container transition-all active:scale-95 text-lg">
          Apply Now
        </button>
      </div>
    </motion.div>
  );
};

export const InfoSection = ({ title, children }) => (
  <section className="bg-surface-container-lowest rounded-2xl p-8 shadow-soft border border-surface-container">
    <h2 className="text-2xl font-display font-bold text-on-surface mb-6">{title}</h2>
    {children}
  </section>
);

export const SalonCard = ({ salon, onView }) => (
  <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-soft border border-surface-container">
    <div
      className="h-52 w-full bg-cover bg-center transition-transform hover:scale-105 duration-700"
      style={{ backgroundImage: `url('${salon.imageUrl}')` }}
    />
    <div className="p-6 space-y-4">
      <div>
        <h3 className="text-2xl font-display font-bold text-on-surface">{salon.name}</h3>
        <p className="text-on-surface-variant text-sm mt-1">{salon.location}</p>
        <p className="text-on-surface-variant text-sm mt-2 leading-relaxed">
          {salon.description}
        </p>
      </div>

      <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-lg w-fit">
        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
        <span className="font-bold text-on-surface">{salon.rating}</span>
        <span className="text-on-surface-variant text-sm">({salon.reviewsCount} reviews)</span>
      </div>

      <button
        type="button"
        onClick={onView}
        disabled={!salon?.viewPath}
        className="w-full py-3 border-2 border-primary text-primary font-bold rounded-xl hover:bg-primary hover:text-white transition-all active:scale-95 mt-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-primary"
      >
        View Salon
      </button>
    </div>
  </div>
);

export const ApplyForm = ({
  formValues,
  onMessageChange,
  onPhoneChange,
  onImageSelect,
  onSubmit,
  submitting = false,
  disabled = false,
  feedbackMessage = '',
  feedbackType = '',
}) => (
  <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-medium border border-surface-container sticky top-24">
    <h3 className="text-2xl font-display font-bold mb-8 text-on-surface">Quick Apply</h3>
    <form className="space-y-6" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-bold text-on-surface block px-1">Message / Motivation</label>
        <textarea
          value={formValues?.message ?? ''}
          onChange={(event) => onMessageChange?.(event.target.value)}
          className="w-full rounded-xl border border-outline-variant p-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-outline text-on-surface min-h-[140px] resize-none"
          placeholder="Tell us why you're a good fit..."
          disabled={disabled || submitting}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-bold text-on-surface block px-1 flex items-center gap-2">
          Phone Number
          <span className="text-outline font-normal text-xs">(optional)</span>
        </label>
        <div className="relative">
          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
          <input
            value={formValues?.phone ?? ''}
            onChange={(event) => onPhoneChange?.(event.target.value)}
            className="w-full h-12 rounded-xl border border-outline-variant pl-11 pr-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-outline text-on-surface"
            placeholder="+1 (555) 000-0000"
            type="tel"
            disabled={disabled || submitting}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-bold text-on-surface block px-1 flex items-center gap-2">
          Upload CV or Certificate
          <span className="text-outline font-normal text-xs">(optional)</span>
        </label>
        <label className="block border-2 border-dashed border-outline-variant rounded-xl p-8 text-center hover:border-primary hover:bg-surface-container-low transition-all cursor-pointer group">
          <Upload className="w-8 h-8 text-outline mx-auto mb-3 group-hover:text-primary transition-colors" />
          <p className="text-sm font-bold text-on-surface">Click to upload or drag and drop</p>
          <p className="text-[11px] text-outline mt-1 uppercase tracking-wider">PNG, JPG or WEBP (max. 5MB)</p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => onImageSelect?.(event.target.files?.[0] ?? null)}
            disabled={disabled || submitting}
          />
        </label>
        {formValues?.imageName && (
          <p className="text-xs text-on-surface-variant px-1">
            Selected: {formValues.imageName}
          </p>
        )}
      </div>

      {feedbackMessage ? (
        <div
          className={`text-xs font-semibold px-3 py-2 rounded-lg ${
            feedbackType === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {feedbackMessage}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={disabled || submitting}
        className="w-full h-14 bg-primary text-white font-bold rounded-xl shadow-soft hover:bg-primary-container transition-all active:scale-[0.98] mt-4 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting ? 'Submitting...' : 'Submit Application'}
      </button>
    </form>
    <p className="text-center text-[11px] text-on-surface-variant mt-6 px-4 leading-relaxed">
      By clicking submit, you agree to our{' '}
      <a href="#" className="underline font-medium hover:text-primary">
        Terms of Service
      </a>{' '}
      and{' '}
      <a href="#" className="underline font-medium hover:text-primary">
        Privacy Policy
      </a>
      .
    </p>
  </div>
);
