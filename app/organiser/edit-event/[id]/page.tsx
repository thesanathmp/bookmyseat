'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AuditoriumEditorModal from '@/components/AuditoriumEditorModal';
import OrganiserHeader from '@/components/OrganiserHeader';

export default function EditEvent() {
  const [auditoriums, setAuditoriums] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [auditoriumId, setAuditoriumId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [existingImage, setExistingImage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const eventId = params.id as string;

  // Auditorium customization state
  const [showAuditoriumEditor, setShowAuditoriumEditor] = useState(false);
  const [customAuditorium, setCustomAuditorium] = useState<any>(null);
  const [selectedAuditorium, setSelectedAuditorium] = useState<any>(null);

  // Load event data and auditoriums
  useEffect(() => {
    async function loadData() {
      try {
        const token = sessionStorage.getItem('orgToken');
        if (!token) {
          router.push('/login');
          return;
        }

        // Load auditoriums
        const auditoriumsResponse = await fetch('/api/auditoriums', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (auditoriumsResponse.ok) {
          const auditoriumsData = await auditoriumsResponse.json();
          setAuditoriums(auditoriumsData);
        }

        // Load event data
        const eventResponse = await fetch(`/api/events/${eventId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (eventResponse.ok) {
          const eventData = await eventResponse.json();
          setName(eventData.name || '');
          setDate(eventData.date ? new Date(eventData.date).toISOString().slice(0, 16) : '');
          setAuditoriumId(eventData.auditoriumId || '');
          setExistingImage(eventData.image || '');
          
          // Set auditorium data
          if (eventData.auditorium) {
            setCustomAuditorium(eventData.auditorium);
            setSelectedAuditorium(eventData.auditorium);
          } else if (eventData.auditoriumId) {
            const auditorium = auditoriumsData.find(aud => (aud._id || aud.id) === eventData.auditoriumId);
            setSelectedAuditorium(auditorium);
          }
        } else if (eventResponse.status === 401) {
          sessionStorage.removeItem('orgToken');
          sessionStorage.removeItem('orgUser');
          router.push('/login');
          return;
        } else {
          setError('Failed to load event data');
        }
      } catch (error) {
        console.error('Error loading data:', error);
        setError('Failed to load data');
      } finally {
        setInitialLoading(false);
      }
    }
    loadData();
  }, [eventId, router]);

  // Handle auditorium selection
  const handleAuditoriumSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setAuditoriumId(selectedId);
    
    // Find the selected auditorium data
    const auditorium = auditoriums.find(aud => (aud._id || aud.id) === selectedId);
    setSelectedAuditorium(auditorium);
    
    // Reset custom auditorium when changing selection
    setCustomAuditorium(null);
  };

  // Handle auditorium customization
  const handleCustomizeAuditorium = () => {
    if (selectedAuditorium) {
      setShowAuditoriumEditor(true);
    }
  };

  // Handle saving customized auditorium
  const handleSaveCustomAuditorium = (auditoriumData: any) => {
    setCustomAuditorium(auditoriumData);
    setShowAuditoriumEditor(false);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        router.push('/login');
        return;
      }

      // Validate required fields
      if (!name || !date || !auditoriumId) {
        setError('Please fill in all required fields');
        return;
      }

      // Create FormData with default values for optional fields
      const formData = new FormData();
      formData.append('name', name);
      formData.append('date', date);
      formData.append('auditoriumId', auditoriumId);
      formData.append('description', ''); // Default empty description
      formData.append('locationUrl', ''); // Default empty location
      formData.append('subscription', 'false'); // Default disabled
      formData.append('foodItem', 'false'); // Default disabled
      
      // Add custom auditorium data if customized
      if (customAuditorium) {
        formData.append('auditorium', JSON.stringify(customAuditorium));
      } else if (selectedAuditorium) {
        // Use the original auditorium data as fallback
        formData.append('auditorium', JSON.stringify(selectedAuditorium));
      }
      
      // Only append image if one was selected
      if (image) {
        formData.append('image', image);
      }

      const response = await fetch(`/api/events/${eventId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        alert('Event updated successfully!');
        router.push('/organiser/dashboard');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to update event');
      }
    } catch (error) {
      console.error('Error updating event:', error);
      setError('Failed to update event');
    } finally {
      setLoading(false);
    }
  }

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <OrganiserHeader title="Edit Event" subtitle="Update your event details" />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading event data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <OrganiserHeader title="Edit Event" subtitle="Update your event details" />
      <div className="p-2 sm:p-4 md:p-6">
        <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <div className="mb-4 sm:mb-6">
          <a
            href="/organiser/dashboard"
            className="inline-flex items-center text-red-500 text-xl sm:text-2xl hover:text-gray-900 transition-colors"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="hidden sm:inline">Back to Events</span>
            <span className="sm:hidden">Back</span>
          </a>
        </div>

        {/* Header */}
        <div className="mb-5 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
            Edit Event
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Update your event details and auditorium configuration
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Event Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                Event Name
              </label>
              <input
                type="text"
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
                placeholder="Enter event name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Event Date & Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                Event Date & Time
              </label>
              <input
                type="datetime-local"
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            {/* Auditorium Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                Select Auditorium
              </label>
              <div className="space-y-2">
                <select
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
                  value={auditoriumId}
                  onChange={handleAuditoriumSelect}
                  required
                >
                  <option value="">Choose an auditorium</option>
                  {auditoriums.map((auditorium) => (
                    <option key={auditorium._id || auditorium.id} value={auditorium._id || auditorium.id}>
                      {auditorium.name}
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
                
                {auditoriums.length === 0 && (
                  <p className="text-xs sm:text-sm text-gray-500 mt-2">
                    No auditoriums available. Please contact the owner to create auditoriums.
                  </p>
                )}
              </div>
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                Event Image
              </label>
              {existingImage && (
                <div className="mb-2">
                  <p className="text-sm text-gray-600 mb-2">Current image:</p>
                  <img 
                    src={existingImage} 
                    alt="Current event image" 
                    className="w-32 h-20 object-cover rounded-lg border"
                  />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                onChange={(e) => setImage(e.target.files?.[0] || null)}
              />
              <p className="text-xs text-gray-500 mt-1">
                {existingImage ? 'Upload a new image to replace the current one' : 'Upload an image for your event'}
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-2">
                <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-red-700 text-sm">{error}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 sm:py-3 px-5 sm:px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Update Event</span>
                  </>
                )}
              </button>
              
              <a
                href="/organiser/dashboard"
                className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 text-center"
              >
                Cancel
              </a>
            </div>
          </form>
        </div>

        {/* Help Section */}
        <div className="mt-5 sm:mt-8 bg-blue-50 rounded-lg p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-blue-900 mb-2 sm:mb-3">
            💡 Tips for editing your event
          </h3>
          <ul className="space-y-1.5 sm:space-y-2 text-blue-800 text-sm sm:text-base">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Customizing the auditorium creates a copy specific to this event</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Changes to the auditorium won't affect the original created by the owner</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>You can always reset to the original auditorium layout if needed</span>
            </li>
          </ul>
        </div>
      </div>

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
