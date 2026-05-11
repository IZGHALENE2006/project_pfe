/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Header from './components/Header';

import Footer from './components/Footer';
import MobileNav from './components/MobileNav';
import Homepage from './components/Homrpage';
import { Outlet } from 'react-router-dom';
export default function Home() {
  return (
    <div className="min-h-screen flex flex-col selection:bg-primary-fixed selection:text-on-primary-fixed">
      <Header />
      <main className="flex-1 pb-32 md:pb-0">
      <Outlet/>
      </main>
   
      <MobileNav />
    </div>
  );
}
