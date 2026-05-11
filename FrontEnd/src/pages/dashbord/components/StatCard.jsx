import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '../lib/utils';

export default function StatCard({ label, value, trend, subtitle, icon: Icon }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-[0px_2px_4px_rgba(15,23,42,0.04)] border border-slate-50 flex items-center justify-between">
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <h3 className="text-3xl font-bold text-on-surface">{value}</h3>
        {trend && (
          <p className={cn(
            "text-xs font-semibold flex items-center gap-1 mt-1",
            trend.isUp ? "text-green-600" : "text-red-500"
          )}>
            {trend.isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trend.value} vs last month
          </p>
        )}
        {subtitle && (
          <p className="text-xs text-slate-400 font-medium mt-1">
            {subtitle}
          </p>
        )}
      </div>
      <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center text-primary">
        <Icon className="w-8 h-8" />
      </div>
    </div>
  );
}
