"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SeatMap from '@/components/SeatMap';
import InterestCard from '@/components/InterestCard';
import { authenticatedFetch } from '@/lib/api-utils';

function BookingContent() {
  const [event, setEvent] = useState<any>(null);
  const [eventId, setEventId] = useState('');
  const [auditorium, setAuditorium] = useState<any[]>([]);
  const [auditoriumMeta, setAuditoriumMeta] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [booked, setBooked] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const latestSelectionRef = useRef<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [headerAlignments, setHeaderAlignments] = useState<('left' | 'center' | 'right')[]>([]);
  const [columnOffsets, setColumnOffsets] = useState<number[]>([]);
  
  // Random seat selection state
  const [randomMode, setRandomMode] = useState(false);
  const [availableCategories, setAvailableCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [seatCount, setSeatCount] = useState(0);
  const [randomLoading, setRandomLoading] = useState(false);
  const [randomSeatsSelected, setRandomSeatsSelected] = useState(false);
  
  // Subscription and posts state
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionCount, setSubscriptionCount] = useState(0);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  
  // Interest state
  const [isInterested, setIsInterested] = useState(false);
  const [interestCount, setInterestCount] = useState(0);
  const [loadingInterest, setLoadingInterest] = useState(false);
  
  // Header state
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [seatHoldMessage, setSeatHoldMessage] = useState<string | null>(null);
  const [seatHoldLoading, setSeatHoldLoading] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const seatMapRef = useRef<HTMLDivElement | null>(null);
  const [isClient, setIsClient] = useState(false);

  const currentUserId = useMemo(() => {
    const directId =
      user?._id ||
      user?.id ||
      (user as any)?.user_id ||
      (user as any)?.userId ||
      (user as any)?.user?._id ||
      (user as any)?.user?.id;
    if (directId) return String(directId);

    if (typeof window !== 'undefined') {
      try {
        const storedUser =
          sessionStorage.getItem('user') ||
          sessionStorage.getItem('orgUser') ||
          sessionStorage.getItem('ownerUser') ||
          sessionStorage.getItem('gatekeeper_data');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          const fallbackId =
            parsed?._id ||
            parsed?.id ||
            parsed?.user?._id ||
            parsed?.user?.id ||
            parsed?.gateKeeper?._id ||
            parsed?.gateKeeper?.id;
          if (fallbackId) return String(fallbackId);
        }
      } catch (err) {
        console.error('Error parsing stored user', err);
      }
    }
    return null;
  }, [user]);

  const fetchBlockedSeats = useCallback(async () => {
    if (!eventId) {
      setBlocked([]);
      return;
    }
    try {
      const res = await fetch(`/api/tempseatblock?eventId=${eventId}`);
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data?.record)) {
        setBlocked([]);
        return;
      }
      const now = Date.now();
      const seats = data.record
        .filter((block: any) => {
          const expiresAt = block?.expiresAt ? new Date(block.expiresAt).getTime() : null;
          const stillValid = !expiresAt || expiresAt > now;
          return stillValid && block?.userId !== currentUserId;
        })
        .flatMap((block: any) => (Array.isArray(block?.seatIds) ? block.seatIds : []))
        .map((seat: any) => String(seat));
      setBlocked(Array.from(new Set(seats)));
    } catch (error) {
      console.error('Error fetching temporary seat blocks:', error);
    }
  }, [eventId, currentUserId]);

  useEffect(() => {
    latestSelectionRef.current = selected;
  }, [selected]);

  const releaseTempSeats = useCallback(
    async (options?: { keepAlive?: boolean }) => {
      if (!eventId || !currentUserId || latestSelectionRef.current.length === 0) return;
      try {
        await fetch('/api/tempseatblock', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId, userId: currentUserId }),
          keepalive: options?.keepAlive
        });
        await fetchBlockedSeats();
      } catch (error) {
        console.error('Error releasing temporary seats:', error);
      }
    },
    [eventId, currentUserId, fetchBlockedSeats]
  );

  const reserveSeats = useCallback(
    async (nextSelection: string[]) => {
      if (!eventId || !currentUserId) {
        setSelected(nextSelection);
        return true;
      }

      if (nextSelection.length === 0) {
        await releaseTempSeats();
        setSelected([]);
        setSeatHoldMessage(null);
        return true;
      }

      setSeatHoldLoading(true);
      setSeatHoldMessage(null);
      try {
        const res = await fetch('/api/tempseatblock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            seatIds: nextSelection,
            userId: currentUserId
          })
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.message || 'Unable to reserve seats. Please try different seats.');
        }

        setSelected(nextSelection);
        await fetchBlockedSeats();
        setSeatHoldMessage(null);
        return true;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to reserve seats. Please try different seats.';
        setSeatHoldMessage(message);
        await fetchBlockedSeats();
        return false;
      } finally {
        setSeatHoldLoading(false);
      }
    },
    [currentUserId, eventId, fetchBlockedSeats, releaseTempSeats]
  );

  const hasActiveHold = selected.length > 0;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!eventId || !currentUserId) return;
    if (!hasActiveHold) return;

    const handleRelease = () => {
      fetch('/api/tempseatblock', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, userId: currentUserId }),
        keepalive: true
      }).catch((error) => console.error('Error releasing seats on unload:', error));
    };

    window.addEventListener('pagehide', handleRelease);
    window.addEventListener('beforeunload', handleRelease);

    return () => {
      window.removeEventListener('pagehide', handleRelease);
      window.removeEventListener('beforeunload', handleRelease);
    };
  }, [eventId, currentUserId, hasActiveHold]);

  useEffect(() => {
    return () => {
      releaseTempSeats({ keepAlive: true });
    };
  }, [releaseTempSeats]);

  // Load available categories for random selection
  const loadAvailableCategories = async () => {
    try {
      const response = await authenticatedFetch(`/api/events/${eventId}/random`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: '', seatCount: 0 }) // This will return all categories
      });
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.data && data.data.availableSeats) {
          const categories = Object.entries(data.data.availableSeats).map(([name, info]: [string, any]) => ({
            name,
            price: info.price,
            availableCount: info.availableCount,
            totalSeats: info.totalSeats
          }));
          setAvailableCategories(categories);
        }
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  // Random seat selection function
  const handleRandomSeatSelection = async () => {
    if (!selectedCategory) return;
    
    // If 0 seats selected, clear current selection
    if (seatCount === 0) {
      await reserveSeats([]);
      setRandomSeatsSelected(false);
      return;
    }
    
    try {
      setRandomLoading(true);
      const response = await authenticatedFetch(`/api/events/${eventId}/random`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: selectedCategory, seatCount })
      });
      
      if (response.ok) {
        const data = await response.json();
        const nextSeats = data.data.selectedSeats;
        const success = await reserveSeats(nextSeats);
        if (success) {
          setRandomSeatsSelected(true);
          setRandomMode(false);
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to select random seats');
      }
    } catch (error) {
      console.error('Error selecting random seats:', error);
      setError('Failed to select random seats');
    } finally {
      setRandomLoading(false);
    }
  };

  // Subscription functions
  const handleSubscribe = async () => {
    try {
      const response = await authenticatedFetch(`/api/events/${eventId}/subscription`, {
        method: 'POST'
      });
      
      if (response.ok) {
        setIsSubscribed(true);
        setSubscriptionCount(prev => prev + 1);
        loadPosts();
      }
    } catch (error) {
      console.error('Error subscribing:', error);
    }
  };

  const handleUnsubscribe = async () => {
    try {
      const response = await authenticatedFetch(`/api/events/${eventId}/subscription`, {
        method: 'PUT'
      });
      
      if (response.ok) {
        setIsSubscribed(false);
        setSubscriptionCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
    }
  };

  const loadPosts = async () => {
    setLoadingPosts(true);
    try {
      const response = await authenticatedFetch(`/api/events/${eventId}/posts`);
      if (response.ok) {
        const postsData = await response.json();
        setPosts(postsData);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoadingPosts(false);
    }
  };

  // Interest functions
  const handleInterestToggle = async () => {
    try {
      setLoadingInterest(true);
      const token = sessionStorage.getItem('userToken');
      if (!token) {
        setLoadingInterest(false);
        return;
      }
      await fetch(`/api/events/${eventId}/interest`, {
        method: isInterested ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
  
      // Fetch updated user action state
      let userId = null;
      try {
        userId = JSON.parse(sessionStorage.getItem('user') || '{}')?.id;
      } catch (e) {}
      const userRes = await fetch(`/api/user/${userId}/action?eventId=${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await userRes.json();
      setIsInterested(!!data.intrest);
      setInterestCount(typeof data.total_intrest === 'number' ? data.total_intrest : 0);
    } catch (error) {
      console.error('Error toggling interest:', error);
    } finally {
      setLoadingInterest(false);
    }
  };


  // Check for user authentication
  useEffect(() => {
    if (typeof window !== "undefined") {
      const ownerToken = sessionStorage.getItem("ownerToken");
      const orgToken = sessionStorage.getItem("orgToken");
      const gatekeeperToken = sessionStorage.getItem("gatekeeper_token");
      const userToken = sessionStorage.getItem("userToken");
      
      const loggedIn = Boolean(ownerToken || orgToken || gatekeeperToken || userToken);
      setIsLoggedIn(loggedIn);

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

  // Sync interest/subscription state and counts on mount (after state declarations):
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!eventId) {
      setBlocked([]);
      return;
    }
    fetchBlockedSeats();
  }, [eventId, fetchBlockedSeats]);

  useEffect(() => {
    if (!isClient || !eventId) return;

    // Load public counts (available to everyone)
    const loadPublicCounts = async () => {
      try {
        // Fetch interest count
        const interestResponse = await authenticatedFetch(`/api/events/${eventId}/interest`);
        if (interestResponse.ok) {
          const interestCount = await interestResponse.json();
          setInterestCount(typeof interestCount === 'number' ? interestCount : 0);
        }

        // Fetch subscription count
        const subscriptionResponse = await authenticatedFetch(`/api/events/${eventId}/subscription`);
        if (subscriptionResponse.ok) {
          const subscriptionCount = await subscriptionResponse.json();
          setSubscriptionCount(typeof subscriptionCount === 'number' ? subscriptionCount : 0);
        }
      } catch (error) {
        console.error('Error loading public counts:', error);
      }
    };

    // Load user-specific status (only for logged-in users)
    const loadUserStatus = async () => {
    let userId = null;
    try {
      userId = JSON.parse(sessionStorage.getItem('user') || '{}')?.id;
    } catch (e) {}
    const token = sessionStorage.getItem('userToken');
      
    if (!userId || !token) return;

      try {
        const response = await fetch(`/api/user/${userId}/action?eventId=${eventId}`, {
      headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();
        console.log('USER ACTION RESPONSE:', data);
        
        if (!data || data.error) return;
        
        // Update user's personal subscription/interest status
        setIsSubscribed(!!data.subscription);
        setIsInterested(!!data.intrest);
        
        // Update counts from user action endpoint if available (more accurate)
        if (typeof data.total_intrest === 'number') {
          setInterestCount(data.total_intrest);
        }
        if (typeof data.total_subscription === 'number') {
          setSubscriptionCount(data.total_subscription);
        }
      } catch (error) {
        console.error('Error loading user action data:', error);
      }
    };

    // Load public counts first (for all users), then user-specific status
    loadPublicCounts();
    loadUserStatus();
  }, [isClient, eventId]);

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

  // Load event data
  useEffect(() => {
    async function loadEventData() {
      if (!eventId) return;
      
      try {
        setLoading(true);
        setError('');

        // Check for any valid authentication token
        const orgToken = sessionStorage.getItem('orgToken');
        const userToken = sessionStorage.getItem('userToken');
        const ownerToken = sessionStorage.getItem('ownerToken');
        const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
        
        const token = orgToken || userToken || ownerToken || gatekeeperToken;
        if (!token) {
          setError('Please log in to book seats.');
          setLoading(false);
          return;
        }

        // Load event details
        const eventResponse = await authenticatedFetch(`/api/events/${eventId}`);
        
        if (!eventResponse.ok) {
          throw new Error('Failed to load event details');
        }
        
        const eventData = await eventResponse.json();
        setEvent(eventData);

        // Set booking mode based on event's bookingtype (only for non-view-only events)
        if (eventData.eventtype !== 'viewonly') {
          if (eventData.bookingtype === 'random') {
            setRandomMode(true); // Force random mode for random booking type events
          } else if (eventData.bookingtype === 'manual') {
            setRandomMode(false); // Force manual mode for manual booking type events
          }
          // If no bookingtype is set or it's invalid, allow both modes (default behavior)
        }

        // Load auditorium data
        if (eventData.auditoriumId) {
          const auditoriumResponse = await authenticatedFetch(`/api/auditoriums/${eventData.auditoriumId}`);
          
          if (auditoriumResponse.ok) {
            const auditoriumData = await auditoriumResponse.json();
            setAuditorium(auditoriumData.rows || []);
            setAuditoriumMeta(auditoriumData);
            setHeaderAlignments(auditoriumData.headerAlignments || []);
            setColumnOffsets(auditoriumData.columnOffsets || [0, 0, 0]);
            
            // Load available categories for random selection after auditorium is loaded
            await loadAvailableCategories();
          }
        }

        // Load existing bookings
        const timestamp = Date.now();
        const bookingsResponse = await authenticatedFetch(`/api/events/${eventId}/bookings?t=${timestamp}`, {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        
        if (bookingsResponse.ok) {
          const bookingsData = await bookingsResponse.json();
          // Filter out deleted bookings and ensure we have valid seat arrays
          const validBookings = Array.isArray(bookingsData) 
            ? bookingsData.filter((booking: any) => !booking.isDeleted && booking.seats && Array.isArray(booking.seats))
            : [];
          const bookedSeats = validBookings.flatMap((booking: any) => booking.seats || []);
          // Remove duplicates and ensure all seats are strings
          const uniqueBookedSeats = Array.from(new Set(bookedSeats.map((seat: any) => String(seat))));
          console.log('Initial load - booked seats:', uniqueBookedSeats.length, 'seats');
          setBooked(uniqueBookedSeats);
        } else {
          console.error('Failed to fetch bookings on initial load:', bookingsResponse.status);
        }

        // Note: Interest and subscription counts are loaded via the useEffect with [isClient, eventId] dependencies
        // This ensures a single source of truth and prevents race conditions

      } catch (err: any) {
        setError(err.message || 'Failed to load event data');
      } finally {
        setLoading(false);
      }
    }

    loadEventData();
  }, [eventId]);

  // Refresh booked seats automatically when a booking is created
  useEffect(() => {
    if (!eventId) return;

    const refreshBookedSeats = async () => {
      try {
        // Add timestamp to prevent caching and ensure we get fresh data
        const timestamp = Date.now();
        const bookingsResponse = await authenticatedFetch(`/api/events/${eventId}/bookings?t=${timestamp}`, {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        
        if (bookingsResponse.ok) {
          const bookingsData = await bookingsResponse.json();
          // Filter out deleted bookings and ensure we have valid seat arrays
          const validBookings = Array.isArray(bookingsData) 
            ? bookingsData.filter((booking: any) => !booking.isDeleted && booking.seats && Array.isArray(booking.seats))
            : [];
          const bookedSeats = validBookings.flatMap((booking: any) => booking.seats || []);
          // Remove duplicates and ensure all seats are strings
          const uniqueBookedSeats = Array.from(new Set(bookedSeats.map((seat: any) => String(seat))));
          console.log('Refreshed booked seats:', uniqueBookedSeats.length, 'seats');
          setBooked(uniqueBookedSeats);
        } else {
          console.error('Failed to fetch bookings on refresh:', bookingsResponse.status);
        }
      } catch (error) {
        console.error('Error refreshing booked seats:', error);
      }
    };

    // Listen for booking creation events
    const handleBookingCreated = (event: CustomEvent) => {
      // Only refresh if the booking is for the current event
      if (event.detail && event.detail.eventId === eventId) {
        console.log('Booking created for this event, refreshing seats...');
        refreshBookedSeats();
      }
    };

    // Also refresh when window regains focus (user switches back to tab)
    const handleFocus = () => {
      refreshBookedSeats();
    };

    window.addEventListener('booking:created', handleBookingCreated as EventListener);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('booking:created', handleBookingCreated as EventListener);
      window.removeEventListener('focus', handleFocus);
    };
  }, [eventId]);

  // Auto-select event if provided via query param
  useEffect(() => {
    try {
      const preSelected = searchParams?.get('event') || '';
      if (preSelected && !eventId) {
        setEventId(preSelected);
      }
    } catch (error) {
      console.error('Error parsing search params:', error);
    }
  }, [searchParams, eventId]);

  // Calculate total price for selected seats
  // Calculate seat total
  const seatTotal = useMemo(() => {
    let sum = 0;
    
    selected.forEach(seat => {
      // First try to find in seat groups (new system)
      let group = groups.find((g: any) => g.seats?.includes(seat));
      let price = 0;
      
      if (group) {
        price = Number(group.price || 0);
      } else {
        // Fallback to auditorium price categories (visual editor system)
        const seatRow = seat.charAt(0); // Get row letter (A, B, C, etc.)
        const seatNumber = parseInt(seat.slice(1)); // Get seat number
        
        const rowData = auditorium.find((row: any) => row.label === seatRow);
        if (rowData && rowData.price) {
          price = Number(rowData.price);
        }
      }
      
      sum += price;
    });
    
    return sum;
  }, [selected, groups, auditorium]);

  // Calculate total (only seats for now)
  const total = useMemo(() => {
    return seatTotal;
  }, [seatTotal]);

  // Handle seat selection
  async function handleSeatToggle(seatId: string) {
    if (seatHoldLoading) return;
    const nextSelection = selected.includes(seatId)
      ? selected.filter(id => id !== seatId)
      : [...selected, seatId];
    await reserveSeats(nextSelection);
  }



  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <button 
            onClick={() => router.push('/home')} 
            className="text-blue-600 hover:underline"
          >
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 mb-4">Event not found</div>
          <button 
            onClick={() => router.push('/home')}
            className="text-blue-600 hover:underline"
          >
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  // Helper function to get directions URL
  const getDirectionsUrl = (): string | null => {
    // Priority 1: Use locationUrl if available
    if (event.locationUrl) {
      return event.locationUrl;
    }
    
    // Priority 2: Use locationData with coordinates for directions
    if (event.locationData?.lat && event.locationData?.lng) {
      const lat = event.locationData.lat;
      const lng = event.locationData.lng;
      return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    }
    
    // Priority 3: Use locationData formatted_address or address for search
    const address = event.locationData?.formatted_address || event.address || event.venue;
    if (address) {
      const encodedAddress = encodeURIComponent(address);
      return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    }
    
    return null;
  };

  const directionsUrl = getDirectionsUrl();
  const locationText = event.locationData?.formatted_address || event.address || event.venue || 'Location TBD';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-white/20 h-20">
        <div className="max-w-7xl mx-auto px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <img src="/logo.png" alt="BookMySeat" width={140} height={56} />
              <div className="hidden md:block h-6 w-px bg-gray-200" />
              
              {/* Home Button */}
              <button 
                onClick={() => router.push('/home')}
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
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
                <div className="text-left">
                  <div className="text-sm font-semibold text-gray-900">
                    Back to Home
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


      {/* Event Image and Details Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200">
          {event.horizontal_image ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Horizontal Image on Left */}
              <div className="relative w-full rounded-lg overflow-hidden">
                <img
                  src={event.horizontal_image}
                  alt={event.name}
                  className="w-full h-full object-contain object-left"
                />
              </div>
              
              {/* Event Details on Right */}
              <div className="flex flex-col justify-center space-y-4">
                <h1 className="text-3xl font-bold text-gray-900">{event.name}</h1>
                
                <div className="flex flex-col gap-3 text-gray-600">
                  {event?.eventtype !== 'viewonly' && (
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="font-medium">
                        {new Date(event.date).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {directionsUrl ? (
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-2 transition-colors"
                      >
                        <span>{locationText}</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                    ) : (
                      <span className="font-medium">{locationText}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-1">{event.name}</h1>
                  <div className="flex items-center gap-4 text-gray-600">
                    {event?.eventtype !== 'viewonly' && (
                      <div className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="font-medium">{new Date(event.date).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {directionsUrl ? (
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1.5 transition-colors"
                        >
                          <span>{locationText}</span>
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      ) : (
                        <span className="font-medium">{locationText}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
          )}
          
          {/* Event Description */}
          {event.description && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 mb-4">About This Event</h3>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{event.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Interest and Subscribe Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Interest Card */}
          <InterestCard
            interestCount={interestCount}
            isInterested={isInterested}
            onInterestToggle={handleInterestToggle}
            loading={loadingInterest}
          />

          {/* Subscribe Section */}
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-200">
            <div className="flex items-center justify-between h-full">
              <div>
                <div className="text-lg font-semibold text-gray-900">{subscriptionCount}</div>
                <div className="text-sm text-gray-600">subscribers</div>
              </div>
              
              {!isSubscribed ? (
                <button
                  onClick={handleSubscribe}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Subscribe
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleUnsubscribe}
                    className="px-3 py-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Unsubscribe"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Posts Section */}
      {isSubscribed && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Event Updates</h3>
              <button
                onClick={loadPosts}
                disabled={loadingPosts}
                className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
              >
                {loadingPosts ? 'Loading...' : 'Refresh'}
              </button>
            </div>

            {loadingPosts ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading posts...</p>
              </div>
            ) : posts.length > 0 ? (
              <div className="space-y-4">
                {posts.map((post, index) => (
                  <div key={post._id || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-start gap-4">
                      <img 
                        src={post.image} 
                        alt="Post" 
                        className="w-20 h-20 object-cover rounded-lg flex-shrink-0" 
                      />
                      <div className="flex-1">
                        <p className="text-gray-800 leading-relaxed mb-2">{post.description}</p>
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
                <p>No posts available yet. Check back later for updates!</p>
              </div>
            )}
          </div>
        </div>
      )}



  


      {/* Seat Map Section */}
      {event?.eventtype !== 'viewonly' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              {auditorium.length > 0 ? (
                <div>
                  {/* Header */}
                  {event?.eventtype !== 'viewonly' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">
                        {randomMode ? 'Random Seat Selection' : randomSeatsSelected ? 'Seats Selected' : 'Select Your Seats'}
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        {randomMode 
                          ? 'Choose a category and number of seats for automatic assignment' 
                          : randomSeatsSelected
                          ? 'Your seats have been automatically assigned'
                          : 'Click on available seats to select them'
                        }
                      </p>
                    </div>
                    </div>
                  )}


                  {/* Selection Mode Toggle - Only show if booking type allows both modes and not view-only */}
                  {event?.bookingtype !== 'random' && event?.bookingtype !== 'manual' && event?.eventtype !== 'viewonly' && (
                    <div className="mb-8">
                      <div className="flex justify-center">
                        <div className="bg-gray-100 p-1 rounded-2xl shadow-inner">
                          <div className="flex gap-1">
                            {/* Manual Selection Button */}
                            <button
                              type="button"
                              onClick={async () => {
                                setRandomMode(false);
                                setRandomSeatsSelected(false);
                                await reserveSeats([]);
                              }}
                              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 ${
                                !randomMode && !randomSeatsSelected
                                  ? 'bg-white text-gray-900 shadow-lg border border-gray-200' 
                                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                              }`}
                            >
                              <div className={`p-1.5 rounded-lg ${!randomMode && !randomSeatsSelected ? 'bg-blue-100' : 'bg-gray-200'}`}>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                </svg>
                              </div>
                              Manual Selection
                            </button>
                            
                            {/* Random Selection Button */}
                            <button
                              type="button"
                              onClick={() => setRandomMode(true)}
                              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 ${
                                randomMode
                                  ? 'bg-white text-gray-900 shadow-lg border border-gray-200' 
                                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                              }`}
                            >
                              <div className={`p-1.5 rounded-lg ${randomMode ? 'bg-purple-100' : 'bg-gray-200'}`}>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                                </svg>
                              </div>
                              Random Selection
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Random Seat Selection Panel - Only show if not view-only */}
                  {event?.eventtype !== 'viewonly' && randomMode && (
                    <div className="mb-8 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 rounded-2xl p-8 border border-purple-200 shadow-lg">
                      <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full mb-4 shadow-lg">
                          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                          </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-3">Random Seat Selection</h3>
                        <p className="text-gray-600 max-w-md mx-auto">Choose a category and number of seats, and we'll assign them automatically from available options</p>
                      </div>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Category Selection */}
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-gray-800 mb-3">Seat Category</label>
                          <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-white shadow-sm"
                          >
                            <option value="">Choose a category</option>
                            {availableCategories.map((category) => (
                              <option key={category.name} value={category.name}>
                                {category.name} - ₹{category.price} ({category.availableCount} available)
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Seat Count Selection */}
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-gray-800 mb-3">Number of Seats</label>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setSeatCount(Math.max(0, seatCount - 1))}
                              className="p-3 rounded-xl border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={seatCount <= 0}
                            >
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                              </svg>
                            </button>
                            <div className="flex-1">
                              <input
                                type="number"
                                min="0"
                                max={selectedCategory ? availableCategories.find(c => c.name === selectedCategory)?.availableCount || 1 : 1}
                                value={seatCount}
                                onChange={(e) => setSeatCount(Math.max(0, parseInt(e.target.value) || 0))}
                                className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl text-center text-lg font-semibold focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-white shadow-sm"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setSeatCount(Math.min(
                                selectedCategory ? availableCategories.find(c => c.name === selectedCategory)?.availableCount || 1 : 1,
                                seatCount + 1
                              ))}
                              className="p-3 rounded-xl border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={seatCount >= (selectedCategory ? (availableCategories.find(c => c.name === selectedCategory)?.availableCount || 1) : 1)}
                            >
                              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Price Display */}
                      {selectedCategory && (
                        <div className="mt-8 p-6 bg-gradient-to-r from-white to-purple-50 rounded-2xl border-2 border-purple-200 shadow-lg">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="text-sm font-medium text-gray-600">
                                {seatCount === 0 ? 'No Seats Selected' : 'Total Price'}
                              </span>
                              <div className="text-xs text-gray-500 mt-1">
                                {seatCount === 0 
                                  ? 'Click "Clear Selection" to remove any selected seats'
                                  : `${seatCount} seat${seatCount > 1 ? 's' : ''} × ₹${availableCategories.find(c => c.name === selectedCategory)?.price || 0}`
                                }
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-3xl font-bold text-purple-600">
                                {seatCount === 0 ? '₹0' : `₹${availableCategories.find(c => c.name === selectedCategory)?.price * seatCount || 0}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="mt-8 flex justify-center gap-4">
                        <button
                          type="button"
                          onClick={() => setRandomMode(false)}
                          className="px-8 py-3 text-gray-600 hover:text-gray-800 font-semibold transition-all duration-200 hover:bg-gray-100 rounded-xl"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleRandomSeatSelection}
                          disabled={!selectedCategory || randomLoading}
                          className="px-10 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl font-bold hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-3 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                        >
                          {randomLoading ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                              <span>Selecting Seats...</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                              </svg>
                              <span>{seatCount === 0 ? 'Clear Selection' : 'Select Random Seats'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Seat Map Container */}
                  {event?.eventtype !== 'viewonly' && ((event?.bookingtype === 'manual') || (!randomMode && !randomSeatsSelected)) && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div ref={seatMapRef} data-seatmap="true" className="bg-white rounded-lg p-4">
                        <SeatMap
                          rows={auditorium}
                          booked={booked}
                          blocked={blocked}
                          groups={groups}
                          selected={selected}
                          onToggle={handleSeatToggle}
                          curved={auditoriumMeta?.curved || false}
                          sectioned={auditoriumMeta?.layoutType === 'sectioned'}
                          zoom={zoom}
                          headerAlignments={headerAlignments}
                          columnOffsets={columnOffsets}
                          interactionMode="book"
                          alphabetPosition={auditoriumMeta?.alphabetPosition || 'center'}
                          stagePosition={auditoriumMeta?.stagePosition || { x: 0, y: 0 }}
                          seatLayoutPosition={auditoriumMeta?.seatLayoutPosition || { x: 0, y: 0 }}
                          alphabetOffset={auditoriumMeta?.alphabetOffset || { x: 0, y: 0 }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Legend - move up above the pay button */}
                  {!randomMode && !randomSeatsSelected && event?.eventtype !== 'viewonly' && (
                    <div className="mt-6 flex flex-wrap justify-center items-center gap-6 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-500 rounded border"></div>
                        <span className="text-gray-600">Available</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-500 rounded border"></div>
                        <span className="text-gray-600">Selected</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-500 rounded border"></div>
                        <span className="text-gray-600">Booked</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-gray-400 rounded border"></div>
                        <span className="text-gray-600">Blocked</span>
                      </div>
                    </div>
                  )}

                  {/* Booking Summary Button fixed at bottom */}
                  {selected.length > 0 && (
                    <>
                      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
                        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-center">
                          <button
                            type="button"
                            className="bg-[#f09536] hover:bg-[#f09536]/80 text-white px-8 py-4 rounded-lg shadow-md hover:shadow-lg transition-all font-semibold text-lg flex items-center gap-4"
                            onClick={() => {
                              const params = new URLSearchParams({
                                event: eventId,
                                seats: selected.join(','),
                                total: total.toString()
                              });
                              router.push(`/booking/food?${params.toString()}`);
                            }}
                          >
                            <div className="text-lg font-bold">Pay ₹{total}</div>
                          </button>
                        </div>
                      </div>
                      {/* Spacer so content isn't hidden behind fixed bar */}
                      <div className="h-20"></div>
                    </>
                  )}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="p-4 bg-gray-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Seating Layout Available</h3>
                  <p className="text-gray-600 mb-4">Please contact the event organizer for seating information</p>
                  <button 
                    onClick={() => router.push('/home')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Back to Events
                  </button>
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <BookingContent />
    </Suspense>
  );
}
