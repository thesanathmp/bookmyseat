'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuditoriumEditorModal from '@/components/AuditoriumEditorModal';
import GoogleMapsLocationPicker from '@/components/GoogleMapsLocationPicker';
import OrganiserHeader from '@/components/OrganiserHeader';
import { authenticatedFetch } from '@/lib/api-utils';
import { LocationData } from '@/types/location';

export default function CreateEvent() {
  const [auditoriums, setAuditoriums] = useState<any[]>([]);
  const [auditoriumsLoading, setAuditoriumsLoading] = useState(false);
  const [districts, setDistricts] = useState<any[]>([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [auditoriumId, setAuditoriumId] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<string[]>([]);
  const [subscription, setSubscription] = useState(false);
  const [foodItem, setFoodItem] = useState(false);
  const [bookingtype, setBookingtype] = useState('');
  const [eventtype, setEventtype] = useState('');
  const [eventcategory, setEventcategory] = useState('');
  const [verticalImage, setVerticalImage] = useState<File | null>(null);
  const [horizontalImage, setHorizontalImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Auditorium customization state
  const [showAuditoriumEditor, setShowAuditoriumEditor] = useState(false);
  const [customAuditorium, setCustomAuditorium] = useState<any>(null);
  const [selectedAuditorium, setSelectedAuditorium] = useState<any>(null);
  
  // Image preview URLs
  const [verticalImagePreview, setVerticalImagePreview] = useState<string | null>(null);
  const [horizontalImagePreview, setHorizontalImagePreview] = useState<string | null>(null);
  
  // File input refs
  const verticalImageInputRef = React.useRef<HTMLInputElement>(null);
  const horizontalImageInputRef = React.useRef<HTMLInputElement>(null);

  // Load auditoriums on component mount
  useEffect(() => {
    const loadAuditoriums = async () => {
      try {
        setAuditoriumsLoading(true);
        const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
        
        if (!orgToken) {
          router.push('/login');
          return;
        }
        
        const res = await authenticatedFetch('/api/auditoriums', {
          headers: { Authorization: `Bearer ${orgToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAuditoriums(Array.isArray(data) ? data : []);
        }
      } catch (e: any) {
        console.error('Error loading auditoriums:', e);
        if (e.message === 'Authentication expired') {
          console.log('Session expired while loading auditoriums');
        }
        setError('Failed to load auditoriums');
      } finally {
        setAuditoriumsLoading(false);
      }
    };
    loadAuditoriums();
  }, [router]);

  // Load districts on component mount
  useEffect(() => {
    const loadDistricts = async () => {
      try {
        setDistrictsLoading(true);
        const response = await fetch('/api/district');
        if (response.ok) {
          const data = await response.json();
          setDistricts(Array.isArray(data) ? data : []);
        } else {
          console.error('Failed to load districts');
        }
      } catch (e: any) {
        console.error('Error loading districts:', e);
      } finally {
        setDistrictsLoading(false);
      }
    };
    loadDistricts();
  }, []);

  // Load categories on component mount
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setCategoriesLoading(true);
        const response = await fetch('/api/category');
        if (response.ok) {
          const data = await response.json();
          setCategories(Array.isArray(data) ? data : []);
        } else {
          console.error('Failed to load categories');
        }
      } catch (e: any) {
        console.error('Error loading categories:', e);
      } finally {
        setCategoriesLoading(false);
      }
    };
    loadCategories();
  }, []);

  const handleAuditoriumSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setAuditoriumId(selectedId);
    const auditorium = auditoriums.find(aud => (aud._id || aud.id) === selectedId);
    setSelectedAuditorium(auditorium);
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

  // Handle vertical image selection and preview
  const handleVerticalImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setVerticalImage(file);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setVerticalImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setVerticalImagePreview(null);
    }
  };

  // Handle horizontal image selection and preview
  const handleHorizontalImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setHorizontalImage(file);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHorizontalImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setHorizontalImagePreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    
    try {
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      if (!orgToken) {
        setError('Please sign in to create an event.');
        return setLoading(false);
      }

      const formData = new FormData();
      formData.append('name', name);
      formData.append('date', date);
      formData.append('auditoriumId', auditoriumId);
      formData.append('description', description);
      // Use address from selectedLocation if available, otherwise use address state
      const finalAddress = selectedLocation?.formatted_address || address || '';
      formData.append('address', finalAddress);
      formData.append('district', district);
      formData.append('locationUrl', locationUrl || '');
      formData.append('subscription', subscription.toString());
      formData.append('foodItem', foodItem.toString());
      // Always include foods field (empty array if none selected)
      formData.append('foods', '[]');
      formData.append('bookingtype', bookingtype);
      formData.append('eventtype', eventtype);
      formData.append('eventcategory', eventcategory);
      
      if (verticalImage) {
        formData.append('vertical_image', verticalImage);
      }
      if (horizontalImage) {
        formData.append('horizontal_image', horizontalImage);
      }
      
      // Add custom auditorium data if customized; else include selected auditorium as fallback for backend
      if (customAuditorium) {
        formData.append('auditorium', JSON.stringify(customAuditorium));
      } else if (selectedAuditorium) {
        formData.append('auditorium', JSON.stringify(selectedAuditorium));
      }
      
      // Add location data if selected
      if (selectedLocation) {
        formData.append('locationData', JSON.stringify({
          formatted_address: selectedLocation.formatted_address,
          lat: selectedLocation.lat,
          lng: selectedLocation.lng
        }));
      }
      
      // Get current organiser ID from localStorage and include it in organisers array
      const orgUser = typeof window !== 'undefined' ? sessionStorage.getItem('orgUser') : null;
      let organisersArray: string[] = [];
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
      // Always include organisers field as JSON array string
      formData.append('organisers', JSON.stringify(organisersArray));

      const res = await authenticatedFetch('/api/events', {
        method: 'POST',
        headers: {
          ...(orgToken ? { 'Authorization': `Bearer ${orgToken}` } : {})
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to create event');
      }
      
      setMessage(data?.message || 'Event created successfully! It will be reviewed by the owner before going live.');
      
      // Reset form
      setName('');
      setDate('');
      setAuditoriumId('');
      setDescription('');
      setAddress('');
      setDistrict('');
      setLocationUrl('');
      setSelectedLocation(null);
      setSubscription(false);
      setFoodItem(false);
      setBookingtype('');
      setEventtype('');
      setEventcategory('');
      setVerticalImage(null);
      setHorizontalImage(null);
      setVerticalImagePreview(null);
      setHorizontalImagePreview(null);
      setCustomAuditorium(null);
      setSelectedAuditorium(null);
      if (verticalImageInputRef.current) {
        verticalImageInputRef.current.value = '';
      }
      if (horizontalImageInputRef.current) {
        horizontalImageInputRef.current.value = '';
      }
      
      // Redirect after 2 seconds
      setTimeout(() => {
        router.push('/organiser/dashboard');
      }, 2000);
    } catch (err: any) {
      console.error('Event creation error:', err);
      if (err.message === 'Authentication expired' || err.message === 'No authentication token available') {
        setError('Session expired. Please sign in again.');
        // Redirect to login after a short delay
        setTimeout(() => {
          sessionStorage.removeItem('orgToken');
          sessionStorage.removeItem('orgUser');
          router.push('/login');
        }, 2000);
      } else {
        setError(err.message || 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAddress = (address: string) => {
    if (!savedAddresses.includes(address)) {
      setSavedAddresses([...savedAddresses, address]);
      setMessage(`Address saved: ${address}`);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <OrganiserHeader title="Create Event" subtitle="Create a new event for your platform" />
      <div className="py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Form Card */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Create Event</h2>
          <p className="text-gray-600 mb-6">Create a new event for your platform</p>
          
          <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
            {message && (
              <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3">{message}</div>
            )}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{error}</div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  placeholder="Enter event name"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Date & Time</label>
                <input
                  type="datetime-local"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Auditorium</label>
                {auditoriumsLoading ? (
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                    Loading auditoriums...
                  </div>
                ) : (
                  <div className="space-y-2">
                    <select
                      value={auditoriumId}
                      onChange={handleAuditoriumSelect}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                      required
                    >
                      <option value="">Select an auditorium</option>
                      {auditoriums.map((aud) => (
                        <option key={aud._id || aud.id} value={aud._id || aud.id}>
                          {aud.name} - {aud.location}
                        </option>
                      ))}
                    </select>
                    {auditoriumId && selectedAuditorium && (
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
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Booking Type</label>
                <select
                  value={bookingtype}
                  onChange={(e) => setBookingtype(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  required
                >
                  <option value="">Select booking type</option>
                  <option value="random">Random Seat Selection</option>
                  <option value="manual">Manual Seat Selection</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Type</label>
                <select
                  value={eventtype}
                  onChange={(e) => setEventtype(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  required
                >
                  <option value="">Select event type</option>
                  <option value="booking">Booking</option>
                  <option value="reserve">Reserve</option>
                  <option value="viewonly">View-only</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Category</label>
                {categoriesLoading ? (
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                    Loading categories...
                  </div>
                ) : (
                  <select
                    value={eventcategory}
                    onChange={(e) => setEventcategory(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                    required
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
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                  placeholder="Enter event address"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">District *</label>
                {districtsLoading ? (
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                    Loading districts...
                  </div>
                ) : (
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                    required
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
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Event Location (Optional)</label>
                <div className="space-y-3">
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
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowLocationPicker(true)}
                      className="flex-1 px-4 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#d07820] transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {selectedLocation ? 'Change Location' : 'Select Location on Map'}
                    </button>
                  </div>
                  
                  {/* Fallback URL input */}
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Or enter location URL manually:</label>
                    <input
                      type="url"
                      value={locationUrl}
                      onChange={(e) => setLocationUrl(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none"
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                  
                  {/* Saved Addresses */}
                  {savedAddresses.length > 0 && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-medium text-gray-500">Saved Addresses:</label>
                        <button
                          type="button"
                          onClick={() => setSavedAddresses([])}
                          className="text-xs text-red-600 hover:text-red-800 transition-colors"
                        >
                          Clear All
                        </button>
                      </div>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {savedAddresses.map((address, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                            <span className="text-sm text-gray-700 flex-1 truncate">{address}</span>
                            <button
                              type="button"
                              onClick={() => setLocationUrl(`https://maps.google.com/?q=${encodeURIComponent(address)}`)}
                              className="ml-2 px-2 py-1 text-xs bg-[#f09536] text-white rounded hover:bg-[#d07820] transition-colors"
                            >
                              Use
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                placeholder="Describe your event..."
                rows={4}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vertical Image</label>
                <input
                  ref={verticalImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleVerticalImageChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm mb-2"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Required: Upload a vertical image with dimensions 500x750 pixels.</p>
                {verticalImagePreview && (
                  <div className="mt-3 relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                    <img
                      src={verticalImagePreview}
                      alt="Vertical preview"
                      className="w-full h-auto max-h-64 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setVerticalImage(null);
                        setVerticalImagePreview(null);
                        if (verticalImageInputRef.current) {
                          verticalImageInputRef.current.value = '';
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Horizontal Image</label>
                <input
                  ref={horizontalImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleHorizontalImageChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm mb-2"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Required: Upload a horizontal image with dimensions 1280x640 pixels.</p>
                {horizontalImagePreview && (
                  <div className="mt-3 relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                    <img
                      src={horizontalImagePreview}
                      alt="Horizontal preview"
                      className="w-full h-auto max-h-64 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setHorizontalImage(null);
                        setHorizontalImagePreview(null);
                        if (horizontalImageInputRef.current) {
                          horizontalImageInputRef.current.value = '';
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="subscription"
                  checked={subscription}
                  onChange={(e) => setSubscription(e.target.checked)}
                  className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                />
                <label htmlFor="subscription" className="ml-2 text-sm text-gray-700">
                  Enable subscription feature
                </label>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="foodItem"
                  checked={foodItem}
                  onChange={(e) => setFoodItem(e.target.checked)}
                  className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                />
                <label htmlFor="foodItem" className="ml-2 text-sm text-gray-700">
                  Include food items
                </label>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading || auditoriumsLoading}
                className="px-6 py-3 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60 shadow-lg font-medium"
              >
                {loading ? 'Creating Event...' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
        
        {/* Google Maps Location Picker Modal */}
      <GoogleMapsLocationPicker
        isOpen={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onLocationSelect={(location) => {
          setSelectedLocation(location);
          // Set address from selected location if address field is empty
          if (location?.formatted_address && !address) {
            setAddress(location.formatted_address);
          }
          setShowLocationPicker(false);
        }}
        onSaveAddress={handleSaveAddress}
        initialLocation={selectedLocation || undefined}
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
    </div>
  );
}
