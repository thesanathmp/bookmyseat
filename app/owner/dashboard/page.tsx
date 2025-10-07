'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

const EventsByMonthChart = dynamic(() => import('../../../components/EventsByMonthChart'), { ssr: false });

export default function OwnerDashboard() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('overview');

  // Dummy data for graphs
  const monthlyEventsData = [
    { month: 'Jan', events: 12 },
    { month: 'Feb', events: 18 },
    { month: 'Mar', events: 25 },
    { month: 'Apr', events: 22 },
    { month: 'May', events: 30 },
    { month: 'Jun', events: 28 },
    { month: 'Jul', events: 35 },
    { month: 'Aug', events: 32 },
    { month: 'Sep', events: 28 },
    { month: 'Oct', events: 31 },
    { month: 'Nov', events: 26 },
    { month: 'Dec', events: 24 }
  ];

  const eventsRegisteredData = [
    { name: 'Concert', count: 45, color: 'bg-blue-500' },
    { name: 'Conference', count: 32, color: 'bg-green-500' },
    { name: 'Workshop', count: 28, color: 'bg-purple-500' },
    { name: 'Exhibition', count: 19, color: 'bg-orange-500' },
    { name: 'Sports', count: 15, color: 'bg-red-500' }
  ];

  const sidebarItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-glyphs/30/overview-pages-2.png" alt="overview-pages-2"/>
      )
    },
    {
      id: 'events',
      label: 'Events',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-filled/30/circus-tent.png" alt="circus-tent"/>
      )
    },
    {
      id: 'organisers',
      label: 'Organisers',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/material-rounded/30/conference-call.png" alt="conference-call"/>
      )
    },
    {
      id: 'food-items',
      label: 'Food Items',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-glyphs/30/food.png" alt="food"/>
      )
    },
    {
      id: 'auditoriums',
      label: 'Auditoriums',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-filled/100/auditorium--v1.png" alt="auditorium--v1"/>
      )
    }
  ];

  const handleSignOut = () => {
    localStorage.clear();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg z-30">
        <div className="p-3">
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="BookMySeat" width={158} height={52} />
          </div>
          
          <nav className="space-y-2">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeSection === item.id
                    ? 'bg-[#f09536] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="text-gray-700">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-red-600 hover:bg-red-50 transition-colors"
          >
            <img width="30" height="30" src="https://img.icons8.com/ios-glyphs/30/exit.png" alt="exit"/>
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Owner Dashboard</h1>
            <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
          </div>

          {/* Overview Section */}
          {activeSection === 'overview' && (
            <div className="space-y-8">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Events</p>
                      <p className="text-2xl font-bold text-gray-900">324</p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg">
                    <img width="30" height="100" src="https://img.icons8.com/ios-filled/30/circus-tent.png" alt="circus-tent"/>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Active Organisers</p>
                      <p className="text-2xl font-bold text-gray-900">48</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-lg">
                    <img width="30" height="100" src="https://img.icons8.com/material-rounded/30/conference-call.png" alt="conference-call"/>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                      <p className="text-2xl font-bold text-gray-900">12,847</p>
                    </div>
                    <div className="p-3 bg-purple-100 rounded-lg">
                    <img width="30" height="100" src="https://img.icons8.com/pastel-glyph/30/ticket.png" alt="ticket"/>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Revenue</p>
                      <p className="text-2xl font-bold text-gray-900">₹2.4M</p>
                    </div>
                    <div className="p-3 bg-orange-100 rounded-lg">
                    <img width="30" height="100" src="https://img.icons8.com/ios-filled/30/get-revenue.png" alt="get-revenue"/>
                    </div>
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left side: Pending lists */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Overview & Approvals</h3>
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold text-gray-800">Pending Organisers</h4>
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">4</span>
                      </div>
                      <ul className="space-y-2">
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Skyline Events Pvt Ltd</span>
                          <span className="text-xs text-gray-500">Applied 2d ago</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>North Star Productions</span>
                          <span className="text-xs text-gray-500">Applied 3d ago</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Festivo India</span>
                          <span className="text-xs text-gray-500">Applied 5d ago</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold text-gray-800">Pending Event Approvals</h4>
                        <span className="text-xs bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full">7</span>
                      </div>
                      <ul className="space-y-2">
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Hyderabad Food & Music Festival</span>
                          <span className="text-xs text-gray-500">By Festivo India</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Stand-up Night: South Specials</span>
                          <span className="text-xs text-gray-500">By Skyline Events</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>AR Rahman Tribute Concert</span>
                          <span className="text-xs text-gray-500">By North Star</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold text-gray-800">Recently Listed</h4>
                        <a className="text-xs text-[#f09536] hover:underline" href="#">View all</a>
                      </div>
                      <ul className="space-y-2">
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Bollywood Beats Live</span>
                          <span className="text-xs text-gray-500">Mumbai · 12 Oct</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Tech Innovators Summit</span>
                          <span className="text-xs text-gray-500">Delhi · 22 Oct</span>
                        </li>
                        <li className="flex items-center justify-between text-sm text-gray-700">
                          <span>Indie Music Jam</span>
                          <span className="text-xs text-gray-500">Bengaluru · 25 Oct</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Right side: Chart */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 lg:col-start-2">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Events by Month</h3>
                  <EventsByMonthChart data={monthlyEventsData} />
                </div>
              </div> 
            </div>
          )}

          {/* Other Sections */}
          {activeSection === 'events' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Events Management</h2>
              <p className="text-gray-600">Events management interface will be implemented here.</p>
            </div>
          )}

          {activeSection === 'organisers' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Organisers</h2>
              <p className="text-gray-600">Organiser management interface will be implemented here.</p>
            </div>
          )}

          {activeSection === 'food-items' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Food Items</h2>
              <p className="text-gray-600">Food items management interface will be implemented here.</p>
            </div>
          )}

          {activeSection === 'auditoriums' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Auditoriums</h2>
              <p className="text-gray-600">Auditorium management interface will be implemented here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}