
'use client';
import React, { useEffect, useState } from 'react';
import SeatMap from '@/components/SeatMap';

export default function SeatGroupsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [eventId, setEventId] = useState('');
  const [audRows, setAudRows] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadEvents() {
      try {
        const token = localStorage.getItem('orgToken');
        if (!token) {
          setError('No authentication token found');
          setLoading(false);
          return;
        }

        const response = await fetch('/api/events', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          setEvents(Array.isArray(data) ? data : []);
        } else {
          setError('Failed to load events');
        }
      } catch (error) {
        console.error('Error loading events:', error);
        setError('Failed to load events');
      } finally {
        setLoading(false);
      }
    }
    loadEvents();
  }, []);

  useEffect(() => {
    async function loadEventData() {
      if (!eventId) {
        setAudRows([]);
        setGroups([]);
        return;
      }

      try {
        const token = localStorage.getItem('orgToken');
        if (!token) return;

        // Load auditorium data
        const audResponse = await fetch(`/api/events/${eventId}/auditorium`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (audResponse.ok) {
          const audData = await audResponse.json();
          setAudRows(audData.rows || []);
        }

        // Load groups data
        const groupsResponse = await fetch(`/api/events/${eventId}/groups`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (groupsResponse.ok) {
          const groupsData = await groupsResponse.json();
          setGroups(Array.isArray(groupsData) ? groupsData : []);
        }
      } catch (error) {
        console.error('Error loading event data:', error);
      }
    }
    loadEventData();
  }, [eventId]);

  const toggle = (id: string) => setSelected(prev => 
    prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
  );

  async function addGroup() {
    const name = prompt('Group name (e.g., Gold)') || '';
    const price = Number(prompt('Price per seat') || '0');
    
    if (!name || !price) return;

    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        return;
      }

      const response = await fetch(`/api/events/${eventId}/groups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, price, seats: selected })
      });

      if (response.ok) {
        setSelected([]);
        // Reload groups
        const groupsResponse = await fetch(`/api/events/${eventId}/groups`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (groupsResponse.ok) {
          const groupsData = await groupsResponse.json();
          setGroups(Array.isArray(groupsData) ? groupsData : []);
        }
      } else {
        alert('Failed to create group');
      }
    } catch (error) {
      console.error('Error creating group:', error);
      alert('Failed to create group');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading events...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <a href="/organiser/login" className="text-blue-600 hover:underline">Please log in again</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Seat Groups Management
          </h1>
          <p className="text-gray-600">
            Create and manage seat groups for your events
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Seat Mapping Section */}
          <div className="bg-white p-6 rounded-xl shadow-lg md:col-span-2">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Seat Mapping</h3>
            
            {/* Event Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Event
              </label>
              <select 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
                value={eventId} 
                onChange={e => setEventId(e.target.value)}
              >
                <option value="">Choose an event</option>
                {events.map((event: any) => (
                  <option key={event._id || event.id} value={event._id || event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Seat Map */}
            {audRows.length > 0 && (
              <SeatMap 
                rows={audRows} 
                booked={[]} 
                groups={groups} 
                selected={selected} 
                onToggle={toggle} 
              />
            )}

            {/* Create Group Button */}
            <button 
              className="mt-6 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 flex items-center space-x-2"
              onClick={addGroup} 
              disabled={!selected.length || !eventId}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>Create Group from Selected ({selected.length} seats)</span>
            </button>
          </div>

          {/* Groups Section */}
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Seat Groups</h3>
            
            {groups.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="text-gray-500">No groups created yet</p>
                <p className="text-sm text-gray-400 mt-1">Select seats and create a group</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {groups.map((group: any) => (
                  <li key={group._id || group.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium text-gray-900">{group.name}</h4>
                        <p className="text-sm text-gray-600">₹{group.price} per seat</p>
                      </div>
                      <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full">
                        {group.seats.length} seats
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
