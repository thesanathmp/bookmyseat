'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authenticatedFetch } from '@/lib/api-utils';

interface OrganiserHeaderProps {
  title?: string;
  subtitle?: string;
}

export default function OrganiserHeader({ title = 'Organiser Dashboard', subtitle }: OrganiserHeaderProps) {
  const router = useRouter();
  const [organiserName, setOrganiserName] = useState<string>('');
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [isUserMode, setIsUserMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('organiserMode') === 'user';
    }
    return false;
  });

  // Click-outside for profile dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-dropdown')) {
        setShowProfileDropdown(false);
      }
    };
    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileDropdown]);

  // Click-outside for notification dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.notification-dropdown')) {
        setShowNotificationDropdown(false);
      }
    };
    if (showNotificationDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotificationDropdown]);

  // Fetch notifications from API
  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      if (!orgToken) return;

      const res = await authenticatedFetch('/api/notification');
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notification) ? data.notification : []);
        setUnreadCount(data.unreadcount || 0);
      } else {
        console.error('Failed to load notifications');
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  // Load notifications when component mounts to show unread count
  useEffect(() => {
    const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
    if (orgToken) {
      loadNotifications();
    }

    // Get organiser name from sessionStorage
    const orgUser = sessionStorage.getItem('orgUser');
    if (orgUser) {
      try {
        const user = JSON.parse(orgUser);
        setOrganiserName(user.name || user.email || 'Organiser');
      } catch (e) {
        setOrganiserName('Organiser');
      }
    }
  }, []);

  // Trigger fetch when dropdown is opened
  useEffect(() => {
    if (showNotificationDropdown && !notificationsLoading && notifications.length === 0) {
      loadNotifications();
    }
  }, [showNotificationDropdown]);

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

  // Toggle between organizer and user mode
  const handleModeToggle = (mode: 'organiser' | 'user') => {
    if (mode === 'user') {
      setIsUserMode(true);
      localStorage.setItem('organiserMode', 'user');
      // Also set userToken to the organizer token so they can access user features (using sessionStorage)
      const orgToken = sessionStorage.getItem('orgToken');
      const orgUser = sessionStorage.getItem('orgUser');
      if (orgToken) {
        sessionStorage.setItem('userToken', orgToken);
      }
      if (orgUser) {
        sessionStorage.setItem('user', orgUser);
      }
      router.push('/home');
    } else {
      setIsUserMode(false);
      localStorage.setItem('organiserMode', 'organiser');
      router.push('/organiser/dashboard');
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <p className="text-sm text-gray-600 mt-1">
              {subtitle || `Welcome back, ${organiserName || 'Organiser'}`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Notifications */}
            <div className="relative notification-dropdown">
              <button
                onClick={() => { setShowNotificationDropdown(v => !v); setShowProfileDropdown(false); }}
                className={`relative p-2 text-gray-600 hover:text-[#f09536] hover:bg-gray-100 rounded-lg transition-colors${showNotificationDropdown ? ' ring-2 ring-[#f09536]' : ''}`}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-semibold text-white bg-red-500 rounded-full">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {/* Notification Dropdown */}
              {showNotificationDropdown && (
                <div className="absolute right-0 mt-2 w-96 max-w-xs bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 font-bold text-gray-900 flex items-center justify-between">
                    <span>Notifications</span>
                    <button className="ml-2 text-gray-400 hover:text-red-400" onClick={() => setShowNotificationDropdown(false)}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  </div>
                  {notificationsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#f09536]"></div>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-gray-500">
                      <p className="text-sm">No notifications yet</p>
                    </div>
                  ) : (
                    <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                      {notifications.map((notification, index) => {
                        const createdAt = notification.createdAt 
                          ? new Date(notification.createdAt)
                          : null;
                        const timeAgo = createdAt
                          ? (() => {
                              const now = new Date();
                              const diffMs = now.getTime() - createdAt.getTime();
                              const diffMins = Math.floor(diffMs / 60000);
                              const diffHours = Math.floor(diffMs / 3600000);
                              const diffDays = Math.floor(diffMs / 86400000);
                              
                              if (diffMins < 1) return 'Just now';
                              if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
                              if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                              if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                              return createdAt.toLocaleDateString();
                            })()
                          : 'Unknown time';

                        const fromUser = notification.from || {};
                        const senderName = fromUser.name || fromUser.username || fromUser.Name || 'System';

                        return (
                          <li 
                            key={notification._id || index} 
                            className={`px-4 py-3 hover:bg-gray-50 transition-colors ${!notification.isread ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}
                          >
                            <div className="flex items-start gap-3">
                              {!notification.isread && (
                                <div className="mt-1.5 flex-shrink-0">
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <div className="text-xs font-semibold text-gray-900">
                                    {senderName}
                                  </div>
                                  <div className="text-xs text-gray-400 whitespace-nowrap">
                                    {timeAgo}
                                  </div>
                                </div>
                                <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                  {notification.message || 'No message'}
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
            {/* Profile */}
            <div className="relative profile-dropdown pl-4 border-l border-gray-200">
              <button
                onClick={() => { setShowProfileDropdown(v => !v); setShowNotificationDropdown(false); }}
                className="flex items-center gap-2 hover:bg-gray-100 rounded-lg p-2 transition-colors"
              >
                <div className="w-8 h-8 bg-[#f09536] rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">{organiserName ? organiserName.charAt(0).toUpperCase() : 'O'}</span>
                </div>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-gray-900">{organiserName || 'Organiser'}</p>
                </div>
                <svg className={`w-4 h-4 text-gray-500 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {/* Profile Dropdown */}
              {showProfileDropdown && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#f09536] rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold">{organiserName ? organiserName.charAt(0).toUpperCase() : 'O'}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{organiserName || 'Organiser'}</p>
                        <p className="text-xs text-gray-500">Organiser Account</p>
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-2 border-t border-gray-100 space-y-1">
                    {/* Mode Switcher */}
                    <div className="px-3 py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                        <span className="text-sm text-gray-700">
                          {isUserMode ? 'User Mode' : 'Organiser Mode'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleModeToggle(isUserMode ? 'organiser' : 'user')}
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:ring-offset-2 ${
                          isUserMode ? 'bg-[#f09536]' : 'bg-gray-300'
                        }`}
                        role="switch"
                        aria-checked={isUserMode}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            isUserMode ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                    <a
                      href="/organiser/profile"
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Manage Profile
                    </a>
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

