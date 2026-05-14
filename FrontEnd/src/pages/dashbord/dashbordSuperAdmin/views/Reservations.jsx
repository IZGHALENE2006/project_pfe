import React from 'react';
import { 
  Calendar, 
  Briefcase, 
  TrendingUp, 
  TrendingDown, 
  ArrowRight,
  Filter,
  MoreVertical,
  History,
  Info,
  ExternalLink,
  DollarSign
} from 'lucide-react';
import { cn } from '../../lib/utils';

const reservations = [
  {
    client: 'Alex Rivera',
    salon: 'The Sharp Edge Salon',
    service: 'EXECUTIVE FADE',
    date: 'Oct 24, 2023',
    time: '14:30 PM',
    status: 'Confirmed',
    price: '$45.00'
  },
  {
    client: 'Sarah Jenkins',
    salon: 'Luxe Trim Studio',
    service: 'COLOR STYLING',
    date: 'Oct 24, 2023',
    time: '16:00 PM',
    status: 'Pending',
    price: '$120.00'
  },
  {
    client: 'Marcus Thorne',
    salon: 'Freelance (Mobile)',
    service: 'BEARD SCULPT',
    date: 'Oct 23, 2023',
    time: '11:15 AM',
    status: 'Cancelled',
    price: '$30.00'
  }
];

const opportunities = [
  {
    title: 'Senior Master Barber',
    salon: "Gentry's Grooming",
    city: 'New York, NY',
    contract: 'Full-time',
    salary: '$60k - $85k',
    status: 'Active',
    apps: 24,
    urgent: true
  },
  {
    title: 'Stylist / Color Expert',
    salon: 'Neon Hair Art',
    city: 'Los Angeles, CA',
    contract: 'Contract',
    salary: '$45/hr + Tips',
    status: 'Active',
    apps: 12
  },
  {
    title: 'Junior Apprentice',
    salon: 'Classic Cuts Co.',
    city: 'Chicago, IL',
    contract: 'Internship',
    salary: 'Paid Training',
    status: 'Closed',
    apps: 56
  }
];

const history = [
  {
    title: 'System Backup Successful',
    desc: 'Platform-wide cloud synchronization completed.',
    time: '12 minutes ago',
    type: 'success'
  },
  {
    title: 'New Salon Verified',
    desc: '"Urban Fade Collective" has joined the marketplace.',
    time: '2 hours ago',
    type: 'info'
  },
  {
    title: 'Alert: Refund Requested',
    desc: 'Reservation #TR-9921 requiring admin review.',
    time: '4 hours ago',
    type: 'error'
  },
  {
    title: 'Offer Status Change',
    desc: '"Junior Apprentice" at Classic Cuts Co. marked as closed.',
    time: 'Yesterday',
    type: 'muted'
  }
];

