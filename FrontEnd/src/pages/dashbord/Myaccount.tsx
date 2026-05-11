/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useLocation } from "react-router-dom";
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { Outlet } from 'react-router-dom';
import { AnimatePresence } from "framer-motion";
function AppContent() {
  const location = useLocation();
  
const getPageTitle = (pathname) => {
  switch (pathname) {
    case "/MyProfile":
      return "Dashboard";
    case "/MyProfile/MySalons":
      return "My Salons";
    case "/MyProfile/Reservations":
      return "Reservations";
    case "/MyProfile/Barbers":
      return "Barbers";
    case "/MyProfile/settings":
      return "Settings";
    default:
      return "Dashboard";
  }
};

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar />
      
      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        <TopBar title={getPageTitle(location.pathname)} />
        
        <div className="flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
       <Outlet  />
              {/* <Route path="/barbers" element={
                <div className="p-8 text-center h-full flex flex-col items-center justify-center space-y-4">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                    <span className="text-4xl">✂️</span>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-400">Barbers Management Coming Soon</h2>
                </div>
              } />
              <Route path="/settings" element={
                <div className="p-8 text-center h-full flex flex-col items-center justify-center space-y-4">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                    <span className="text-4xl">⚙️</span>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-400">Settings Section Coming Soon</h2>
                </div>
              } /> */}
      
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function Myaccount() {
  return (

      <>
      <AppContent />
      </>

  );
}

