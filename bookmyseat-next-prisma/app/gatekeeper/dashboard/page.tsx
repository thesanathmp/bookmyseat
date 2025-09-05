'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface GateKeeperData {
  gateKeeper: {
    id: string;
    username: string;
    eventId: string;
    orgId: string;
  };
  event: {
    id: string;
    name: string;
    date: string;
    auditoriumId: string;
  };
}

interface BookingStats {
  totalBookings: number;
  totalSeats: number;
  totalRevenue: number;
  paidBookings: number;
  pendingBookings: number;
}

export default function GateKeeperDashboard() {
  const [gateKeeperData, setGateKeeperData] = useState<GateKeeperData | null>(null);
  const [bookingStats, setBookingStats] = useState<BookingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('gatekeeper_token');
    const data = localStorage.getItem('gatekeeper_data');

    if (!token || !data) {
      router.push('/gatekeeper/login');
      return;
    }

    try {
      const parsedData = JSON.parse(data);
      setGateKeeperData(parsedData);
      fetchBookingStats(parsedData.event.id);
    } catch (error) {
      console.error('Error parsing gate keeper data:', error);
      router.push('/gatekeeper/login');
    }
  }, [router]);

  const fetchBookingStats = async (eventId: string) => {
    try {
      const response = await fetch(`/api/events/${eventId}/stats`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('gatekeeper_token')}`
        }
      });

      if (response.ok) {
        const stats = await response.json();
        setBookingStats(stats);
      }
    } catch (error) {
      console.error('Error fetching booking stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('gatekeeper_token');
    localStorage.removeItem('gatekeeper_data');
    router.push('/gatekeeper/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!gateKeeperData) {
    return null;
  }

  const eventDate = new Date(gateKeeperData.event.date);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Gate Keeper Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {gateKeeperData.gateKeeper.username}
              </span>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Event Information */}
          <div className="bg-white overflow-hidden shadow rounded-lg mb-6">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Event Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Event Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{gateKeeperData.event.name}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Event Date</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {eventDate.toLocaleDateString()} at {eventDate.toLocaleTimeString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Event ID</dt>
                  <dd className="mt-1 text-sm text-gray-900">{gateKeeperData.event.id}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Auditorium ID</dt>
                  <dd className="mt-1 text-sm text-gray-900">{gateKeeperData.event.auditoriumId}</dd>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Statistics */}
          {bookingStats && (
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">Booking Statistics</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <dt className="text-sm font-medium text-blue-600">Total Bookings</dt>
                    <dd className="mt-1 text-2xl font-semibold text-blue-900">
                      {bookingStats.totalBookings}
                    </dd>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <dt className="text-sm font-medium text-green-600">Total Seats</dt>
                    <dd className="mt-1 text-2xl font-semibold text-green-900">
                      {bookingStats.totalSeats}
                    </dd>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <dt className="text-sm font-medium text-purple-600">Total Revenue</dt>
                    <dd className="mt-1 text-2xl font-semibold text-purple-900">
                      ₹{bookingStats.totalRevenue.toLocaleString()}
                    </dd>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <dt className="text-sm font-medium text-yellow-600">Paid Bookings</dt>
                    <dd className="mt-1 text-2xl font-semibold text-yellow-900">
                      {bookingStats.paidBookings}
                    </dd>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <dt className="text-sm font-medium text-red-600">Pending Bookings</dt>
                    <dd className="mt-1 text-2xl font-semibold text-red-900">
                      {bookingStats.pendingBookings}
                    </dd>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Scan Tickets Button */}
          <div className="bg-white overflow-hidden shadow rounded-lg mt-6">
            <div className="px-4 py-5 sm:p-6 text-center">
              <button
                onClick={() => router.push(`/gatekeeper/scan?eventId=${gateKeeperData.event.id}`)}
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-lg text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Scan Tickets
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}