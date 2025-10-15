"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useEffect, useState } from 'react';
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
  
  const searchParams = useSearchParams();
  const router = useRouter();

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
      setSelectedFood(JSON.parse(foodItemsParam));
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
      // Validate phone number
      const phoneValidation = validatePhone(phone);
      if (!phoneValidation.isValid) {
        setPhoneError(phoneValidation.error);
        setLoading(false);
        return;
      }
      
      // Validate amount paid
      const paidValidation = validateAmountPaid(paid, total);
      if (!paidValidation.isValid) {
        setPaidError(paidValidation.error);
        setLoading(false);
        return;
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
      const orgToken = localStorage.getItem('orgToken');
      const userToken = localStorage.getItem('userToken');
      const ownerToken = localStorage.getItem('ownerToken');
      const gatekeeperToken = localStorage.getItem('gatekeeper_token');
      
      const token = orgToken || userToken || ownerToken || gatekeeperToken;
      if (!token) {
        alert('No authentication token found. Please log in to make a booking.');
        setLoading(false);
        return;
      }

      const response = await authenticatedFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ 
          eventId, 
          name, 
          phone: phoneValidation.cleanPhone, 
          seats: selectedSeats, 
          foodItems: selectedFood,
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
        const booking = await response.json();
        setLastBooking(booking);
        setShowSuccess(true);
        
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
      alert('Error creating booking. Please try again.');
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
                  {/* Input fields section */}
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

                    {/* Payment Information Section */}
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
                  </div>

                  {/* Submit Button */}
                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={loading || selectedSeats.length === 0}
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
                        Book Seats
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
                      <h3 className="font-medium text-green-800">Booking Successful!</h3>
                    </div>
                    <p className="text-sm text-green-700 mb-3">
                      Your booking has been confirmed. Booking ID: {lastBooking.bookingNumber || lastBooking._id}
                    </p>
                    <WhatsAppShareButton 
                      booking={{
                        bookingId: lastBooking.bookingNumber || lastBooking._id,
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
