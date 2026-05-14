import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock3,
  Store,
  UserCircle,
  Users,
} from 'lucide-react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import api from '../../../../services/api';
import { cn } from '../../lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const WEEK_LABELS = ['W1', 'W2', 'W3', 'W4', 'W5'];
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const numberFormatter = new Intl.NumberFormat('en-US');

const toDate = (value) => {
  const parsed = new Date(String(value ?? ''));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toRelativeTime = (isoValue) => {
  const parsed = toDate(isoValue);
  if (!parsed) return 'Unknown time';

  const diffMs = Date.now() - parsed.getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getWeekOfMonth = (date) => {
  const dayOfMonth = date.getDate();
  return Math.min(5, Math.max(1, Math.floor((dayOfMonth - 1) / 7) + 1));
};

const startOfWeekMonday = (date) => {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const endOfWeekSunday = (date) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + 6);
  copy.setHours(23, 59, 59, 999);
  return copy;
};

const isSameMonthAndYear = (left, right) =>
  left.getMonth() === right.getMonth() && left.getFullYear() === right.getFullYear();

export default function Overview() {
  const [owners, setOwners] = useState([]);
  const [freelancers, setFreelancers] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadOverview = async () => {
      setLoading(true);
      setError('');

      try {
        const [ownersRes, freelancersRes, reservationsRes] = await Promise.all([
          api.get('/user/owners'),
          api.get('/user/freelancers'),
          api.get('/reservations/my'),
        ]);

        if (cancelled) return;

        setOwners(Array.isArray(ownersRes?.data?.owners) ? ownersRes.data.owners : []);
        setFreelancers(Array.isArray(freelancersRes?.data?.freelancers) ? freelancersRes.data.freelancers : []);
        setReservations(Array.isArray(reservationsRes?.data?.reservations) ? reservationsRes.data.reservations : []);
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError?.response?.data?.message ||
              'Failed to load overview data. Please refresh and try again.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOverview();

    return () => {
      cancelled = true;
    };
  }, []);

  const computed = useMemo(() => {
    const ownerCount = owners.length;
    const freelancerCount = freelancers.length;
    const totalSalons = owners.reduce((sum, owner) => {
      const salons = Array.isArray(owner?.salons) ? owner.salons.length : 0;
      return sum + salons;
    }, 0);

    const ownerUserIds = new Set();
    const freelancerUserIds = new Set();
    const clientUserIds = new Set();

    owners.forEach((owner) => {
      const userId = owner?.user?.id;
      if (userId !== null && userId !== undefined) {
        ownerUserIds.add(String(userId));
      }
    });

    freelancers.forEach((freelancer) => {
      const userId = freelancer?.user?.id;
      if (userId !== null && userId !== undefined) {
        freelancerUserIds.add(String(userId));
      }
    });

    reservations.forEach((reservation) => {
      const clientId = reservation?.client?.id;
      if (clientId !== null && clientId !== undefined) {
        clientUserIds.add(String(clientId));
      }
    });

    const totalUsers = new Set([
      ...Array.from(ownerUserIds),
      ...Array.from(freelancerUserIds),
      ...Array.from(clientUserIds),
    ]).size;

    const totalClients = clientUserIds.size;
    const totalReservations = reservations.length;

    const pendingOwners = owners.filter((owner) => {
      const userApproval = String(owner?.user?.approval_status ?? '').trim().toLowerCase();
      if (userApproval) {
        return userApproval === 'pending';
      }

      const approvalStatus = String(owner?.approval_status ?? '').trim().toLowerCase();
      if (approvalStatus) {
        return approvalStatus === 'pending';
      }

      const userActive = owner?.user?.active;
      if (typeof userActive === 'boolean') {
        return !userActive;
      }

      return !Boolean(owner?.active);
    }).length;

    const pendingFreelancers = freelancers.filter((freelancer) => {
      const userApproval = String(freelancer?.user?.approval_status ?? '').trim().toLowerCase();
      if (userApproval) {
        return userApproval === 'pending';
      }

      const userActive = freelancer?.user?.active;
      if (typeof userActive === 'boolean') {
        return !userActive;
      }

      const city = String(freelancer?.city ?? '').trim();
      const description = String(freelancer?.description ?? '').trim();
      return city.length === 0 || description.length === 0;
    }).length;

    const pendingTotal = pendingOwners + pendingFreelancers;

    const now = new Date();
    const newUsersByWeek = {
      clients: Array(5).fill(0),
      providers: Array(5).fill(0),
    };

    const addProvider = (dateValue) => {
      const parsed = toDate(dateValue);
      if (!parsed || !isSameMonthAndYear(parsed, now)) return;
      const weekIndex = getWeekOfMonth(parsed) - 1;
      newUsersByWeek.providers[weekIndex] += 1;
    };

    owners.forEach((owner) => addProvider(owner?.created_at));
    freelancers.forEach((freelancer) => addProvider(freelancer?.created_at));

    const firstReservationByClient = new Map();
    reservations.forEach((reservation) => {
      const clientId = reservation?.client?.id;
      const createdAt = toDate(reservation?.created_at);
      if (!clientId || !createdAt) return;

      const key = String(clientId);
      const previous = firstReservationByClient.get(key);
      if (!previous || createdAt < previous) {
        firstReservationByClient.set(key, createdAt);
      }
    });

    firstReservationByClient.forEach((firstDate) => {
      if (!isSameMonthAndYear(firstDate, now)) return;
      const weekIndex = getWeekOfMonth(firstDate) - 1;
      newUsersByWeek.clients[weekIndex] += 1;
    });

    const currentWeekStart = startOfWeekMonday(now);
    const currentWeekEnd = endOfWeekSunday(currentWeekStart);
    const reservationsByWeekday = Array(7).fill(0);

    reservations.forEach((reservation) => {
      const reservationDate = toDate(reservation?.date);
      if (!reservationDate) return;
      if (reservationDate < currentWeekStart || reservationDate > currentWeekEnd) return;

      const day = reservationDate.getDay();
      const weekdayIndex = day === 0 ? 6 : day - 1;
      reservationsByWeekday[weekdayIndex] += 1;
    });

    const recentActivity = [...reservations]
      .sort((a, b) => {
        const dateA = toDate(a?.updated_at || a?.created_at)?.getTime() ?? 0;
        const dateB = toDate(b?.updated_at || b?.created_at)?.getTime() ?? 0;
        return dateB - dateA;
      })
      .slice(0, 4)
      .map((reservation) => {
        const status = String(reservation?.status ?? 'pending').toLowerCase();
        const clientName = String(reservation?.client?.name ?? 'Client');
        const targetName = String(reservation?.target_name ?? 'Reservation');
        const reservationId = reservation?.id ?? '-';

        const icon =
          status === 'accepted' ? CheckCircle2 : status === 'cancelled' ? AlertTriangle : Clock3;
        const colorClass =
          status === 'accepted'
            ? 'bg-emerald-100 text-emerald-700'
            : status === 'cancelled'
              ? 'bg-red-100 text-red-700'
              : 'bg-amber-100 text-amber-700';

        return {
          icon,
          colorClass,
          title: `Reservation #${reservationId} ${status}`,
          desc: `${clientName} - ${targetName}`,
          time: toRelativeTime(reservation?.updated_at || reservation?.created_at),
        };
      });

    return {
      ownerCount,
      freelancerCount,
      totalSalons,
      totalUsers,
      totalClients,
      totalReservations,
      pendingOwners,
      pendingFreelancers,
      pendingTotal,
      newUsersByWeek,
      reservationsByWeekday,
      recentActivity,
    };
  }, [owners, freelancers, reservations]);

  const newUsersChartData = useMemo(
    () => ({
      labels: WEEK_LABELS,
      datasets: [
        {
          label: 'Clients',
          data: computed.newUsersByWeek.clients,
          backgroundColor: '#2563eb',
          borderRadius: 8,
          maxBarThickness: 38,
        },
        {
          label: 'Providers',
          data: computed.newUsersByWeek.providers,
          backgroundColor: '#93c5fd',
          borderRadius: 8,
          maxBarThickness: 38,
        },
      ],
    }),
    [computed.newUsersByWeek]
  );

  const newUsersChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            color: '#475569',
            font: { size: 11, weight: 600 },
          },
        },
        tooltip: {
          mode: 'index',
          intersect: false,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', font: { size: 11, weight: 600 } },
        },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: '#64748b', font: { size: 11 } },
          grid: { color: 'rgba(148,163,184,0.18)' },
        },
      },
    }),
    []
  );

  const pendingProfilesChartData = useMemo(
    () => ({
      labels: ['Owners Pending', 'Freelancers Pending'],
      datasets: [
        {
          data: [computed.pendingOwners, computed.pendingFreelancers],
          backgroundColor: ['#1d4ed8', '#60a5fa'],
          borderColor: ['#ffffff', '#ffffff'],
          borderWidth: 2,
          hoverOffset: 8,
        },
      ],
    }),
    [computed.pendingOwners, computed.pendingFreelancers]
  );

  const pendingProfilesChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            color: '#475569',
            font: { size: 11, weight: 600 },
          },
        },
      },
    }),
    []
  );

  const reservationWeekChartData = useMemo(
    () => ({
      labels: WEEKDAY_LABELS,
      datasets: [
        {
          label: 'Reservations',
          data: computed.reservationsByWeekday,
          backgroundColor: '#dbeafe',
          borderRadius: 10,
          maxBarThickness: 34,
        },
      ],
    }),
    [computed.reservationsByWeekday]
  );

  const reservationWeekChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', font: { size: 11, weight: 600 } },
        },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: '#64748b', font: { size: 11 } },
          grid: { color: 'rgba(148,163,184,0.16)' },
        },
      },
    }),
    []
  );

  const statCards = [
    {
      label: 'Total Users',
      value: computed.totalUsers,
      icon: Users,
      color: 'text-primary bg-primary-container/10',
      borderColor: 'border-primary',
    },
    {
      label: 'Total Clients',
      value: computed.totalClients,
      icon: UserCircle,
      color: 'text-secondary bg-secondary-container/50',
      borderColor: 'border-secondary',
    },
    {
      label: 'Salon Owners',
      value: computed.ownerCount,
      icon: Store,
      color: 'text-tertiary bg-tertiary-container/10',
      borderColor: 'border-tertiary',
    },
    {
      label: 'Freelancers',
      value: computed.freelancerCount,
      icon: BadgeCheck,
      color: 'text-primary-container bg-primary-container/10',
      borderColor: 'border-primary-container',
    },
  ];

  const secondaryStats = [
    { label: 'Total Salons', value: computed.totalSalons },
    {
      label: 'Pending Approvals',
      value: computed.pendingTotal,
      badge: computed.pendingTotal > 0 ? 'Action Needed' : undefined,
    },
    { label: 'Reservations', value: computed.totalReservations },
    { label: 'This Month New Users', value: computed.newUsersByWeek.clients.reduce((a, b) => a + b, 0) + computed.newUsersByWeek.providers.reduce((a, b) => a + b, 0) },
  ];

  if (loading) {
    return (
      <div className="space-y-4 max-w-7xl">
        <div className="h-24 bg-slate-100/80 rounded-2xl animate-pulse" />
        <div className="h-48 bg-slate-100/80 rounded-2xl animate-pulse" />
        <div className="h-72 bg-slate-100/80 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl">
      <div className="flex justify-between items-end gap-4 flex-wrap">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Platform Overview</h2>
          <p className="text-secondary mt-1">Live operational metrics across owners, freelancers, and reservations.</p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-surface-container-highest text-primary px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:opacity-90"
        >
          <Calendar className="w-5 h-5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className={cn(
              'bg-surface-container-lowest p-6 rounded-2xl shadow-sm border-l-4 transition-all hover:shadow-md',
              stat.borderColor
            )}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={cn('p-2.5 rounded-xl', stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs font-bold text-secondary uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-3xl font-bold">{numberFormatter.format(stat.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {secondaryStats.map((stat) => (
          <div key={stat.label} className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/10">
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs font-bold text-secondary uppercase tracking-widest">{stat.label}</p>
              {stat.badge && (
                <span className="bg-error text-on-error text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                  {stat.badge}
                </span>
              )}
            </div>
            <p className="text-2xl font-bold">{numberFormatter.format(stat.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-surface-container-lowest p-8 rounded-2xl shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-6">New Users This Month</h3>
          <div className="h-[300px] w-full">
            <Bar data={newUsersChartData} options={newUsersChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface-container-lowest p-8 rounded-2xl shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-6">Pending Profiles by Type</h3>
          <div className="h-[240px] relative">
            <Doughnut data={pendingProfilesChartData} options={pendingProfilesChartOptions} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold">{computed.pendingTotal}</span>
              <span className="text-xs text-secondary font-medium">Total Pending</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex justify-between items-center bg-surface-container-low p-3 rounded-xl">
              <span className="text-sm font-medium">Owners Pending</span>
              <span className="text-sm font-bold">{computed.pendingOwners}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-3 rounded-xl">
              <span className="text-sm font-medium">Freelancers Pending</span>
              <span className="text-sm font-bold">{computed.pendingFreelancers}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-surface-container-lowest p-8 rounded-2xl shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-6">Reservations This Week</h3>
          <div className="h-[220px] w-full">
            <Bar data={reservationWeekChartData} options={reservationWeekChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface-container-lowest p-8 rounded-2xl shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-bold mb-8">Recent Platform Activity</h3>
          <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-outline-variant/30">
            {computed.recentActivity.length === 0 ? (
              <p className="text-sm text-secondary">No recent activity yet.</p>
            ) : (
              computed.recentActivity.map((activity, idx) => (
                <div key={`${activity.title}-${idx}`} className="flex gap-4 relative">
                  <div className={cn('w-6 h-6 rounded-full flex items-center justify-center z-10 p-1 shadow-sm', activity.colorClass)}>
                    <activity.icon className="w-3 h-3" />
                  </div>
                  <div>
                    <p className="text-sm font-bold leading-tight">{activity.title}</p>
                    <p className="text-xs text-secondary mt-1">{activity.desc}</p>
                    <p className="text-[10px] text-outline font-bold mt-2 uppercase tracking-wider">{activity.time}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
