'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import RecentEventsShortcut from '@/components/RecentEventsShortcut';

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

  const [eventsDropdownOpen, setEventsDropdownOpen] = useState(false);
  const [organisersDropdownOpen, setOrganisersDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const organisersDropdownRef = useRef<HTMLDivElement>(null);
  const [organisers, setOrganisers] = useState<any[]>([]);
  const [organisersLoading, setOrganisersLoading] = useState(false);
  const [organisersError, setOrganisersError] = useState<string | null>(null);
  const [selectedOrganiserId, setSelectedOrganiserId] = useState<string | null>(null);
  const [organiserDetail, setOrganiserDetail] = useState<any | null>(null);
  const [organiserSaving, setOrganiserSaving] = useState(false);
  const [organiserDeleting, setOrganiserDeleting] = useState(false);

  // Mock data for unapproved events
  const unapprovedEvents = [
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

  // Close dropdown when clicking outside, but not when in dropdown submenu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        // Only close if we're not in a dropdown submenu
        if (activeSection !== 'unapproved-events' && activeSection !== 'event-priority') {
          setEventsDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeSection]);

  // Fetch organisers list when list section is active
  useEffect(() => {
    const fetchOrganisers = async () => {
      try {
        setOrganisersError(null);
        setOrganisersLoading(true);
        const ownerToken = typeof window !== 'undefined' ? localStorage.getItem('ownerToken') : null;
        const res = await fetch('/api/owner/organiser', {
          method: 'GET',
          headers: ownerToken ? { authorization: `Bearer ${ownerToken}` } : {},
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load organisers');
        }
        const data = await res.json();
        setOrganisers(Array.isArray(data?.user) ? data.user : []);
      } catch (e: any) {
        setOrganisersError(e.message || 'Error loading organisers');
      } finally {
        setOrganisersLoading(false);
      }
    };
    if (activeSection === 'organiser-list') {
      fetchOrganisers();
    }
  }, [activeSection]);

  // Fetch organiser detail when id set
  useEffect(() => {
    const fetchDetail = async () => {
      if (!selectedOrganiserId) return;
      try {
        setOrganiserDetail(null);
        const ownerToken = typeof window !== 'undefined' ? localStorage.getItem('ownerToken') : null;
        const res = await fetch(`/api/owner/organiser/${selectedOrganiserId}`, {
          headers: ownerToken ? { authorization: `Bearer ${ownerToken}` } : {},
        });
        const data = await res.json();
        setOrganiserDetail(data?.user || null);
      } catch {}
    };
    fetchDetail();
  }, [selectedOrganiserId]);

  // Close organisers dropdown when clicking outside, but not when in organiser submenu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (organisersDropdownRef.current && !organisersDropdownRef.current.contains(event.target as Node)) {
        if (activeSection !== 'organiser-create') {
          setOrganisersDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeSection]);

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
      ),
      hasDropdown: true,
      dropdownItems: [
        {
          label: 'Unapproved Events',
          action: () => setActiveSection('unapproved-events')
        },
        {
          label: 'Event Priority',
          action: () => setActiveSection('event-priority')
        }
      ]
    },
    {
      id: 'organisers',
      label: 'Organisers',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/material-rounded/30/conference-call.png" alt="conference-call"/>
      ),
      hasDropdown: true,
      dropdownItems: [
        {
          label: 'Create Organiser',
          action: () => setActiveSection('organiser-create')
        },
        {
          label: 'All Organisers',
          action: () => setActiveSection('organiser-list')
        }
      ]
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

  function OrganiserCreateForm() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [mobile, setMobile] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setMessage(null);
      setLoading(true);
      try {
        const ownerToken = typeof window !== 'undefined' ? localStorage.getItem('ownerToken') : null;
        if (!ownerToken) {
          setError('Please sign in as Owner to create an organiser.');
          return setLoading(false);
        }
        const res = await fetch('/api/owner/organiser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerToken ? { 'authorization': `Bearer ${ownerToken}` } : {})
          },
          body: JSON.stringify({
            organiser: {
              name,
              email,
              mobile,
              role: 'ORGANISER',
              password
            }
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Failed to create organiser');
        }
        setMessage(data?.message || 'Organiser created successfully');
        setName('');
        setEmail('');
        setMobile('');
        setPassword('');
      } catch (err: any) {
        setError(err.message || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
        {message && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3">{message}</div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{error}</div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="Organiser name"
              autoComplete="name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="organiser@example.com"
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
            <input
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="9876543210"
              autoComplete="tel"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="Set a strong password"
              autoComplete="new-password"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Minimum 8 characters recommended.</p>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60 shadow"
          >
            {loading ? 'Creating…' : 'Create Organiser'}
          </button>
        </div>
      </form>
    );
  }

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
              <div key={item.id} className="relative" ref={item.hasDropdown ? (item.id === 'events' ? dropdownRef : organisersDropdownRef) : null}>
                <button
                  onClick={() => {
                    if (item.hasDropdown) {
                      if (item.id === 'events') {
                        setEventsDropdownOpen(!eventsDropdownOpen);
                      } else if (item.id === 'organisers') {
                        setOrganisersDropdownOpen(!organisersDropdownOpen);
                      }
                    } else {
                      setActiveSection(item.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === item.id || 
                    (item.id === 'events' && (activeSection === 'unapproved-events' || activeSection === 'event-priority')) ||
                    (item.id === 'organisers' && (activeSection === 'organiser-create' || activeSection === 'organiser-list'))
                      ? 'bg-[#f09536] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-gray-700">{item.icon}</span>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  {item.hasDropdown && (
                    <svg 
                      className={`w-4 h-4 transition-transform ${ (item.id === 'events' ? eventsDropdownOpen : organisersDropdownOpen) ? 'rotate-180' : ''}`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </button>
                
                {/* Dropdown for Events */}
                {item.hasDropdown && item.id === 'events' && eventsDropdownOpen && (
                  <div className="ml-4 mt-2 space-y-1">
                    {item.dropdownItems?.map((dropdownItem, index) => (
                      <div key={index} className="relative">
                        {/* Vertical line indicator */}
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-300"></div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dropdownItem.action();
                            // Don't close dropdown when clicking on dropdown items
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2 text-sm rounded-lg transition-colors ml-2 ${
                            (dropdownItem.label === 'Unapproved Events' && activeSection === 'unapproved-events') ||
                            (dropdownItem.label === 'Event Priority' && activeSection === 'event-priority')
                              ? 'bg-[#f09536] text-white' 
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          <span>{dropdownItem.label}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dropdown for Organisers */}
                {item.hasDropdown && item.id === 'organisers' && organisersDropdownOpen && (
                  <div className="ml-4 mt-2 space-y-1">
                    {item.dropdownItems?.map((dropdownItem, index) => (
                      <div key={index} className="relative">
                        <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-300"></div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dropdownItem.action();
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2 text-sm rounded-lg transition-colors ml-2 ${
                            (dropdownItem.label === 'Create Organiser' && activeSection === 'organiser-create') ||
                            (dropdownItem.label === 'All Organisers' && activeSection === 'organiser-list')
                              ? 'bg-[#f09536] text-white' 
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          <span>{dropdownItem.label}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
          {activeSection !== 'unapproved-events' && activeSection !== 'event-priority' && activeSection !== 'organiser-create' && activeSection !== 'organiser-list' && (
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Hi, Ownername</h1>
              <p className="text-gray-600">Welcome back! Here's what's happening with your platform.</p>
            </div>
          )}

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
                <RecentEventsShortcut maxItems={3} showViewAll={true} />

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

          {/* Event Priority Section */}
          {activeSection === 'event-priority' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Event Priority Management</h2>
                <p className="text-gray-600 mb-6">Set and manage event priorities for better visibility and promotion</p>
                
                <div className="grid gap-6">
                  {unapprovedEvents.map((event) => (
                    <div key={event._id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.name}</h3>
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
                          <select className="text-sm border border-gray-300 rounded-lg px-3 py-1 bg-white">
                            <option value="low">Low Priority</option>
                            <option value="medium" selected>Medium Priority</option>
                            <option value="high">High Priority</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between mt-6">
                        <div className="flex items-center gap-3">
                          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                            View Details
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <button className="px-4 py-2 text-sm font-medium text-white bg-[#f09536] rounded-lg hover:bg-orange-600">
                            Update Priority
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Create Organiser Section */}
          {activeSection === 'organiser-create' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Create Organiser</h2>
                <p className="text-gray-600 mb-6">Add organiser credentials so they can log in</p>

                <OrganiserCreateForm />
              </div>
            </div>
          )}
          {/* Organiser List Section */}
          {activeSection === 'organiser-list' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">All Organisers</h2>
                  <p className="text-gray-600 text-sm">View and manage organisers created on the platform</p>
                </div>

                {organisersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                      <p className="text-gray-600 text-sm">Loading organisers…</p>
                    </div>
                  </div>
                ) : organisersError ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{organisersError}</div>
                ) : organisers.length === 0 ? (
                  <p className="text-gray-600">No organisers found.</p>
                ) : (
                  <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                    {organisers.map((o: any) => (
                      <div key={o._id || o.id} className="border border-gray-200 rounded-xl p-4 flex items-center justify-between bg-white hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-full bg-orange-50 flex items-center justify-center text-sm font-medium text-orange-700 border border-orange-100">
                            {(o.name || o.email || '?').toString().slice(0,1).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{o.name || o.email}</div>
                            <div className="text-sm text-gray-600">Email: {o.email}</div>
                            <div className="text-xs text-gray-500">Mobile: {o.mobile}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full border ${ (o.status || 'ACTIVE') === 'ACTIVE' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-400 text-gray-700 border-gray-200'}`}>{o.status || 'ACTIVE'}</span>
                          <button onClick={() => setSelectedOrganiserId((o._id || o.id)?.toString?.() || o._id || o.id)} className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50">Edit</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Unapproved Events Section */}
          {activeSection === 'unapproved-events' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Unapproved Events</h2>
                <p className="text-gray-600 mb-6">Review and approve events submitted by organisers</p>
                
                {unapprovedEvents.length === 0 ? (
                  <div className="text-center py-12">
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
                    {unapprovedEvents.map((event) => (
                      <div key={event._id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.name}</h3>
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
                            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                              View Details
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <button className="px-4 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200">
                              Reject
                            </button>
                            <button className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
                              Approve
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Right Sidebar: Edit Organiser */}
          {selectedOrganiserId && (
            <div className="fixed inset-0 z-50">
              {/* backdrop */}
              <div className="absolute inset-0 bg-black/30" onClick={() => setSelectedOrganiserId(null)}></div>
              {/* drawer */}
              <div className="absolute right-0 top-0 h-full w-full sm:w-[420px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Edit Organiser</h3>
                    <p className="text-gray-500 text-sm">Update organiser details</p>
                  </div>
                  <button className="text-gray-500 hover:text-gray-700" onClick={() => setSelectedOrganiserId(null)}>✕</button>
                </div>
                <div className="p-4 space-y-4 overflow-auto">
                  {!organiserDetail ? (
                    <p className="text-gray-600">Loading…</p>
                  ) : (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                        <input className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" value={organiserDetail.name || ''} onChange={(e) => setOrganiserDetail({ ...organiserDetail, name: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <input type="email" className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" value={organiserDetail.email || ''} onChange={(e) => setOrganiserDetail({ ...organiserDetail, email: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
                        <input className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" value={organiserDetail.mobile || ''} onChange={(e) => setOrganiserDetail({ ...organiserDetail, mobile: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                        <select className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" value={organiserDetail.status || 'ACTIVE'} onChange={(e) => setOrganiserDetail({ ...organiserDetail, status: e.target.value })}>
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="DISABLED">DISABLED</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <input type="password" className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" placeholder="Leave blank to keep same" onChange={(e) => setOrganiserDetail({ ...organiserDetail, password: e.target.value })} />
                        <p className="text-xs text-gray-500 mt-1">If empty, existing password will remain unchanged.</p>
                      </div>
                    </>
                  )}
                </div>
                <div className="p-4 border-t mt-auto flex items-center justify-between">
                  <button disabled={organiserDeleting} onClick={async () => {
                    try {
                      setOrganiserDeleting(true);
                      const ownerToken = typeof window !== 'undefined' ? localStorage.getItem('ownerToken') : null;
                      const res = await fetch(`/api/owner/organiser/${selectedOrganiserId}`, { method: 'DELETE', headers: ownerToken ? { authorization: `Bearer ${ownerToken}` } : {} });
                      if (res.ok) {
                        setOrganisers((prev) => prev.filter((x) => ((x._id || x.id)?.toString?.() || x._id || x.id) !== selectedOrganiserId));
                        setSelectedOrganiserId(null);
                      }
                    } finally {
                      setOrganiserDeleting(false);
                    }
                  }} className="px-4 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60">{organiserDeleting ? 'Deleting…' : 'Delete'}</button>
                  <div className="space-x-2">
                    <button className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50" onClick={() => setSelectedOrganiserId(null)}>Cancel</button>
                    <button disabled={organiserSaving || !organiserDetail} onClick={async () => {
                      if (!organiserDetail) return;
                      try {
                        setOrganiserSaving(true);
                        const ownerToken = typeof window !== 'undefined' ? localStorage.getItem('ownerToken') : null;
                        const payload = { organiser: { email: organiserDetail.email, name: organiserDetail.name, role: 'ORGANISER', mobile: organiserDetail.mobile, password: organiserDetail.password || 'Temp1234', status: organiserDetail.status || 'ACTIVE' } };
                        const res = await fetch(`/api/owner/organiser/${selectedOrganiserId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(ownerToken ? { authorization: `Bearer ${ownerToken}` } : {}) }, body: JSON.stringify(payload) });
                        if (res.ok) {
                          setOrganisers((prev) => prev.map((x) => (((x._id || x.id)?.toString?.() || x._id || x.id) === selectedOrganiserId ? { ...x, ...organiserDetail } : x)));
                          setSelectedOrganiserId(null);
                        }
                      } finally {
                        setOrganiserSaving(false);
                      }
                    }} className="px-4 py-2 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60">{organiserSaving ? 'Saving…' : 'Save'}</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}