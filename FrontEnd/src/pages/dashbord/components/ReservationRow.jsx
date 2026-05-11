import React from 'react';
import { MoreVertical } from 'lucide-react';
import { cn } from '../lib/utils';

export default function ReservationRow({ client, location, service, barber, time, duration, status }) {
  const statusStyles = {
    Confirmed: "bg-green-100 text-green-700",
    Arrived: "bg-blue-100 text-blue-700",
    Pending: "bg-amber-100 text-amber-700",
    Cancelled: "bg-red-100 text-red-700",
    Completed: "bg-slate-100 text-slate-700",
  };

  return (
    <tr className="hover:bg-slate-50/50 transition-colors group border-b border-slate-50">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center font-bold text-primary text-sm">
            {client.initials}
          </div>
          <div>
            <p className="font-bold text-sm text-on-surface">{client.name}</p>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-widest">{client.type}</p>
            {client.phone && (
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">Phone: {client.phone}</p>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <p className="text-sm font-medium text-slate-700">{location}</p>
      </td>
      <td className="px-6 py-4">
        <p className="text-sm text-on-surface font-semibold">{service}</p>
        <p className="text-xs text-slate-400 font-medium">with Barber {barber}</p>
      </td>
      <td className="px-6 py-4">
        <p className="text-sm font-bold text-on-surface">{time}</p>
        <p className="text-xs text-slate-400 font-medium">{duration} duration</p>
      </td>
      <td className="px-6 py-4">
        <span className={cn(
          "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm",
          statusStyles[status]
        )}>
          {status}
        </span>
      </td>

    </tr>
  );
}
