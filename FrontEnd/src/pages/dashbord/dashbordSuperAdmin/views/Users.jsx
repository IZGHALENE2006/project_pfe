import React from 'react';
import { 
  Filter, 
  Download, 
  Eye, 
  Edit, 
  Ban, 
  Trash2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Store,
  MapPin,
  Clock,
  UserPlus,
  AlertCircle,
  Lock,
  Unlock,
  ChevronRight as ChevronRightIcon
} from 'lucide-react';
import { cn } from '../../lib/utils';

const users = [
  {
    id: '#98210',
    name: 'Marcus Valerius',
    role: 'SALON OWNER',
    email: 'marcus.v@valerius.com',
    phone: '+1 (555) 012-3456',
    status: 'Approved',
    joinedDate: 'Oct 12, 2023',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=100&auto=format&fit=crop'
  },
  {
    id: '#98105',
    name: 'Elena Soriano',
    role: 'FREELANCER',
    email: 'elena.s@trimtime.io',
    phone: '+1 (555) 098-7654',
    status: 'Pending',
    joinedDate: 'Jan 05, 2024',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=100&auto=format&fit=crop'
  },
  {
    id: '#97552',
    name: 'Julian Knight',
    role: 'FREELANCER',
    email: 'j.knight@gmail.com',
    phone: '+1 (555) 443-2211',
    status: 'Blocked',
    joinedDate: 'Nov 22, 2022',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=100&auto=format&fit=crop'
  },
  {
    id: '#97221',
    name: 'Sarah Lancaster',
    role: 'SALON OWNER',
    email: 'sarah@moderncuts.com',
    phone: '+1 (555) 776-8899',
    status: 'Approved',
    joinedDate: 'Feb 18, 2024',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=100&auto=format&fit=crop'
  },
  {
    id: '#96998',
    name: "David O'Connell",
    role: 'FREELANCER',
    email: 'd.oconnell@gmail.com',
    phone: '+1 (555) 321-6543',
    status: 'Approved',
    joinedDate: 'Mar 01, 2024',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=100&auto=format&fit=crop'
  }
];

const auditLogs = [
  {
    icon: UserPlus,
    color: 'bg-blue-100 text-blue-600',
    title: 'System automatically approved Sarah Lancaster\'s barber application.',
    time: '2 minutes ago'
  },
  {
    icon: Edit,
    color: 'bg-amber-100 text-amber-600',
    title: 'Admin Alex updated permissions for Valerius Salon Group.',
    time: '14 minutes ago'
  },
  {
    icon: Ban,
    color: 'bg-red-100 text-red-600',
    title: 'Auto-Mod flagged and blocked account Julian Knight for multiple report violations.',
    time: '1 hour ago'
  }
];

