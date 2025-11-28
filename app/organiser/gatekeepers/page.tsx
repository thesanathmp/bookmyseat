'use client';

import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import OrganiserHeader from '@/components/OrganiserHeader';

interface Event {
  id: string;
  name: string;
  date: string;
  orgId: string;
}

interface GateKeeper {
  id: string;
  username: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function GateKeeperManagement() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [gateKeepers, setGateKeepers] = useState<GateKeeper[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGateKeeper, setNewGateKeeper] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchGateKeepers();
    }
  }, [selectedEventId]);

  const fetchEvents = async () => {
    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : '';
      if (!token) {
        setError('No authentication token found. Please log in to access this page.');
        return;
      }

      // Get organiser user ID from sessionStorage
      let organiserUserId = '';
      const orgUser = typeof window !== 'undefined' ? sessionStorage.getItem('orgUser') : null;
      if (orgUser) {
        try {
          const user = JSON.parse(orgUser);
          organiserUserId = user._id || user.id || '';
        } catch (error) {
          console.error('Error parsing orgUser:', error);
        }
      }

      if (!organiserUserId) {
        setError('Organiser ID not found. Please log in again.');
        return;
      }

      // Call organiser profile API which returns events for this organiser
      const apiUrl = `/api/owner/organiser/${organiserUserId}/profile`;
      const response = await fetch(apiUrl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Extract events from the response
        const eventsList = Array.isArray(data.events) ? data.events : [];
        // Normalize events to ensure they have 'id' property (map _id to id if needed)
        const normalizedEvents = eventsList.map((event: any) => ({
          ...event,
          id: event.id || event._id || '',
          name: event.name || '',
          date: event.date || event.eventDate || '',
          orgId: event.orgId || event.createdBy?.user_id || ''
        }));
        setEvents(normalizedEvents);
      } else if (response.status === 401) {
        setError('Unauthorized. Please login again.');
      } else {
        setError('Failed to load events');
      }
    } catch (error) {
      console.error('Error loading events:', error);
      setError('Failed to load events');
    }
  };

  const fetchGateKeepers = async () => {
    if (!selectedEventId) return;
    
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : '';
      const response = await fetch(`/api/organiser/gatekeepers?eventId=${selectedEventId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (response.ok) {
        const data = await response.json();
        setGateKeepers(data.gateKeepers || []);
      } else if (response.status === 401) {
        setError('Unauthorized. Please login again.');
      }
    } catch (error) {
      
    } finally {
      setLoading(false);
    }
  };

  const createGateKeeper = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedEventId) {
      setError('Please select an event first');
      return;
    }

    if (!newGateKeeper.username || !newGateKeeper.password) {
      setError('Username and password are required');
      return;
    }

    // Get the selected event to use its orgId
    const selectedEvent = events.find(event => event.id === selectedEventId);
    if (!selectedEvent) {
      setError('Selected event not found');
      return;
    }

    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : '';
      const response = await fetch('/api/organiser/gatekeepers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ...newGateKeeper,
          eventId: selectedEventId,
          orgId: selectedEvent.orgId || 'default-org' // Use event's orgId
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Gate keeper created successfully');
        setNewGateKeeper({ username: '', password: '' });
        setShowCreateForm(false);
        fetchGateKeepers();
      } else {
        if (response.status === 401) {
          setError('Unauthorized. Please login again.');
          return;
        }
        setError(data.error || 'Failed to create gate keeper');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    }
  };

  const updateGateKeeperStatus = async (gateKeeperId: string, status: string) => {
    const selectedEvent = events.find(event => event.id === selectedEventId);
    if (!selectedEvent) {
      setError('Selected event not found');
      return;
    }

    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : '';
      const response = await fetch(`/api/organiser/gatekeepers/${gateKeeperId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          status,
          orgId: selectedEvent.orgId || 'default-org'
        }),
      });

      if (response.ok) {
        setSuccess(`Gate keeper ${status.toLowerCase()} successfully`);
        fetchGateKeepers();
      } else {
        const data = await response.json();
        if (response.status === 401) {
          setError('Unauthorized. Please login again.');
          return;
        }
        setError(data.error || 'Failed to update gate keeper');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    }
  };

  const resetPassword = async (gateKeeperId: string) => {
    const newPassword = prompt('Enter new password:');
    if (!newPassword) return;

    const selectedEvent = events.find(event => event.id === selectedEventId);
    if (!selectedEvent) {
      setError('Selected event not found');
      return;
    }

    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : '';
      const response = await fetch(`/api/organiser/gatekeepers/${gateKeeperId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          password: newPassword,
          orgId: selectedEvent.orgId || 'default-org'
        }),
      });

      if (response.ok) {
        setSuccess('Password updated successfully');
      } else {
        const data = await response.json();
        if (response.status === 401) {
          setError('Unauthorized. Please login again.');
          return;
        }
        setError(data.error || 'Failed to update password');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <OrganiserHeader title="Manage Gatekeepers" subtitle="Create and assign gatekeepers to your events" />
      <div className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {error && (
          <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}

        {/* Event Selection */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Select Event</h2>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Choose an event...</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name} - {new Date(event.date).toLocaleDateString()}
              </option>
            ))}
          </select>
        </div>

        {selectedEventId && (
          <>
            {/* Create Gate Keeper */}
            <div className="bg-white shadow rounded-lg p-6 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium text-gray-900">Gate Keepers</h2>
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  disabled={gateKeepers.length >= 10}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  {showCreateForm ? 'Cancel' : 'Add Gate Keeper'}
                </button>
              </div>

              {gateKeepers.length >= 10 && (
                <div className="mb-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
                  Maximum limit of 10 gate keepers reached for this event.
                </div>
              )}

              {showCreateForm && (
                <form onSubmit={createGateKeeper} className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        value={newGateKeeper.username}
                        onChange={(e) => setNewGateKeeper({...newGateKeeper, username: e.target.value})}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        value={newGateKeeper.password}
                        onChange={(e) => setNewGateKeeper({...newGateKeeper, password: e.target.value})}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <button
                      type="submit"
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                    >
                      Create Gate Keeper
                    </button>
                  </div>
                </form>
              )}

              {/* Gate Keepers List */}
              {loading ? (
                <div className="text-center py-4">Loading...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Username
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Created
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {gateKeepers.map((gateKeeper) => (
                        <tr key={gateKeeper.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {gateKeeper.username}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              gateKeeper.status === 'ACTIVE' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {gateKeeper.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(gateKeeper.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <button
                              onClick={() => updateGateKeeperStatus(
                                gateKeeper.id, 
                                gateKeeper.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE'
                              )}
                              className={`${
                                gateKeeper.status === 'ACTIVE' 
                                  ? 'text-red-600 hover:text-red-900' 
                                  : 'text-green-600 hover:text-green-900'
                              }`}
                            >
                              {gateKeeper.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              onClick={() => resetPassword(gateKeeper.id)}
                              className="text-indigo-600 hover:text-indigo-900"
                            >
                              Reset Password
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {gateKeepers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No gate keepers found for this event.
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
}
