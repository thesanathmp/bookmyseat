
'use client';
import React, { useEffect, useState } from 'react';

export default function CreateEvent() {
  const [auditoriums, setAuditoriums] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [auditoriumId, setAuditoriumId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadAuditoriums() {
      try {
        const token = localStorage.getItem('orgToken');
        if (!token) {
          setError('No authentication token found');
          return;
        }

        const response = await fetch('/api/auditoriums', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setAuditoriums(data);
        } else {
          setError('Failed to load auditoriums');
        }
      } catch (error) {
        
        setError('Failed to load auditoriums');
      }
    }
    loadAuditoriums();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, date, auditoriumId })
      });

      if (response.ok) {
        alert('Event created successfully!');
        window.location.href = '/organiser/events';
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create event');
      }
    } catch (error) {
      
      setError('Failed to create event');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-2 sm:p-4 md:p-6">
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <div className="mb-4 sm:mb-6">
          <a
            href="/organiser/events"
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
            Create New Event
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Set up your event details and select an auditorium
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
              <select
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
                value={auditoriumId}
                onChange={(e) => setAuditoriumId(e.target.value)}
                required
              >
                <option value="">Choose an auditorium</option>
                {auditoriums.map((auditorium) => (
                  <option key={auditorium._id || auditorium.id} value={auditorium._id || auditorium.id}>
                    {auditorium.name}
                  </option>
                ))}
              </select>
              {auditoriums.length === 0 && (
                <p className="text-xs sm:text-sm text-gray-500 mt-2">
                  No auditoriums available. <a href="/organiser/visual-editor" className="text-blue-600 hover:underline">Create one first</a>
                </p>
              )}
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
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <span>Create Event</span>
                  </>
                )}
              </button>
              
              <a
                href="/organiser/events"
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
            💡 Tips for creating a great event
          </h3>
          <ul className="space-y-1.5 sm:space-y-2 text-blue-800 text-sm sm:text-base">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Choose a descriptive name that clearly indicates what the event is about</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Set the date and time well in advance to allow for proper planning</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600">•</span>
              <span>Make sure your auditorium is properly configured before creating events</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
