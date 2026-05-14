/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Scissors, Search, Briefcase, User, LogIn, Menu, Share2, Globe, Heart } from 'lucide-react';

export const Header = () => {
  return (
    <header className="fixed top-0 w-full z-50 bg-white border-b border-surface-container shadow-sm px-gutter">
      <div className="max-w-container-max mx-auto h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white">
            <Scissors className="w-6 h-6" />
          </div>
          <span className="text-2xl font-display font-bold text-primary tracking-tight">TrimTime</span>
        </div>

        <nav className="hidden md:flex items-center gap-8">
          <a href="#" className="font-medium text-on-surface-variant hover:text-primary transition-colors">Find Barbers</a>
          <a href="#" className="font-bold text-primary border-b-2 border-primary pb-px">Job Board</a>
        </nav>

        <div className="flex items-center gap-4">
          <button className="md:block hidden font-semibold text-primary hover:text-primary-container px-4 py-2 transition-all active:scale-95">
            Log In
          </button>
          <button className="bg-primary text-white font-bold px-6 py-2.5 rounded-lg shadow-soft hover:bg-primary-container transition-all active:scale-95">
            Sign Up
          </button>
          <button className="md:hidden block p-2">
            <Menu className="w-6 h-6 text-on-surface" />
          </button>
        </div>
      </div>
    </header>
  );
};

export const Footer = () => {
  return (
    <footer className="bg-surface-container mt-20 pt-16 pb-8 px-gutter border-t border-outline-variant">
      <div className="max-w-container-max mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
        <div className="space-y-6">
          <div>
             <div className="flex items-center gap-2 mb-4">
              <Scissors className="w-6 h-6 text-primary" />
              <span className="text-2xl font-display font-bold text-primary">TrimTime</span>
            </div>
            <p className="text-on-surface-variant leading-relaxed">
              Connecting the best barbers with top-tier salons worldwide. Your journey to a better career starts here.
            </p>
          </div>
        </div>

        <div>
          <h4 className="font-display font-bold text-on-surface mb-6">Quick Links</h4>
          <ul className="space-y-4 text-on-surface-variant">
            <li><a href="#" className="hover:text-primary transition-colors">Find Barbers</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Job Board</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">About Us</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-on-surface mb-6">Support</h4>
          <ul className="space-y-4 text-on-surface-variant">
            <li><a href="#" className="hover:text-primary transition-colors">Contact</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-on-surface mb-6">Follow Us</h4>
          <div className="flex gap-4">
            <a href="#" className="w-10 h-10 rounded-full bg-white border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-primary hover:text-white transition-all shadow-sm">
              <Globe className="w-5 h-5" />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-white border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-primary hover:text-white transition-all shadow-sm">
              <Share2 className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
      
      <div className="max-w-container-max mx-auto mt-16 pt-8 border-t border-outline-variant text-center">
        <p className="text-on-surface-variant text-sm">
          © {new Date().getFullYear()} TrimTime. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
