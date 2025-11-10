"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authenticatedFetch } from "@/lib/api-utils";

export default function OrganiserFoodManagement() {
  const router = useRouter();
  const [organiserId, setOrganiserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Events state
  const [events, setEvents] = useState<any[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState("");
  
  // Food items state
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [foodItemsLoading, setFoodItemsLoading] = useState(false);
  const [foodItemsError, setFoodItemsError] = useState("");
  
  // Assignment state
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [selectedFoodItems, setSelectedFoodItems] = useState<string[]>([]);
  const [eventAssignedFood, setEventAssignedFood] = useState<string[]>([]);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");

  useEffect(() => {
    // Check authentication
    const orgToken = sessionStorage.getItem("orgToken");
    if (!orgToken) {
      router.push("/login");
      return;
    }

    // Load food items immediately
    loadFoodItems();
    
    // Get organiser ID first, then load events
    const orgUser = sessionStorage.getItem("orgUser");
    if (orgUser) {
      try {
        const userData = JSON.parse(orgUser);
        const id = userData._id || userData.id;
        setOrganiserId(id);
        loadEvents(id);
      } catch (error) {
        console.error("Error parsing orgUser:", error);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [router]);

  const loadEvents = async (organiserIdToUse?: string | null) => {
    const idToUse = organiserIdToUse || organiserId;
    
    if (!idToUse) {
      setLoading(false);
      return;
    }
    
    try {
      setEventsLoading(true);
      setEventsError("");
      
      const response = await authenticatedFetch("/api/events");
      if (!response.ok) {
        throw new Error("Failed to load events");
      }
      
      const data = await response.json();
      const allEvents = Array.isArray(data) ? data : [];
      
      // Filter events to only show those created by or assigned to this organizer
      const filteredEvents = allEvents.filter((event: any) => {
        // Check if organizer created this event
        const isCreatedByOrganizer = event.createdBy?.user_id === idToUse;
        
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
          isAssignedToOrganizer = organisers.includes(idToUse) || 
                                 organisers.some((org: any) => org === idToUse || org._id === idToUse || org.id === idToUse);
        }
        
        return (isCreatedByOrganizer || isAssignedToOrganizer) && event.isApproved;
      });
      
      setEvents(filteredEvents);
      setLoading(false);
    } catch (err: any) {
      setEventsError(err.message || "Failed to load events");
      setLoading(false);
    } finally {
      setEventsLoading(false);
    }
  };

  const loadFoodItems = async () => {
    try {
      setFoodItemsLoading(true);
      setFoodItemsError("");
      
      const response = await authenticatedFetch("/api/food");
      if (!response.ok) {
        throw new Error("Failed to load food items");
      }
      
      const data = await response.json();
      setFoodItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setFoodItemsError(err.message || "Failed to load food items");
    } finally {
      setFoodItemsLoading(false);
    }
  };



  // Load assigned food when event is selected
  const loadEventAssignedFood = async (eventId: string) => {
    try {
      const event = events.find(e => String(e._id || e.id) === eventId);
      if (event && event.assignedfoodId) {
        setEventAssignedFood(Array.isArray(event.assignedfoodId) ? event.assignedfoodId : []);
      } else {
        setEventAssignedFood([]);
      }
    } catch (error) {
      console.error("Error loading assigned food:", error);
      setEventAssignedFood([]);
    }
  };

  // Update assigned food when event selection changes
  useEffect(() => {
    if (selectedEventId && events.length > 0) {
      loadEventAssignedFood(selectedEventId);
      setSelectedFoodItems([]); // Clear selection when event changes
    } else {
      setEventAssignedFood([]);
      setSelectedFoodItems([]);
    }
  }, [selectedEventId, events]);

  const handleFoodItemToggle = (foodItemId: string) => {
    setSelectedFoodItems(prev => 
      prev.includes(foodItemId) 
        ? prev.filter(id => id !== foodItemId)
        : [...prev, foodItemId]
    );
  };

  const assignFoodToEvent = async () => {
    if (!selectedEventId || selectedFoodItems.length === 0) {
      setAssignmentError("Please select an event and at least one food item");
      return;
    }

    try {
      setAssignmentLoading(true);
      setAssignmentError("");
      
      const response = await authenticatedFetch("/api/food/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId: selectedEventId,
          foodItemIds: selectedFoodItems,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to assign food items");
      }

      // Reset selections and refresh events
      setSelectedFoodItems([]);
      await loadEvents();
      
      // Reload assigned food for selected event
      if (selectedEventId) {
        await loadEventAssignedFood(selectedEventId);
      }
    } catch (err: any) {
      setAssignmentError(err.message || "Failed to assign food items");
    } finally {
      setAssignmentLoading(false);
    }
  };

  const removeFoodFromEvent = async () => {
    if (!selectedEventId || selectedFoodItems.length === 0) {
      setAssignmentError("Please select an event and at least one food item");
      return;
    }

    try {
      setAssignmentLoading(true);
      setAssignmentError("");
      
      const response = await authenticatedFetch("/api/food/assign", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId: selectedEventId,
          foodItemIds: selectedFoodItems,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to remove food items");
      }

      // Reset selections and refresh events
      setSelectedFoodItems([]);
      await loadEvents();
      
      // Reload assigned food for selected event
      if (selectedEventId) {
        await loadEventAssignedFood(selectedEventId);
      }
    } catch (err: any) {
      setAssignmentError(err.message || "Failed to remove food items");
    } finally {
      setAssignmentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Food Management</h1>
          <p className="text-gray-600">Assign food items to your events</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* Main Content */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          {/* Event Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Event *
            </label>
            {eventsLoading ? (
              <div className="flex items-center justify-center py-4 border border-gray-300 rounded-lg">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#f09536]"></div>
                <span className="ml-2 text-gray-600">Loading events...</span>
              </div>
            ) : eventsError ? (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">
                {eventsError}
              </div>
            ) : (
              <select
                value={selectedEventId}
                onChange={(e) => {
                  const eventId = e.target.value || "";
                  setSelectedEventId(eventId);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
              >
                <option value="">Choose an event...</option>
                {events.map((event: any) => (
                  <option key={event._id || event.id} value={event._id || event.id}>
                    {event.name} - {new Date(event.date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            )}
            {!eventsLoading && !eventsError && events.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No approved events available for food assignment.
              </div>
            )}
          </div>

          {/* Currently Assigned Food Items */}
          {selectedEventId && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Currently Assigned Food Items
              </label>
              {eventAssignedFood.length > 0 ? (
                <div className="grid gap-2 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {eventAssignedFood.map((foodId: string) => {
                    const food = foodItems.find(f => String(f._id || f.id) === foodId);
                    return food ? (
                      <div key={foodId} className="border border-green-200 rounded-lg p-3 bg-green-50">
                        <div className="flex items-center gap-2">
                          {food.image ? (
                            <img src={food.image} alt={food.name} className="w-12 h-12 rounded object-cover" />
                          ) : (
                            <div className="w-12 h-12 rounded bg-green-100 flex items-center justify-center text-green-600 text-xl">🍔</div>
                          )}
                          <div className="flex-1">
                            <div className="font-medium text-green-900">{food.name}</div>
                            <div className="text-xs text-green-600">₹{Number(food.price || 0)}</div>
                          </div>
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500 border border-gray-200 rounded-lg bg-gray-50">
                  No food items assigned to this event yet.
                </div>
              )}
            </div>
          )}

          {/* Food Items Selection */}
          {selectedEventId && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Select Food Items to Assign/Remove
              </label>
              {foodItemsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#f09536]"></div>
                  <span className="ml-2 text-gray-600">Loading food items...</span>
                </div>
              ) : foodItemsError ? (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">
                  {foodItemsError}
                </div>
              ) : foodItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No food items available.
                </div>
              ) : (
                <div className="grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {foodItems.map((food: any) => (
                    <div key={food._id || food.id} className="border border-gray-200 rounded-lg p-3 hover:shadow-sm">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedFoodItems.includes(String(food._id || food.id))}
                          onChange={() => handleFoodItemToggle(String(food._id || food.id))}
                          className="mt-1 h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {food.image ? (
                              <img src={food.image} alt={food.name} className="w-10 h-10 rounded object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded bg-orange-50 flex items-center justify-center text-orange-600 text-lg">🍔</div>
                            )}
                            <div>
                              <div className="font-medium text-gray-900">{food.name}</div>
                              <div className="text-xs text-gray-500">{food.category}</div>
                            </div>
                          </div>
                          <div className="text-sm text-gray-600 mb-1 line-clamp-2">{food.description}</div>
                          <div className="text-sm font-semibold text-gray-900">₹{Number(food.price || 0)}</div>
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          {selectedEventId && selectedFoodItems.length > 0 && (
            <div className="flex gap-3">
              <button
                onClick={assignFoodToEvent}
                disabled={assignmentLoading}
                className="px-6 py-2 bg-[#f09536] text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {assignmentLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Processing...
                  </>
                ) : (
                  "Assign Selected Food Items"
                )}
              </button>
              <button
                onClick={removeFoodFromEvent}
                disabled={assignmentLoading}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {assignmentLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Processing...
                  </>
                ) : (
                  "Remove Selected Food Items"
                )}
              </button>
            </div>
          )}

          {/* Assignment Error Message */}
          {assignmentError && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">
              {assignmentError}
            </div>
          )}

          {/* Selected Items Summary */}
          {selectedFoodItems.length > 0 && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-sm font-medium text-blue-900 mb-2">
                Selected Food Items ({selectedFoodItems.length}):
              </div>
              <div className="text-sm text-blue-700">
                {selectedFoodItems.map(foodId => {
                  const food = foodItems.find(f => String(f._id || f.id) === foodId);
                  return food ? food.name : "Unknown";
                }).join(", ")}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
