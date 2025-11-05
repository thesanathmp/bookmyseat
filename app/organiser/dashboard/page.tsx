"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authenticatedFetch } from '@/lib/api-utils';

export default function EventsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<any>(null);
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
  const router = useRouter();
  
  // Posts management state
  const [selectedEventForPosts, setSelectedEventForPosts] = useState<string | null>(null);
  const [eventPosts, setEventPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [createPostLoading, setCreatePostLoading] = useState(false);
  const [postFormData, setPostFormData] = useState({
    description: '',
    image: null as File | null
  });
  const [showPostsSection, setShowPostsSection] = useState(false);
  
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
  
  function handleSignOut() {
    try {
      localStorage.clear();
    } catch {}
    location.href = '/';
  }

  const handleDeleteClick = (event: any) => {
    setEventToDelete(event);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!eventToDelete) return;
    
    try {
      const t = localStorage.getItem('orgToken');
      if (!t) {
        alert('Not authenticated');
        return;
      }
      
      const res = await authenticatedFetch(`/api/events/${eventToDelete._id || eventToDelete.id}`, {
        method: 'DELETE'
      });
      
      if (res.ok) {
        setItems(prev => prev.filter(it => (it._id || it.id) !== (eventToDelete._id || eventToDelete.id)));
        setShowDeleteModal(false);
        setEventToDelete(null);
      } else {
        const er = await res.json().catch(() => ({}));
        alert(er.error || 'Failed to delete event');
      }
    } catch (e) {
      alert('Failed to delete event');
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setEventToDelete(null);
  };

  // Toggle between organizer and user mode
  const handleModeToggle = (mode: 'organiser' | 'user') => {
    if (mode === 'user') {
      setIsUserMode(true);
      localStorage.setItem('organiserMode', 'user');
      // Also set userToken to the organizer token so they can access user features
      const orgToken = localStorage.getItem('orgToken');
      const orgUser = localStorage.getItem('orgUser');
      if (orgToken) {
        localStorage.setItem('userToken', orgToken);
      }
      if (orgUser) {
        localStorage.setItem('user', orgUser);
      }
      router.push('/home');
    } else {
      setIsUserMode(false);
      localStorage.setItem('organiserMode', 'organiser');
      router.push('/organiser/dashboard');
    }
  };

  // Posts management functions
  const loadEventPosts = async (eventId: string) => {
    try {
      setPostsLoading(true);
      setPostsError(null);
      const orgToken = typeof window !== 'undefined' ? localStorage.getItem('orgToken') : null;
      const response = await authenticatedFetch(`/api/events/${eventId}/posts`, {
        headers: orgToken ? { Authorization: `Bearer ${orgToken}` } : {}
      });
      
      if (response.ok) {
        const posts = await response.json();
        setEventPosts(posts);
      } else {
        setPostsError('Failed to load posts');
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      setPostsError('Failed to load posts');
    } finally {
      setPostsLoading(false);
    }
  };

  const createPost = async () => {
    if (!selectedEventForPosts || !postFormData.description || !postFormData.image) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setCreatePostLoading(true);
      const orgToken = typeof window !== 'undefined' ? localStorage.getItem('orgToken') : null;
      
      const formData = new FormData();
      formData.append('description', postFormData.description);
      formData.append('image', postFormData.image);

      const response = await authenticatedFetch(`/api/events/${selectedEventForPosts}/posts`, {
        method: 'POST',
        body: formData
        // Don't set Content-Type header - let browser set it automatically for FormData
      });

      if (response.ok) {
        setShowCreatePostModal(false);
        setPostFormData({ description: '', image: null });
        // Refresh posts
        await loadEventPosts(selectedEventForPosts);
        alert('Post created successfully!');
      } else {
        const error = await response.json().catch(() => ({}));
        alert(error.error || 'Failed to create post');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Failed to create post');
    } finally {
      setCreatePostLoading(false);
    }
  };

  const handleEventSelectForPosts = (eventId: string) => {
    setSelectedEventForPosts(eventId);
    loadEventPosts(eventId);
  };

  // Fetch notifications from API
  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const orgToken = typeof window !== 'undefined' ? localStorage.getItem('orgToken') : null;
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

  // Mark all notifications as read
  const markNotificationsAsRead = async () => {
    try {
      const orgToken = typeof window !== 'undefined' ? localStorage.getItem('orgToken') : null;
      if (!orgToken) return;

      const res = await authenticatedFetch('/api/notification', {
        method: 'PUT'
      });
      
      if (res.ok) {
        // Update local state to reflect read status
        setNotifications(prev => prev.map(notif => ({ ...notif, isread: true })));
        setUnreadCount(0);
      } else {
        console.error('Failed to mark notifications as read');
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    }
  };

  // Load notifications when component mounts to show unread count
  useEffect(() => {
    const orgToken = typeof window !== 'undefined' ? localStorage.getItem('orgToken') : null;
    if (orgToken) {
      loadNotifications();
    }
  }, []);

  // Load notifications and mark as read when dropdown opens
  useEffect(() => {
    if (showNotificationDropdown) {
      const markAsRead = async () => {
        await loadNotifications();
        // Mark notifications as read after loading them
        await markNotificationsAsRead();
      };
      markAsRead();
    }
  }, [showNotificationDropdown]);

  useEffect(() => {
    async function load() {
      try {
        const t = localStorage.getItem("orgToken");
        
        // Check if user is authenticated
        if (!t) {
          // No token found, redirect to login
          router.push('/login');
          return;
        }

        // Initialize mode - check if organizer is in user mode
        const savedMode = localStorage.getItem('organiserMode');
        if (savedMode === 'user') {
          // If in user mode, redirect to home
          router.push('/home');
          return;
        } else {
          // Ensure mode is set to organiser
          localStorage.setItem('organiserMode', 'organiser');
          setIsUserMode(false);
        }

        // Load organiser name and ID from localStorage
        const orgUser = localStorage.getItem('orgUser');
        let organizerId: string | null = null;
        if (orgUser) {
          try {
            const userData = JSON.parse(orgUser);
            // Try multiple possible field names for name
            const name = userData.name || userData.Name || userData.username || userData.userName || '';
            setOrganiserName(name);
            // Get organizer ID for filtering
            organizerId = userData._id || userData.id || null;
          } catch (e) {
            console.error('Error parsing orgUser:', e);
          }
        }

        // Verify token is valid by making an authenticated request
        const r = await authenticatedFetch("/api/events");
        
        if (r.ok) {
          const data = await r.json();
          
          // Filter events to only show those created by or assigned to this organizer
          if (organizerId && Array.isArray(data)) {
            const filteredEvents = data.filter((event: any) => {
              // Check if organizer created this event
              const isCreatedByOrganizer = event.createdBy?.user_id === organizerId;
              
              // Check if organizer is assigned to this event
              let isAssignedToOrganizer = false;
              if (event.organisers) {
                let organisers: any[] = [];
                if (Array.isArray(event.organisers)) {
                  organisers = event.organisers;
                } else if (typeof event.organisers === "string") {
                  try {
                    organisers = JSON.parse(event.organisers.replace(/'/g, '"'));
                  } catch {
                    organisers = [];
                  }
                }
                isAssignedToOrganizer = organisers.includes(organizerId) || 
                                       organisers.some((org: any) => org === organizerId || org._id === organizerId || org.id === organizerId);
              }
              
              return isCreatedByOrganizer || isAssignedToOrganizer;
            });
            
            console.log('Loaded events for organizer:', filteredEvents.length, 'events (filtered from', data.length, 'total)');
            setItems(filteredEvents);
          } else {
            console.log('Loaded events for organizer:', data.length, 'events');
            setItems(data);
          }
        } else if (r.status === 401) {
          // Token is invalid or expired, clear storage and redirect
          localStorage.clear();
          router.push('/login');
          return;
        } else {
          // Other error, still try to load data but show error
          console.error('Failed to load events:', r.status);
        }
      } catch (error) {
        console.error('Error loading events:', error);
        // On error, redirect to login as well
        localStorage.clear();
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Organiser Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Welcome back, {organiserName || 'Organiser'}</p>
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
      <div className="max-w-7xl mx-auto">
        {/* Event Summary */}
        {!loading && items.length > 0 && (
          <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-6 py-5">
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Events</p>
                  <p className="text-2xl font-bold text-gray-900">{items.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-green-600">{items.filter((event: any) => event.isApproved).length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">{items.filter((event: any) => !event.isApproved).length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons - Hidden */}
        {/* <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="flex flex-wrap gap-4">
            <a
              href="/organiser/visual-editor"
              className="inline-flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 7h18M3 12h18M3 17h18"
                />
              </svg>
              Edit Auditorium
            </a>

            <a
              href="/organiser/create-event"
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3a4 4 0 118 0v4m-4 9v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                />
              </svg>
              Create Event
            </a>

            <a
              href="/organiser/make-booking"
              className="inline-flex items-center px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                />
              </svg>
              Make Booking
            </a>

            <a
              href="/organiser/gatekeepers"
              className="inline-flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
              Manage Gatekeepers
            </a>

            <button
              onClick={handleSignOut}
              className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h4a2 2 0 012 2v1"
                />
              </svg>
              Sign Out
            </button>
          </div>
        </div> */}

        {/* Events Section */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Your Events
              </h2>
              <span className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">
                {items.length} Events
              </span>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Loading events...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3a4 4 0 118 0v4m-4 9v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                  />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No events yet
                </h3>
                <p className="text-gray-600 mb-4">
                  Get started by creating your first event
                </p>
                <a
                  href="/organiser/create-event"
                  className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200"
                >
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  Create Event
                </a>
              </div>
            ) : (
              <>
                {/* Posts Management Section */}
                {showPostsSection && (
                  <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Posts Management</h2>
                    <p className="text-gray-600 mb-6">Create and manage posts for your events to keep subscribers updated.</p>
                    
                    {/* Event Selection */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Select Event</label>
                      {loading ? (
                        <div className="flex items-center justify-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                          <span className="ml-2 text-gray-600">Loading events...</span>
                        </div>
                      ) : (
                        <select
                          value={selectedEventForPosts || ''}
                          onChange={(e) => handleEventSelectForPosts(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Choose an event...</option>
                          {items.map((event) => (
                            <option key={event._id || event.id} value={event._id || event.id}>
                              {event.name} - {new Date(event.date).toLocaleDateString()}
                            </option>
                          ))}
                        </select>
                      )}
                      {items.length === 0 && !loading && (
                        <p className="text-sm text-gray-500 mt-2">No events available</p>
                      )}
                    </div>

                    {/* Create Post Button */}
                    {selectedEventForPosts && (
                      <div className="mb-6">
                        <button
                          onClick={() => setShowCreatePostModal(true)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          Create New Post
                        </button>
                      </div>
                    )}

                    {/* Posts List */}
                    {selectedEventForPosts && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Posts</h3>
                        {postsLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                            <span className="ml-2 text-gray-600">Loading posts...</span>
                          </div>
                        ) : postsError ? (
                          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{postsError}</div>
                        ) : eventPosts.length > 0 ? (
                          <div className="space-y-4">
                            {eventPosts.map((post, index) => (
                              <div key={post._id || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <div className="flex items-start gap-4">
                                  <img 
                                    src={post.image} 
                                    alt="Post" 
                                    className="w-16 h-16 object-cover rounded-lg flex-shrink-0" 
                                  />
                                  <div className="flex-1">
                                    <p className="text-gray-800 mb-2">{post.description}</p>
                                    <div className="flex items-center justify-between text-sm text-gray-500">
                                      <span>Posted by {post.createdBy?.user_role || 'Organizer'}</span>
                                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-gray-500">
                            <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                            </svg>
                            <p>No posts available for this event yet.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((event: any) => {
                  const { date, time } = formatDate(event.date);
                  return (
                    <div
                      key={event._id || event.id}
                      className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-100 hover:shadow-md transition-shadow duration-200"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 mb-1">
                            {event.name}
                          </h3>
                          <p className="text-sm text-gray-600">
                            Event ID: {event._id ? event._id.slice(-8) : event.id ? event.id.slice(-8) : 'N/A'}
                          </p>
                        </div>
                        <div className={`text-xs font-medium px-2 py-1 rounded-full ${
                          event.isApproved 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {event.isApproved ? 'Approved' : 'Pending Approval'}
                        </div>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-sm text-gray-600">
                          <svg
                            className="w-4 h-4 mr-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 7V3a4 4 0 118 0v4m-4 9v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                            />
                          </svg>
                          {date}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <svg
                            className="w-4 h-4 mr-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {time}
                        </div>
                      </div>

                      <div className="flex space-x-2">
                        <a
                          href={`/organiser/make-booking?event=${event._id || event.id}`}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200 text-center"
                        >
                          Book Seats
                        </a>
                        <a
                          href={`/organiser/edit-event/${event._id || event.id}`}
                          className="bg-green-50 hover:bg-green-100 text-green-700 text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200 flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit
                        </a>
                        <button
                          onClick={() => handleDeleteClick(event)}
                          className="bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium py-2 px-3 rounded-lg transition-colors duration-200 flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 7h12M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2m-8 0l1 12a2 2 0 002 2h4a2 2 0 002-2l1-12" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 w-10 h-10 mx-auto bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Delete Event
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete "{eventToDelete?.name}"? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={handleDeleteCancel}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal */}
      {showCreatePostModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Post</h3>
            
            <form onSubmit={(e) => { e.preventDefault(); createPost(); }}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={postFormData.description}
                  onChange={(e) => setPostFormData({ ...postFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={4}
                  placeholder="Write your post description..."
                  required
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPostFormData({ ...postFormData, image: e.target.files?.[0] || null })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreatePostModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPostLoading}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {createPostLoading ? 'Creating...' : 'Create Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


