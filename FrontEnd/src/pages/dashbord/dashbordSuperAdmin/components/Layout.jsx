import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function Layout() {
  return (
    <div className="min-h-screen bg-surface">
      <Sidebar />
      <div className="flex flex-col flex-1">
        <Header />
        <main className="ml-64 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