export default function UserDirectory() {
  return (
    <div className="space-y-8 max-w-7xl">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="text-secondary font-bold text-[10px] uppercase tracking-widest mb-1">Total Owners</p>
            <p className="text-3xl font-bold">1,284</p>
            <span className="text-green-600 font-bold text-xs flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3" /> 12% vs last month
            </span>
          </div>
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="text-secondary font-bold text-[10px] uppercase tracking-widest mb-1">Freelancers</p>
            <p className="text-3xl font-bold">3,492</p>
            <span className="text-green-600 font-bold text-xs flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3" /> 8% vs last month
            </span>
          </div>
          <div className="w-12 h-12 bg-secondary-container/50 text-secondary rounded-xl flex items-center justify-center">
            <MapPin className="w-6 h-6" />
          </div>
        </div>
        <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10 flex items-center justify-between">
          <div>
            <p className="text-secondary font-bold text-[10px] uppercase tracking-widest mb-1">Pending Approvals</p>
            <p className="text-3xl font-bold">42</p>
            <p className="text-secondary font-bold text-xs mt-2">Requires immediate action</p>
          </div>
          <div className="w-12 h-12 bg-error-container/50 text-error rounded-xl flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/10 overflow-hidden">
        <div className="p-6 border-b border-outline-variant/10 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold">User Directory</h3>
            <p className="text-sm font-medium text-secondary mt-1">Manage and monitor all platform members.</p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-surface-container-low text-on-surface rounded-xl font-bold text-sm border border-outline-variant/30 flex items-center gap-2 hover:bg-surface-container/50 transition-colors">
              <Filter className="w-4 h-4" /> Filter
            </button>
            <button className="px-4 py-2 bg-surface-container-low text-on-surface rounded-xl font-bold text-sm border border-outline-variant/30 flex items-center gap-2 hover:bg-surface-container/50 transition-colors">
              <Download className="w-4 h-4" /> Export
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low/50 text-on-surface-variant font-bold text-[10px] uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 border-b border-outline-variant/10">Name</th>
                <th className="px-6 py-4 border-b border-outline-variant/10">Role</th>
                <th className="px-6 py-4 border-b border-outline-variant/10">Contact</th>
                <th className="px-6 py-4 border-b border-outline-variant/10">Status</th>
                <th className="px-6 py-4 border-b border-outline-variant/10">Joined Date</th>
                <th className="px-6 py-4 border-b border-outline-variant/10 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-surface-container-low/20 transition-colors group">
                  <td className="px-6 py-6">
                    <div className="flex items-center gap-4">
                      <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full object-cover border border-outline-variant/20 shadow-sm" />
                      <div>
                        <p className="text-sm font-bold text-on-surface leading-none">{user.name}</p>
                        <p className="text-[10px] font-bold text-secondary mt-1.5 uppercase tracking-tighter">ID: {user.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest",
                      user.role === 'SALON OWNER' ? "bg-primary-fixed text-on-primary-fixed" : "bg-secondary-fixed text-on-secondary-fixed"
                    )}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-6">
                    <p className="text-sm font-medium text-on-surface">{user.email}</p>
                    <p className="text-xs text-secondary mt-1 tracking-tight">{user.phone}</p>
                  </td>
                  <td className="px-6 py-6">
                    <div className={cn(
                      "flex items-center gap-2 font-bold text-[11px] uppercase tracking-wider",
                      user.status === 'Approved' ? "text-green-600" : 
                      user.status === 'Pending' ? "text-amber-500" : "text-error"
                    )}>
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        user.status === 'Approved' ? "bg-green-600 shadow-[0_0_8px_rgba(22,163,74,0.4)]" : 
                        user.status === 'Pending' ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]" : "bg-error shadow-[0_0_8px_rgba(186,26,26,0.4)]"
                      )} />
                      {user.status}
                    </div>
                  </td>
                  <td className="px-6 py-6 text-sm text-secondary font-medium">
                    {user.joinedDate}
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 hover:text-primary hover:bg-primary/5 rounded-xl transition-all" title="View"><Eye className="w-4 h-4" /></button>
                      <button className="p-2 hover:text-primary hover:bg-primary/5 rounded-xl transition-all" title="Edit"><Edit className="w-4 h-4" /></button>
                      <button className={cn(
                        "p-2 transition-all rounded-xl",
                        user.status === 'Blocked' ? "text-primary hover:bg-primary/5" : "hover:text-error hover:bg-error/5"
                      )} title={user.status === 'Blocked' ? 'Unlock' : 'Block'}>
                        {user.status === 'Blocked' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </button>
                      <button className="p-2 hover:text-error hover:bg-error/5 rounded-xl transition-all" title="Delete"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="p-6 bg-surface-container-low/30 border-t border-outline-variant/10 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-xs font-bold text-secondary">Showing <span className="text-on-surface">1-10</span> of <span className="text-on-surface">4,776</span> users</p>
          <div className="flex items-center gap-2">
            <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-all">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary text-on-primary font-bold shadow-lg shadow-primary/20">1</button>
            <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-all font-bold">2</button>
            <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-all font-bold">3</button>
            <span className="px-2 text-secondary">...</span>
            <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-all font-bold">478</button>
            <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-bold">Audit Log</h3>
            <button className="text-primary text-sm font-bold hover:underline">View All</button>
          </div>
          <div className="space-y-2">
            {auditLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 rounded-xl hover:bg-surface-container-low/50 transition-all group">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm", log.color)}>
                  <log.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-on-surface leading-snug">{log.title}</p>
                  <p className="text-[10px] font-bold text-secondary mt-2 uppercase tracking-tight">{log.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-primary p-6 rounded-2xl shadow-xl shadow-primary/20 text-on-primary">
            <h4 className="text-xl font-bold mb-4 tracking-tight">System Health</h4>
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-2.5 bg-white/20 rounded-full overflow-hidden">
                <div className="w-[94%] h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
              </div>
              <span className="text-sm font-bold">94%</span>
            </div>
            <p className="text-sm font-medium text-white/80 mb-8 leading-relaxed">Verification system is running normally. 128 KYC checks performed today.</p>
            <button className="w-full bg-white text-primary py-3 rounded-xl font-bold shadow-md hover:bg-white/90 active:scale-[0.98] transition-all">
              Check Reports
            </button>
          </div>
          
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10 flex-1">
            <h4 className="text-sm font-bold text-on-surface mb-6 uppercase tracking-widest">Platform Policy</h4>
            <div className="space-y-1">
              {['Terms of Service', 'GDPR Compliance', 'Freelancer Guidelines'].map((policy) => (
                <a key={policy} href="#" className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all group">
                  <span className="text-sm font-medium text-secondary group-hover:text-primary transition-colors">{policy}</span>
                  <ChevronRightIcon className="w-4 h-4 text-outline group-hover:text-primary transition-all group-hover:translate-x-1" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
