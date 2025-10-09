'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface RecentEvent {
  _id: string;
  name: string;
  date: string;
  createdBy: {
    user_id: string;
    user_role: string;
  };
  orgId: string;
  status: string;
  createdAt: string;
}

interface RecentEventsShortcutProps {
  maxItems?: number;
  showViewAll?: boolean;
}

export default function RecentEventsShortcut({ 
  maxItems = 3, 
  showViewAll = true 
}: RecentEventsShortcutProps) {
  const [recentEvents, setRecentEvents] = useState<RecentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Mock data for recently listed events
    const mockEvents: RecentEvent[] = [
      {
        _id: '1',
        name: 'Bollywood Beats Live',
        date: '2024-03-05T19:00:00Z',
        createdBy: { user_id: 'org1', user_role: 'ORGANISER' },
        orgId: 'org_bollywood',
        status: 'APPROVED',
        createdAt: '2024-01-25T11:30:00Z'
      },
      {
        _id: '2', 
        name: 'Tech Innovators Summit 2024',
        date: '2024-03-01T09:00:00Z',
        createdBy: { user_id: 'org2', user_role: 'ORGANISER' },
        orgId: 'org_techsummit',
        status: 'APPROVED',
        createdAt: '2024-01-22T16:45:00Z'
      },
      {
        _id: '3',
        name: 'AR Rahman Tribute Concert',
        date: '2024-02-25T20:00:00Z',
        createdBy: { user_id: 'org3', user_role: 'ORGANISER' },
        orgId: 'org_northstar',
        status: 'APPROVED',
        createdAt: '2024-01-20T09:15:00Z'
      },
      {
        _id: '4',
        name: 'Stand-up Night: South Specials',
        date: '2024-02-20T19:30:00Z',
        createdBy: { user_id: 'org4', user_role: 'ORGANISER' },
        orgId: 'org_skyline',
        status: 'APPROVED',
        createdAt: '2024-01-18T14:20:00Z'
      },
      {
        _id: '5',
        name: 'Hyderabad Food & Music Festival',
        date: '2024-02-15T18:00:00Z',
        createdBy: { user_id: 'org5', user_role: 'ORGANISER' },
        orgId: 'org_festivo',
        status: 'APPROVED',
        createdAt: '2024-01-15T10:30:00Z'
      }
    ];
    
    setRecentEvents(mockEvents.slice(0, maxItems));
    setLoading(false);
  }, [maxItems]);

  const fetchRecentEvents = async () => {
    // Mock implementation - no actual API call needed
    console.log('Mock: Fetching recent events');
  };

  const handleEventClick = (eventId: string) => {
    router.push(`/owner/events/${eventId}`);
  };

  const handleViewAll = () => {
    router.push('/owner/events');
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="text-center text-red-600">
          <p className="text-sm">{error}</p>
          <button 
            onClick={fetchRecentEvents}
            className="mt-2 text-xs text-blue-600 hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recently Listed Events</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-[#f09536] px-2 py-0.5 rounded-full">
            {recentEvents.length}
          </span>
        </div>
      </div>

      {recentEvents.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">No recent events found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {recentEvents.map((event) => (
            <div
              key={event._id}
              onClick={() => handleEventClick(event._id)}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900 truncate">
                  {event.name}
                </h4>
                <p className="text-xs text-gray-500">
                  {new Date(event.date).toLocaleDateString()} • 
                  {new Date(event.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                  Listed
                </span>
                <svg 
                  className="w-4 h-4 text-gray-400" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M9 5l7 7-7 7" 
                  />
                </svg>
              </div>
            </div>
          ))}
        </div>
      )}

      {recentEvents.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={handleViewAll}
            className="w-full text-center text-sm text-[#f09536] hover:text-[#d4842a] font-medium"
          >
            View All Events →
          </button>
        </div>
      )}
    </div>
  );
}
