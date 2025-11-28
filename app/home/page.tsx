"use client";

import { useEffect, useMemo, useState } from "react";
import EventCard, { type EventItem } from "../../components/EventCard";
import GoogleMapsComponent from "../../components/GoogleMapsComponent";
import LocationSelectorModal from "../../components/LocationSelectorModal";
import { CITY_COORDS } from "../../lib/dummy-events";
import { getUserCoordinates, haversineDistanceKm } from "../../lib/geo";
import { useRouter } from "next/navigation";
import { authenticatedFetch } from "@/lib/api-utils";

type SortMode = "distance" | "date";

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string>("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"pending" | "ok" | "unavailable">("pending");
  const [sortMode, setSortMode] = useState<SortMode>("distance");
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [districts, setDistricts] = useState<any[]>([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [cityToDistrictsMap, setCityToDistrictsMap] = useState<Record<string, string[]>>({});
  const [showMaps, setShowMaps] = useState(false);
  const [selectedMapLocation, setSelectedMapLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [isOrganiser, setIsOrganiser] = useState(false);
  const [isAlreadyOrganiser, setIsAlreadyOrganiser] = useState(false);
  const [isUserMode, setIsUserMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('organiserMode') === 'user';
    }
    return false;
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const coords = await getUserCoordinates({ enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 });
      if (cancelled) return;
      if (coords) {
        setUserCoords(coords);
        setGeoStatus("ok");
      } else {
        setGeoStatus("unavailable");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Check for user authentication
  useEffect(() => {
    if (typeof window !== "undefined") {
      const ownerToken = sessionStorage.getItem("ownerToken");
      const orgToken = sessionStorage.getItem("orgToken");
      const gatekeeperToken = sessionStorage.getItem("gatekeeper_token");
      const userToken = sessionStorage.getItem("userToken");
      
      const loggedIn = Boolean(ownerToken || orgToken || gatekeeperToken || userToken);
      setIsLoggedIn(loggedIn);

      // Check if user is an organizer
      setIsOrganiser(Boolean(orgToken));

      if (loggedIn) {
        // Try to get user data from sessionStorage
        const ownerUser = sessionStorage.getItem("ownerUser");
        const orgUser = sessionStorage.getItem("orgUser");
        const gatekeeperData = sessionStorage.getItem("gatekeeper_data");
        const userData = sessionStorage.getItem("user");

        if (ownerUser) {
          setUser(JSON.parse(ownerUser));
        } else if (orgUser) {
          setUser(JSON.parse(orgUser));
        } else if (gatekeeperData) {
          const data = JSON.parse(gatekeeperData);
          setUser(data.gateKeeper);
        } else if (userData) {
          setUser(JSON.parse(userData));
        }
      }
    }
  }, []);

  // Check if user is already registered as organiser when in user mode
  useEffect(() => {
    const checkOrganiserRegistration = async () => {
      // Only check if user is logged in, in user mode, and we have a userId
      if (!isLoggedIn || !isUserMode || !user) return;

      const userId = user._id || user.id;
      if (!userId) return;

      try {
        const checkResponse = await authenticatedFetch(`/api/isregistered/${userId}`);
        if (checkResponse.ok) {
          const checkData = await checkResponse.json();
          const registerdata = checkData.registerdata || checkData;
          setIsAlreadyOrganiser(registerdata.organiser_registration || false);
        }
      } catch (error) {
        console.error('Error checking organiser registration:', error);
        // On error, assume not registered
        setIsAlreadyOrganiser(false);
      }
    };

    checkOrganiserRegistration();
  }, [isLoggedIn, isUserMode, user]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-dropdown')) {
        setShowProfileDropdown(false);
      }
      if (!target.closest('.notification-dropdown')) {
        setShowNotificationDropdown(false);
      }
    };

    if (showProfileDropdown || showNotificationDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileDropdown, showNotificationDropdown]);

  // Fetch notifications from API
  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      const userToken = typeof window !== 'undefined' ? sessionStorage.getItem('userToken') : null;
      const gatekeeperToken = typeof window !== 'undefined' ? sessionStorage.getItem('gatekeeper_token') : null;
      
      // Check if user is logged in (any role)
      if (!ownerToken && !orgToken && !userToken && !gatekeeperToken) return;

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
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      const userToken = typeof window !== 'undefined' ? sessionStorage.getItem('userToken') : null;
      const gatekeeperToken = typeof window !== 'undefined' ? sessionStorage.getItem('gatekeeper_token') : null;
      
      if (!ownerToken && !orgToken && !userToken && !gatekeeperToken) return;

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
    if (isLoggedIn) {
      loadNotifications();
    }
  }, [isLoggedIn]);

  // Load notifications and mark as read when dropdown opens
  useEffect(() => {
    if (showNotificationDropdown && isLoggedIn) {
      const markAsRead = async () => {
        await loadNotifications();
        // Mark notifications as read after loading them
        await markNotificationsAsRead();
      };
      markAsRead();
    }
  }, [showNotificationDropdown, isLoggedIn]);

  // Fetch districts from API and create city mapping
  useEffect(() => {
    const fetchDistricts = async () => {
      try {
        setDistrictsLoading(true);
        const response = await fetch('/api/district');
        if (!response.ok) {
          throw new Error('Failed to fetch districts');
        }
        
        const districtsData = await response.json();
        setDistricts(Array.isArray(districtsData) ? districtsData : []);
        
        // Create mapping from city to districts
        // Districts should have a city/region field that maps to our popular cities
        const cityMap: Record<string, string[]> = {
          'Udupi': [],
          'Uttara Kannada': [],
          'Dakshina Kannada': [],
          'Bangalore': [],
          'Shimoga': [],
          'Others': []
        };
        
        // Map districts to cities based on district name
        districtsData.forEach((district: any) => {
          const districtName = (district.name || district.district || '').toString().toLowerCase().trim();
          const districtValue = district.name || district.district || district._id || '';
          
          if (districtName.includes('udupi')) {
            cityMap['Udupi'].push(districtValue);
          } else if (districtName.includes('uttara kannada') || districtName.includes('uttar kannada') || districtName.includes('karwar')) {
            cityMap['Uttara Kannada'].push(districtValue);
          } else if (districtName.includes('dakshina kannada') || districtName.includes('dakshin kannada') || districtName.includes('mangalore') || districtName.includes('mangaluru')) {
            cityMap['Dakshina Kannada'].push(districtValue);
          } else if (districtName.includes('bangalore') || districtName.includes('bengaluru') || districtName.includes('bangalore urban') || districtName.includes('bangalore rural')) {
            cityMap['Bangalore'].push(districtValue);
          } else if (districtName.includes('shimoga') || districtName.includes('shivamogga')) {
            cityMap['Shimoga'].push(districtValue);
          } else {
            cityMap['Others'].push(districtValue);
          }
        });
        
        setCityToDistrictsMap(cityMap);
      } catch (error) {
        console.error('Error fetching districts:', error);
      } finally {
        setDistrictsLoading(false);
      }
    };

    fetchDistricts();
  }, []);

  // Fetch events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setEventsLoading(true);
        setEventsError(null);
        
        // Build query parameters
        const params = new URLSearchParams();
        if (query) params.append('search', query);
        params.append('approved', 'true');
        if (city) {
          params.append('district', city);
        }
        
        const url = `/api/events${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Failed to fetch events');
        }
        
        const eventsData = await response.json();
        
        // Helper function to map district to city using districts data
        const mapDistrictToCity = (districtName: string | undefined | null): string => {
          if (!districtName) return 'Others';
          
          const districtStr = districtName.toString().trim();
          
          // Check which city this district belongs to using the cityToDistrictsMap
          if (Object.keys(cityToDistrictsMap).length > 0) {
            for (const [cityName, districtList] of Object.entries(cityToDistrictsMap)) {
              if (cityName === 'Others') continue; // Skip Others for now
              const matches = districtList.some((d: string) => {
                const dStr = d.toString().trim();
                return districtStr.toLowerCase() === dStr.toLowerCase() ||
                       districtStr.toLowerCase().includes(dStr.toLowerCase()) ||
                       dStr.toLowerCase().includes(districtStr.toLowerCase());
              });
              if (matches) return cityName;
            }
          }
          
          // Fallback: check district name directly (in case districts API hasn't loaded yet)
          const districtLower = districtStr.toLowerCase();
          if (districtLower.includes('udupi')) return 'Udupi';
          if (districtLower.includes('uttara kannada') || districtLower.includes('uttar kannada') || districtLower.includes('karwar')) return 'Uttara Kannada';
          if (districtLower.includes('dakshina kannada') || districtLower.includes('dakshin kannada') || districtLower.includes('mangalore') || districtLower.includes('mangaluru')) return 'Dakshina Kannada';
          if (districtLower.includes('bangalore') || districtLower.includes('bengaluru') || districtLower.includes('bangalore urban') || districtLower.includes('bangalore rural')) return 'Bangalore';
          if (districtLower.includes('shimoga') || districtLower.includes('shivamogga')) return 'Shimoga';
          
          return 'Others';
        };
        
        // Transform API data to match EventItem interface
        const transformedEvents: EventItem[] = eventsData.map((event: any) => {
          // Extract city from district field using district mapping
          const eventCity = mapDistrictToCity(event.district);
          
          return {
            id: event._id || event.id,
            name: event.name,
            dateISO: new Date(event.date).toISOString(),
            venue: event.auditorium?.name || event.auditoriumId || 'TBD',
            city: eventCity,
            district: event.district || '', // Store original district for reference
            bannerUrl: event.image || event.horizontal_image || '/app-icon.png',
            verticalImage: event.vertical_image || null,
            priceFrom: 0, // We'll need to add pricing to events
            isPriority: event.isPriority || false,
            priorityId: event.priorityId || null,
            // Add metadata fields for filtering
            bookingtype: event.bookingtype || 'manual',
            eventtype: event.eventtype || 'other',
            eventcategory: event.eventcategory || 'other',
          };
        });
        
        setEvents(transformedEvents);
      } catch (error) {
        console.error('Error fetching events:', error);
        setEventsError(error instanceof Error ? error.message : 'Failed to fetch events');
        // Fallback to empty array
        setEvents([]);
      } finally {
        setEventsLoading(false);
      }
    };

    // Fetch events - will refetch when districts are loaded to update city mapping
    fetchEvents();
  }, [query, city, cityToDistrictsMap]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const selectedCityCoords = city && CITY_COORDS[city as keyof typeof CITY_COORDS] ? CITY_COORDS[city as keyof typeof CITY_COORDS] : null;
    const refCoords = selectedCityCoords || userCoords;

    // For now, we'll skip distance calculation since we don't have coordinates for real events
    // TODO: Add coordinates to events or auditoriums
    const withDistance = events.map(e => ({
      ...e,
      distanceKm: undefined // Will be calculated when we have coordinates
    }));

    const filtered = withDistance.filter(e => {
      const matchesQuery = !q || e.name.toLowerCase().includes(q) || e.city.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q) || (e as any).district?.toLowerCase().includes(q);
      
      // Filter by selected city using district mapping
      let matchesCity = true;
      if (city) {
        if (city === 'Others') {
          // Show events that don't match any of the popular cities
          const popularCities = ['Udupi', 'Uttara Kannada', 'Dakshina Kannada', 'Bangalore', 'Shimoga'];
          matchesCity = !popularCities.includes(e.city);
        } else {
          // Get districts for the selected city
          const cityDistricts = cityToDistrictsMap[city] || [];
          const eventDistrict = ((e as any).district || '').toString().trim();
          
          // Primary filtering: Check if event's district matches any district in the selected city
          if (cityDistricts.length > 0 && eventDistrict) {
            // Check if event's district matches any district in the selected city (exact match or substring)
            matchesCity = cityDistricts.some((districtName: string) => {
              const districtStr = districtName.toString().trim();
              const eventDistrictLower = eventDistrict.toLowerCase();
              const districtStrLower = districtStr.toLowerCase();
              
              // Try exact match first, then substring matches
              return eventDistrictLower === districtStrLower ||
                     eventDistrictLower.includes(districtStrLower) ||
                     districtStrLower.includes(eventDistrictLower);
            });
          } else {
            // Fallback: if no districts mapped or event has no district, use city name matching
            // This handles cases where districts haven't loaded yet or event city was already mapped
            matchesCity = e.city === city;
          }
        }
      }
      
      return matchesQuery && matchesCity;
    });

    // Separate priority and non-priority events
    const priorityEvents = filtered.filter(e => e.isPriority);
    const nonPriorityEvents = filtered.filter(e => !e.isPriority);

    // Sort priority events by priorityId (1 = highest priority)
    const sortedPriority = [...priorityEvents].sort((a, b) => {
      const aPriority = a.priorityId || Number.MAX_SAFE_INTEGER;
      const bPriority = b.priorityId || Number.MAX_SAFE_INTEGER;
      return aPriority - bPriority;
    });

    // Sort non-priority events by date or distance
    const sortedNonPriority = [...nonPriorityEvents].sort((a, b) => {
      if (sortMode === "date") {
        return new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime();
      }
      // For distance sorting, events without coordinates will be sorted to the end
      const da = typeof a.distanceKm === "number" ? a.distanceKm : Number.POSITIVE_INFINITY;
      const db = typeof b.distanceKm === "number" ? b.distanceKm : Number.POSITIVE_INFINITY;
      return da - db;
    });

    // Priority events always come first!
    return [...sortedPriority, ...sortedNonPriority];
  }, [events, query, city, userCoords, sortMode, cityToDistrictsMap]);

  function handleSelect(eventId: string) {
    // Check if user is logged in
    if (typeof window !== "undefined") {
      const owner = sessionStorage.getItem("ownerToken");
      const org = sessionStorage.getItem("orgToken");
      const gate = sessionStorage.getItem("gatekeeper_token");
      const userToken = sessionStorage.getItem("userToken");
      const isLoggedIn = Boolean(owner || org || gate || userToken);

      if (isLoggedIn) {
        router.push(`/booking?event=${encodeURIComponent(eventId)}`);
      } else {
        router.push(`/login?redirect=${encodeURIComponent(`/booking?event=${eventId}`)}`);
      }
    }
  }

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      // Clear sessionStorage for auth tokens
      sessionStorage.removeItem('orgToken');
      sessionStorage.removeItem('orgUser');
      sessionStorage.removeItem('ownerToken');
      sessionStorage.removeItem('ownerUser');
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('gatekeeper_token');
      sessionStorage.removeItem('gatekeeper_data');
      setUser(null);
      setIsLoggedIn(false);
      router.push('/home');
    }
  };

  // Toggle between organizer and user mode
  const handleModeToggle = (mode: 'organiser' | 'user') => {
    if (mode === 'organiser') {
      setIsUserMode(false);
      localStorage.setItem('organiserMode', 'organiser');
      router.push('/organiser/dashboard');
    } else {
      setIsUserMode(true);
      localStorage.setItem('organiserMode', 'user');
      // Already on home page, just refresh to update UI
      window.location.reload();
    }
  };

  const handleAutoDetectLocation = (coords: { lat: number; lng: number }) => {
    // Store the detected coordinates for distance calculations
    setUserCoords(coords);
    setGeoStatus("ok");
    // Note: The city name is now set directly by the modal using Google Maps Geocoding
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Location Selector Modal */}
      <LocationSelectorModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        selectedCity={city}
        onCitySelect={setCity}
        onAutoDetect={handleAutoDetectLocation}
      />

      {/* Background decorations */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-white/20 h-20">
        <div className="max-w-7xl mx-auto px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <img src="/logo.png" alt="BookMySeat" width={140} height={56} />
              <div className="hidden md:block h-6 w-px bg-gray-200" />
              
              {/* Location Selector Button */}
              <button
                onClick={() => setShowLocationModal(true)}
                className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors group"
              >
                <svg
                  className="w-5 h-5 text-[#f09536]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <div className="text-left">
                  <div className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                    {city || "Select City"}
                    <svg
                      className="w-4 h-4 text-gray-400 group-hover:text-gray-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* List Your Show Button - Only visible to authenticated users/organisers who haven't registered yet */}
              {isLoggedIn && !(isUserMode && isAlreadyOrganiser) && (
                <button
                  onClick={() => router.push('/register-show')}
                  className="flex items-center gap-2 px-4 py-2 bg-[#f09536] hover:bg-[#f09536]/90 text-white font-semibold rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  List Your Show
                </button>
              )}
              
              {/* Notifications */}
              {isLoggedIn && (
                <div className="relative notification-dropdown">
                  <button
                    onClick={() => {
                      setShowNotificationDropdown((v) => !v);
                      setShowProfileDropdown(false);
                    }}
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
              )}

            {isLoggedIn ? (
              <div className="relative profile-dropdown">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-2 hover:bg-gray-100 rounded-lg p-2 transition-colors"
                >
                  <div className="w-8 h-8 bg-[#f09536] rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </span>
                  </div>
                  <div className="hidden md:block">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.name || 'User'}
                    </p>
                  </div>
                  <svg 
                    className={`w-4 h-4 text-gray-500 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`}
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                    {/* Profile Header */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#f09536] rounded-full flex items-center justify-center">
                          <span className="text-white font-semibold">
                            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {user?.name || 'User'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {user?.email || 'No email'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Mode Switcher - Only show if organizer is logged in */}
                    {isLoggedIn && isOrganiser && (
                      <div className="px-4 py-2 border-t border-gray-100">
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
                            onClick={() => {
                              handleModeToggle(isUserMode ? 'organiser' : 'user');
                              setShowProfileDropdown(false);
                            }}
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
                      </div>
                    )}

                    {/* Manage Profile Button */}
                    <div className="px-4 py-2">
                      <button
                        onClick={() => {
                          setShowProfileDropdown(false);
                          router.push('/profile');
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        Manage Profile
                      </button>
                    </div>

                    {/* Sign Out Button */}
                    <div className="px-4 py-2 border-t border-gray-100">
                      <button
                        onClick={handleLogout}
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
            ) : (
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="px-6 py-2 bg-[#f09536] hover:bg-[#f09536]/80 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Sign In
              </button>
            )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">

          {/* Search Bar */}
          <div className="mb-8">
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl shadow-md border border-purple-100 p-4">
              <div className="flex flex-col md:flex-row gap-3 items-center">
                {/* Search Input */}
                <div className="flex-1 relative w-full">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search for events, artists, venues..."
                    className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-transparent transition-all duration-300 outline-none placeholder-gray-400 text-gray-900 shadow-sm"
                  />
                </div>

                {/* Map Toggle Button */}
                  <button
                    onClick={() => setShowMaps(!showMaps)}
                    className="px-4 py-2 bg-[#f09536] hover:bg-[#f09536]/90 text-white font-medium rounded-lg transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2 whitespace-nowrap"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {showMaps ? 'Hide' : 'Map'}
                  </button>
              </div>
            </div>
          </div>

          {/* Google Maps Section */}
          {showMaps && (
            <div className="mb-8">
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Interactive Map</h2>
                  <p className="text-gray-600">Click on the map to select a location, get directions, and save your favorite places.</p>
                </div>
                <GoogleMapsComponent
                  onLocationSelect={setSelectedMapLocation}
                  initialLocation={userCoords ? { lat: userCoords.lat, lng: userCoords.lng } : undefined}
                  height="500px"
                  showDirections={true}
                  showLocationSaving={true}
                />
                {selectedMapLocation && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h3 className="font-semibold text-blue-900 mb-2">Selected Location Details</h3>
                    <p className="text-sm text-blue-700">
                      <strong>Address:</strong> {selectedMapLocation.address}
                    </p>
                    <p className="text-sm text-blue-700">
                      <strong>Coordinates:</strong> {selectedMapLocation.lat.toFixed(6)}, {selectedMapLocation.lng.toFixed(6)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

                     {/* Page title */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Events near you</h1>
            <p className="text-gray-600">Discover amazing events happening around you</p>
          </div>

          {/* Events grid */}
          {eventsLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 border-4 border-[#f09536]/20 border-t-[#f09536] rounded-full animate-spin"></div>
                </div>
                <p className="text-gray-600">Loading events...</p>
              </div>
            </div>
          ) : eventsError ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-red-100 rounded-full">
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-red-800">Error Loading Events</h3>
              </div>
              <p className="text-red-700 mb-4">{eventsError}</p>
              <button 
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-100 border border-red-200 rounded-lg hover:bg-red-200 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* City Filter Indicator */}
              {city && (
                <div className="mb-6 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm font-medium text-blue-900">
                      Showing events in <span className="font-semibold">{city}</span>
                    </span>
                  </div>
                  <button
                    onClick={() => setCity('')}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium underline"
                  >
                    Clear filter
                  </button>
                </div>
              )}

              {filteredAndSorted.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredAndSorted.map((e) => (
                  <EventCard key={e.id} event={e} onSelect={handleSelect} />
                ))}
              </div>
              ) : (
                <div className="mt-12 text-center py-12">
                  <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-lg font-medium text-gray-900 mb-2">No events found</p>
                  <p className="text-gray-600 mb-4">
                    {city ? `No events available in ${city}.` : 'Try clearing filters or selecting another city.'}
                  </p>
                  {city && (
                    <button
                      onClick={() => setCity('')}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#f09536] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Clear city filter
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
