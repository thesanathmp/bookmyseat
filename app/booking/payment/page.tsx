"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { authenticatedFetch } from '@/lib/api-utils';

function PaymentContent() {
  const [event, setEvent] = useState<any>(null);
  const [eventId, setEventId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [seatTotal, setSeatTotal] = useState(0);
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [selectedFood, setSelectedFood] = useState<{[key: string]: number}>({});
  const [foodTotal, setFoodTotal] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const searchParams = useSearchParams();
  const router = useRouter();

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

  // Handle payment completion
  async function handlePayment() {
    try {
      setLoading(true);
      
      // Here you would integrate with your payment gateway
      // For now, we'll just show a success message
      alert('Payment successful! Your booking has been confirmed.');
      
      // Redirect to home or booking confirmation page
      router.push('/home');
    } catch (err) {
      alert('Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment details...</p>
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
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
            <div>
              <h1 className="text-xl font-bold text-gray-900">Complete Payment</h1>
              <p className="text-sm text-gray-600">{event?.name || 'Event Booking'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Booking Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Booking Summary</h2>
            
            {/* Selected Seats */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Selected Seats</h3>
              <div className="flex flex-wrap gap-2">
                {selectedSeats.map((seat) => (
                  <span key={seat} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                    {seat}
                  </span>
                ))}
              </div>
            </div>

            {/* Food Items */}
            {Object.keys(selectedFood).length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Food Items</h3>
                <div className="space-y-2">
                  {Object.entries(selectedFood).map(([foodId, quantity]) => {
                    // Note: In a real app, you'd load food details here
                    return (
                      <div key={foodId} className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-600">Food Item {foodId}</span>
                        <span className="text-sm font-medium">Qty: {quantity}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Seat(s) price</span>
                <span className="font-medium">₹{seatTotal.toFixed(2)}</span>
              </div>
              {foodTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Food & Beverages</span>
                  <span className="font-medium">₹{foodTotal.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-gray-900">₹{total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Form */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Payment Details</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Card Number
                </label>
                <input
                  type="text"
                  placeholder="1234 5678 9012 3456"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    placeholder="MM/YY"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CVV
                  </label>
                  <input
                    type="text"
                    placeholder="123"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cardholder Name
                </label>
                <input
                  type="text"
                  placeholder="John Doe"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <button
                onClick={handlePayment}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg transition-colors"
              >
                {loading ? 'Processing...' : `Pay ₹${total.toFixed(2)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <PaymentContent />
    </Suspense>
  );
}
