"use client";
import React, { useState } from "react";
import { usePathname } from "next/navigation";

export default function OrganiserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSignOut() {
    try {
      // Clear all localStorage items
      localStorage.clear();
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
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M13 5v6h6" />
              </svg>
              <span>Dashboard</span>
            </a>
            <a 
              href="/organiser/visual-editor" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/visual-editor' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              <span>Edit Auditorium</span>
            </a>
            <a 
              href="/organiser/create-event" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/create-event' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
              </svg>
              <span>Create Event</span>
            </a>
            <a 
              href="/organiser/make-booking" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/make-booking' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
              </svg>
              <span>Make Booking</span>
            </a>
            <a 
              href="/organiser/gatekeepers" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/gatekeepers' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>Gatekeepers</span>
            </a>
            <a 
              href="/organiser/food-management" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/food-management' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
              </svg>
              <span>Food Management</span>
            </a>
            <a 
              href="/organiser/posts" 
              onClick={() => setMobileMenuOpen(false)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                pathname === '/organiser/posts' 
                  ? 'bg-blue-100 text-blue-700 font-medium' 
                  : 'text-gray-800 hover:bg-gray-100'
              }`}
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