export default function Reservations() {
  return (
    <div className="space-y-8 max-w-7xl">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col justify-between border border-outline-variant/10 h-36 border-l-4 border-l-primary">
          <div className="flex justify-between items-start">
            <p className="font-bold text-xs text-secondary uppercase tracking-widest">Active Reservations</p>
            <Calendar className="w-5 h-5 text-primary" />
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-4xl font-black text-on-surface">1,284</h3>
            <span className="text-primary font-bold text-xs flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +12%
            </span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col justify-between border border-outline-variant/10 h-36 border-l-4 border-l-tertiary">
          <div className="flex justify-between items-start">
            <p className="font-bold text-xs text-secondary uppercase tracking-widest">Open Job Offers</p>
            <Briefcase className="w-5 h-5 text-tertiary" />
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-4xl font-black text-on-surface">45</h3>
            <span className="text-secondary font-bold text-xs flex items-center gap-1">
               Stable
            </span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col justify-between border border-outline-variant/10 h-36 border-l-4 border-l-primary-container">
          <div className="flex justify-between items-start">
            <p className="font-bold text-xs text-secondary uppercase tracking-widest">Platform Revenue</p>
            <DollarSign className="w-5 h-5 text-primary-container" />
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-4xl font-black text-on-surface">$42.1k</h3>
            <span className="text-primary font-bold text-xs flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +8.4%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        <div className="xl:col-span-3 space-y-8">
          <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/10 overflow-hidden">
            <div className="p-6 flex justify-between items-center border-b border-outline-variant/10">
              <div>
                <h3 className="text-xl font-bold">Recent Reservations</h3>
                <p className="text-sm font-medium text-secondary mt-1">Live stream of all platform bookings</p>
              </div>
              <button className="text-primary text-sm font-bold flex items-center gap-1 hover:underline">
                View All <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low text-on-surface-variant font-bold text-[10px] uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4">Client Name</th>
                    <th className="px-6 py-4">Salon/Freelancer</th>
                    <th className="px-6 py-4">Service</th>
                    <th className="px-6 py-4">Date & Time</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {reservations.map((res, i) => (
                    <tr key={i} className="hover:bg-surface-container-low/30 transition-colors">
                      <td className="px-6 py-5 font-bold text-sm text-on-surface">{res.client}</td>
                      <td className="px-6 py-5 text-sm text-secondary font-medium">{res.salon}</td>
                      <td className="px-6 py-5">
                        <span className="px-2 py-1 bg-surface-container-highest text-primary-fixed-dim text-[10px] font-black rounded tracking-widest uppercase">
                          {res.service}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-bold text-on-surface">{res.date}</p>
                        <p className="text-[10px] font-bold text-secondary mt-0.5 tracking-tight">{res.time}</p>
                      </td>
                      <td className="px-6 py-5">
                        <div className={cn(
                          "inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          res.status === 'Confirmed' ? "bg-green-50 text-green-700" :
                          res.status === 'Pending' ? "bg-amber-50 text-amber-700" : "bg-error-container/50 text-error"
                        )}>
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full mr-2",
                            res.status === 'Confirmed' ? "bg-green-600" :
                            res.status === 'Pending' ? "bg-amber-600" : "bg-error"
                          )} />
                          {res.status}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right font-black text-sm tabular-nums">{res.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/10 overflow-hidden">
            <div className="p-6 flex justify-between items-center border-b border-outline-variant/10">
              <div>
                <h3 className="text-xl font-bold">Professional Opportunities</h3>
                <p className="text-sm font-medium text-secondary mt-1">Active salon recruitment and hiring status</p>
              </div>
              <div className="flex gap-2">
                <button className="p-2 text-secondary hover:bg-surface-container-high rounded-xl transition-all">
                  <Filter className="w-4 h-4" />
                </button>
                <button className="p-2 text-secondary hover:bg-surface-container-high rounded-xl transition-all">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low text-on-surface-variant font-bold text-[10px] uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4">Offer Title</th>
                    <th className="px-6 py-4">Salon</th>
                    <th className="px-6 py-4">City</th>
                    <th className="px-6 py-4">Contract</th>
                    <th className="px-6 py-4">Salary Range</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-center">Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {opportunities.map((opp, i) => (
                    <tr key={i} className="hover:bg-surface-container-low/30 transition-colors">
                      <td className="px-6 py-5">
                        <div className="text-sm font-bold text-on-surface">{opp.title}</div>
                        {opp.urgent && <div className="text-[9px] text-primary uppercase font-black tracking-tighter mt-1">Urgent Hire</div>}
                      </td>
                      <td className="px-6 py-5 text-sm text-secondary font-medium">{opp.salon}</td>
                      <td className="px-6 py-5 text-sm font-medium">{opp.city}</td>
                      <td className="px-6 py-5">
                        <span className="px-2.5 py-1 bg-tertiary-fixed text-tertiary font-bold text-[10px] rounded uppercase tracking-wider transition-all hover:brightness-95">
                          {opp.contract}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-sm font-bold">{opp.salary}</td>
                      <td className="px-6 py-5">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          opp.status === 'Active' ? "bg-blue-50 text-blue-700" : "bg-secondary-container/50 text-secondary"
                        )}>
                          {opp.status}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center font-black text-sm tabular-nums">{opp.apps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-8 flex flex-col">
          <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10 sticky top-24">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-bold">Activity History</h3>
              <History className="w-5 h-5 text-outline" />
            </div>
            
            <div className="space-y-8 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-outline-variant/20">
              {history.map((item, idx) => (
                <div key={idx} className="relative pl-8">
                  <div className={cn(
                    "absolute left-0 top-1 w-[22px] h-[22px] rounded-full border-[3px] border-surface-container-lowest z-10",
                    item.type === 'success' ? "bg-primary" : 
                    item.type === 'info' ? "bg-secondary-fixed-dim" : 
                    item.type === 'error' ? "bg-error" : "bg-primary-fixed-dim"
                  )} />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-on-surface leading-none">{item.title}</p>
                    <p className="text-[12px] text-secondary font-medium leading-normal mt-1">{item.desc}</p>
                    <p className="text-[10px] text-outline font-black uppercase tracking-widest mt-2">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <button className="w-full mt-10 py-3 border border-outline-variant/50 text-on-surface-variant font-bold text-xs rounded-xl hover:bg-surface-container-low transition-all uppercase tracking-widest">
              Load More Activity
            </button>

            <div className="mt-8 rounded-2xl overflow-hidden relative aspect-square group shadow-md">
              <img 
                src="https://images.unsplash.com/photo-1512690196252-75ca49319de0?q=80&w=400&auto=format&fit=crop" 
                alt="Barber Shop" 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-6 flex flex-col justify-end">
                <p className="text-white font-bold text-lg leading-tight">Salon Spotlight</p>
                <p className="text-white/80 text-xs font-medium mt-1 leading-relaxed">"Gentry's Grooming" hit 5,000 bookings this month.</p>
                <a href="#" className="text-primary-fixed-dim font-bold text-[10px] flex items-center gap-1.5 mt-4 group/link uppercase tracking-widest">
                  Read Success Story <ExternalLink className="w-3 h-3 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
                </a>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
