"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  const [showPosts, setShowPosts] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  
  // Interest state
  const [isInterested, setIsInterested] = useState(false);
  const [interestCount, setInterestCount] = useState(0);
  const [loadingInterest, setLoadingInterest] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const seatMapRef = useRef<HTMLDivElement | null>(null);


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
      setSelected([]);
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
        setSelected(data.data.selectedSeats);
        setRandomSeatsSelected(true);
        setRandomMode(false);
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
        // Load posts after subscribing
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
        setShowPosts(false);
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
      const response = await authenticatedFetch(`/api/events/${eventId}/interest`, {
        method: isInterested ? 'PUT' : 'POST'
      });
      
      if (response.ok) {
        setIsInterested(!isInterested);
        setInterestCount(prev => isInterested ? Math.max(0, prev - 1) : prev + 1);
      }
    } catch (error) {
      console.error('Error toggling interest:', error);
    } finally {
      setLoadingInterest(false);
    }
  };

  const loadInterestData = async () => {
    try {
      const response = await authenticatedFetch(`/api/events/${eventId}/interest`);
      if (response.ok) {
        const interestData = await response.json();
        setInterestCount(interestData.count || 0);
        setIsInterested(interestData.isInterested || false);
      }
    } catch (error) {
      console.error('Error loading interest data:', error);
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
        const orgToken = localStorage.getItem('orgToken');
        const userToken = localStorage.getItem('userToken');
        const ownerToken = localStorage.getItem('ownerToken');
        const gatekeeperToken = localStorage.getItem('gatekeeper_token');
        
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

        // Load groups
        const groupsResponse = await authenticatedFetch(`/api/events/${eventId}/groups`);
        
        if (groupsResponse.ok) {
          const groupsData = await groupsResponse.json();
          setGroups(groupsData);
        }

        // Load existing bookings
        const bookingsResponse = await authenticatedFetch(`/api/events/${eventId}/bookings`);
        
        if (bookingsResponse.ok) {
          const bookingsData = await bookingsResponse.json();
          const bookedSeats = bookingsData.flatMap((booking: any) => booking.seats || []);
          setBooked(bookedSeats);
        }

        // Load subscription count
        try {
          const subscriptionResponse = await authenticatedFetch(`/api/events/${eventId}/subscription`);
          if (subscriptionResponse.ok) {
            const subscriptionData = await subscriptionResponse.json();
            setSubscriptionCount(subscriptionData);
          }
        } catch (error) {
          console.error('Error loading subscription count:', error);
        }

        // Load interest data
        await loadInterestData();

      } catch (err: any) {
        setError(err.message || 'Failed to load event data');
      } finally {
        setLoading(false);
      }
    }

    loadEventData();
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
  function handleSeatToggle(seatId: string) {
    setSelected(prev => {
      if (prev.includes(seatId)) {
        return prev.filter(id => id !== seatId);
      } else {
        return [...prev, seatId];
      }
    });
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Event Info Banner - Enhanced with Subscribe Button */}
      <div className="bg-white/80 backdrop-blur-md shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Back Button */}
              <button 
                onClick={() => router.push('/home')}
                className="flex items-center justify-center w-10 h-10 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title="Back to Events"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              
              {/* Event Info */}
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
                      <span className="font-medium">{event.venue}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Subscribe Button and Posts Toggle */}
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm text-gray-600">{subscriptionCount} subscribers</div>
                <div className="text-xs text-gray-500">Get event updates</div>
              </div>
              
              {!isSubscribed ? (
                <button
                  onClick={handleSubscribe}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-12h-5l5-5 5 5h-5v12z" />
                  </svg>
                  Subscribe
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowPosts(!showPosts)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                    </svg>
                    {showPosts ? 'Hide Posts' : 'View Posts'}
                  </button>
                  <button
                    onClick={handleUnsubscribe}
                    className="px-3 py-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                    title="Unsubscribe"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Event Image and Description Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl ring-1 ring-slate-200/50 border border-slate-100">
          {/* Horizontal Image Display */}
          {event.horizontal_image && (
            <div className="mb-8">
              <div className="relative w-full aspect-[2/1] rounded-2xl overflow-hidden shadow-2xl group">
                <img
                  src={event.horizontal_image}
                  className="w-full h-full object-contain transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent"></div>
              </div>
            </div>
          )}
          
          {/* Event Description */}
          {event.description && (
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900">About This Event</h3>
              </div>
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-base">{event.description}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interest Card - Display before subscribers */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <InterestCard
          interestCount={interestCount}
          isInterested={isInterested}
          onInterestToggle={handleInterestToggle}
          loading={loadingInterest}
        />
      </div>

      {/* Posts Section - Show when subscribed and posts are toggled */}
      {isSubscribed && showPosts && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl ring-1 ring-slate-200/50 border border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
                Event Updates & Posts
              </h3>
              <button
                onClick={loadPosts}
                disabled={loadingPosts}
                className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-all duration-200 disabled:opacity-50"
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
              <div className="space-y-6">
                {posts.map((post, index) => (
                  <div key={post._id || index} className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                    <div className="flex items-start gap-4">
                      <img 
                        src={post.image} 
                        alt="Post" 
                        className="w-24 h-24 object-cover rounded-lg shadow-md flex-shrink-0" 
                      />
                      <div className="flex-1">
                        <p className="text-gray-800 leading-relaxed mb-3">{post.description}</p>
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
                <p>No posts available yet. Check back later for updates!</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Seat Map - Full Width */}
          <div>
            {/* Seat Map */}
            {event?.eventtype !== 'viewonly' && (
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl ring-1 ring-slate-200/50 border border-slate-100">
              {auditorium.length > 0 ? (
                <div>
                  {/* Enhanced Header */}
                  {/* Select Your Seats Section - Hide for view-only events */}
                  {event?.eventtype !== 'viewonly' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">
                          {randomMode ? 'Random Seat Selection' : randomSeatsSelected ? 'Seats Selected' : 'Select Your Seats'}
                        </h2>
                        <p className="text-sm text-gray-600">
                          {randomMode 
                            ? 'Choose a category and number of seats for automatic assignment' 
                            : randomSeatsSelected
                            ? 'Your seats have been automatically assigned'
                            : 'Click on available seats to select them or use random selection'
                          }
                        </p>
                      </div>
                    </div>

                    {/* Enhanced Zoom Controls - Hidden in random mode or after random seats selected */}
                    {!randomMode && !randomSeatsSelected && (
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">Zoom</span>
                          <div className="inline-flex items-stretch rounded-lg border border-gray-300 overflow-hidden shadow-sm">
                            <button
                              type="button"
                              aria-label="Zoom out"
                              onClick={() => setZoom(z => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
                              className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                              title="Zoom Out"
                            >
                              −
                            </button>
                            <span className="px-4 py-2 text-sm min-w-[4rem] text-center select-none bg-white font-medium border-x border-gray-300">
                              {Math.round(zoom * 100)}%
                            </span>
                            <button
                              type="button"
                              aria-label="Zoom in"
                              onClick={() => setZoom(z => Math.min(2, Math.round((z + 0.1) * 10) / 10))}
                              className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                              title="Zoom In"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setZoom(1)}
                            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium transition-colors"
                            title="Reset Zoom"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    )}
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
                              onClick={() => {
                                setRandomMode(false);
                                setRandomSeatsSelected(false);
                                setSelected([]);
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

                  {/* Seat Map Container - Show for manual booking type or when not in random mode, but not for view-only */}
                  {event?.eventtype !== 'viewonly' && ((event?.bookingtype === 'manual') || (!randomMode && !randomSeatsSelected)) && (
                    <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl p-6 border-2 border-gray-200 shadow-lg">
                      <div className="mb-4 text-center">
                      </div>
                      <div ref={seatMapRef} data-seatmap="true" className="bg-white rounded-xl p-4 shadow-inner">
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
                        />
                      </div>
                    </div>
                  )}

                  {/* Booking Summary Button */}
                  {selected.length > 0 && (
                    <div className="mt-8 flex justify-center">
                      <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-1 shadow-2xl">
                        <button
                          type="button"
                          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 font-bold text-lg flex items-center gap-6 min-w-[350px] justify-center"
                          onClick={() => {
                            // Navigate to food selection page
                            const params = new URLSearchParams({
                              event: eventId,
                              seats: selected.join(','),
                              total: total.toString()
                            });
                            router.push(`/booking/food?${params.toString()}`);
                          }}
                        >
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/20 rounded-xl">
                              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <div className="text-left">
                              <div className="text-sm opacity-90 font-medium">
                                {randomSeatsSelected ? 'Selected Seats' : 'Selected Seats'}: {selected.join(', ')}
                              </div>
                              <div className="text-2xl font-bold">Total: ₹{total}</div>
                            </div>
                            <div className="p-3 bg-white/20 rounded-xl">
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                              </svg>
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Legend - Hidden in random mode, after random seats selected, or for view-only events */}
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
            )}
          </div>
        </div>
      </div>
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
