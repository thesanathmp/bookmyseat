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
  onNavigateToManageEvents?: () => void;
  navigateToEditPage?: boolean; // If true, navigate to edit-event page instead
}

export default function RecentEventsShortcut({ 
  maxItems = 3, 
  showViewAll = true,
  onNavigateToManageEvents,
  navigateToEditPage = false
}: RecentEventsShortcutProps) {
  const [recentEvents, setRecentEvents] = useState<RecentEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      try {
        setError(null);
        setLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
        const token = ownerToken || orgToken;
        const headers = token ? { authorization: `Bearer ${token}` } : {} as any;
        const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
        const res = await fetch(`${base}/api/events`, { headers });
        if (!res.ok) {
          const data = await res.json().catch(()=>({}));
          throw new Error(data?.error || 'Failed to load events');
        }
        const data = await res.json();
        const arr: RecentEvent[] = Array.isArray(data) ? data : [];
        const pending = arr
          .filter((e: any) => !e.isApproved && e.status !== 'APPROVED')
          .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, maxItems);
        setRecentEvents(pending as any);
      } catch (e: any) {
        setError(e.message || 'Failed to load events');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [maxItems]);

  const fetchRecentEvents = async () => {
    // retry
    const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
    const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
    const token = ownerToken || orgToken;
    const headers = token ? { authorization: `Bearer ${token}` } : {} as any;
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
    try {
      setError(null);
      setLoading(true);
      const res = await fetch(`${base}/api/events`, { headers });
      if (!res.ok) throw new Error('Failed to load events');
      const data = await res.json();
      const arr: RecentEvent[] = Array.isArray(data) ? data : [];
      const pending = arr
        .filter((e: any) => !e.isApproved && e.status !== 'APPROVED')
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, maxItems);
      setRecentEvents(pending as any);
    } catch (e: any) {
      setError(e.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (eventId: string) => {
    // If navigateToEditPage is true, navigate to edit-event page
    if (navigateToEditPage) {
      router.push(`/organiser/edit-event`);
      // Store the event ID in sessionStorage so the edit page can open it
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('editEventId', eventId);
      }
      return;
    }
    
    // Navigate to manage events section instead of external route
    if (onNavigateToManageEvents) {
      onNavigateToManageEvents();
    }
  };

  const handleViewAll = () => {
    // Navigate to manage events section instead of external route
    if (onNavigateToManageEvents) {
      onNavigateToManageEvents();
    }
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
        <h3 className="text-lg font-semibold text-gray-900">Pending Events</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-[#f09536] px-2 py-0.5 rounded-full">
            {recentEvents.length}
          </span>
        </div>
      </div>

      {recentEvents.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">No pending events found</p>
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
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                  Pending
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
