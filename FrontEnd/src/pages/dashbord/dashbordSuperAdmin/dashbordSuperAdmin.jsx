import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import Overview from './views/Overview';
import Approvals from './views/Approvals';
import UserDirectory from './views/Users';
import SalonManagement from './views/Salons';
import Reservations from './views/Reservations';

export default function DashbordSuperAdmin() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="users" element={<UserDirectory />} />
        <Route path="salons" element={<SalonManagement />} />
        <Route path="history" element={<Reservations />} />
        <Route path="settings" element={<Placeholder title="Settings" />} />
        <Route path="*" element={<Navigate to="." replace />} />
      </Route>
    </Routes>
  );
}

function Placeholder({ title }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center">
        <span className="text-4xl">+</span>
      </div>
      <h2 className="text-2xl font-bold">{title} View</h2>
      <p className="text-secondary max-w-md">
        This screen is part of the next release. We are currently perfecting the experience for salon admins.
      </p>
    </div>
  );
}
