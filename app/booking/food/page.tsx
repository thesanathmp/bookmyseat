"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { authenticatedFetch } from '@/lib/api-utils';

function FoodSelectionContent() {
  const [event, setEvent] = useState<any>(null);
  const [eventId, setEventId] = useState('');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [seatTotal, setSeatTotal] = useState(0);
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [selectedFood, setSelectedFood] = useState<{[key: string]: number}>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const searchParams = useSearchParams();
  const router = useRouter();

  // Load event data and food items
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError('');

        // Get event ID and selected seats from URL params
        const eventParam = searchParams?.get('event') || '';
        const seatsParam = searchParams?.get('seats') || '';
        const totalParam = searchParams?.get('total') || '0';
        
        if (!eventParam) {
          setError('Event ID not provided');
          setLoading(false);
          return;
        }

        setEventId(eventParam);
        setSelectedSeats(seatsParam ? seatsParam.split(',') : []);
        setSeatTotal(parseFloat(totalParam));

        // Load event details
        const eventResponse = await authenticatedFetch(`/api/events/${eventParam}`);
        if (!eventResponse.ok) {
          throw new Error('Failed to load event details');
        }
        const eventData = await eventResponse.json();
        setEvent(eventData);

        // Get assigned food IDs from event (convert all to strings for comparison)
        const assignedFoodIds = (eventData?.assignedfoodId || []).map((id: any) => String(id));
        
        if (assignedFoodIds.length === 0) {
          // No food items assigned to this event
          setFoodItems([]);
        } else {
          // Load all food items and filter by assigned IDs
          const foodResponse = await authenticatedFetch('/api/food');
          if (foodResponse.ok) {
            const foodData = await foodResponse.json();
            // Filter to only show food items assigned to this event
            const assignedFoodItems = Array.isArray(foodData) 
              ? foodData.filter((food: any) => {
                  const foodId = String(food._id || food.id);
                  return assignedFoodIds.includes(foodId);
                })
              : [];
            setFoodItems(assignedFoodItems);
          }
        }

      } catch (err: any) {
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [searchParams]);

  // Filter food items based on search query
  const filteredFoodItems = foodItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate food total
  const foodTotal = Object.entries(selectedFood).reduce((sum, [foodId, quantity]) => {
    const food = foodItems.find(f => f._id === foodId);
    return sum + (food ? Number(food.price) * quantity : 0);
  }, 0);

  // Calculate grand total
  const total = seatTotal + foodTotal;

  // Handle food quantity change
  function handleFoodQuantityChange(foodId: string, quantity: number) {
    setSelectedFood(prev => {
      if (quantity <= 0) {
        const newFood = { ...prev };
        delete newFood[foodId];
        return newFood;
      }
      return { ...prev, [foodId]: quantity };
    });
  }

  // Handle proceed to booking details
  function handleProceed() {
    const params = new URLSearchParams({
      event: eventId,
      seats: selectedSeats.join(','),
      seatTotal: seatTotal.toString(),
      foodItems: JSON.stringify(selectedFood),
      foodTotal: foodTotal.toString(),
      total: total.toString()
    });
    router.push(`/booking/details?${params.toString()}`);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading food items...</p>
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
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
                <h1 className="text-xl font-bold text-gray-900">{event.name}</h1>
                <p className="text-sm text-gray-600">
                  {event.venue} | {new Date(event.date).toLocaleDateString('en-US', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })} | {new Date(event.date).toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </div>
            </div>
            
            {/* Skip Button */}
            <button 
              onClick={handleProceed}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              Skip
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content - Food Selection */}
          <div className="lg:col-span-2">
            {/* Grab a Bite Section */}
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Grab a Bite!</h2>
              
              {/* Search Bar */}
              <div className="relative mb-6">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search for F&B Items"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base"
                />
              </div>
            </div>

            {/* Food Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredFoodItems.map((item) => (
                <div key={item._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      {item.category === 'veg' || item.category === 'Veg' ? (
                        <>
                          <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
                          <span className="text-sm text-gray-500">Veg</span>
                        </>
                      ) : (
                        <>
                          <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
                          <span className="text-sm text-gray-500">Non-Veg</span>
                        </>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-gray-900">₹{item.price}</span>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <img 
                      src={item.image || '/placeholder-food.jpg'} 
                      alt={item.name}
                      className="w-full h-32 object-cover rounded-lg mb-3"
                    />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{item.name}</h3>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleFoodQuantityChange(item._id, (selectedFood[item._id] || 0) - 1)}
                        disabled={!selectedFood[item._id]}
                        className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                        </svg>
                      </button>
                      <span className="w-8 text-center font-medium">
                        {selectedFood[item._id] || 0}
                      </span>
                      <button
                        onClick={() => handleFoodQuantityChange(item._id, (selectedFood[item._id] || 0) + 1)}
                        className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                      </button>
                    </div>
                    
                    <button
                      onClick={() => handleFoodQuantityChange(item._id, (selectedFood[item._id] || 0) + 1)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredFoodItems.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No food items found</h3>
                <p className="text-gray-600">Try adjusting your search terms</p>
              </div>
            )}
          </div>

          {/* Right Sidebar - Cart */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-8">
              {/* Ticket Price */}
              <div className="mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Ticket(s) price</span>
                  <span className="text-lg font-bold text-gray-900">₹{seatTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Your Cart */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Cart</h3>
                
                {Object.keys(selectedFood).length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-24 h-24 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                      <svg className="w-12 h-12 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l-1 7a2 2 0 01-2 2H7a2 2 0 01-2-2L4 9z" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600">Fill this cart with your favorite food combos!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(selectedFood).map(([foodId, quantity]) => {
                      const food = foodItems.find(f => f._id === foodId);
                      if (!food) return null;
                      
                      return (
                        <div key={foodId} className="flex items-center justify-between py-2 border-b border-gray-100">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{food.name}</p>
                            <p className="text-xs text-gray-500">Qty: {quantity}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium text-gray-900">₹{(Number(food.price) * quantity).toFixed(2)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-semibold text-gray-900">Total</span>
                  <span className="text-2xl font-bold text-gray-900">₹{total.toFixed(2)}</span>
                </div>
                
                <button
                  onClick={handleProceed}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Proceed
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FoodSelectionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <FoodSelectionContent />
    </Suspense>
  );
}
