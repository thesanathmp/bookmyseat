'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface PendingEvent {
  _id: string;
  name: string;
  date: string;
  description?: string;
  locationUrl?: string;
  createdBy: {
    user_id: string;
    user_role: string;
  };
  orgId: string;
  auditoriumId: string;
  image?: string;
  createdAt: string;
}

export default function PendingEventsPage() {
  const [pendingEvents, setPendingEvents] = useState<PendingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<PendingEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Mock data for demonstration
    const mockEvents: PendingEvent[] = [
      {
        _id: '1',
        name: 'Hyderabad Food & Music Festival',
        date: '2024-02-15T18:00:00Z',
        description: 'A vibrant celebration of food and music featuring local artists and traditional cuisine.',
        locationUrl: 'https://maps.google.com/hyderabad-convention-center',
        createdBy: { user_id: 'org1', user_role: 'ORGANISER' },
        orgId: 'org_festivo',
        auditoriumId: 'aud1',
        image: '/uploads/events/food-festival.jpg',
        createdAt: '2024-01-15T10:30:00Z'
      },
      {
        _id: '2', 
        name: 'Stand-up Night: South Specials',
        date: '2024-02-20T19:30:00Z',
        description: 'An evening of comedy featuring the best stand-up comedians from South India.',
        locationUrl: 'https://maps.google.com/comedy-club-bangalore',
        createdBy: { user_id: 'org2', user_role: 'ORGANISER' },
        orgId: 'org_skyline',
        auditoriumId: 'aud2',
        image: '/uploads/events/comedy-night.jpg',
        createdAt: '2024-01-18T14:20:00Z'
      },
      {
        _id: '3',
        name: 'AR Rahman Tribute Concert',
        date: '2024-02-25T20:00:00Z',
        description: 'A musical tribute to the legendary AR Rahman featuring his greatest hits performed by renowned artists.',
        locationUrl: 'https://maps.google.com/music-academy-chennai',
        createdBy: { user_id: 'org3', user_role: 'ORGANISER' },
        orgId: 'org_northstar',
        auditoriumId: 'aud3',
        image: '/uploads/events/ar-rahman-tribute.jpg',
        createdAt: '2024-01-20T09:15:00Z'
      },
      {
        _id: '4',
        name: 'Tech Innovators Summit 2024',
        date: '2024-03-01T09:00:00Z',
        description: 'A comprehensive technology conference featuring industry leaders, startups, and innovation showcases.',
        locationUrl: 'https://maps.google.com/tech-park-bangalore',
        createdBy: { user_id: 'org4', user_role: 'ORGANISER' },
        orgId: 'org_techsummit',
        auditoriumId: 'aud4',
        image: '/uploads/events/tech-summit.jpg',
        createdAt: '2024-01-22T16:45:00Z'
      },
      {
        _id: '5',
        name: 'Bollywood Beats Live',
        date: '2024-03-05T19:00:00Z',
        description: 'Experience the magic of Bollywood music with live performances of your favorite songs.',
        locationUrl: 'https://maps.google.com/bollywood-studio-mumbai',
        createdBy: { user_id: 'org5', user_role: 'ORGANISER' },
        orgId: 'org_bollywood',
        auditoriumId: 'aud5',
        image: '/uploads/events/bollywood-beats.jpg',
        createdAt: '2024-01-25T11:30:00Z'
      }
    ];
    
    setPendingEvents(mockEvents);
    setLoading(false);
  }, []);

  const fetchPendingEvents = async () => {
    // Mock implementation - no actual API call needed
    console.log('Mock: Fetching pending events');
  };

  const handleApprove = async (eventId: string) => {
    try {
      setActionLoading(true);
      
      // Mock implementation - simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('Mock: Approving event', eventId);

      // Remove from pending list
      setPendingEvents(prev => prev.filter(event => event._id !== eventId));
      setShowModal(false);
      setSelectedEvent(null);
      
      alert('Event approved successfully!');
    } catch (err) {
      console.error('Error approving event:', err);
      alert('Failed to approve event');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (eventId: string) => {
    try {
      setActionLoading(true);
      
      // Mock implementation - simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('Mock: Rejecting event', eventId);

      // Remove from pending list
      setPendingEvents(prev => prev.filter(event => event._id !== eventId));
      setShowModal(false);
      setSelectedEvent(null);
      
      alert('Event rejected successfully!');
    } catch (err) {
      console.error('Error rejecting event:', err);
      alert('Failed to reject event');
    } finally {
      setActionLoading(false);
    }
  };

  const openEventModal = (event: PendingEvent) => {
    setSelectedEvent(event);
    setShowModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-lg p-6">
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Pending Event Approvals</h1>
              <p className="text-gray-600">Review and approve events submitted by organisers</p>
            </div>
            <button
              onClick={() => router.push('/owner/dashboard')}
              className="text-gray-600 hover:text-gray-900"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchPendingEvents}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        ) : pendingEvents.length === 0 ? (
          <div className="bg-white rounded-lg p-12 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
            <p className="text-gray-600">No pending events for approval at the moment.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {pendingEvents.map((event) => (
              <div key={event._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                        <span>📅 {new Date(event.date).toLocaleDateString()}</span>
                        <span>👤 Organiser</span>
                        <span>🕒 {new Date(event.createdAt).toLocaleDateString()}</span>
                      </div>
                      {event.description && (
                        <p className="text-gray-700 mb-4">{event.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                        Pending Review
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-6">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEventModal(event)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        View Details
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleReject(event._id)}
                        disabled={actionLoading}
                        className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleApprove(event._id)}
                        disabled={actionLoading}
                        className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Event Details Modal */}
      {showModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Event Details</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Event Name</label>
                  <p className="text-gray-900">{selectedEvent.name}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Date</label>
                  <p className="text-gray-900">{new Date(selectedEvent.date).toLocaleDateString()}</p>
                </div>
                
                {selectedEvent.description && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Description</label>
                    <p className="text-gray-900">{selectedEvent.description}</p>
                  </div>
                )}
                
                {selectedEvent.locationUrl && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Location</label>
                    <a 
                      href={selectedEvent.locationUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {selectedEvent.locationUrl}
                    </a>
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Submitted</label>
                  <p className="text-gray-900">{new Date(selectedEvent.createdAt).toLocaleString()}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReject(selectedEvent._id)}
                  disabled={actionLoading}
                  className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200 disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApprove(selectedEvent._id)}
                  disabled={actionLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
