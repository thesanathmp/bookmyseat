'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authenticatedFetch } from '@/lib/api-utils';
import AuditoriumEditorModal from '@/components/AuditoriumEditorModal';
import GoogleMapsLocationPicker from '@/components/GoogleMapsLocationPicker';
import OrganiserHeader from '@/components/OrganiserHeader';
import { LocationData } from '@/types/location';

export default function ManageEventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventsSearch, setEventsSearch] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<any | null>(null);
  
  // Edit sidebar state
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventDetail, setEventDetail] = useState<any | null>(null);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventDeleting, setEventDeleting] = useState(false);
  const [editVerticalImage, setEditVerticalImage] = useState<File | null>(null);
  const [editHorizontalImage, setEditHorizontalImage] = useState<File | null>(null);
  
  // Auditorium and location state
  const [auditoriums, setAuditoriums] = useState<any[]>([]);
  const [selectedAuditorium, setSelectedAuditorium] = useState<any | null>(null);
  const [customAuditorium, setCustomAuditorium] = useState<any | null>(null);
  const [showAuditoriumEditor, setShowAuditoriumEditor] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  
  // Districts and categories state
  const [districts, setDistricts] = useState<any[]>([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  
  // Image preview URLs
  const [verticalImagePreview, setVerticalImagePreview] = useState<string | null>(null);
  const [horizontalImagePreview, setHorizontalImagePreview] = useState<string | null>(null);
  
  // File input refs
  const verticalImageInputRef = React.useRef<HTMLInputElement>(null);
  const horizontalImageInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadEvents() {
      try {
        const token = sessionStorage.getItem('orgToken');
        if (!token) {
          router.push('/login');
          return;
        }

        // Get organizer ID from localStorage
        const orgUser = sessionStorage.getItem('orgUser');
        let organizerId: string | null = null;
        if (orgUser) {
          try {
            const userData = JSON.parse(orgUser);
            organizerId = userData._id || userData.id || null;
          } catch (e) {
            console.error('Error parsing orgUser:', e);
          }
        }

        setLoading(true);
        setError(null);

        // Build query parameters for /api/events/approve
        const queryParams = new URLSearchParams();
        if (organizerId) {
          queryParams.append('user_id', organizerId);
        }
        // Add other optional filters if needed
        // queryParams.append('approved', 'true');
        // queryParams.append('priority', 'true');
        // queryParams.append('search', '');
        // queryParams.append('startDate', '');
        // queryParams.append('endDate', '');

        const apiUrl = `/api/events/approve${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await authenticatedFetch(apiUrl);
        
        if (response.ok) {
          const data = await response.json();
          
          // API returns both events created by organizer and events assigned to organizer
          // Show all events (created by organizer OR assigned by owner)
          if (Array.isArray(data)) {
            console.log('Loaded events for organizer (created + assigned):', data.length, 'events');
            setEvents(data);
            
            // Check if there's an event ID in sessionStorage to auto-open
            if (typeof window !== 'undefined') {
              const editEventId = sessionStorage.getItem('editEventId');
              if (editEventId) {
                // Find the event in the loaded events
                const eventToEdit = data.find((e: any) => {
                  const eventId = (e._id || e.id)?.toString?.() || e._id || e.id;
                  return eventId === editEventId;
                });
                
                if (eventToEdit) {
                  // Set the selected event ID to open the edit sidebar
                  setSelectedEventId(editEventId);
                }
                
                // Clear the sessionStorage
                sessionStorage.removeItem('editEventId');
              }
            }
          } else {
            console.log('Loaded events:', data.length || 0, 'events');
            setEvents(Array.isArray(data) ? data : []);
          }
        } else if (response.status === 401) {
          sessionStorage.removeItem('orgToken');
          sessionStorage.removeItem('orgUser');
          router.push('/login');
          return;
        } else {
          const errorData = await response.json().catch(() => ({}));
          setError(errorData.error || 'Failed to load events');
        }
      } catch (err: any) {
        // Only log out if it's an authentication error
        if (err?.message === 'Authentication expired' || err?.message === 'No authentication token available') {
          sessionStorage.removeItem('orgToken');
          sessionStorage.removeItem('orgUser');
          router.push('/login');
          return;
        }
        // For other errors, just show error message
        setError(err.message || 'Error loading events');
      } finally {
        setLoading(false);
      }
    }

    loadEvents();
  }, [router]);

  // Load auditoriums
  useEffect(() => {
    async function loadAuditoriums() {
      try {
        const token = sessionStorage.getItem('orgToken');
        if (!token) return;
        
        const response = await fetch('/api/auditoriums', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setAuditoriums(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Error loading auditoriums:', err);
      }
    }
    loadAuditoriums();
  }, []);

  // Load districts
  useEffect(() => {
    async function loadDistricts() {
      try {
        setDistrictsLoading(true);
        const response = await fetch('/api/district');
        if (response.ok) {
          const data = await response.json();
          setDistricts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Error loading districts:', err);
      } finally {
        setDistrictsLoading(false);
      }
    }
    loadDistricts();
  }, []);

  // Load categories
  useEffect(() => {
    async function loadCategories() {
      try {
        setCategoriesLoading(true);
        const response = await fetch('/api/category');
        if (response.ok) {
          const data = await response.json();
          setCategories(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Error loading categories:', err);
      } finally {
        setCategoriesLoading(false);
      }
    }
    loadCategories();
  }, []);

  // Fetch event detail when id is set
  useEffect(() => {
    const fetchEventDetail = async () => {
      if (!selectedEventId) return;
      try {
        setEventDetail(null);
        setSelectedLocation(null);
        setCustomAuditorium(null);
        setSelectedAuditorium(null);
        setEditVerticalImage(null);
        setEditHorizontalImage(null);
        setVerticalImagePreview(null);
        setHorizontalImagePreview(null);
        
        const token = sessionStorage.getItem('orgToken');
        const response = await authenticatedFetch(`/api/events/${selectedEventId}`);
        if (response.ok) {
          const data = await response.json();
          setEventDetail(data || null);
          
          // Set image previews for existing images
          if (data?.vertical_image) {
            const imageUrl = data.vertical_image.startsWith('http') 
              ? data.vertical_image 
              : `${window.location.origin}${data.vertical_image}`;
            setVerticalImagePreview(imageUrl);
          }
          
          if (data?.horizontal_image) {
            const imageUrl = data.horizontal_image.startsWith('http') 
              ? data.horizontal_image 
              : `${window.location.origin}${data.horizontal_image}`;
            setHorizontalImagePreview(imageUrl);
          }
          
          // Set selected auditorium if auditoriumId exists
          if (data?.auditoriumId) {
            const auditorium = auditoriums.find(aud => (aud._id || aud.id) === data.auditoriumId);
            if (auditorium) {
              setSelectedAuditorium(auditorium);
            }
          }
          
          // Set location if available
          if (data?.locationData) {
            // Handle both old format (address) and new format (formatted_address)
            if (data.locationData.formatted_address) {
              setSelectedLocation(data.locationData);
            } else if (data.locationData.address) {
              // Convert old format to new format
              setSelectedLocation({
                formatted_address: data.locationData.address,
                lat: data.locationData.lat,
                lng: data.locationData.lng
              });
            } else {
              setSelectedLocation(data.locationData);
            }
          } else if (data?.location?.lat && data?.location?.lng) {
            setSelectedLocation({
              formatted_address: data.locationUrl || 'Location set',
              lat: data.location.lat,
              lng: data.location.lng
            });
          }
        }
      } catch (err) {
        console.error('Error fetching event detail:', err);
      }
    };
    fetchEventDetail();
  }, [selectedEventId, auditoriums]);

  // Handle vertical image selection and preview
  const handleVerticalImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setEditVerticalImage(file);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setVerticalImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      // If file is removed, show existing image if available
      if (eventDetail?.vertical_image) {
        const imageUrl = eventDetail.vertical_image.startsWith('http') 
          ? eventDetail.vertical_image 
          : `${window.location.origin}${eventDetail.vertical_image}`;
        setVerticalImagePreview(imageUrl);
      } else {
        setVerticalImagePreview(null);
      }
    }
  };

  // Handle horizontal image selection and preview
  const handleHorizontalImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setEditHorizontalImage(file);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHorizontalImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      // If file is removed, show existing image if available
      if (eventDetail?.horizontal_image) {
        const imageUrl = eventDetail.horizontal_image.startsWith('http') 
          ? eventDetail.horizontal_image 
          : `${window.location.origin}${eventDetail.horizontal_image}`;
        setHorizontalImagePreview(imageUrl);
      } else {
        setHorizontalImagePreview(null);
      }
    }
  };

  const handleAuditoriumSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    if (eventDetail) {
      setEventDetail({ ...eventDetail, auditoriumId: selectedId });
    }
    const auditorium = auditoriums.find(aud => (aud._id || aud.id) === selectedId);
    setSelectedAuditorium(auditorium || null);
    setCustomAuditorium(null);
  };

  const handleCustomizeAuditorium = () => {
    if (selectedAuditorium) {
      setShowAuditoriumEditor(true);
    }
  };

  const handleSaveCustomAuditorium = (auditoriumData: any) => {
    setCustomAuditorium(auditoriumData);
    setShowAuditoriumEditor(false);
  };

  const handleDeleteClick = (event: any) => {
    setEventToDelete(event);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!eventToDelete) return;
    
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('Not authenticated');
        return;
      }
      
      const response = await authenticatedFetch(`/api/events/${eventToDelete._id || eventToDelete.id}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        setEvents(prev => prev.filter(e => (e._id || e.id) !== (eventToDelete._id || eventToDelete.id)));
        setShowDeleteConfirm(false);
        setEventToDelete(null);
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'Failed to delete event');
      }
    } catch (err) {
      alert('Failed to delete event');
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setEventToDelete(null);
  };

  const filteredEvents = events.filter((e: any) => {
    const q = eventsSearch.trim().toLowerCase();
    if (!q) return true;
    const name = String(e.name || '').toLowerCase();
    const desc = String(e.description || '').toLowerCase();
    return name.includes(q) || desc.includes(q);
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <OrganiserHeader title="Manage Events" subtitle="View and edit your events" />
      <div className="p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="mb-6">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="sr-only">
                  <h2 className="text-2xl font-semibold text-gray-900">Manage Events</h2>
                  <p className="text-gray-600 text-sm">View and manage your events</p>
                </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
                  <input
                    value={eventsSearch}
                    onChange={(e) => setEventsSearch(e.target.value)}
                    placeholder="Search by name, description..."
                    className="w-full md:w-72 px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#f09536]/20"></div>
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#f09536] border-t-transparent absolute top-0 left-0"></div>
                </div>
                <div className="text-center">
                  <p className="text-gray-700 font-medium">Loading events</p>
                  <p className="text-gray-500 text-sm">Please wait while we fetch your events...</p>
                </div>
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-red-100 rounded-full">
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-red-800">Error Loading Events</h3>
              </div>
              <p className="text-red-700 mb-4">{error}</p>
              <button 
                onClick={() => {
                  setError(null);
                  window.location.reload();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-100 border border-red-200 rounded-lg hover:bg-red-200 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try Again
              </button>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-16">
              <div className="relative mb-6">
                <div className="w-24 h-24 mx-auto bg-gradient-to-br from-[#f09536]/10 to-orange-100 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {eventsSearch ? 'No events found' : 'No events yet'}
              </h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                {eventsSearch 
                  ? 'Try adjusting your search terms to find events.'
                  : "You haven't created any events yet. Start by creating your first event to get started."
                }
              </p>
              {!eventsSearch && (
                <a
                  href="/organiser/create-event"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#f09536] rounded-lg hover:bg-orange-600 transition-colors shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Create Your First Event
                </a>
              )}
            </div>
          ) : (
            <div className="grid gap-8 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {filteredEvents.map((event: any) => (
                <div key={event._id || event.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:border-[#f09536]/20 transition-all duration-300 transform hover:-translate-y-1">
                  {/* Event Image Header */}
                  <div className="relative bg-gradient-to-br from-[#f09536]/10 to-orange-100">
                    {event.vertical_image ? (
                      <img 
                        src={event.vertical_image} 
                        alt={event.name}
                        className="w-full h-auto"
                        style={{ aspectRatio: 'auto' }}
                      />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center">
                        <div className="text-6xl text-[#f09536]/30">
                          🎪
                        </div>
                      </div>
                    )}
                    
                    {/* Status Badges Overlay */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2">
                      <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium shadow-sm ${
                        event.isApproved 
                          ? 'bg-green-500 text-white' 
                          : 'bg-yellow-500 text-white'
                      }`}>
                        {event.isApproved ? 'Approved' : '⏳ Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Event Content */}
                  <div className="p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-[#f09536] transition-colors">
                        {event.name}
                      </h3>
                      
                      <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
                        <div className="flex items-center gap-1">
                          <svg className="w-4 h-4 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="font-medium">{new Date(event.date).toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric' 
                          })}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <svg className="w-4 h-4 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="font-medium">{new Date(event.date).toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}</span>
                        </div>
                      </div>

                      {event.description && (
                        <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 mb-4">
                          {event.description}
                        </p>
                      )}

                      {/* Feature Indicators */}
                      <div className="flex items-center gap-3 mb-4">
                        {event.subscription && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5z" />
                            </svg>
                            Subscription
                          </span>
                        )}
                        {event.foodItem && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6" />
                            </svg>
                            Food Items
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Footer with Actions */}
                    <div className="border-t border-gray-100 pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-xs text-gray-500">
                          Created {new Date(event.createdAt).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </div>
                        {event.locationUrl && (
                          <a 
                            href={event.locationUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#f09536] hover:text-orange-600 font-medium"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Location
                          </a>
                        )}
                      </div>

                      {/* Edit and Delete Buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedEventId((event._id || event.id)?.toString?.() || event._id || event.id)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit
                        </button>
                        
                        <button 
                          onClick={() => handleDeleteClick(event)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && eventToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={handleDeleteCancel}></div>
          <div className="relative bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Event</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{eventToDelete.name}"? This action cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={handleDeleteCancel}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right Sidebar: Edit Event */}
      {selectedEventId && (
        <div className="fixed inset-0 z-50">
          {/* backdrop */}
          <div className="absolute inset-0 bg-black/30" onClick={() => setSelectedEventId(null)}></div>
          {/* drawer */}
          <div className="absolute right-0 top-0 h-full w-full sm:w-[800px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Edit Event</h3>
                <p className="text-gray-500 text-sm">Update event details</p>
              </div>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => {
                setSelectedEventId(null);
                setEditVerticalImage(null);
                setEditHorizontalImage(null);
              }}>✕</button>
            </div>
            <div className="p-4 space-y-4 overflow-auto">
              {!eventDetail ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                </div>
              ) : (
                <>
                  {/* Basic Info */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Basic Info</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Event Name</label>
                      <input 
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                        value={eventDetail.name || ''} 
                        onChange={(e) => setEventDetail({ ...eventDetail, name: e.target.value })} 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                      <input 
                        type="datetime-local"
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                        value={eventDetail.date ? new Date(eventDetail.date).toISOString().slice(0, 16) : ''} 
                        onChange={(e) => setEventDetail({ ...eventDetail, date: e.target.value })} 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea 
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                        value={eventDetail.description || ''} 
                        onChange={(e) => setEventDetail({ ...eventDetail, description: e.target.value })}
                        rows={3}
                      />
                    </div>
                  </div>

                  <hr className="my-2 border-gray-200" />

                  {/* Auditorium Selection */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Auditorium</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Select Auditorium</label>
                      <select
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                        value={eventDetail.auditoriumId || ''}
                        onChange={handleAuditoriumSelect}
                      >
                        <option value="">Choose an auditorium</option>
                        {auditoriums.map((auditorium) => (
                          <option key={auditorium._id || auditorium.id} value={auditorium._id || auditorium.id}>
                            {auditorium.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {eventDetail.auditoriumId && selectedAuditorium && (
                      <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex-1">
                          <p className="text-sm text-blue-800">
                            <strong>Selected:</strong> {selectedAuditorium.name}
                            {customAuditorium && (
                              <span className="ml-2 text-blue-600 font-medium">(Customized)</span>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleCustomizeAuditorium}
                          className="ml-3 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                        >
                          {customAuditorium ? 'Edit Customization' : 'Customize'}
                        </button>
                      </div>
                    )}
                  </div>

                  <hr className="my-2 border-gray-200" />

                  {/* Event Location */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Location</h4>
                    <div className="space-y-2">
                      {selectedLocation ? (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-green-800">Selected Location:</p>
                              <p className="text-sm text-green-700 mt-1">{selectedLocation.formatted_address}</p>
                              <p className="text-xs text-green-600 mt-1">
                                Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedLocation(null)}
                              className="ml-2 p-1 text-green-600 hover:text-green-800"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 border border-gray-200 rounded-lg bg-gray-50">
                          <p className="text-sm text-gray-600">No location selected</p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowLocationPicker(true)}
                        className="w-full px-4 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#d07820] transition-colors flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {selectedLocation ? 'Change Location' : 'Select Location on Map'}
                      </button>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location URL (Optional)</label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                          value={eventDetail.locationUrl || ''}
                          onChange={(e) => setEventDetail({ ...eventDetail, locationUrl: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                    </div>
                  </div>

                  <hr className="my-2 border-gray-200" />

                  {/* Address and District */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Address & District</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                        value={eventDetail.address || ''}
                        onChange={(e) => setEventDetail({ ...eventDetail, address: e.target.value })}
                        placeholder="Enter event address"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">District *</label>
                      {districtsLoading ? (
                        <div className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-500">
                          Loading districts...
                        </div>
                      ) : (
                        <select
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                          value={eventDetail.district || ''}
                          onChange={(e) => setEventDetail({ ...eventDetail, district: e.target.value })}
                        >
                          <option value="">Select district</option>
                          {districts.map((dist: any) => (
                            <option key={dist._id || dist.id || dist.name} value={dist.name || dist.district || dist}>
                              {dist.name || dist.district || dist}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <hr className="my-2 border-gray-200" />

                  {/* Types */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Types</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Booking Type</label>
                        <select
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.bookingtype || ''}
                          onChange={(e) => setEventDetail({ ...eventDetail, bookingtype: e.target.value })}
                        >
                          <option value="">Select booking type</option>
                          <option value="random">Random Seat Selection</option>
                          <option value="manual">Manual Seat Selection</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Event Type</label>
                        <select 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.eventtype || ''}
                          onChange={(e) => setEventDetail({ ...eventDetail, eventtype: e.target.value })}
                        >
                          <option value="">Select event type</option>
                          <option value="booking">Booking</option>
                          <option value="reserve">Reserve</option>
                          <option value="viewonly">View-only</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Event Category</label>
                        {categoriesLoading ? (
                          <div className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-500">
                            Loading categories...
                          </div>
                        ) : (
                          <select
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                            value={eventDetail.eventcategory || ''}
                            onChange={(e) => setEventDetail({ ...eventDetail, eventcategory: e.target.value })}
                          >
                            <option value="">Select event category</option>
                            {categories.map((cat: any) => (
                              <option key={cat._id || cat.id || cat.name} value={(cat.name || cat).toLowerCase()}>
                                {cat.name || cat}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </div>

                  <hr className="my-2 border-gray-200" />

                  {/* Images */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Images</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Vertical Image</label>
                        <input
                          ref={verticalImageInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleVerticalImageChange}
                          className="w-full px-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none mb-2"
                        />
                        <p className="text-xs text-gray-500 mb-2">Required dimension: 500x750 pixels</p>
                        {verticalImagePreview && (
                          <div className="relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                            <img
                              src={verticalImagePreview}
                              alt="Vertical preview"
                              className="w-full h-auto max-h-64 object-contain"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditVerticalImage(null);
                                if (verticalImageInputRef.current) {
                                  verticalImageInputRef.current.value = '';
                                }
                                if (eventDetail?.vertical_image) {
                                  const imageUrl = eventDetail.vertical_image.startsWith('http') 
                                    ? eventDetail.vertical_image 
                                    : `${window.location.origin}${eventDetail.vertical_image}`;
                                  setVerticalImagePreview(imageUrl);
                                } else {
                                  setVerticalImagePreview(null);
                                }
                              }}
                              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                              title="Remove image"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Horizontal Image</label>
                        <input
                          ref={horizontalImageInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleHorizontalImageChange}
                          className="w-full px-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none mb-2"
                        />
                        <p className="text-xs text-gray-500 mb-2">Required dimension: 1280x640 pixels</p>
                        {horizontalImagePreview && (
                          <div className="relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                            <img
                              src={horizontalImagePreview}
                              alt="Horizontal preview"
                              className="w-full h-auto max-h-64 object-contain"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditHorizontalImage(null);
                                if (horizontalImageInputRef.current) {
                                  horizontalImageInputRef.current.value = '';
                                }
                                if (eventDetail?.horizontal_image) {
                                  const imageUrl = eventDetail.horizontal_image.startsWith('http') 
                                    ? eventDetail.horizontal_image 
                                    : `${window.location.origin}${eventDetail.horizontal_image}`;
                                  setHorizontalImagePreview(imageUrl);
                                } else {
                                  setHorizontalImagePreview(null);
                                }
                              }}
                              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                              title="Remove image"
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

                  <hr className="my-2 border-gray-200" />

                  {/* Options */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-gray-900">Options</h4>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center">
                        <input 
                          type="checkbox" 
                          id="subscription-edit"
                          checked={eventDetail.subscription || false} 
                          onChange={(e) => setEventDetail({ ...eventDetail, subscription: e.target.checked })}
                          className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                        />
                        <label htmlFor="subscription-edit" className="ml-2 text-sm text-gray-700">Subscription</label>
                      </div>
                      <div className="flex items-center">
                        <input 
                          type="checkbox" 
                          id="foodItem-edit"
                          checked={eventDetail.foodItem || false} 
                          onChange={(e) => setEventDetail({ ...eventDetail, foodItem: e.target.checked })}
                          className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                        />
                        <label htmlFor="foodItem-edit" className="ml-2 text-sm text-gray-700">Food Items</label>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="p-4 border-t mt-auto flex items-center justify-between">
              <button 
                disabled={eventDeleting} 
                onClick={async () => {
                  try {
                    setEventDeleting(true);
                    const token = sessionStorage.getItem('orgToken');
                    const response = await authenticatedFetch(`/api/events/${selectedEventId}`, { 
                      method: 'DELETE'
                    });
                    if (response.ok) {
                                      setEvents((prev) => prev.filter((x) => ((x._id || x.id)?.toString?.() || x._id || x.id) !== selectedEventId));
                        setSelectedEventId(null);
                        setEditVerticalImage(null);
                        setEditHorizontalImage(null);
                        setSelectedLocation(null);
                        setCustomAuditorium(null);
                        setSelectedAuditorium(null);
                        setVerticalImagePreview(null);
                        setHorizontalImagePreview(null);
                    } else {
                      const errorData = await response.json().catch(() => ({}));
                      alert(errorData.error || 'Failed to delete event');
                    }
                  } catch (err) {
                    alert('Failed to delete event');
                  } finally {
                    setEventDeleting(false);
                  }
                }} 
                className="px-4 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                {eventDeleting ? 'Deleting…' : 'Delete'}
              </button>
              <div className="space-x-2">
                <button 
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50" 
                  onClick={() => {
                    setSelectedEventId(null);
                    setEditVerticalImage(null);
                    setEditHorizontalImage(null);
                    setSelectedLocation(null);
                    setCustomAuditorium(null);
                    setSelectedAuditorium(null);
                    setVerticalImagePreview(null);
                    setHorizontalImagePreview(null);
                  }}
                >
                  Cancel
                </button>
                <button 
                  disabled={eventSaving || !eventDetail} 
                  onClick={async () => {
                    if (!eventDetail) return;
                    try {
                      setEventSaving(true);
                      const token = sessionStorage.getItem('orgToken');
                      
                      // Helper function to convert image URL to File object
                      const urlToFile = async (url: string, filename: string): Promise<File | null> => {
                        try {
                          const imageUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
                          const response = await fetch(imageUrl);
                          const blob = await response.blob();
                          return new File([blob], filename, { type: blob.type });
                        } catch (err) {
                          console.error('Error converting image URL to File:', err);
                          return null;
                        }
                      };
                      
                      // If images are not being updated, fetch existing images and convert to File objects
                      let verticalImageFile = editVerticalImage;
                      let horizontalImageFile = editHorizontalImage;
                      
                      if (!verticalImageFile && eventDetail.vertical_image) {
                        verticalImageFile = await urlToFile(eventDetail.vertical_image, 'vertical_image.jpg');
                      }
                      
                      if (!horizontalImageFile && eventDetail.horizontal_image) {
                        horizontalImageFile = await urlToFile(eventDetail.horizontal_image, 'horizontal_image.jpg');
                      }
                      
                      // Validate required fields
                      if (!eventDetail.name || !eventDetail.date || !eventDetail.auditoriumId || 
                          !eventDetail.bookingtype || !eventDetail.eventtype || !eventDetail.eventcategory ||
                          !verticalImageFile || !horizontalImageFile) {
                        alert('Please fill in all required fields and ensure images are available.');
                        setEventSaving(false);
                        return;
                      }
                      
                      const formData = new FormData();
                      formData.append('name', eventDetail.name);
                      formData.append('date', eventDetail.date);
                      formData.append('auditoriumId', eventDetail.auditoriumId);
                      formData.append('description', eventDetail.description || '');
                      // Use address from selectedLocation if available, otherwise use address from eventDetail
                      const finalAddress = selectedLocation?.formatted_address || eventDetail.address || '';
                      formData.append('address', finalAddress);
                      formData.append('district', eventDetail.district || '');
                      formData.append('locationUrl', eventDetail.locationUrl || '');
                      formData.append('subscription', eventDetail.subscription?.toString() || 'false');
                      formData.append('foodItem', eventDetail.foodItem?.toString() || 'false');
                      // Always include foods field (empty array if none selected)
                      formData.append('foods', '[]');
                      formData.append('bookingtype', String(eventDetail.bookingtype || ''));
                      formData.append('eventtype', String(eventDetail.eventtype || ''));
                      formData.append('eventcategory', String(eventDetail.eventcategory || ''));
                      
                      // Add custom auditorium data if customized
                      if (customAuditorium) {
                        formData.append('auditorium', JSON.stringify(customAuditorium));
                      } else if (selectedAuditorium) {
                        formData.append('auditorium', JSON.stringify(selectedAuditorium));
                      }
                      
                      // Add location if selected
                      if (selectedLocation) {
                        formData.append('locationData', JSON.stringify({
                          formatted_address: selectedLocation.formatted_address,
                          lat: selectedLocation.lat,
                          lng: selectedLocation.lng
                        }));
                      }
                      
                      // Get organisers: preserve existing organisers from event, or use current organiser ID
                      let organisersArray: string[] = [];
                      if (eventDetail?.organisers) {
                        // If event has organisers, preserve them
                        if (Array.isArray(eventDetail.organisers)) {
                          organisersArray = eventDetail.organisers;
                        } else if (typeof eventDetail.organisers === 'string') {
                          // Parse if it's a JSON string
                          try {
                            organisersArray = JSON.parse(eventDetail.organisers);
                          } catch {
                            organisersArray = [];
                          }
                        }
                      }
                      
                      // If no organisers found, include current organiser ID
                      if (organisersArray.length === 0) {
                        const orgUser = typeof window !== 'undefined' ? sessionStorage.getItem('orgUser') : null;
                        if (orgUser) {
                          try {
                            const user = JSON.parse(orgUser);
                            const organiserId = user._id || user.id;
                            if (organiserId) {
                              organisersArray = [organiserId];
                            }
                          } catch (error) {
                            console.error('Error parsing orgUser:', error);
                          }
                        }
                      }
                      
                      // Always include organisers field as JSON array string
                      formData.append('organisers', JSON.stringify(organisersArray));
                      
                      // Always append images (either new or existing)
                      if (verticalImageFile) {
                        formData.append('vertical_image', verticalImageFile);
                      }
                      if (horizontalImageFile) {
                        formData.append('horizontal_image', horizontalImageFile);
                      }
                      
                      const response = await fetch(`/api/events/${selectedEventId}`, { 
                        method: 'PUT', 
                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                        body: formData 
                      });
                      
                      if (response.ok) {
                        const updatedEvent = await response.json();
                        const currentEventId = selectedEventId?.toString?.() || selectedEventId;
                        
                        // Update the events list with the updated event
                        setEvents((prev) => prev.map((x) => {
                          const eventId = (x._id || x.id)?.toString?.() || x._id || x.id;
                          return eventId === currentEventId ? { ...x, ...updatedEvent } : x;
                        }));
                        
                        // Clear all form state and close sidebar
                        setSelectedEventId(null);
                        setEventDetail(null);

                        setEditVerticalImage(null);
                        setEditHorizontalImage(null);
                        setSelectedLocation(null);
                        setCustomAuditorium(null);
                        setSelectedAuditorium(null);
                        setVerticalImagePreview(null);
                        setHorizontalImagePreview(null);
                      } else {
                        const errorData = await response.json().catch(() => ({}));
                        alert(errorData.error || 'Failed to update event');
                      }
                    } catch (err) {
                      console.error('Error updating event:', err);
                      alert('Failed to update event: ' + (err instanceof Error ? err.message : 'Unknown error'));
                    } finally {
                      setEventSaving(false);
                    }
                  }} 
                  className="px-4 py-2 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {eventSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Location Picker Modal */}
      <GoogleMapsLocationPicker
        isOpen={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onLocationSelect={(location) => {
          setSelectedLocation(location);
          setShowLocationPicker(false);
        }}
      />

      {/* Auditorium Editor Modal */}
      <AuditoriumEditorModal
        isOpen={showAuditoriumEditor}
        onClose={() => setShowAuditoriumEditor(false)}
        initialData={selectedAuditorium}
        onSave={handleSaveCustomAuditorium}
        title="Customize Auditorium for This Event"
      />
      </div>
    </div>
  );
}

