"use client";

import { useEffect, useMemo, useState } from "react";
import EventCard, { type EventItem } from "../../components/EventCard";
import GoogleMapsComponent from "../../components/GoogleMapsComponent";
import LocationSelectorModal from "../../components/LocationSelectorModal";
import { CITY_COORDS } from "../../lib/dummy-events";
import { getUserCoordinates, haversineDistanceKm } from "../../lib/geo";
import { useRouter } from "next/navigation";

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
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [showMaps, setShowMaps] = useState(false);
  const [selectedMapLocation, setSelectedMapLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'true' | 'false'>('all');
  const [bookingTypeFilter, setBookingTypeFilter] = useState<string>('all');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all');
  const [eventCategoryFilter, setEventCategoryFilter] = useState<string>('all');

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
      const ownerToken = localStorage.getItem("ownerToken");
      const orgToken = localStorage.getItem("orgToken");
      const gatekeeperToken = localStorage.getItem("gatekeeper_token");
      const userToken = localStorage.getItem("userToken");
      
      const loggedIn = Boolean(ownerToken || orgToken || gatekeeperToken || userToken);
      setIsLoggedIn(loggedIn);

      if (loggedIn) {
        // Try to get user data from localStorage
        const ownerUser = localStorage.getItem("ownerUser");
        const orgUser = localStorage.getItem("orgUser");
        const gatekeeperData = localStorage.getItem("gatekeeper_data");
        const userData = localStorage.getItem("user");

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

  // Close dropdown when clicking outside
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

  // Fetch events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setEventsLoading(true);
        setEventsError(null);
        
        // Build query parameters
        const params = new URLSearchParams();
        if (query) params.append('search', query);
        if (priorityFilter !== 'all') params.append('priority', priorityFilter);
        
        const url = `/api/events${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Failed to fetch events');
        }
        
        const eventsData = await response.json();
        
        // Transform API data to match EventItem interface
        const transformedEvents: EventItem[] = eventsData.map((event: any) => ({
          id: event._id || event.id,
          name: event.name,
          dateISO: new Date(event.date).toISOString(),
          venue: event.auditoriumId || 'TBD', // We'll need to fetch auditorium details
          city: 'TBD', // We'll need to add city to events or fetch from auditorium
          bannerUrl: event.image || '/app-icon.png',
          verticalImage: event.vertical_image || null,
          priceFrom: 0, // We'll need to add pricing to events
          isPriority: event.isPriority || false,
          priorityId: event.priorityId || null,
          // Add metadata fields for filtering
          bookingtype: event.bookingtype || 'manual', // Default to manual if not set
          eventtype: event.eventtype || 'other',
          eventcategory: event.eventcategory || 'other',
        }));
        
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

    fetchEvents();
  }, [query, priorityFilter]);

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
      const matchesQuery = !q || e.name.toLowerCase().includes(q) || e.city.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q);
      const matchesCity = !city || e.city === city;
      const matchesBookingType = bookingTypeFilter === 'all' || e.bookingtype === bookingTypeFilter;
      const matchesEventType = eventTypeFilter === 'all' || e.eventtype === eventTypeFilter;
      const matchesEventCategory = eventCategoryFilter === 'all' || e.eventcategory === eventCategoryFilter;
      
      return matchesQuery && matchesCity && matchesBookingType && matchesEventType && matchesEventCategory;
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
  }, [events, query, city, userCoords, sortMode, priorityFilter, bookingTypeFilter, eventTypeFilter, eventCategoryFilter]);

  function handleSelect(eventId: string) {
    // Check if user is logged in
    if (typeof window !== "undefined") {
      const owner = localStorage.getItem("ownerToken");
      const org = localStorage.getItem("orgToken");
      const gate = localStorage.getItem("gatekeeper_token");
      const userToken = localStorage.getItem("userToken");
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
      localStorage.clear();
      setUser(null);
      setIsLoggedIn(false);
      router.push('/home');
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
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-white/20 h-20">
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
      </header>

      {/* Main content */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">

          {/* Search and filters */}
          <div className="mb-8">
            {/* Main Search Bar with Integrated Filters */}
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

                {/* Filter Dropdowns */}
                <div className="flex flex-wrap gap-2 items-center">
                  {/* Booking Type Filter */}
                  <select
                    value={bookingTypeFilter}
                    onChange={(e) => setBookingTypeFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#f09536] focus:border-transparent outline-none shadow-sm"
                  >
                    <option value="all">All Booking Types</option>
                    <option value="random">Random Seat Selection</option>
                    <option value="manual">Manual Seat Selection</option>
                  </select>

                  {/* Event Type Filter */}
                  <select
                    value={eventTypeFilter}
                    onChange={(e) => setEventTypeFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#f09536] focus:border-transparent outline-none shadow-sm"
                  >
                    <option value="all">All Event Types</option>
                    <option value="booking">Booking</option>
                    <option value="reserve">Reserve</option>
                    <option value="viewonly">View-only</option>
                    <option value="other">Other</option>
                  </select>

                  {/* Event Category Filter */}
                  <select
                    value={eventCategoryFilter}
                    onChange={(e) => setEventCategoryFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#f09536] focus:border-transparent outline-none shadow-sm"
                  >
                    <option value="all">All Categories</option>
                    <option value="business">Business</option>
                    <option value="education">Education</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="technology">Technology</option>
                    <option value="health">Health</option>
                    <option value="sports">Sports</option>
                    <option value="arts">Arts</option>
                    <option value="community">Community</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Active Filters & Actions */}
                <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
                  {city && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white border border-orange-300 rounded-lg text-sm shadow-sm">
                      <svg className="w-4 h-4 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="font-medium text-gray-900">{city}</span>
                      <button
                        onClick={() => setCity("")}
                        className="hover:bg-orange-100 rounded-full p-0.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {priorityFilter !== 'all' && (
                    <button
                      onClick={() => setPriorityFilter('all')}
                      className="px-3 py-2 text-sm bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1 shadow-sm whitespace-nowrap"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Clear Priority
                    </button>
                  )}

                  {bookingTypeFilter !== 'all' && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white border border-blue-300 rounded-lg text-sm shadow-sm">
                      <span className="font-medium text-gray-900">Booking: {bookingTypeFilter}</span>
                      <button
                        onClick={() => setBookingTypeFilter('all')}
                        className="hover:bg-blue-100 rounded-full p-0.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {eventTypeFilter !== 'all' && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white border border-green-300 rounded-lg text-sm shadow-sm">
                      <span className="font-medium text-gray-900">Type: {eventTypeFilter}</span>
                      <button
                        onClick={() => setEventTypeFilter('all')}
                        className="hover:bg-green-100 rounded-full p-0.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {eventCategoryFilter !== 'all' && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-white border border-purple-300 rounded-lg text-sm shadow-sm">
                      <span className="font-medium text-gray-900">Category: {eventCategoryFilter}</span>
                      <button
                        onClick={() => setEventCategoryFilter('all')}
                        className="hover:bg-purple-100 rounded-full p-0.5 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredAndSorted.map((e) => (
                  <EventCard key={e.id} event={e} onSelect={handleSelect} />
                ))}
              </div>

              {filteredAndSorted.length === 0 && (
                <div className="mt-12 text-center text-gray-600">
                  No events found. Try clearing filters or selecting another city.
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
