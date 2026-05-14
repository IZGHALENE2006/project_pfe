import { MapPin, Banknote, History, Clock, Edit2, Trash2 } from 'lucide-react';

export default function JobCard({ job, onEdit, onDelete, onViewDetails, deleting }) {
  const isOpen = job.status === 'open';

  return (
    <div
      className={`rounded-xl p-6 shadow-[0px_2px_4px_rgba(15,23,42,0.04)] hover:shadow-[0px_10px_15px_rgba(15,23,42,0.08)] transition-all flex flex-col group ${
        isOpen ? 'bg-white' : 'bg-surface-container-low opacity-75 grayscale-[0.5]'
      }`}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <span
            className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider mb-2 inline-block ${
              isOpen
                ? 'bg-green-100 text-green-700'
                : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            {job.status}
          </span>
          <h3 className="text-xl font-bold text-on-surface">{job.title}</h3>
          <p className="text-xs font-semibold text-on-surface-variant mt-1">
            {String(job?.salonName ?? '').trim() || 'Salon not specified'}
          </p>
        </div>

        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onEdit?.(job)}
            className="p-2 text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(job)}
            disabled={deleting}
            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="space-y-3 mb-6">
        <div className="flex items-center gap-2 text-on-surface-variant">
          <MapPin size={16} />
          <span className="text-sm">{job.location}</span>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant">
          <Banknote size={16} />
          <span className="text-sm font-semibold text-primary">{job.salary}</span>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant">
          <History size={16} />
          <span className="text-sm">{job.experience}</span>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant">
          <Clock size={16} />
          <span className="text-sm">{job.schedule}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {job.tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 bg-surface-container rounded-lg text-xs font-medium text-on-surface-variant"
          >
            {tag}
          </span>
        ))}
      </div>

      {!isOpen && job.filledBy && (
        <p className="text-sm text-on-surface-variant mb-6 italic">
          Filled by {job.filledBy} on {job.filledAt}
        </p>
      )}

      <div className="mt-auto pt-6 border-t border-outline-variant/20 flex items-center justify-between">
        {isOpen ? (
          <>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {job.applicantsPreviews.slice(0, 2).map((src, i) => (
                  <img
                    key={`${src.slice(0, 18)}-${i}`}
                    src={src}
                    alt="Applicant"
                    className="w-6 h-6 rounded-full border-2 border-white bg-surface-variant"
                    referrerPolicy="no-referrer"
                  />
                ))}
                {job.applicationsCount > 2 && (
                  <div className="w-6 h-6 rounded-full border-2 border-white bg-primary text-white text-[8px] flex items-center justify-center font-bold">
                    +{job.applicationsCount - 2}
                  </div>
                )}
              </div>
              <span className="text-xs font-medium text-on-surface-variant">
                {job.applicationsCount} Applications
              </span>
            </div>
            <button
              type="button"
              onClick={() => onViewDetails?.(job)}
              className="text-primary text-sm font-bold hover:underline"
            >
              View Details
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEdit?.(job)}
              className="text-on-surface-variant text-sm font-bold hover:text-primary transition-colors"
            >
              Re-open Offer
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(job)}
              disabled={deleting}
              className="text-red-500 text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Archive
            </button>
          </>
        )}
      </div>
    </div>
  );
}
