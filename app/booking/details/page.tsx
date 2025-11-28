"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { authenticatedFetch } from '@/lib/api-utils';
import WhatsAppShareButton from '@/components/WhatsAppShareButton';

function BookingDetailsContent() {
  const [event, setEvent] = useState<any>(null);
  const [eventId, setEventId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [seatTotal, setSeatTotal] = useState(0);
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [selectedFood, setSelectedFood] = useState<{[key: string]: number}>({});
  const [foodTotal, setFoodTotal] = useState(0);
  const [total, setTotal] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [paid, setPaid] = useState('');
  const [paidError, setPaidError] = useState('');
  const [remaining, setRemaining] = useState('');
  const [remainingError, setRemainingError] = useState('');
  const [showUnPaidStatus, setShowUnPaidStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastBooking, setLastBooking] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('USER');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentUserId = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const storedUser =
        sessionStorage.getItem('user') ||
        sessionStorage.getItem('orgUser') ||
        sessionStorage.getItem('ownerUser') ||
        sessionStorage.getItem('gatekeeper_data');
      if (!storedUser) return null;
      const parsed = JSON.parse(storedUser);
      const id =
        parsed?._id ||
        parsed?.id ||
        parsed?.user?._id ||
        parsed?.user?.id ||
        parsed?.gateKeeper?._id ||
        parsed?.gateKeeper?.id;
      return id ? String(id) : null;
    } catch (error) {
      console.error('Error parsing stored user for seat release:', error);
      return null;
    }
  }, []);

  const releaseTempSeats = useCallback(async () => {
    if (!eventId || !currentUserId || selectedSeats.length === 0) return;
    try {
      await fetch('/api/tempseatblock', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, userId: currentUserId })
      });
    } catch (error) {
      console.error('Error releasing temporary seat block:', error);
    }
  }, [currentUserId, eventId, selectedSeats.length]);

  // Phone number validation
  function validatePhone(phone: string) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length < 10) {
      return { isValid: false, error: 'Phone number must be at least 10 digits', cleanPhone: cleaned };
    }
    if (cleaned.length > 15) {
      return { isValid: false, error: 'Phone number too long', cleanPhone: cleaned };
    }
    return { isValid: true, error: '', cleanPhone: cleaned };
  }

  // Amount validation
  function validateAmountPaid(amount: string, total: number) {
    const cleaned = amount.replace(/[^\d.]/g, '');
    const num = parseFloat(cleaned);
    if (isNaN(num) || num < 0) {
      return { isValid: false, error: 'Please enter a valid amount', cleanAmount: 0 };
    }
    if (num > total) {
      return { isValid: false, error: 'Amount cannot exceed total', cleanAmount: num };
    }
    return { isValid: true, error: '', cleanAmount: num };
  }

  // Detect user role and load user details
  useEffect(() => {
    try {
      // Check if organiser is in user mode (switched from organiser to user mode)
      const organiserMode = typeof window !== 'undefined' ? localStorage.getItem('organiserMode') : null;
      const isOrganiserInUserMode = organiserMode === 'user';
      
      const orgToken = sessionStorage.getItem('orgToken');
      const ownerToken = sessionStorage.getItem('ownerToken');
      const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
      const userToken = sessionStorage.getItem('userToken');
      
      // If organiser is in user mode, treat them as a regular USER
      if (isOrganiserInUserMode && (userToken || orgToken)) {
        setUserRole('USER');
        // Load user details - try 'user' first, then fallback to 'orgUser' if not available
        let userData = null;
        const user = sessionStorage.getItem('user');
        const orgUser = sessionStorage.getItem('orgUser');
        
        if (user) {
          try {
            userData = JSON.parse(user);
          } catch (e) {
            console.error('Error parsing user data:', e);
          }
        }
        
        // Fallback to organiser data if user data is not available
        if (!userData && orgUser) {
          try {
            userData = JSON.parse(orgUser);
          } catch (e) {
            console.error('Error parsing orgUser data:', e);
          }
        }
        
        if (userData) {
          setName(userData.name || '');
          setPhone(userData.mobile || '');
        }
      } else if (orgToken && !isOrganiserInUserMode) {
        setUserRole('ORGANISER');
        // Load organiser details
        const orgUser = sessionStorage.getItem('orgUser');
        if (orgUser) {
          const userData = JSON.parse(orgUser);
          setName(userData.name || '');
          setPhone(userData.mobile || '');
        }
      } else if (ownerToken) {
        setUserRole('OWNER');
        // Load owner details
        const ownerUser = sessionStorage.getItem('ownerUser');
        if (ownerUser) {
          const userData = JSON.parse(ownerUser);
          setName(userData.name || '');
          setPhone(userData.mobile || '');
        }
      } else if (gatekeeperToken) {
        setUserRole('GATEKEEPER');
        // Load gatekeeper details
        const gatekeeperData = sessionStorage.getItem('gatekeeper_data');
        if (gatekeeperData) {
          const data = JSON.parse(gatekeeperData);
          setName(data.gateKeeper?.username || '');
          setPhone(data.gateKeeper?.phone || '');
        }
      } else if (userToken) {
        setUserRole('USER');
        // Load user details
        const user = sessionStorage.getItem('user');
        if (user) {
          const userData = JSON.parse(user);
          setName(userData.name || '');
          setPhone(userData.mobile || '');
        }
      } else {
        setUserRole('USER'); // Default to USER for public access
      }
    } catch (err) {
      setUserRole('USER'); // Default to USER on error
    }
  }, []);

  useEffect(() => {
    return () => {
      releaseTempSeats();
    };
  }, [releaseTempSeats]);

  // Load data from URL params
  useEffect(() => {
    try {
      const eventParam = searchParams?.get('event') || '';
      const seatsParam = searchParams?.get('seats') || '';
      const seatTotalParam = searchParams?.get('seatTotal') || '0';
      const foodItemsParam = searchParams?.get('foodItems') || '{}';
      const foodTotalParam = searchParams?.get('foodTotal') || '0';
      const totalParam = searchParams?.get('total') || '0';
      
      setEventId(eventParam);
      setSelectedSeats(seatsParam ? seatsParam.split(',') : []);
      setSeatTotal(parseFloat(seatTotalParam));
      
      // Parse food items - ensure it's a valid object
      try {
        const parsedFood = JSON.parse(foodItemsParam);
        // Validate that it's an object with valid structure
        if (parsedFood && typeof parsedFood === 'object' && !Array.isArray(parsedFood)) {
          setSelectedFood(parsedFood);
        } else {
          setSelectedFood({});
        }
      } catch (parseError) {
        console.error('Error parsing food items:', parseError);
        setSelectedFood({});
      }
      
      setFoodTotal(parseFloat(foodTotalParam));
      setTotal(parseFloat(totalParam));
      
      setLoading(false);
    } catch (err) {
      setError('Invalid parameters');
      setLoading(false);
    }
  }, [searchParams]);

  // Load event details
  useEffect(() => {
    async function loadEvent() {
      if (!eventId) return;
      
      try {
        const eventResponse = await authenticatedFetch(`/api/events/${eventId}`);
        if (eventResponse.ok) {
          const eventData = await eventResponse.json();
          setEvent(eventData);
        }
      } catch (err) {
        console.error('Error loading event:', err);
      }
    }

    loadEvent();
  }, [eventId]);

  // Create booking
  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Prevent GATEKEEPER from creating bookings
      if (userRole === 'GATEKEEPER') {
        alert('Gatekeepers are not authorized to create bookings.');
        setLoading(false);
        return;
      }

      // Validate phone number for all users if phone is not filled
      let phoneValidation = { isValid: true, error: '', cleanPhone: phone };
      if (!phone || userRole === 'ORGANISER' || userRole === 'OWNER') {
        phoneValidation = validatePhone(phone);
        if (!phoneValidation.isValid) {
          setPhoneError(phoneValidation.error);
          setLoading(false);
          alert('Please enter a valid phone number');
          return;
        }
      }
      
      // Validate amount paid (only for staff/organisers)
      let paidValidation = { isValid: true, error: '', cleanAmount: 0 };
      if (userRole === 'ORGANISER' || userRole === 'OWNER') {
        paidValidation = validateAmountPaid(paid, total);
        if (!paidValidation.isValid) {
          setPaidError(paidValidation.error);
          setLoading(false);
          return;
        }
      } else {
        // For regular users, set paid amount to 0 (creates RESERVED status)
        paidValidation.cleanAmount = 0;
      }
      
      // Validate that seats are selected and total is greater than 0
      if (selectedSeats.length === 0) {
        alert('Please select at least one seat');
        setLoading(false);
        return;
      }
      
      if (total === 0) {
        alert('No price found for selected seats. Please check if seat groups are properly configured.');
        setLoading(false);
        return;
      }
      
      // Check for any valid authentication token
      const orgToken = sessionStorage.getItem('orgToken');
      const userToken = sessionStorage.getItem('userToken');
      const ownerToken = sessionStorage.getItem('ownerToken');
      const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
      
      const token = orgToken || userToken || ownerToken || gatekeeperToken;
      if (!token) {
        alert('No authentication token found. Please log in to make a booking.');
        setLoading(false);
        return;
      }

      // Prepare food items - convert to array format
      // selectedFood is an object like {foodId: quantity}
      // API expects 'food' field (not 'foodItems')
      let foodData = null;
      if (selectedFood && Object.keys(selectedFood).length > 0) {
        // Convert selectedFood object {foodId: quantity} to array format
        foodData = Object.entries(selectedFood)
          .filter(([foodId, quantity]) => quantity > 0) // Only include items with quantity > 0
          .map(([foodId, quantity]) => ({
            foodId: String(foodId),
            quantity: Number(quantity)
          }));
      }

      // Debug log to verify food data
      console.log('Selected food:', selectedFood);
      console.log('Food data being sent:', foodData);

      const response = await authenticatedFetch(`/api/events/${eventId}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          eventId, 
          name, 
          phone: phoneValidation.cleanPhone, 
          seats: selectedSeats, 
          food: foodData, // API expects 'food' field (not 'foodItems')
          seatTotal,
          foodTotal,
          total, 
          paid: paidValidation.cleanAmount, 
          remaining: remaining ? parseFloat(remaining) : undefined,
          showAmount: true,
          showUnPaidStatus 
        })
      });

      if (response.ok) {
        const responseData = await response.json();
        const booking = responseData.message || responseData;
        
        // Convert MongoDB _id to string for URL usage
        if (booking._id && typeof booking._id === 'object') {
          booking.id = String(booking._id);
          booking.bookingId = String(booking._id);
        } else if (booking._id) {
          booking.id = booking._id;
          booking.bookingId = booking._id;
        }
        
        setLastBooking(booking);
        setShowSuccess(true);
        await releaseTempSeats();
        
        // Dispatch event to notify booking page to refresh seats
        if (typeof window !== 'undefined' && eventId) {
          window.dispatchEvent(new CustomEvent('booking:created', {
            detail: {
              eventId: eventId,
              bookedSeats: Array.isArray(booking.seats) ? booking.seats : []
            }
          }));
        }
        
        // Show modal for users, inline message for organisers/owners
        if (userRole === 'USER') {
          setShowSuccessModal(true);
        }
        
        // Clear form
        setName('');
        setPhone('');
        setPaid('');
        setRemaining('');
        setShowUnPaidStatus(false);
      } else {
        const errorData = await response.json();
        alert('Failed to create booking: ' + (errorData.error || 'Unknown error'));
      }
    } catch (error) {
      alert('Error creating booking. Please try again: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  }

  // Re-validate amount paid when total changes
  useEffect(() => {
    if (paid.trim() !== '' && total > 0) {
      const validation = validateAmountPaid(paid, total);
      setPaidError(validation.isValid ? '' : validation.error);
    } else {
      setPaidError('');
    }
  }, [paid, total]);

  // Calculate remaining amount
  useEffect(() => {
    if (paid.trim() !== '' && total > 0) {
      const paidAmount = parseFloat(paid.replace(/[^\d.]/g, '')) || 0;
      const remainingAmount = total - paidAmount;
      setRemaining(remainingAmount > 0 ? remainingAmount.toString() : '0');
    } else {
      setRemaining('');
    }
  }, [paid, total]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading booking details...</p>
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
      {/* Event Info Banner */}
      <div className="bg-white/80 backdrop-blur-md shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            {/* Back Button */}
            <button 
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
              title="Go Back"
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
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Booking Summary */}
        <div className="mb-8">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl ring-1 ring-slate-200/50 border border-slate-100">
            {/* Selected Seats Summary */}
            <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Selected Seats ({selectedSeats.length})</h3>
              </div>
              <div className="text-sm text-gray-700 mb-4 font-medium bg-white/60 p-3 rounded-lg">
                {selectedSeats.join(', ')}
              </div>
              
              {/* Food Items Summary */}
              {Object.keys(selectedFood).length > 0 && (
                <div className="mb-4">
                  <h4 className="text-md font-semibold text-gray-900 mb-2">Food Items</h4>
                  <div className="space-y-1">
                    {Object.entries(selectedFood).map(([foodId, quantity]) => {
                      // Note: In a real app, you'd load food details here
                      return (
                        <div key={foodId} className="flex justify-between text-sm text-gray-700">
                          <span>Food Item {foodId}</span>
                          <span>Qty: {quantity}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-between p-4 bg-white/80 rounded-xl">
                <span className="text-lg font-medium text-gray-700">Total Amount:</span>
                <span className="text-3xl font-bold text-blue-600">₹{total}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Form - Full Width */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl ring-1 ring-slate-200/50 border border-slate-100">
                {/* Header with icon */}
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Booking Details</h2>
                    <p className="text-sm text-gray-600 mt-1">Complete your seat reservation</p>
                  </div>
                </div>
                
                {/* Booking Form */}
                <form onSubmit={createBooking} className="space-y-8">
                  {/* Input fields section - Only visible to ORGANISER and OWNER */}
                  {(userRole === 'ORGANISER' || userRole === 'OWNER') && (
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        Personal Information
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Full Name *
                          </label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50/50 hover:bg-white text-base"
                            placeholder="Enter your full name"
                            required
                          />
                        </div>

                        <div className="space-y-3">
                          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className={`w-full px-4 py-4 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50/50 hover:bg-white text-base ${
                              phoneError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                            }`}
                            placeholder="Enter your phone number"
                            required
                          />
                          {phoneError && (
                            <p className="text-red-600 text-sm flex items-center gap-1 mt-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {phoneError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                    {/* Payment Information Section - Only visible to ORGANISER and OWNER */}
                    {(userRole === 'ORGANISER' || userRole === 'OWNER') && (
                      <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                          </svg>
                          Payment Information
                        </h3>
                        
                        <div className="space-y-3">
                          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                            </svg>
                            Amount Paid *
                          </label>
                          <input
                            type="text"
                            value={paid}
                            onChange={(e) => setPaid(e.target.value)}
                            className={`w-full px-4 py-4 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50/50 hover:bg-white text-base ${
                              paidError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                            }`}
                            placeholder="Enter amount paid"
                            required
                          />
                          {paidError && (
                            <p className="text-red-600 text-sm flex items-center gap-1 mt-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {paidError}
                            </p>
                          )}
                        </div>

                        {/* Remaining amount field */}
                        {remaining && parseFloat(remaining) > 0 && (
                          <div className="space-y-3">
                            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                              Remaining Amount
                            </label>
                            <input
                              type="text"
                              value={remaining}
                              readOnly
                              className="w-full px-4 py-4 border border-gray-300 rounded-xl bg-gray-100 text-gray-600 text-base"
                            />
                          </div>
                        )}
                      </div>
                    )}

                  {/* User Information Display for regular users and gatekeepers */}
                  {(userRole === 'USER' || userRole === 'GATEKEEPER') && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-green-900 mb-2">Your Information</h4>
                          <div className="space-y-1 text-sm text-green-800">
                            {name ? (
                              <p><span className="font-medium">Name:</span> {name}</p>
                            ) : (
                              <p className="text-amber-700"><span className="font-medium">Name:</span> Not available - Please log in to see your details</p>
                            )}
                            {phone ? (
                              <p><span className="font-medium">Phone:</span> {phone}</p>
                            ) : (
                              <p className="text-amber-700"><span className="font-medium">Phone:</span> Not available - Please log in to see your details</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Information for regular users */}
                  {userRole === 'USER' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-blue-900 mb-1">Reservation Process</h4>
                          <p className="text-sm text-blue-800">
                            By clicking "Reserve Seats", you will create a reservation that holds your selected seats. 
                            You'll receive a reservation ticket with payment details. Contact the event organiser to complete payment and confirm your booking.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Information for gatekeepers */}
                  {userRole === 'GATEKEEPER' && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-amber-100 rounded-lg">
                          <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-semibold text-amber-900 mb-1">Booking Restricted</h4>
                          <p className="text-sm text-amber-800">
                            Gatekeepers are not authorized to create bookings. Only Organisers and Owners can create bookings on behalf of customers. 
                            Your role is limited to scanning tickets and managing entry.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={loading || selectedSeats.length === 0 || userRole === 'GATEKEEPER'}
                      className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-5 px-6 rounded-2xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 flex items-center justify-center gap-3 transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                    {loading ? (
                      <>
                        <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating Booking...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {userRole === 'GATEKEEPER' ? 'Booking Not Authorized' : userRole === 'USER' ? 'Reserve Seats' : 'Book Seats'}
                      </>
                    )}
                    </button>
                  </div>
                </form>

                {/* Success Message */}
                {showSuccess && lastBooking && (
                  <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center mb-2">
                      <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <h3 className="font-medium text-green-800">
                        {(userRole === 'USER' || userRole === 'GATEKEEPER') ? 'Reservation Successful!' : 'Booking Successful!'}
                      </h3>
                    </div>
                    <p className="text-sm text-green-700 mb-3">
                      {(userRole === 'USER' || userRole === 'GATEKEEPER')
                        ? `Your seats have been reserved. Reservation ID: ${lastBooking.bookingNumber || lastBooking.id || String(lastBooking._id)}. Please contact the organiser to complete payment.`
                        : `Your booking has been confirmed. Booking ID: ${lastBooking.bookingNumber || lastBooking.id || String(lastBooking._id)}`
                      }
                    </p>
                    <WhatsAppShareButton 
                      booking={{
                        bookingId: lastBooking.bookingNumber || lastBooking.id || String(lastBooking._id),
                        name: lastBooking.name,
                        phone: lastBooking.phone,
                        seats: lastBooking.seats,
                        total: lastBooking.total,
                        paid: lastBooking.paid,
                        remaining: lastBooking.remaining,
                        status: lastBooking.status,
                        eventName: event.name,
                        eventId: event._id || event.id
                      }}
                    />
                  </div>
                )}
        </div>
      </div>

      {/* Success Modal for Users */}
      {showSuccessModal && lastBooking && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full mx-4 transform transition-all">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-t-3xl p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-white/20 rounded-full">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">Reservation Successful!</h3>
                    <p className="text-green-100 text-sm mt-1">Your seats have been reserved</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Booking ID */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                <p className="text-sm text-gray-600 mb-1">Reservation ID</p>
                <p className="text-2xl font-bold text-gray-900">{lastBooking.bookingNumber || lastBooking.id || String(lastBooking._id)}</p>
              </div>

              {/* Booking Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-gray-600">Name:</span>
                  <span className="font-semibold text-gray-900">{lastBooking.name}</span>
                </div>
                
                <div className="flex items-center gap-3 text-sm">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="text-gray-600">Seats:</span>
                  <span className="font-semibold text-gray-900">{lastBooking.seats?.join(', ')}</span>
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-semibold text-gray-900">₹{lastBooking.total}</span>
                </div>
              </div>

              {/* Info Message */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-amber-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-amber-800">
                    Please contact the event organizer to complete your payment and confirm your booking.
                  </p>
                </div>
              </div>

              {/* WhatsApp Share */}
              <div className="pt-2">
                <WhatsAppShareButton 
                  booking={{
                    bookingId: lastBooking.bookingNumber || lastBooking.id || String(lastBooking._id),
                    name: lastBooking.name,
                    phone: lastBooking.phone,
                    seats: lastBooking.seats,
                    total: lastBooking.total,
                    paid: lastBooking.paid,
                    remaining: lastBooking.remaining,
                    status: lastBooking.status,
                    eventName: event.name,
                    eventId: event._id || event.id
                  }}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowSuccessModal(false);
                    const ticketId = lastBooking.bookingId || lastBooking.id || String(lastBooking._id);
                    window.open(`/ticket/${ticketId}`, '_blank');
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-6 rounded-xl hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  View Ticket
                </button>
                <button
                  onClick={() => setShowSuccessModal(false)}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition-all duration-300"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingDetailsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <BookingDetailsContent />
    </Suspense>
  );
}
