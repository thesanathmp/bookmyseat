"use client";
import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import DashboardIcon from '@mui/icons-material/Dashboard';
import GroupsIcon from '@mui/icons-material/Groups';
import FastfoodIcon from '@mui/icons-material/Fastfood';

export default function OrganiserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [eventsMenuOpen, setEventsMenuOpen] = useState(false);

  // Auto-expand events menu when on create-event or edit-event pages
  useEffect(() => {
    if (pathname === '/organiser/create-event' || pathname?.startsWith('/organiser/edit-event')) {
      setEventsMenuOpen(true);
    }
  }, [pathname]);

  function handleSignOut() {
    try {
      // Clear sessionStorage for auth tokens
      sessionStorage.removeItem('orgToken');
      sessionStorage.removeItem('orgUser');
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('ownerToken');
      sessionStorage.removeItem('ownerUser');
      sessionStorage.removeItem('gatekeeper_token');
      sessionStorage.removeItem('gatekeeper_data');
    } catch {}
    location.href = '/';
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-40">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-md bg-white shadow-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-64 bg-white shadow-lg z-30 flex flex-col ${mobileMenuOpen ? 'flex' : 'hidden lg:flex'}`}>
        <div className="p-3 flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="BookMySeat" width={158} height={52} />
          </div>
          <nav className="space-y-2 flex-1">
            <a 
              href="/organiser/dashboard" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/dashboard' 
                  ? 'bg-[#f09536] text-white font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <DashboardIcon className="text-gray-900" fontSize="large" />
              <span>Dashboard</span>
            </a>
            <div className="relative">
              <button
                onClick={() => setEventsMenuOpen(!eventsMenuOpen)}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                  pathname === '/organiser/create-event' || pathname?.startsWith('/organiser/edit-event')
                    ? 'bg-[#f09536] text-white font-medium' 
                    : 'text-gray-800 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
                  </svg>
                  <span>Events</span>
                </div>
                <svg 
                  className={`w-4 h-4 transition-transform ${eventsMenuOpen ? 'rotate-180' : ''}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {eventsMenuOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  <a 
                    href="/organiser/create-event" 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setEventsMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                      pathname === '/organiser/create-event'
                        ? 'bg-[#f09536] text-white font-medium' 
                        : 'text-gray-800 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-sm">Create Event</span>
                  </a>
                  <a 
                    href="/organiser/edit-event" 
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setEventsMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                      pathname === '/organiser/edit-event'
                        ? 'bg-[#f09536] text-white font-medium' 
                        : 'text-gray-800 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-sm">Manage Events</span>
                  </a>
                </div>
              )}
            </div>
            <a 
              href="/organiser/make-booking" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/make-booking' 
                  ? 'bg-[#f09536] text-white font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
              </svg>
              <span>Make Booking</span>
            </a>
            <a 
              href="/organiser/gatekeepers" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/gatekeepers' 
                  ? 'bg-[#f09536] text-white font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <GroupsIcon className="text-gray-900" fontSize="large" />
              <span>Gatekeepers</span>
            </a>
            <a 
              href="/organiser/food-management" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/food-management' 
                  ? 'bg-[#f09536] text-white font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <FastfoodIcon className="text-gray-900" fontSize="large" />
              <span>Food Management</span>
            </a>
            <a 
              href="/organiser/posts" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/posts' 
                  ? 'bg-[#f09536] text-white font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
              </svg>
              <span>Posts Management</span>
            </a>
          </nav>
          
          {/* Sign Out Button */}
          <div className="mt-auto pt-4 border-t border-gray-200">
            <button
              onClick={handleSignOut}
              className="w-full text-left px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="lg:ml-64 min-h-screen">
        {children}
      </div>
    </div>
  );
}
