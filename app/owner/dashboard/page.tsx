'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import RecentEventsShortcut from '@/components/RecentEventsShortcut';
import GoogleMapsLocationPicker from '@/components/GoogleMapsLocationPicker';
import AuthExpiredModal from '@/components/AuthExpiredModal';
import { authenticatedFetch } from '@/lib/api-utils';
import { LocationData } from '@/types/location';
const EventsByMonthChart = dynamic(
  () => import('@/components/EventsByMonthChart').catch((err) => {
    console.error('Failed to load EventsByMonthChart:', err);
    // Return a fallback component
    return { default: () => <div className="w-full h-80 flex items-center justify-center"><div className="text-red-500">Failed to load chart. Please refresh the page.</div></div> };
  }),
  { 
    ssr: false,
    loading: () => <div className="w-full h-80 flex items-center justify-center"><div className="text-gray-500">Loading chart...</div></div>,
  }
);
const OwnerVisualEditor = dynamic(() => import('../../organiser/visual-editor/page'), { ssr: false });

export default function OwnerDashboard() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('overview');
  const [ownerName, setOwnerName] = useState<string>('');

  // Overview metrics state (real API)
  const [overviewTotalEvents, setOverviewTotalEvents] = useState<number | null>(null);
  const [overviewActiveOrganisers, setOverviewActiveOrganisers] = useState<number | null>(null);
  const [overviewTotalBookings, setOverviewTotalBookings] = useState<number | null>(null);
  const [overviewRevenue, setOverviewRevenue] = useState<number | null>(null);
  const [overviewMonthlyEventsData, setOverviewMonthlyEventsData] = useState<{ month: string; events: number; }[]>([]);

  const eventsRegisteredData = [
    { name: 'Concert', count: 45, color: 'bg-blue-500' },
    { name: 'Conference', count: 32, color: 'bg-green-500' },
    { name: 'Workshop', count: 28, color: 'bg-purple-500' },
    { name: 'Exhibition', count: 19, color: 'bg-orange-500' },
    { name: 'Sports', count: 15, color: 'bg-red-500' }
  ];

  const [eventsDropdownOpen, setEventsDropdownOpen] = useState(false);
  const [organisersDropdownOpen, setOrganisersDropdownOpen] = useState(false);
  const [foodDropdownOpen, setFoodDropdownOpen] = useState(false);
  const [auditoriumsDropdownOpen, setAuditoriumsDropdownOpen] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const organisersDropdownRef = useRef<HTMLDivElement>(null);
  const foodsDropdownRef = useRef<HTMLDivElement>(null);
  const auditoriumsDropdownRef = useRef<HTMLDivElement>(null);
  const [organisers, setOrganisers] = useState<any[]>([]);
  const [organisersLoading, setOrganisersLoading] = useState(false);
  const [organisersError, setOrganisersError] = useState<string | null>(null);
  const [selectedOrganiserId, setSelectedOrganiserId] = useState<string | null>(null);
  const [organiserDetail, setOrganiserDetail] = useState<any | null>(null);
  const [organiserSaving, setOrganiserSaving] = useState(false);
  const [organiserDeleting, setOrganiserDeleting] = useState(false);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [allEventsLoading, setAllEventsLoading] = useState(false);
  const [allEventsError, setAllEventsError] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [viewEventId, setViewEventId] = useState<string | null>(null);
  const [viewEventDetail, setViewEventDetail] = useState<any | null>(null);
  const [viewingImage, setViewingImage] = useState<{ url: string; type: 'vertical' | 'horizontal' } | null>(null);
  const [eventDetail, setEventDetail] = useState<any | null>(null);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventDeleting, setEventDeleting] = useState(false);
  const [editSelectedLocation, setEditSelectedLocation] = useState<LocationData | null>(null);
  const [editShowLocationPicker, setEditShowLocationPicker] = useState(false);
  const [editOrganisers, setEditOrganisers] = useState<any[]>([]);
  const [editOrganisersLoading, setEditOrganisersLoading] = useState(false);
  const [editSelectedOrganisers, setEditSelectedOrganisers] = useState<string[]>([]);
  const [editDistricts, setEditDistricts] = useState<any[]>([]);
  const [editDistrictsLoading, setEditDistrictsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<any | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [eventToReject, setEventToReject] = useState<any | null>(null);
  const [rejectionFeedback, setRejectionFeedback] = useState('');
  const [rejectingEvent, setRejectingEvent] = useState(false);
  const [priorityEvents, setPriorityEvents] = useState<any[]>([]);
  const [priorityEventsLoading, setPriorityEventsLoading] = useState(false);
  const [priorityEventsError, setPriorityEventsError] = useState<string | null>(null);
  const [settingPriority, setSettingPriority] = useState<string | null>(null);
  const [eventsFilter, setEventsFilter] = useState<'all' | 'approved' | 'unapproved'>('all');
  const [eventsSearch, setEventsSearch] = useState('');
  const [foodItems, setFoodItems] = useState<any[]>([]);
  const [foodItemsLoading, setFoodItemsLoading] = useState(false);
  const [foodItemsError, setFoodItemsError] = useState<string | null>(null);
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [foodCategoryFilter, setFoodCategoryFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [auditoriums, setAuditoriums] = useState<any[]>([]);
  const [auditoriumsLoading, setAuditoriumsLoading] = useState(false);
  const [auditoriumsError, setAuditoriumsError] = useState<string | null>(null);
  const [auditoriumEditOpen, setAuditoriumEditOpen] = useState(false);
  const [auditoriumEditing, setAuditoriumEditing] = useState(false);
  const [auditoriumEditDraft, setAuditoriumEditDraft] = useState<any | null>(null);
  const [auditoriumEditData, setAuditoriumEditData] = useState<any | null>(null);
  const [deletingAuditoriumId, setDeletingAuditoriumId] = useState<string | null>(null);
  const [foodEditModalOpen, setFoodEditModalOpen] = useState(false);
  const [foodEditing, setFoodEditing] = useState(false);
  const [foodDeletingId, setFoodDeletingId] = useState<string | null>(null);
  const [foodEditDraft, setFoodEditDraft] = useState<any | null>(null);
  const [selectedEventForFood, setSelectedEventForFood] = useState<string | null>(null);
  const [selectedFoodItems, setSelectedFoodItems] = useState<string[]>([]);
  const [foodAssignmentLoading, setFoodAssignmentLoading] = useState(false);
  const [foodAssignmentError, setFoodAssignmentError] = useState<string | null>(null);
  const [eventAssignedFood, setEventAssignedFood] = useState<string[]>([]);
  const [refreshingAfterOperation, setRefreshingAfterOperation] = useState(false);
  
  // Posts management state
  const [selectedEventForPosts, setSelectedEventForPosts] = useState<string | null>(null);
  const [eventPosts, setEventPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [createPostLoading, setCreatePostLoading] = useState(false);
  const [postFormData, setPostFormData] = useState({
    description: '',
    image: null as File | null
  });

  // Priority modal state
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [selectedEventForPriority, setSelectedEventForPriority] = useState<any | null>(null);
  const [targetPriority, setTargetPriority] = useState<number>(1);

  // Add edit image states
  const [editVerticalImage, setEditVerticalImage] = useState<File | null>(null);
  const [editHorizontalImage, setEditHorizontalImage] = useState<File | null>(null);
  const [editVerticalImagePreview, setEditVerticalImagePreview] = useState<string | null>(null);
  const [editHorizontalImagePreview, setEditHorizontalImagePreview] = useState<string | null>(null);
  const editVerticalImageInputRef = useRef<HTMLInputElement>(null);
  const editHorizontalImageInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside, but not when in dropdown submenu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        // Only close if we're not in a dropdown submenu
        if (activeSection !== 'event-priority') {
          setEventsDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeSection]);

  // Fetch notifications from API
  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      if (!ownerToken) return;

      const res = await authenticatedFetch('/api/notification');
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notification) ? data.notification : []);
        setUnreadCount(data.unreadcount || 0);
      } else {
        console.error('Failed to load notifications');
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  // Mark all notifications as read
  const markNotificationsAsRead = async () => {
    try {
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      if (!ownerToken) return;

      const res = await authenticatedFetch('/api/notification', {
        method: 'PUT'
      });
      
      if (res.ok) {
        // Update local state to reflect read status
        setNotifications(prev => prev.map(notif => ({ ...notif, isread: true })));
        setUnreadCount(0);
      } else {
        console.error('Failed to mark notifications as read');
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    }
  };

  // Load notifications when component mounts to show unread count
  useEffect(() => {
    const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
    if (ownerToken) {
      loadNotifications();
    }
  }, []);

  // Load notifications and mark as read when dropdown opens
  useEffect(() => {
    if (showNotificationDropdown) {
      const markAsRead = async () => {
        await loadNotifications();
        // Mark notifications as read after loading them
        await markNotificationsAsRead();
      };
      markAsRead();
    }
  }, [showNotificationDropdown]);

  // Fetch overview metrics
  useEffect(() => {
    const loadOverview = async () => {
      try {
        setOverviewError(null);
        setOverviewLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        
        if (!ownerToken) {
          setOverviewError('No authentication token found');
          return;
        }

        const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
        const eventsReq = authenticatedFetch(`${base}/api/events`, { 
          headers: { Authorization: `Bearer ${ownerToken}` } 
        });
        const orgReq = authenticatedFetch(`${base}/api/owner/organiser`, { 
          headers: { Authorization: `Bearer ${ownerToken}` } 
        });
        const bookingsReq = authenticatedFetch(`${base}/api/bookings`, { 
          headers: { Authorization: `Bearer ${ownerToken}` } 
        });

        const [eventsRes, orgRes, bookingsRes] = await Promise.all([eventsReq, orgReq, bookingsReq]);
        const [eventsJson, orgJson, bookingsJson] = await Promise.all([
          eventsRes.ok ? eventsRes.json() : Promise.resolve([]),
          orgRes.ok ? orgRes.json() : Promise.resolve({ user: [] }),
          bookingsRes.ok ? bookingsRes.json() : Promise.resolve([]),
        ]);

        const eventsArr = Array.isArray(eventsJson) ? eventsJson : [];
        const organisersArr = Array.isArray(orgJson?.user) ? orgJson.user : [];
        const bookingsArr = Array.isArray(bookingsJson) ? bookingsJson : [];

        setOverviewTotalEvents(eventsArr.length);
        setOverviewActiveOrganisers(organisersArr.length);
        setOverviewTotalBookings(bookingsArr.length);

        // Revenue best-effort: try common fields
        const revenue = bookingsArr.reduce((sum: number, b: any) => {
          const v = Number(b?.totalAmount ?? b?.amount ?? b?.price ?? 0);
          return sum + (isNaN(v) ? 0 : v);
        }, 0);
        setOverviewRevenue(revenue);

        // Owner name: decode from JWT if present (base64url)
        if (ownerToken) {
          try {
            const parts = ownerToken.split('.');
            if (parts.length === 3) {
              const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
              const jsonStr = decodeURIComponent(
                atob(base64)
                  .split('')
                  .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                  .join('')
              );
              const payload = JSON.parse(jsonStr || '{}');
              const nm = String(payload?.name || payload?.ownerName || payload?.owner_name || payload?.username || '').trim();
              if (nm) {
                setOwnerName(nm);
              } else if (payload?.email) {
                setOwnerName(String(payload.email));
              } else {
                setOwnerName('Owner');
              }
            }
          } catch {
            setOwnerName(prev => prev || 'Owner');
          }
        } else {
          setOwnerName(prev => prev || 'Owner');
        }

        // Monthly events chart from event dates
        const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const counts = new Array(12).fill(0);
        eventsArr.forEach((e: any) => {
          const d = e?.date ? new Date(e.date) : null;
          if (d && !isNaN(d.getTime())) {
            counts[d.getMonth()] += 1;
          }
        });
        setOverviewMonthlyEventsData(monthNames.map((m, idx) => ({ month: m, events: counts[idx] })));
      } catch (e: any) {
        console.error('Overview loading error:', e);
        if (e.message === 'Authentication expired') {
          // The auth:expired event will be dispatched by authenticatedFetch
          setOverviewError('Session expired. Please sign in again.');
        } else {
          setOverviewError(e.message || 'Failed to load overview');
        }
      } finally {
        setOverviewLoading(false);
      }
    };
    if (activeSection === 'overview') {
      loadOverview();
    }
  }, [activeSection]);

  // Fetch auditoriums when All Audi section is active
  useEffect(() => {
    const loadAuditoriums = async () => {
      try {
        setAuditoriumsError(null);
        setAuditoriumsLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        
        if (!ownerToken) {
          throw new Error('No authentication token found');
        }
        
        const res = await authenticatedFetch('/api/auditoriums', {
          headers: { Authorization: `Bearer ${ownerToken}` }
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load auditoriums');
        }
        const data = await res.json();
        setAuditoriums(Array.isArray(data) ? data : []);
      } catch (e: any) {
        console.error('Auditoriums loading error:', e);
        if (e.message === 'Authentication expired') {
          setAuditoriumsError('Session expired. Please sign in again.');
        } else {
          setAuditoriumsError(e.message || 'Error loading auditoriums');
        }
      } finally {
        setAuditoriumsLoading(false);
      }
    };
    if (activeSection === 'all-audi' || activeSection === 'manage-audi') {
      loadAuditoriums();
    }
  }, [activeSection]);

  const refreshAuditoriums = async () => {
    try {
      setAuditoriumsError(null);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      
      if (!ownerToken) {
        throw new Error('No authentication token found');
      }
      
      const res = await authenticatedFetch('/api/auditoriums', { 
        headers: { Authorization: `Bearer ${ownerToken}` } 
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to load auditoriums');
      }
      const data = await res.json();
      setAuditoriums(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.error('Auditoriums refresh error:', e);
      if (e.message === 'Authentication expired') {
        setAuditoriumsError('Session expired. Please sign in again.');
      } else {
        setAuditoriumsError(e.message || 'Error loading auditoriums');
      }
    }
  };

  const openAuditoriumEdit = async (id: string) => {
    try {
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await authenticatedFetch(`/api/auditoriums/${id}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to load auditorium');
      }
      const data = await res.json();
      const item = Array.isArray(data) ? data[0] : data; // API may return single or array
      const draft = {
        _id: item?._id || id,
        name: item?.name || '',
        layoutType: item?.layoutType || 'sectioned',
        rows: item?.rows || [],
        priceCategories: item?.priceCategories || [],
        headerAlignments: item?.headerAlignments || [],
        columnOffsets: item?.columnOffsets || [0, 0, 0],
        alphabetPosition: item?.alphabetPosition || 'center',
        stagePosition: item?.stagePosition || { x: 0, y: 0 },
        seatLayoutPosition: item?.seatLayoutPosition || { x: 0, y: 0 },
        alphabetOffset: item?.alphabetOffset || { x: 0, y: 0 },
      };
      setAuditoriumEditDraft(draft);
      setAuditoriumEditData(draft);
      setActiveSection('edit-audi');
    } catch (e: any) {
      alert(e.message || 'Failed to open editor');
    }
  };

  const closeAuditoriumEdit = () => {
    setAuditoriumEditOpen(false);
    setAuditoriumEditDraft(null);
    setAuditoriumEditData(null);
  };

  const submitAuditoriumEdit = async () => {
    if (!auditoriumEditDraft?._id) return;
    try {
      setAuditoriumEditing(true);
      const id = String(auditoriumEditDraft._id);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await fetch(`/api/auditoriums/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {})
        },
        body: JSON.stringify({
          name: auditoriumEditDraft.name,
          layoutType: auditoriumEditDraft.layoutType,
          rows: auditoriumEditDraft.rows,
          priceCategories: auditoriumEditDraft.priceCategories,
          headerAlignments: auditoriumEditDraft.headerAlignments,
          columnOffsets: auditoriumEditDraft.columnOffsets,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to update auditorium');
      }
      await refreshAuditoriums();
      closeAuditoriumEdit();
    } catch (e: any) {
      alert(e.message || 'Failed to save auditorium');
    } finally {
      setAuditoriumEditing(false);
    }
  };

  const deleteAuditoriumById = async (id: string) => {
    const yes = typeof window !== 'undefined' ? window.confirm('Delete this auditorium?') : true;
    if (!yes) return;
    try {
      setDeletingAuditoriumId(id);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await fetch(`/api/auditoriums/${id}`, {
        method: 'DELETE',
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to delete auditorium');
      }
      setAuditoriums((prev) => prev.filter((x: any) => String(x._id || x.id) !== String(id)));
    } catch (e: any) {
      alert(e.message || 'Failed to delete auditorium');
    } finally {
      setDeletingAuditoriumId(null);
    }
  };

  // Helper to refresh food items list
  const refreshFoodItems = async () => {
    try {
      setFoodItemsError(null);
      setFoodItemsLoading(true);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await authenticatedFetch('/api/food');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to load food items');
      }
      const data = await res.json();
      setFoodItems(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setFoodItemsError(e.message || 'Error loading food items');
    } finally {
      setFoodItemsLoading(false);
    }
  };

  // Fetch food items when manage-food-items section is active
  useEffect(() => {
    const loadFoods = async () => {
      try {
        setFoodItemsError(null);
        setFoodItemsLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await authenticatedFetch('/api/food');
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load food items');
        }
        const data = await res.json();
        const foodItems = Array.isArray(data) ? data : [];
        setFoodItems(foodItems);
      } catch (e: any) {
        setFoodItemsError(e.message || 'Error loading food items');
      } finally {
        setFoodItemsLoading(false);
      }
    };
    if (activeSection === 'manage-food-items' || activeSection === 'assign-food-events') {
      loadFoods();
    }
  }, [activeSection]);

  // Food actions
  const openFoodEdit = (item: any) => {
    setFoodEditDraft({ ...item, price: String(item.price ?? '') });
    setFoodEditModalOpen(true);
  };

  const closeFoodEdit = () => {
    setFoodEditModalOpen(false);
    setFoodEditDraft(null);
  };

  const submitFoodEdit = async () => {
    if (!foodEditDraft?._id && !foodEditDraft?.id) return;
    try {
      setFoodEditing(true);
      const id = foodEditDraft._id || foodEditDraft.id;
      const form = new FormData();
      form.append('name', foodEditDraft.name || '');
      form.append('category', foodEditDraft.category || '');
      form.append('description', foodEditDraft.description || '');
      form.append('price', String(foodEditDraft.price || ''));
      if (foodEditDraft.imageFile) {
        form.append('image', foodEditDraft.imageFile);
      }
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await fetch(`/api/food/${id}`, {
        method: 'PUT',
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        body: form,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to update food item');
      }
      await refreshFoodItems();
      closeFoodEdit();
    } catch (e) {
      alert((e as any)?.message || 'Failed to update');
    } finally {
      setFoodEditing(false);
    }
  };

  const deleteFoodItemById = async (id: string) => {
    const yes = typeof window !== 'undefined' ? window.confirm('Delete this food item?') : true;
    if (!yes) return;
    try {
      setFoodDeletingId(id);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await fetch(`/api/food/${id}`, {
        method: 'DELETE',
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to delete food item');
      }
      // Optimistically remove
      setFoodItems((prev) => prev.filter((x: any) => (x._id || x.id) !== id));
    } catch (e) {
      alert((e as any)?.message || 'Failed to delete');
    } finally {
      setFoodDeletingId(null);
    }
  };

  // Food assignment functions
  const handleFoodItemToggle = (foodItemId: string) => {
    setSelectedFoodItems(prev => 
      prev.includes(foodItemId) 
        ? prev.filter(id => id !== foodItemId)
        : [...prev, foodItemId]
    );
  };

  const loadEventAssignedFood = async (eventId: string) => {
    try {
      const event = allEvents.find(e => String(e._id || e.id) === String(eventId));
      if (event && event.assignedfoodId) {
        // Ensure all IDs are strings for consistent comparison
        const assignedIds = Array.isArray(event.assignedfoodId) 
          ? event.assignedfoodId.map((id: any) => String(id))
          : [];
        setEventAssignedFood(assignedIds);
      } else {
        setEventAssignedFood([]);
      }
    } catch (error) {
      console.error('Error loading assigned food:', error);
      setEventAssignedFood([]);
    }
  };

  // Watch for changes in allEvents and update assigned food if we have a selected event
  useEffect(() => {
    if (selectedEventForFood && allEvents.length > 0) {
      loadEventAssignedFood(selectedEventForFood);
    }
  }, [allEvents, selectedEventForFood]);

  const assignFoodToEvent = async () => {
    if (!selectedEventForFood || selectedFoodItems.length === 0) {
      setFoodAssignmentError('Please select an event and at least one food item');
      return;
    }

    const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;

    try {
      setFoodAssignmentLoading(true);
      setFoodAssignmentError(null);
      
      const res = await fetch('/api/food/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(ownerToken ? { 'Authorization': `Bearer ${ownerToken}` } : {})
        },
        body: JSON.stringify({
          eventId: selectedEventForFood,
          foodItemIds: selectedFoodItems
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to assign food items');
      }

      // Reset selections
      setSelectedFoodItems([]);
      setRefreshingAfterOperation(true);
      
      // Fetch the specific event directly to get the latest assignedfoodId
        try {
        const eventRes = await fetch(`/api/events/${selectedEventForFood}`, {
            method: 'GET',
            headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
          });
        
        if (eventRes.ok) {
          const updatedEvent = await eventRes.json();
          // Update the assigned food items in the UI
          if (updatedEvent && updatedEvent.assignedfoodId) {
            const assignedIds = Array.isArray(updatedEvent.assignedfoodId) 
              ? updatedEvent.assignedfoodId.map((id: any) => String(id))
              : [];
            setEventAssignedFood(assignedIds);
          } else {
            setEventAssignedFood([]);
          }
          
          // Also update the event in allEvents array
          setAllEvents((prevEvents: any[]) => {
            return prevEvents.map((e: any) => {
              if (String(e._id || e.id) === String(selectedEventForFood)) {
                return updatedEvent;
              }
              return e;
            });
          });
        } else {
          // Fallback: clear assigned food if event fetch fails
          setEventAssignedFood([]);
          }
        } catch (error) {
        console.error('Error fetching updated event:', error);
        setEventAssignedFood([]);
        } finally {
          setRefreshingAfterOperation(false);
        }
    } catch (e: any) {
      setFoodAssignmentError(e.message || 'Failed to assign food items');
    } finally {
      setFoodAssignmentLoading(false);
    }
  };

  const removeFoodFromEvent = async () => {
    if (!selectedEventForFood || selectedFoodItems.length === 0) {
      setFoodAssignmentError('Please select an event and at least one food item');
      return;
    }

    try {
      setFoodAssignmentLoading(true);
      setFoodAssignmentError(null);
      
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const res = await fetch('/api/food/assign', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(ownerToken ? { 'Authorization': `Bearer ${ownerToken}` } : {})
        },
        body: JSON.stringify({
          eventId: selectedEventForFood,
          foodItemIds: selectedFoodItems
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to remove food items');
      }

      // Reset selections
      setSelectedFoodItems([]);
      setRefreshingAfterOperation(true);
      
      // Fetch the specific event directly to get the latest assignedfoodId
        try {
        const eventRes = await fetch(`/api/events/${selectedEventForFood}`, {
            method: 'GET',
            headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
          });
        
        if (eventRes.ok) {
          const updatedEvent = await eventRes.json();
          // Update the assigned food items in the UI
          if (updatedEvent && updatedEvent.assignedfoodId) {
            const assignedIds = Array.isArray(updatedEvent.assignedfoodId) 
              ? updatedEvent.assignedfoodId.map((id: any) => String(id))
              : [];
            setEventAssignedFood(assignedIds);
          } else {
            setEventAssignedFood([]);
          }
          
          // Also update the event in allEvents array
          setAllEvents((prevEvents: any[]) => {
            return prevEvents.map((e: any) => {
              if (String(e._id || e.id) === String(selectedEventForFood)) {
                return updatedEvent;
              }
              return e;
            });
          });
        } else {
          // Fallback: clear assigned food if event fetch fails
          setEventAssignedFood([]);
          }
        } catch (error) {
        console.error('Error fetching updated event:', error);
        setEventAssignedFood([]);
        } finally {
          setRefreshingAfterOperation(false);
        }
    } catch (e: any) {
      setFoodAssignmentError(e.message || 'Failed to remove food items');
    } finally {
      setFoodAssignmentLoading(false);
    }
  };

  // Fetch organisers list when list section is active
  useEffect(() => {
    const fetchOrganisers = async () => {
      try {
        setOrganisersError(null);
        setOrganisersLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch('/api/owner/organiser', {
          method: 'GET',
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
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
    if (activeSection === 'manage-organisers') {
      fetchOrganisers();
    }
  }, [activeSection]);

  // Fetch all events when manage-events section is active
  useEffect(() => {
    const fetchAllEvents = async () => {
      try {
        setAllEventsError(null);
        setAllEventsLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch('/api/events', {
          method: 'GET',
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load events');
        }
        const data = await res.json();
        const events = Array.isArray(data) ? data : [];
        console.log('Loaded events for posts management:', events.length, 'events');
        setAllEvents(events);
      } catch (e: any) {
        setAllEventsError(e.message || 'Error loading events');
      } finally {
        setAllEventsLoading(false);
      }
    };
    if (activeSection === 'manage-events' || activeSection === 'assign-food-events' || activeSection === 'posts-management') {
      fetchAllEvents();
    }
  }, [activeSection]);

  // Fetch approved events for priority management when event-priority section is active
  useEffect(() => {
    const fetchApprovedEvents = async () => {
      try {
        setPriorityEventsError(null);
        setPriorityEventsLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch('/api/events', {
          method: 'GET',
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load events');
        }
        const data = await res.json();
        // Filter to only show approved events for priority management
        const approvedEvents = Array.isArray(data) ? data.filter((event: any) => event.isApproved) : [];
        setPriorityEvents(approvedEvents);
      } catch (e: any) {
        setPriorityEventsError(e.message || 'Error loading events');
      } finally {
        setPriorityEventsLoading(false);
      }
    };
    if (activeSection === 'event-priority') {
      fetchApprovedEvents();
    }
  }, [activeSection]);

  // Fetch organiser detail when id set
  useEffect(() => {
    const fetchDetail = async () => {
      if (!selectedOrganiserId) return;
      try {
        setOrganiserDetail(null);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch(`/api/owner/organiser/${selectedOrganiserId}`, {
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        const data = await res.json();
        setOrganiserDetail(data?.user || null);
      } catch {}
    };
    fetchDetail();
  }, [selectedOrganiserId]);

  // Fetch event detail when id set
  useEffect(() => {
    const fetchEventDetail = async () => {
      if (!selectedEventId) return;
      try {
        setEventDetail(null);
        setEditSelectedLocation(null);
        setEditSelectedOrganisers([]);
        setEditVerticalImage(null);
        setEditHorizontalImage(null);
        setEditVerticalImagePreview(null);
        setEditHorizontalImagePreview(null);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch(`/api/events/${selectedEventId}`, {
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        const data = await res.json();
        setEventDetail(data || null);
        
        // Initialize location data if available
        if (data?.locationData) {
          setEditSelectedLocation(data.locationData);
        }
        
        // Initialize organisers if available
        if (data?.organisers) {
          let organisersList: string[] = [];
          if (Array.isArray(data.organisers)) {
            organisersList = data.organisers;
          } else if (typeof data.organisers === 'string') {
            try {
              organisersList = JSON.parse(data.organisers);
            } catch {
              organisersList = [];
            }
          }
          setEditSelectedOrganisers(organisersList);
        }
        
        // Initialize image previews for existing images
        if (data?.vertical_image) {
          const imageUrl = data.vertical_image.startsWith('http') 
            ? data.vertical_image 
            : `${window.location.origin}${data.vertical_image}`;
          setEditVerticalImagePreview(imageUrl);
        }
        
        if (data?.horizontal_image) {
          const imageUrl = data.horizontal_image.startsWith('http') 
            ? data.horizontal_image 
            : `${window.location.origin}${data.horizontal_image}`;
          setEditHorizontalImagePreview(imageUrl);
        }
      } catch {}
    };
    fetchEventDetail();
  }, [selectedEventId]);

  // Load organisers and districts when editing
  useEffect(() => {
    if (!selectedEventId) return;
    
    const loadEditOrganisers = async () => {
      try {
        setEditOrganisersLoading(true);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        if (!ownerToken) return;
        
        const res = await authenticatedFetch('/api/owner/organiser/', {
          headers: { Authorization: `Bearer ${ownerToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setEditOrganisers(Array.isArray(data.user) ? data.user : []);
        }
      } catch (e: any) {
        console.error('Error loading organisers for edit:', e);
      } finally {
        setEditOrganisersLoading(false);
      }
    };
    
    const loadEditDistricts = async () => {
      try {
        setEditDistrictsLoading(true);
        const response = await fetch('/api/district');
        if (response.ok) {
          const data = await response.json();
          setEditDistricts(Array.isArray(data) ? data : []);
        }
      } catch (e: any) {
        console.error('Error loading districts for edit:', e);
      } finally {
        setEditDistrictsLoading(false);
      }
    };
    
    loadEditOrganisers();
    loadEditDistricts();
  }, [selectedEventId]);

  // Fetch event detail for view mode
  useEffect(() => {
    const fetchViewEventDetail = async () => {
      if (!viewEventId) return;
      try {
        setViewEventDetail(null);
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        const res = await fetch(`/api/events/${viewEventId}`, {
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        const data = await res.json();
        setViewEventDetail(data || null);
      } catch {}
    };
    fetchViewEventDetail();
  }, [viewEventId]);

  // Close image viewer on ESC key
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && viewingImage) {
        setViewingImage(null);
      }
    };

    if (viewingImage) {
      document.addEventListener('keydown', handleEscKey);
      return () => {
        document.removeEventListener('keydown', handleEscKey);
      };
    }
  }, [viewingImage]);

  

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

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-dropdown')) {
        setShowProfileDropdown(false);
      }
    };

    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileDropdown]);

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
          label: 'Create Event',
          action: () => setActiveSection('event-create')
        },
        {
          label: 'Manage Events',
          action: () => setActiveSection('manage-events')
        },
        {
          label: 'Event Priority',
          action: () => setActiveSection('event-priority')
        },
        {
          label: 'Posts Management',
          action: () => setActiveSection('posts-management')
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
          label: 'Manage Organisers',
          action: () => setActiveSection('manage-organisers')
        }
      ]
    },
    {
      id: 'food-items',
      label: 'Food Items',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-glyphs/30/food.png" alt="food"/>
      ),
      hasDropdown: true,
      dropdownItems: [
        {
          label: 'Add Food Item',
          action: () => setActiveSection('add-food-item')
        },
        {
          label: 'Manage Food Items',
          action: () => setActiveSection('manage-food-items')
        },
        {
          label: 'Assign Food to Events',
          action: () => setActiveSection('assign-food-events')
        }
      ]
    },
    {
      id: 'auditoriums',
      label: 'Auditoriums',
      icon: (
        <img width="30" height="100" src="https://img.icons8.com/ios-filled/100/auditorium--v1.png" alt="auditorium--v1"/>
      ),
      hasDropdown: true,
      dropdownItems: [
        {
          label: 'Create Audi',
          action: () => setActiveSection('create-audi')
        },
        {
          label: 'Manage Audi',
          action: () => setActiveSection('manage-audi')
        }
      ]
    }
  ];

  const handleSignOut = () => {
    // Clear sessionStorage for auth tokens
    sessionStorage.removeItem('orgToken');
    sessionStorage.removeItem('orgUser');
    sessionStorage.removeItem('ownerToken');
    sessionStorage.removeItem('ownerUser');
    sessionStorage.removeItem('userToken');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('gatekeeper_token');
    sessionStorage.removeItem('gatekeeper_data');
    router.push('/login');
  };

  const setEventPriority = async (eventId: string, priorityNumber: number) => {
    try {
      setSettingPriority(eventId);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      
      // Use the correct endpoint with priority number
      const res = await fetch(`/api/events/${eventId}/priority/${priorityNumber}`, {
        method: 'PUT',
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
      });
      
      if (res.ok) {
        const result = await res.json();
        console.log('Priority set:', result);
        
        // Show success message
        alert(result.message || `Event priority set to ${priorityNumber}`);
        
        // Refresh the approved events list
        const refreshApprovedEvents = async () => {
          try {
            const response = await fetch('/api/events', {
              method: 'GET',
              headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
            });
            if (response.ok) {
              const data = await response.json();
              const approvedEvents = Array.isArray(data) ? data.filter((event: any) => event.isApproved) : [];
              setPriorityEvents(approvedEvents);
            }
          } catch (e) {
            console.error('Error refreshing approved events:', e);
          }
        };
        await refreshApprovedEvents();
        setPriorityModalOpen(false);
      } else {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to set event priority');
      }
    } catch (error: any) {
      console.error('Error setting event priority:', error);
      alert(error.message || 'Failed to set event priority');
    } finally {
      setSettingPriority(null);
    }
  };

  const openPriorityModal = (event: any) => {
    setSelectedEventForPriority(event);
    setTargetPriority(event.priorityId || 1);
    setPriorityModalOpen(true);
  };

  const removePriority = async (eventId: string) => {
    try {
      setSettingPriority(eventId);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      
      const res = await fetch(`/api/events/${eventId}/priority`, {
        method: 'DELETE',
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
      });
      
      if (res.ok) {
        alert('Priority removed successfully');
        // Refresh events
        const response = await fetch('/api/events', {
          method: 'GET',
          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {},
        });
        if (response.ok) {
          const data = await response.json();
          const approvedEvents = Array.isArray(data) ? data.filter((event: any) => event.isApproved) : [];
          setPriorityEvents(approvedEvents);
        }
      }
    } catch (error) {
      console.error('Error removing priority:', error);
      alert('Failed to remove priority');
    } finally {
      setSettingPriority(null);
    }
  };

  // Posts management functions
  const loadEventPosts = async (eventId: string) => {
    try {
      setPostsLoading(true);
      setPostsError(null);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const response = await authenticatedFetch(`/api/events/${eventId}/posts`, {
        headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {}
      });
      
      if (response.ok) {
        const posts = await response.json();
        setEventPosts(posts);
      } else {
        setPostsError('Failed to load posts');
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      setPostsError('Failed to load posts');
    } finally {
      setPostsLoading(false);
    }
  };

  const createPost = async () => {
    if (!selectedEventForPosts || !postFormData.description || !postFormData.image) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setCreatePostLoading(true);
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      
      const formData = new FormData();
      formData.append('description', postFormData.description);
      formData.append('image', postFormData.image);

      const response = await authenticatedFetch(`/api/events/${selectedEventForPosts}/posts`, {
        method: 'POST',
        body: formData
        // Don't set Content-Type header - let browser set it automatically for FormData
      });

      if (response.ok) {
        setShowCreatePostModal(false);
        setPostFormData({ description: '', image: null });
        // Refresh posts
        await loadEventPosts(selectedEventForPosts);
        alert('Post created successfully!');
      } else {
        const error = await response.json().catch(() => ({}));
        alert(error.error || 'Failed to create post');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Failed to create post');
    } finally {
      setCreatePostLoading(false);
    }
  };

  const handleEventSelectForPosts = (eventId: string) => {
    setSelectedEventForPosts(eventId);
    loadEventPosts(eventId);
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
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        if (!ownerToken) {
          setError('Please sign in as Owner to create an organiser.');
          return setLoading(false);
        }
        const res = await fetch('/api/owner/organiser', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(ownerToken ? { 'Authorization': `Bearer ${ownerToken}` } : {})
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

  function EventCreateForm() {
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [auditoriumId, setAuditoriumId] = useState('');
    const [description, setDescription] = useState('');
    const [address, setAddress] = useState('');
    const [district, setDistrict] = useState('');
    const [locationUrl, setLocationUrl] = useState('');
    const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [savedAddresses, setSavedAddresses] = useState<string[]>([]);
    const [subscription, setSubscription] = useState(false);
    const [foodItem, setFoodItem] = useState(false);
    const [image, setImage] = useState<File | null>(null);
    const [bookingtype, setBookingtype] = useState('');
    const [eventtype, setEventtype] = useState('');
    const [eventcategory, setEventcategory] = useState('');
    const [verticalImage, setVerticalImage] = useState<File | null>(null);
    const [horizontalImage, setHorizontalImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [auditoriums, setAuditoriums] = useState<any[]>([]);
    const [auditoriumsLoading, setAuditoriumsLoading] = useState(false);
    const [organisers, setOrganisers] = useState<any[]>([]);
    const [organisersLoading, setOrganisersLoading] = useState(false);
    const [selectedOrganisers, setSelectedOrganisers] = useState<string[]>([]);
    const [districts, setDistricts] = useState<any[]>([]);
    const [districtsLoading, setDistrictsLoading] = useState(false);
    const [categories, setCategories] = useState<any[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(false);

    // Load auditoriums on component mount
    useEffect(() => {
      const loadAuditoriums = async () => {
        try {
          setAuditoriumsLoading(true);
          const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
          
          if (!ownerToken) {
            console.error('No authentication token found');
            return;
          }
          
          const res = await authenticatedFetch('/api/auditoriums', {
            headers: { Authorization: `Bearer ${ownerToken}` }
          });
          if (res.ok) {
            const data = await res.json();
            setAuditoriums(Array.isArray(data) ? data : []);
          }
        } catch (e: any) {
          console.error('Error loading auditoriums:', e);
          if (e.message === 'Authentication expired') {
            // The auth:expired event will be dispatched by authenticatedFetch
            console.log('Session expired while loading auditoriums');
          }
        } finally {
          setAuditoriumsLoading(false);
        }
      };
      loadAuditoriums();
    }, []);

    // Load organisers on component mount
    useEffect(() => {
      const loadOrganisers = async () => {
        try {
          setOrganisersLoading(true);
          const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
          
          if (!ownerToken) {
            console.error('No authentication token found');
            return;
          }
          
          const res = await authenticatedFetch('/api/owner/organiser/', {
            headers: { Authorization: `Bearer ${ownerToken}` }
          });
          if (res.ok) {
            const data = await res.json();
            // The API returns organisers in a 'user' property
            setOrganisers(Array.isArray(data.user) ? data.user : []);
          }
        } catch (e: any) {
          console.error('Error loading organisers:', e);
          if (e.message === 'Authentication expired') {
            // The auth:expired event will be dispatched by authenticatedFetch
            console.log('Session expired while loading organisers');
          }
        } finally {
          setOrganisersLoading(false);
        }
      };
      loadOrganisers();
    }, []);

    // Load districts on component mount
    useEffect(() => {
      const loadDistricts = async () => {
        try {
          setDistrictsLoading(true);
          const response = await fetch('/api/district');
          if (response.ok) {
            const data = await response.json();
            setDistricts(Array.isArray(data) ? data : []);
          }
        } catch (e: any) {
          console.error('Error loading districts:', e);
        } finally {
          setDistrictsLoading(false);
        }
      };
      loadDistricts();
    }, []);

    // Load categories on component mount
    useEffect(() => {
      const loadCategories = async () => {
        try {
          setCategoriesLoading(true);
          const response = await fetch('/api/category');
          if (response.ok) {
            const data = await response.json();
            setCategories(Array.isArray(data) ? data : []);
          }
        } catch (e: any) {
          console.error('Error loading categories:', e);
        } finally {
          setCategoriesLoading(false);
        }
      };
      loadCategories();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setMessage(null);
      setLoading(true);
      
      try {
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        if (!ownerToken) {
          setError('Please sign in as Owner to create an event.');
          return setLoading(false);
        }

        const formData = new FormData();
        formData.append('name', name);
        formData.append('date', date);
        formData.append('auditoriumId', auditoriumId);
        formData.append('description', description);
        // Use address from selectedLocation if available, otherwise use address state
        const finalAddress = selectedLocation?.formatted_address || address || '';
        formData.append('address', finalAddress);
        formData.append('district', district || '');
        formData.append('locationUrl', locationUrl || '');
        formData.append('subscription', subscription.toString());
        formData.append('foodItem', foodItem.toString());
        // Always include foods field (empty array if none selected)
        formData.append('foods', '[]');
        // Always include organisers field as JSON array string
        formData.append('organisers', JSON.stringify(selectedOrganisers));
        formData.append('bookingtype', bookingtype);
        formData.append('eventtype', eventtype);
        formData.append('eventcategory', eventcategory);
        if (verticalImage) {
          formData.append('vertical_image', verticalImage);
        }
        if (horizontalImage) {
          formData.append('horizontal_image', horizontalImage);
        }
        if (image) {
          formData.append('image', image);
        }
        
        // Add location data if selected
        if (selectedLocation) {
          formData.append('locationData', JSON.stringify({
            formatted_address: selectedLocation.formatted_address,
            lat: selectedLocation.lat,
            lng: selectedLocation.lng
          }));
        }

        const res = await authenticatedFetch('/api/events', {
          method: 'POST',
          headers: {
            ...(ownerToken ? { 'Authorization': `Bearer ${ownerToken}` } : {})
          },
          body: formData
        });

        // Safely parse JSON response
        let data;
        try {
          const text = await res.text();
          if (!text) {
            throw new Error('Empty response from server');
          }
          data = JSON.parse(text);
        } catch (parseError) {
          console.error('Failed to parse response:', parseError);
          throw new Error('Invalid response from server. Please try again.');
        }

        // Check for HTTP error status
        if (!res.ok) {
          throw new Error(data?.error || data?.message || 'Failed to create event');
        }

        // Check for error messages in successful responses (API returns 200 with error messages)
        // The API returns { message: "Organiser Not Registered." } with status 200 when organiser is not registered
        if (data?.message === 'Organiser Not Registered.') {
          throw new Error(data.message);
        }
        
        // Check if event was actually created (successful response should have an id)
        if (!data?.id) {
          // If no id and we have an error message, throw it
          if (data?.error || data?.message) {
            throw new Error(data.error || data.message);
          }
          throw new Error('Failed to create event. No event ID returned.');
        }
        
        setMessage('Event created successfully');
        // Reset form
        setName('');
        setDate('');
        setAuditoriumId('');
        setDescription('');
        setAddress('');
        setDistrict('');
        setLocationUrl('');
        setSelectedLocation(null);
        setSubscription(false);
        setFoodItem(false);
        setImage(null);
        setSelectedOrganisers([]);
        setBookingtype('');
        setEventtype('');
        setEventcategory('');
        setVerticalImage(null);
        setHorizontalImage(null);
      } catch (err: any) {
        console.error('Event creation error:', err);
        if (err.message === 'Authentication expired') {
          setError('Session expired. Please sign in again.');
        } else {
          setError(err.message || 'Something went wrong');
        }
      } finally {
        setLoading(false);
      }
    };

    const handleSaveAddress = (address: string) => {
      if (!savedAddresses.includes(address)) {
        setSavedAddresses([...savedAddresses, address]);
        setMessage(`Address saved: ${address}`);
        setTimeout(() => setMessage(null), 3000);
      }
    };

    return (
      <>
        <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {message && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3">{message}</div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{error}</div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Event Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="Enter event name"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Event Date & Time</label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Auditorium</label>
            {auditoriumsLoading ? (
              <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                Loading auditoriums...
              </div>
            ) : (
              <select
                value={auditoriumId}
                onChange={(e) => setAuditoriumId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                required
              >
                <option value="">Select an auditorium</option>
                {auditoriums.map((aud) => (
                  <option key={aud._id || aud.id} value={aud._id || aud.id}>
                    {aud.name} - {aud.location}
                  </option>
                ))}
              </select>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Booking Type</label>
            <select
              value={bookingtype}
              onChange={(e) => setBookingtype(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              required
            >
              <option value="">Select booking type</option>
              <option value="random">Random Seat Selection</option>
              <option value="manual">Manual Seat Selection</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Event Type</label>
            <select
              value={eventtype}
              onChange={(e) => setEventtype(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              required
            >
              <option value="">Select event type</option>
              <option value="booking">Booking</option>
              <option value="reserve">Reserve</option>
              <option value="viewonly">View-only</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Event Category</label>
            {categoriesLoading ? (
              <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                Loading categories...
              </div>
            ) : (
              <select
                value={eventcategory}
                onChange={(e) => setEventcategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                required
              >
                <option value="">Select event category</option>
                {categories.map((cat: any) => (
                  <option key={cat._id || cat.id || cat.name} value={(cat.name || cat).toLowerCase()}>
                    {cat.name || cat}
                  </option>
                ))}
              </select>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              placeholder="Enter event address"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">District *</label>
            {districtsLoading ? (
              <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
                Loading districts...
              </div>
            ) : (
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                required
              >
                <option value="">Select district</option>
                {districts.map((dist: any) => (
                  <option key={dist._id || dist.id || dist.name} value={dist.name || dist.district || dist}>
                    {dist.name || dist.district || dist}
                  </option>
                ))}
              </select>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Event Location (Optional)</label>
            <div className="space-y-3">
              {selectedLocation ? (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-green-800">Selected Location:</p>
                      <p className="text-sm text-green-700 mt-1">{selectedLocation.formatted_address}</p>
                      <p className="text-xs text-green-600 mt-1">
                        Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLocation(null)}
                      className="ml-2 p-1 text-green-600 hover:text-green-800"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 border border-gray-200 rounded-lg bg-gray-50">
                  <p className="text-sm text-gray-600">No location selected</p>
                </div>
              )}
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowLocationPicker(true)}
                  className="flex-1 px-4 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#d07820] transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {selectedLocation ? 'Change Location' : 'Select Location on Map'}
                </button>
              </div>
              
              {/* Fallback URL input */}
              <div className="mt-3">
                <label className="block text-xs font-medium text-gray-500 mb-1">Or enter location URL manually:</label>
                <input
                  type="url"
                  value={locationUrl}
                  onChange={(e) => setLocationUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none"
                  placeholder="https://maps.google.com/..."
                />
              </div>
              
              {/* Saved Addresses */}
              {savedAddresses.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-medium text-gray-500">Saved Addresses:</label>
                    <button
                      type="button"
                      onClick={() => setSavedAddresses([])}
                      className="text-xs text-red-600 hover:text-red-800 transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {savedAddresses.map((address, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                        <span className="text-sm text-gray-700 flex-1 truncate">{address}</span>
                        <button
                          type="button"
                          onClick={() => setLocationUrl(`https://maps.google.com/?q=${encodeURIComponent(address)}`)}
                          className="ml-2 px-2 py-1 text-xs bg-[#f09536] text-white rounded hover:bg-[#d07820] transition-colors"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Assign Organisers (Optional)</label>
          {organisersLoading ? (
            <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500">
              Loading organisers...
            </div>
          ) : (
            <div className="space-y-2">
              <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg bg-white">
                {organisers.map((organiser) => (
                  <label key={organiser._id || organiser.id} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedOrganisers.includes(String(organiser._id || organiser.id))}
                      onChange={(e) => {
                        const organiserId = String(organiser._id || organiser.id);
                        if (e.target.checked) {
                          setSelectedOrganisers([...selectedOrganisers, organiserId]);
                        } else {
                          setSelectedOrganisers(selectedOrganisers.filter(id => id !== organiserId));
                        }
                      }}
                      className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                    />
                    <span className="ml-3 text-sm text-gray-700">
                      {organiser.name} ({organiser.email})
                    </span>
                  </label>
                ))}
              </div>
              {organisers.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-2">No organisers available</p>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
            placeholder="Describe your event..."
            rows={4}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Vertical Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setVerticalImage(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Required: Upload a vertical image with dimensions 500x750 pixels.</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Horizontal Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setHorizontalImage(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Required: Upload a horizontal image with dimensions 1280x640 pixels.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="subscription"
              checked={subscription}
              onChange={(e) => setSubscription(e.target.checked)}
              className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
            />
            <label htmlFor="subscription" className="ml-2 text-sm text-gray-700">
              Enable subscription feature
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="foodItem"
              checked={foodItem}
              onChange={(e) => setFoodItem(e.target.checked)}
              className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
            />
            <label htmlFor="foodItem" className="ml-2 text-sm text-gray-700">
              Include food items
            </label>
          </div>
        </div>

        <div className="pt-4">
          <button
            type="submit"
            disabled={loading || auditoriumsLoading}
            className="px-6 py-3 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60 shadow-lg font-medium"
          >
            {loading ? 'Creating Event...' : 'Create Event'}
          </button>
        </div>
      </form>
      
      {/* Google Maps Location Picker Modal */}
      <GoogleMapsLocationPicker
        isOpen={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onLocationSelect={(location) => {
          setSelectedLocation(location);
          setShowLocationPicker(false);
        }}
        onSaveAddress={handleSaveAddress}
        initialLocation={selectedLocation || undefined}
      />
      </>
    );
  }

  function AddFoodItemForm() {
    const [name, setName] = useState('');
    const [category, setCategory] = useState('veg');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setMessage(null);
      setLoading(true);
      try {
        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
        if (!ownerToken) {
          setError('Please sign in as Owner to add a food item.');
          return setLoading(false);
        }

        const formData = new FormData();
        formData.append('name', name);
        formData.append('category', category);
        formData.append('description', description);
        formData.append('price', price);
        if (image) formData.append('image', image);

        const res = await fetch('/api/food', {
          method: 'POST',
          headers: {
            ...(ownerToken ? { 'Authorization': `Bearer ${ownerToken}` } : {})
          },
          body: formData
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to add food item');
        setMessage(data?.message || 'Food item added successfully');
        setName(''); setCategory('veg'); setDescription(''); setPrice(''); setImage(null);
      } catch (err: any) {
        setError(err.message || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        {message && <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-3">{message}</div>}
        {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category (Veg/Non-Veg)</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm" required>
              <option value="veg">Veg</option>
              <option value="non-veg">Non-Veg</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Price (₹)</label>
            <input type="number" min="0" step="1" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Image</label>
            <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm" required />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm" />
        </div>

        <div className="pt-2">
          <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60 shadow">
            {loading ? 'Adding…' : 'Add Food Item'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg z-30 flex flex-col">
        <div className="p-3 flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="BookMySeat" width={158} height={52} />
          </div>
          
          <nav className="space-y-2 flex-1">
            {sidebarItems.map((item) => (
              <div key={item.id} className="relative" ref={item.hasDropdown ? (item.id === 'events' ? dropdownRef : item.id === 'organisers' ? organisersDropdownRef : item.id === 'food-items' ? foodsDropdownRef : auditoriumsDropdownRef) : null}>
                <button
                  onClick={() => {
                    if (item.hasDropdown) {
                      // Close all other dropdowns first
                      if (item.id === 'events') {
                        const wasOpen = eventsDropdownOpen;
                        setEventsDropdownOpen(!eventsDropdownOpen);
                        setOrganisersDropdownOpen(false);
                        setFoodDropdownOpen(false);
                        setAuditoriumsDropdownOpen(false);
                        // When opening the dropdown, set default to 'event-create' so Create Event is highlighted
                        if (!wasOpen) {
                          setActiveSection('event-create');
                        } else {
                          setActiveSection('');
                        }
                      } else if (item.id === 'organisers') {
                        const wasOpen = organisersDropdownOpen;
                        setOrganisersDropdownOpen(!organisersDropdownOpen);
                        setEventsDropdownOpen(false);
                        setFoodDropdownOpen(false);
                        setAuditoriumsDropdownOpen(false);
                        // When opening the dropdown, set default to 'organiser-create' so Create Organiser is highlighted
                        if (!wasOpen) {
                          setActiveSection('organiser-create');
                        } else {
                          setActiveSection('');
                        }
                      } else if (item.id === 'food-items') {
                        const wasOpen = foodDropdownOpen;
                        setFoodDropdownOpen(!foodDropdownOpen);
                        setEventsDropdownOpen(false);
                        setOrganisersDropdownOpen(false);
                        setAuditoriumsDropdownOpen(false);
                        // When opening the dropdown, set default to 'add-food-item' so Add Food Item is highlighted
                        if (!wasOpen) {
                          setActiveSection('add-food-item');
                        } else {
                          setActiveSection('');
                        }
                      } else if (item.id === 'auditoriums') {
                        const wasOpen = auditoriumsDropdownOpen;
                        setAuditoriumsDropdownOpen(!auditoriumsDropdownOpen);
                        setEventsDropdownOpen(false);
                        setOrganisersDropdownOpen(false);
                        setFoodDropdownOpen(false);
                        // When opening the dropdown, set default to 'create-audi' so Create Audi is highlighted
                        if (!wasOpen) {
                          setActiveSection('create-audi');
                        } else {
                          setActiveSection('');
                        }
                      }
                    } else {
                      setActiveSection(item.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === item.id || 
                    (item.id === 'events' && (activeSection === 'event-create' || activeSection === 'manage-events' || activeSection === 'event-priority' || activeSection === 'posts-management' || eventsDropdownOpen)) ||
                    (item.id === 'organisers' && (activeSection === 'organiser-create' || activeSection === 'manage-organisers' || organisersDropdownOpen)) ||
                    (item.id === 'food-items' && (activeSection === 'add-food-item' || activeSection === 'manage-food-items' || activeSection === 'assign-food-events' || foodDropdownOpen)) ||
                    (item.id === 'auditoriums' && (activeSection === 'all-audi' || activeSection === 'manage-audi' || auditoriumsDropdownOpen))
                      ? 'bg-[#f09536] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`${activeSection === item.id || 
                      (item.id === 'events' && (activeSection === 'event-create' || activeSection === 'manage-events' || activeSection === 'event-priority' || activeSection === 'posts-management' || eventsDropdownOpen)) ||
                      (item.id === 'organisers' && (activeSection === 'organiser-create' || activeSection === 'manage-organisers' || organisersDropdownOpen)) ||
                      (item.id === 'food-items' && (activeSection === 'add-food-item' || activeSection === 'manage-food-items' || activeSection === 'assign-food-events' || foodDropdownOpen)) ||
                      (item.id === 'auditoriums' && (activeSection === 'all-audi' || activeSection === 'manage-audi' || auditoriumsDropdownOpen))
                        ? 'text-white' : 'text-gray-700'}`}>{item.icon}</span>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  {item.hasDropdown && (
                    <svg 
                      className={`w-4 h-4 transition-transform ${ (item.id === 'events' ? eventsDropdownOpen : item.id === 'organisers' ? organisersDropdownOpen : item.id === 'food-items' ? foodDropdownOpen : auditoriumsDropdownOpen) ? 'rotate-180' : ''}`}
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
                            (dropdownItem.label === 'Create Event' && activeSection === 'event-create') ||
                            (dropdownItem.label === 'Manage Events' && activeSection === 'manage-events') ||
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
                            (dropdownItem.label === 'Manage Organisers' && activeSection === 'manage-organisers')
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

                {/* Dropdown for Food Items */}
                {item.hasDropdown && item.id === 'food-items' && foodDropdownOpen && (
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
                            (dropdownItem.label === 'Add Food Item' && activeSection === 'add-food-item') ||
                            (dropdownItem.label === 'Manage Food Items' && activeSection === 'manage-food-items') ||
                            (dropdownItem.label === 'Assign Food to Events' && activeSection === 'assign-food-events') ||
                            (dropdownItem.label === 'Manage  Audi' && activeSection === 'manage-audi') ||
                            (dropdownItem.label === 'Create Audi' && activeSection === 'create-audi') ||
                            (dropdownItem.label === 'Manage Audi' && activeSection === 'manage-audi')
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

                {/* Dropdown for Auditoriums */}
                {item.hasDropdown && item.id === 'auditoriums' && auditoriumsDropdownOpen && (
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
                            (dropdownItem.label === 'All Audi' && activeSection === 'all-audi') ||
                            (dropdownItem.label === 'Create Audi' && activeSection === 'create-audi') ||
                            (dropdownItem.label === 'Manage Audi' && activeSection === 'manage-audi')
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

        <div className="p-3 border-t border-gray-200">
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
        {/* Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
          <div className="px-8 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Owner Dashboard</h1>
                <p className="text-sm text-gray-600 mt-1">Welcome back, {ownerName || 'Owner'}</p>
              </div>
              
              <div className="flex items-center gap-4">
                {/* Notifications */}
                <div className="relative notification-dropdown">
                  <button
                    onClick={() => {
                      setShowNotificationDropdown((v) => !v); setShowProfileDropdown(false);
                    }}
                    className={`relative p-2 text-gray-600 hover:text-[#f09536] hover:bg-gray-100 rounded-lg transition-colors${showNotificationDropdown ? ' ring-2 ring-[#f09536]' : ''}`}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs font-semibold text-white bg-red-500 rounded-full">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  {/* Notification Dropdown */}
                  {showNotificationDropdown && (
                    <div className="absolute right-0 mt-2 w-96 max-w-xs bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-100 font-bold text-gray-900 flex items-center justify-between">
                        <span>Notifications</span>
                        <button className="ml-2 text-gray-400 hover:text-red-400" onClick={() => setShowNotificationDropdown(false)}>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                        </button>
                      </div>
                      {notificationsLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#f09536]"></div>
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-gray-500">
                          <p className="text-sm">No notifications yet</p>
                        </div>
                      ) : (
                        <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                          {notifications.map((notification, index) => {
                            const createdAt = notification.createdAt 
                              ? new Date(notification.createdAt)
                              : null;
                            const timeAgo = createdAt
                              ? (() => {
                                  const now = new Date();
                                  const diffMs = now.getTime() - createdAt.getTime();
                                  const diffMins = Math.floor(diffMs / 60000);
                                  const diffHours = Math.floor(diffMs / 3600000);
                                  const diffDays = Math.floor(diffMs / 86400000);
                                  
                                  if (diffMins < 1) return 'Just now';
                                  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
                                  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                                  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                                  return createdAt.toLocaleDateString();
                                })()
                              : 'Unknown time';

                            const fromUser = notification.from || {};
                            const senderName = fromUser.name || fromUser.username || fromUser.Name || 'System';

                            return (
                              <li 
                                key={notification._id || index} 
                                className={`px-4 py-3 hover:bg-gray-50 transition-colors ${!notification.isread ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}
                              >
                                <div className="flex items-start gap-3">
                                  {!notification.isread && (
                                    <div className="mt-1.5 flex-shrink-0">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 mb-1">
                                      <div className="text-xs font-semibold text-gray-900">
                                        {senderName}
                                      </div>
                                      <div className="text-xs text-gray-400 whitespace-nowrap">
                                        {timeAgo}
                                      </div>
                                    </div>
                                    <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                                      {notification.message || 'No message'}
                                    </div>
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                {/* Profile */}
                <div className="relative profile-dropdown pl-4 border-l border-gray-200">
                  <button
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    className="flex items-center gap-2 hover:bg-gray-100 rounded-lg p-2 transition-colors"
                  >
                    <div className="w-8 h-8 bg-[#f09536] rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {ownerName ? ownerName.charAt(0).toUpperCase() : 'O'}
                      </span>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-sm font-medium text-gray-900">
                        {ownerName || 'Owner'}
                      </p>
                    </div>
                    <svg 
                      className={`w-4 h-4 text-gray-500 transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown Menu */}
                  {showProfileDropdown && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                      {/* Profile Header */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-[#f09536] rounded-full flex items-center justify-center">
                            <span className="text-white font-semibold">
                              {ownerName ? ownerName.charAt(0).toUpperCase() : 'O'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              {ownerName || 'Owner'}
                            </p>
                            <p className="text-xs text-gray-500">
                              Owner Account
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Sign Out Button */}
                      <div className="px-4 py-2 border-t border-gray-100">
                        <button
                          onClick={handleSignOut}
                          className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">

          {/* Overview Section */}
          {activeSection === 'overview' && (
            <div className="space-y-8">
              {/* Greeting */}
              {ownerName && (
                <div className="mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">Hello, {ownerName}</h1>
                </div>
              )}
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Events</p>
                      <p className="text-2xl font-bold text-gray-900">{overviewLoading ? '…' : (overviewTotalEvents ?? 0)}</p>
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
                      <p className="text-2xl font-bold text-gray-900">{overviewLoading ? '…' : (overviewActiveOrganisers ?? 0)}</p>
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
                      <p className="text-2xl font-bold text-gray-900">{overviewLoading ? '…' : (overviewTotalBookings ?? 0)}</p>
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
                      <p className="text-2xl font-bold text-gray-900">{overviewLoading ? '…' : `₹${(overviewRevenue ?? 0).toLocaleString()}`}</p>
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
                <RecentEventsShortcut 
                  maxItems={3} 
                  showViewAll={true} 
                  onNavigateToManageEvents={() => setActiveSection('manage-events')}
                />

                {/* Right side: Chart */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 lg:col-start-2">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Events by Month</h3>
                  <EventsByMonthChart data={overviewMonthlyEventsData} />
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
              <p className="text-gray-600">Select an option from the Food Items submenu.</p>
            </div>
          )}

          {activeSection === 'auditoriums' && (
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Auditoriums</h2>
              <p className="text-gray-600">Auditorium management interface will be implemented here.</p>
            </div>
          )}

          {/* Posts Management Section */}
          {activeSection === 'posts-management' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Posts Management</h2>
                <p className="text-gray-600 mb-6">Create and manage posts for events to keep subscribers updated.</p>
                
                {/* Event Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Event</label>
                  {allEventsLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#f09536]"></div>
                      <span className="ml-2 text-gray-600">Loading events...</span>
                    </div>
                  ) : allEventsError ? (
                    <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">
                      {allEventsError}
                    </div>
                  ) : (
                    <select
                      value={selectedEventForPosts || ''}
                      onChange={(e) => handleEventSelectForPosts(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    >
                      <option value="">Choose an event...</option>
                      {allEvents.map((event) => (
                        <option key={event._id || event.id} value={event._id || event.id}>
                          {event.name} - {new Date(event.date).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  )}
                  {allEvents.length === 0 && !allEventsLoading && !allEventsError && (
                    <p className="text-sm text-gray-500 mt-2">No events available</p>
                  )}
                </div>

                {/* Create Post Button */}
                {selectedEventForPosts && (
                  <div className="mb-6">
                    <button
                      onClick={() => setShowCreatePostModal(true)}
                      className="bg-[#f09536] text-white px-4 py-2 rounded-lg hover:bg-[#e0852e] transition-colors duration-200 flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Create New Post
                    </button>
                  </div>
                )}

                {/* Posts List */}
                {selectedEventForPosts && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Posts</h3>
                    {postsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#f09536]"></div>
                        <span className="ml-2 text-gray-600">Loading posts...</span>
                      </div>
                    ) : postsError ? (
                      <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{postsError}</div>
                    ) : eventPosts.length > 0 ? (
                      <div className="space-y-4">
                        {eventPosts.map((post, index) => (
                          <div key={post._id || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                            <div className="flex items-start gap-4">
                              <img 
                                src={post.image} 
                                alt="Post" 
                                className="w-16 h-16 object-cover rounded-lg flex-shrink-0" 
                              />
                              <div className="flex-1">
                                <p className="text-gray-800 mb-2">{post.description}</p>
                                <div className="flex items-center justify-between text-sm text-gray-500">
                                  <span>Posted by {post.createdBy?.user_role || 'Owner'}</span>
                                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                        </svg>
                        <p>No posts available for this event yet.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Event Priority Section */}
          {activeSection === 'event-priority' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Event Priority Management</h2>
                <p className="text-gray-600 mb-6">Set and manage event priorities for better visibility and promotion. Only approved events can be set as priority.</p>
                
                {priorityEventsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                      <p className="text-gray-600 text-sm">Loading priority events…</p>
                    </div>
                  </div>
                ) : priorityEventsError ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{priorityEventsError}</div>
                ) : priorityEvents.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No approved events found</h3>
                    <p className="text-gray-600">No approved events are available for priority management. Events must be approved first before they can be set as priority.</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {priorityEvents.map((event) => (
                      <div key={event._id || event.id} className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">{event.name}</h3>
                              {event.isPriority ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                  ⭐ Priority Event
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  ✓ Approved
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                              <span>📅 {new Date(event.date).toLocaleDateString()}</span>
                              <span>🕒 {new Date(event.date).toLocaleTimeString()}</span>
                              <span>👤 {event.createdBy?.user_role === 'OWNER' ? 'Owner' : 'Organiser'}</span>
                            </div>
                            {event.description && (
                              <p className="text-gray-700 mb-4">{event.description}</p>
                            )}
                          </div>
                          {event.vertical_image && (
                            <img 
                              src={event.vertical_image} 
                              alt={event.name}
                              className="w-20 h-20 object-cover rounded-lg ml-4"
                            />
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-600">
                              Priority ID: {event.priorityId || 'N/A'}
                            </span>
                            <span className="text-sm text-gray-600">
                              Created: {new Date(event.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => setSelectedEventId((event._id || event.id)?.toString?.() || event._id || event.id)}
                              className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1 rounded-lg hover:bg-blue-50"
                            >
                              View Details
                            </button>
                            <button 
                              onClick={() => openPriorityModal(event)}
                              disabled={settingPriority === String(event._id || event.id)}
                              className={`px-4 py-2 text-sm font-medium rounded-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                                event.isPriority 
                                  ? 'text-purple-700 bg-purple-100 border border-purple-200 hover:bg-purple-200' 
                                  : 'text-white bg-purple-600 hover:bg-purple-700'
                              }`}
                            >
                              {settingPriority === String(event._id || event.id) 
                                ? 'Setting...' 
                                : (event.isPriority ? `⭐ Priority #${event.priorityId}` : 'Set Priority')}
                            </button>
                            {event.isPriority && (
                              <button
                                onClick={() => removePriority(String(event._id || event.id))}
                                disabled={settingPriority === String(event._id || event.id)}
                                className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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

          {/* Create Event Section */}
          {activeSection === 'event-create' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Create Event</h2>
                <p className="text-gray-600 mb-6">Create a new event for your platform</p>

                <EventCreateForm />
              </div>
            </div>
          )}

          {/* Add Food Item Section */}
          {activeSection === 'add-food-item' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Food Item</h2>
                <p className="text-gray-600 mb-6">Create a new food item for events</p>

                <AddFoodItemForm />
              </div>
            </div>
          )}

          {/* Manage Food Items Section */}
          {activeSection === 'manage-food-items' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                {/* Header */}
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Manage Food Items</h2>
                    <p className="text-gray-600 text-sm mt-1">View, edit, and manage your food items</p>
                  </div>
                  <button 
                    onClick={() => setActiveSection('add-food-item')} 
                    className="px-4 py-2.5 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 transition-colors font-medium flex items-center gap-2 shadow-sm hover:shadow"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Food Item
                  </button>
                </div>

                {/* Stats */}
                {!foodItemsLoading && foodItems.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                      <div className="text-sm text-blue-600 font-medium mb-1">Total Items</div>
                      <div className="text-2xl font-bold text-blue-900">{foodItems.length}</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                      <div className="text-sm text-green-600 font-medium mb-1">Veg Items</div>
                      <div className="text-2xl font-bold text-green-900">
                        {foodItems.filter((f: any) => f.category === 'veg' || f.category === 'Veg').length}
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
                      <div className="text-sm text-red-600 font-medium mb-1">Non-Veg Items</div>
                      <div className="text-2xl font-bold text-red-900">
                        {foodItems.filter((f: any) => f.category === 'non-veg' || f.category === 'Non-Veg').length}
                      </div>
                    </div>
                  </div>
                )}

                {/* Search and Filters */}
                {!foodItemsLoading && foodItems.length > 0 && (
                  <div className="mb-6 space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </div>
                      <input
                        type="text"
                        placeholder="Search food items by name or description..."
                        value={foodSearchQuery}
                        onChange={(e) => setFoodSearchQuery(e.target.value)}
                        className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#f09536] focus:border-[#f09536] outline-none"
                      />
                    </div>

                    {/* Category Filters */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-gray-700">Filter:</span>
                      <button
                        onClick={() => setFoodCategoryFilter('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          foodCategoryFilter === 'all'
                            ? 'bg-[#f09536] text-white shadow-sm'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setFoodCategoryFilter('veg')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                          foodCategoryFilter === 'veg'
                            ? 'bg-green-600 text-white shadow-sm'
                            : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                        }`}
                      >
                        <div className="w-2 h-2 bg-current rounded-full"></div>
                        Veg
                      </button>
                      <button
                        onClick={() => setFoodCategoryFilter('non-veg')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                          foodCategoryFilter === 'non-veg'
                            ? 'bg-red-600 text-white shadow-sm'
                            : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                        }`}
                      >
                        <div className="w-2 h-2 bg-current rounded-full"></div>
                        Non-Veg
                      </button>
                    </div>
                  </div>
                )}

                {foodItemsLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#f09536]"></div>
                      <p className="text-gray-600 text-sm">Loading food items…</p>
                    </div>
                  </div>
                ) : foodItemsError ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {foodItemsError}
                    </div>
                  </div>
                ) : (() => {
                  // Filter food items
                  const filteredItems = foodItems.filter((f: any) => {
                    const matchesSearch = !foodSearchQuery || 
                      f.name.toLowerCase().includes(foodSearchQuery.toLowerCase()) ||
                      (f.description && f.description.toLowerCase().includes(foodSearchQuery.toLowerCase()));
                    const matchesCategory = foodCategoryFilter === 'all' ||
                      (foodCategoryFilter === 'veg' && (f.category === 'veg' || f.category === 'Veg')) ||
                      (foodCategoryFilter === 'non-veg' && (f.category === 'non-veg' || f.category === 'Non-Veg'));
                    return matchesSearch && matchesCategory;
                  });

                  return filteredItems.length === 0 ? (
                    <div className="text-center py-16">
                    <div className="text-gray-400 mb-4">
                        <svg className="w-20 h-20 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {foodSearchQuery || foodCategoryFilter !== 'all' ? 'No items found' : 'No food items'}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {foodSearchQuery || foodCategoryFilter !== 'all' 
                          ? 'Try adjusting your search or filter criteria'
                          : 'Get started by adding your first item.'}
                      </p>
                      {(foodSearchQuery || foodCategoryFilter !== 'all') && (
                        <button
                          onClick={() => {
                            setFoodSearchQuery('');
                            setFoodCategoryFilter('all');
                          }}
                          className="text-[#f09536] hover:underline text-sm font-medium"
                        >
                          Clear filters
                        </button>
                      )}
                  </div>
                ) : (
                    <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredItems.map((f: any) => (
                        <div 
                          key={f._id || f.id} 
                          className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-200 group"
                        >
                          {/* Image */}
                          <div className="relative h-48 bg-gray-100 overflow-hidden">
                        {f.image ? (
                              <img 
                                src={f.image} 
                                alt={f.name} 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-50 to-orange-100">
                                <svg className="w-16 h-16 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                              </div>
                            )}
                            {/* Category Badge */}
                            <div className="absolute top-3 left-3">
                              {f.category === 'veg' || f.category === 'Veg' ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-500 text-white shadow-md">
                                  <div className="w-2 h-2 bg-white rounded-full"></div>
                                  Veg
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500 text-white shadow-md">
                                  <div className="w-2 h-2 bg-white rounded-full"></div>
                                  Non-Veg
                                </span>
                              )}
                        </div>
                          </div>

                          {/* Content */}
                          <div className="p-4">
                            <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-1">{f.name}</h3>
                            <p className="text-sm text-gray-600 mb-4 line-clamp-2 min-h-[2.5rem]">{f.description || 'No description'}</p>
                            
                            {/* Price and Actions */}
                            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                              <div>
                                <div className="text-xs text-gray-500 mb-1">Price</div>
                                <div className="text-xl font-bold text-gray-900">₹{Number(f.price || 0).toLocaleString()}</div>
                              </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => openFoodEdit(f)}
                                  className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                                  title="Edit"
                            >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                            </button>
                            <button
                              onClick={() => deleteFoodItemById(String(f._id || f.id))}
                                  className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={foodDeletingId === String(f._id || f.id)}
                                  title="Delete"
                                >
                                  {foodDeletingId === String(f._id || f.id) ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-600"></div>
                                  ) : (
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  )}
                            </button>
                              </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Assign Food to Events Section */}
          {activeSection === 'assign-food-events' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                {/* Header */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-[#f09536]/10 rounded-lg">
                      <svg className="w-6 h-6 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">Assign Food Items to Events</h2>
                      <p className="text-gray-600 text-sm mt-1">Select an event and manage its food items</p>
                    </div>
                  </div>
                </div>

                {/* Event Selection */}
                <div className="mb-8">
                  <label className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Select Event
                  </label>
                  {allEventsLoading ? (
                    <div className="flex items-center justify-center py-6 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                      <div className="flex flex-col items-center gap-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                        <span className="text-gray-600 font-medium">Loading events...</span>
                      </div>
                    </div>
                  ) : allEventsError ? (
                    <div className="bg-red-50 border-2 border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3">
                      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {allEventsError}
                    </div>
                  ) : (
                    <div className="relative">
                    <select
                      value={selectedEventForFood || ''}
                      onChange={(e) => {
                        const eventId = e.target.value || null;
                        setSelectedEventForFood(eventId);
                        setSelectedFoodItems([]);
                        if (eventId) {
                          loadEventAssignedFood(eventId);
                        } else {
                          setEventAssignedFood([]);
                        }
                      }}
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-[#f09536] outline-none bg-white text-gray-900 font-medium shadow-sm hover:border-gray-400 transition-colors appearance-none cursor-pointer"
                    >
                      <option value="">Choose an event...</option>
                      {allEvents.filter(event => event.isApproved).map((event: any) => (
                        <option key={event._id || event.id} value={event._id || event.id}>
                            {event.name} - {new Date(event.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                        </option>
                      ))}
                    </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  )}
                  {!allEventsLoading && !allEventsError && allEvents.filter(event => event.isApproved).length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                      <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-gray-500 font-medium">No approved events available for food assignment.</p>
                    </div>
                  )}
                </div>

                {/* Currently Assigned Food Items */}
                {selectedEventForFood && (
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      Currently Assigned Food Items
                        {eventAssignedFood.length > 0 && (
                          <span className="ml-2 px-2.5 py-0.5 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                            {eventAssignedFood.length}
                          </span>
                        )}
                    </label>
                    </div>
                    {eventAssignedFood.length > 0 ? (
                      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {eventAssignedFood.map((foodId: string) => {
                          const food = foodItems.find(f => String(f._id || f.id) === foodId);
                          return food ? (
                            <div key={foodId} className="border-2 border-green-300 rounded-xl p-4 bg-gradient-to-br from-green-50 to-green-100 hover:shadow-md transition-all duration-200">
                              <div className="flex items-start gap-3">
                                {food.image ? (
                                  <img src={food.image} alt={food.name} className="w-12 h-12 rounded-lg object-cover border-2 border-green-200" />
                                ) : (
                                  <div className="w-12 h-12 rounded-lg bg-green-200 flex items-center justify-center text-green-700 border-2 border-green-300">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                    </svg>
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <div className="font-semibold text-green-900 truncate">{food.name}</div>
                                    {food.category === 'veg' || food.category === 'Veg' ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-200 text-green-900 flex-shrink-0">
                                        <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                                        Veg
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-200 text-red-900 flex-shrink-0">
                                        <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                                        Non-Veg
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm font-bold text-green-700">₹{Number(food.price || 0).toLocaleString()}</div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                        <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500 font-medium">No food items assigned to this event yet.</p>
                        <p className="text-gray-400 text-sm mt-1">Select food items below to assign them</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Food Items Selection */}
                {selectedEventForFood && (
                  <div className="mb-8">
                    <label className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                      Select Food Items to Assign/Remove
                    </label>
                    {foodItemsLoading ? (
                      <div className="flex items-center justify-center py-16 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                        <div className="flex flex-col items-center gap-3">
                          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#f09536]"></div>
                          <span className="text-gray-600 font-medium">Loading food items...</span>
                        </div>
                      </div>
                    ) : foodItemsError ? (
                      <div className="bg-red-50 border-2 border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3">
                        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {foodItemsError}
                      </div>
                    ) : foodItems.length === 0 ? (
                      <div className="text-center py-16 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                        <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                        <p className="text-gray-500 font-medium mb-2">No food items available</p>
                        <button 
                          onClick={() => setActiveSection('add-food-item')} 
                          className="text-[#f09536] hover:text-orange-600 font-semibold underline"
                        >
                          Add some first
                        </button>
                      </div>
                    ) : (
                      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {foodItems.map((food: any) => {
                          const isSelected = selectedFoodItems.includes(String(food._id || food.id));
                          const isAssigned = eventAssignedFood.includes(String(food._id || food.id));
                          return (
                            <div 
                              key={food._id || food.id} 
                              className={`border-2 rounded-xl p-4 transition-all duration-200 cursor-pointer ${
                                isSelected 
                                  ? 'border-[#f09536] bg-orange-50 shadow-md' 
                                  : isAssigned
                                  ? 'border-green-300 bg-green-50'
                                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                              }`}
                              onClick={() => handleFoodItemToggle(String(food._id || food.id))}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`mt-0.5 flex-shrink-0 ${isSelected ? 'text-[#f09536]' : 'text-gray-400'}`}>
                              <input
                                type="checkbox"
                                    checked={isSelected}
                                onChange={() => handleFoodItemToggle(String(food._id || food.id))}
                                    className="h-5 w-5 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded cursor-pointer"
                                    onClick={(e) => e.stopPropagation()}
                              />
                                </div>
                                <div className="flex-1 min-w-0">
                                  {food.image ? (
                                    <img src={food.image} alt={food.name} className="w-full h-32 rounded-lg object-cover mb-3 border border-gray-200" />
                                  ) : (
                                    <div className="w-full h-32 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center mb-3 border border-orange-200">
                                      <svg className="w-12 h-12 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                      </svg>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2 mb-2">
                                    <h3 className="font-semibold text-gray-900 truncate">{food.name}</h3>
                                    {food.category === 'veg' || food.category === 'Veg' ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 flex-shrink-0">
                                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                        Veg
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 flex-shrink-0">
                                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                        Non-Veg
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-gray-600 line-clamp-2 mb-2 min-h-[2rem]">{food.description || 'No description'}</p>
                                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                    <span className="text-sm font-bold text-gray-900">₹{Number(food.price || 0).toLocaleString()}</span>
                                    {isAssigned && (
                                      <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                                        Assigned
                                      </span>
                                    )}
                                </div>
                              </div>
                          </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Selected Items Summary & Actions */}
                {selectedEventForFood && selectedFoodItems.length > 0 && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                          </svg>
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-blue-900">
                            Selected Food Items
                          </div>
                          <div className="text-xs text-blue-700">
                            {selectedFoodItems.length} item{selectedFoodItems.length !== 1 ? 's' : ''} selected
                          </div>
                        </div>
                      </div>
                  <div className="flex gap-3">
                    <button
                      onClick={assignFoodToEvent}
                      disabled={foodAssignmentLoading || refreshingAfterOperation}
                          className="px-5 py-2.5 bg-[#f09536] text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-sm hover:shadow transition-all"
                    >
                      {foodAssignmentLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Assigning...
                        </>
                      ) : (
                            <>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              Assign Selected
                            </>
                      )}
                    </button>
                    <button
                      onClick={removeFoodFromEvent}
                      disabled={foodAssignmentLoading || refreshingAfterOperation}
                          className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold shadow-sm hover:shadow transition-all"
                    >
                      {foodAssignmentLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Removing...
                        </>
                      ) : (
                            <>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                              Remove Selected
                            </>
                      )}
                    </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedFoodItems.map(foodId => {
                        const food = foodItems.find(f => String(f._id || f.id) === foodId);
                        return food ? (
                          <span 
                            key={foodId}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-blue-200 rounded-lg text-sm font-medium text-blue-900"
                          >
                            {food.image && (
                              <img src={food.image} alt={food.name} className="w-5 h-5 rounded object-cover" />
                            )}
                            {food.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {foodAssignmentError && (
                  <div className="bg-red-50 border-2 border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3">
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-medium">{foodAssignmentError}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* All Auditoriums Section */}
          {activeSection === 'all-audi' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">All Auditoriums</h2>
                    <p className="text-gray-600 text-sm">View all configured auditoriums</p>
                  </div>
                </div>

                {auditoriumsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                      <p className="text-gray-600 text-sm">Loading auditoriums…</p>
                    </div>
                  </div>
                ) : auditoriumsError ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{auditoriumsError}</div>
                ) : auditoriums.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No auditoriums</h3>
                    <p className="text-gray-600">Create an auditorium from the visual editor.</p>
                  </div>
                ) : (
                  <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {auditoriums.map((a: any) => (
                      <div key={a._id || a.id} className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-sm">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold text-gray-900">{a.name}</div>
                            <div className="text-xs text-gray-500">Layout: {a.layoutType || 'sectioned'}</div>
                          </div>
                          <div className="text-xs text-gray-500">Rows: {Array.isArray(a.rows) ? a.rows.length : 0}</div>
                        </div>
                        {Array.isArray(a.priceCategories) && a.priceCategories.length > 0 && (
                          <div className="mt-2 text-xs text-gray-600">
                            Prices: {a.priceCategories.map((p: any) => `${p.name} ₹${p.price}`).join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Manage Auditorium Section */}
          {activeSection === 'manage-audi' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">Manage Auditoriums</h2>
                    <p className="text-gray-600 text-sm">View, edit, and delete auditoriums</p>
                  </div>
                </div>

                {auditoriumsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                      <p className="text-gray-600 text-sm">Loading auditoriums…</p>
                    </div>
                  </div>
                ) : auditoriumsError ? (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">{auditoriumsError}</div>
                ) : auditoriums.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No auditoriums</h3>
                    <p className="text-gray-600">Click Create Audi to design a new auditorium.</p>
                  </div>
                ) : (
                  <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {auditoriums.map((a: any) => (
                      <div key={a._id || a.id} className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 truncate">{a.name}</div>
                            <div className="text-xs text-gray-500">Layout: {a.layoutType || 'sectioned'} • Rows: {Array.isArray(a.rows) ? a.rows.length : 0}</div>
                            {Array.isArray(a.priceCategories) && a.priceCategories.length > 0 && (
                              <div className="mt-1 text-xs text-gray-600 truncate">
                                Prices: {a.priceCategories.map((p: any) => `${p.name} ₹${p.price}`).join(', ')}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 items-end">
                            <button
                              onClick={() => openAuditoriumEdit(String(a._id || a.id))}
                              className="px-2 py-1 text-xs rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteAuditoriumById(String(a._id || a.id))}
                              className="px-2 py-1 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 disabled:opacity-60"
                              disabled={deletingAuditoriumId === String(a._id || a.id)}
                            >
                              {deletingAuditoriumId === String(a._id || a.id) ? 'Deleting…' : 'Delete'}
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

          {/* Editor sidebar removed as requested */}

          {/* Create Venue Section - Visual Seat Editor */}
          {activeSection === 'create-audi' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                <div className="mb-4">
                  <h2 className="text-2xl font-semibold text-gray-900">Create Venue</h2>
                  <p className="text-gray-600 text-sm">Design your seating layout using the visual seat editor</p>
                </div>
                <div className="-m-4">
                  <OwnerVisualEditor 
                    hideAuditoriumDropdown={true} 
                    isCreateMode={true} 
                    submitLabel="Create Venue"
                    initialData={{ name: '' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Edit Auditorium Section - Visual Seat Editor */}
          {activeSection === 'edit-audi' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-900">Edit Auditorium</h2>
                    <p className="text-gray-600 text-sm">Update seating layout and pricing</p>
                  </div>
                  <button onClick={() => setActiveSection('manage-audi')} className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">Back</button>
                </div>
                <div className="-m-4">
                  <OwnerVisualEditor
                    initialData={auditoriumEditData}
                    submitLabel="Update Auditorium"
                    hideAuditoriumDropdown={true}
                    onSubmit={async (payload: any) => {
                      try {
                        setAuditoriumEditing(true);
                        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                        const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
                        const res = await fetch(`${base}/api/auditoriums/${encodeURIComponent(String(payload.id))}`, {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                            ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {})
                          },
                          body: JSON.stringify({
                            id: payload.id,
                            name: payload.name,
                            layoutType: payload.layoutType,
                            rows: payload.rows,
                            priceCategories: payload.priceCategories,
                            headerAlignments: payload.headerAlignments,
                            columnOffsets: payload.columnOffsets,
                          }),
                        });
                        if (!res.ok) {
                          const text = await res.text().catch(() => '');
                          let msg = 'Failed to update auditorium';
                          try { const j = JSON.parse(text || '{}'); msg = j.error || msg; } catch {}
                          throw new Error(msg);
                        }
                        await refreshAuditoriums();
                        setActiveSection('manage-audi');
                      } catch (e: any) {
                        alert(e.message || 'Failed to update auditorium');
                      } finally {
                        setAuditoriumEditing(false);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {foodEditModalOpen && (
            <div className="fixed inset-0 z-50">
              {/* Backdrop */}
              <div className="absolute inset-0 bg-black/30" onClick={closeFoodEdit}></div>
              {/* Right sidebar drawer */}
              <div className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-xl border-l border-gray-200 transform transition-transform duration-300 ${foodEditModalOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="h-full flex flex-col">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">Edit Food Item</h3>
                    <button onClick={closeFoodEdit} className="text-gray-500 hover:text-gray-700">✕</button>
                  </div>
                  <div className="flex-1 overflow-auto p-6">
                    <div className="grid gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                        <input
                          value={foodEditDraft?.name || ''}
                          onChange={(e) => setFoodEditDraft((d: any) => ({ ...d, name: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Category (Veg/Non-Veg)</label>
                        <select
                          value={foodEditDraft?.category || 'veg'}
                          onChange={(e) => setFoodEditDraft((d: any) => ({ ...d, category: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                        >
                          <option value="veg">Veg</option>
                          <option value="non-veg">Non-Veg</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                        <textarea
                          value={foodEditDraft?.description || ''}
                          onChange={(e) => setFoodEditDraft((d: any) => ({ ...d, description: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                          rows={3}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Price</label>
                        <input
                          type="number"
                          value={foodEditDraft?.price ?? ''}
                          onChange={(e) => setFoodEditDraft((d: any) => ({ ...d, price: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Image (optional)</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setFoodEditDraft((d: any) => ({ ...d, imageFile: file }));
                            }
                          }}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
                    <button onClick={closeFoodEdit} className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button
                      onClick={submitFoodEdit}
                      disabled={foodEditing}
                      className="px-4 py-2 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {foodEditing ? 'Saving…' : 'Save changes'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Manage Events Section */}
          {activeSection === 'manage-events' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="mb-6">
                  <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                    <div>
                      <h2 className="text-2xl font-semibold text-gray-900">Manage Events</h2>
                      <p className="text-gray-600 text-sm">View and manage manage events on the platform</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
                        <input
                          value={eventsSearch}
                          onChange={(e) => setEventsSearch(e.target.value)}
                          placeholder="Search by name, description, organiser..."
                          className="w-full md:w-72 px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                        <select
                          value={eventsFilter}
                          onChange={(e) => setEventsFilter(e.target.value as any)}
                          className="px-3 py-2 border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none shadow-sm"
                        >
                          <option value="all">All</option>
                          <option value="approved">Approved</option>
                          <option value="unapproved">Unapproved</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {allEventsLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="flex flex-col items-center gap-4">
                      <div className="relative">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#f09536]/20"></div>
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#f09536] border-t-transparent absolute top-0 left-0"></div>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-700 font-medium">Loading events</p>
                        <p className="text-gray-500 text-sm">Please wait while we fetch your events...</p>
                      </div>
                    </div>
                  </div>
                ) : allEventsError ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-red-100 rounded-full">
                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-red-800">Error Loading Events</h3>
                    </div>
                    <p className="text-red-700 mb-4">{allEventsError}</p>
                    <button 
                      onClick={() => {
                        setAllEventsError(null);
                        // Trigger refetch by changing activeSection
                        setActiveSection('all-events');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-100 border border-red-200 rounded-lg hover:bg-red-200 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Try Again
                    </button>
                  </div>
                ) : (allEvents
                      .filter((e: any) => eventsFilter === 'all' ? true : (eventsFilter === 'approved' ? e.isApproved : !e.isApproved))
                      .filter((e: any) => {
                        const q = eventsSearch.trim().toLowerCase();
                        if (!q) return true;
                        const name = String(e.name || '').toLowerCase();
                        const desc = String(e.description || '').toLowerCase();
                        const creator = String(e.createdBy?.user_role || '').toLowerCase();
                        return name.includes(q) || desc.includes(q) || creator.includes(q);
                      })).length === 0 ? (
                  <div className="text-center py-16">
                    <div className="relative mb-6">
                      <div className="w-24 h-24 mx-auto bg-gradient-to-br from-[#f09536]/10 to-orange-100 rounded-full flex items-center justify-center">
                        <svg className="w-12 h-12 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 bg-[#f09536] rounded-full flex items-center justify-center">
                        <span className="text-white text-lg">🎪</span>
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No events yet</h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      You haven't created any events yet. Start by creating your first event to get started.
                    </p>
                    <button 
                      onClick={() => setActiveSection('event-create')}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#f09536] rounded-lg hover:bg-orange-600 transition-colors shadow-sm"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      Create Your First Event
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-8 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                    {allEvents
                      .filter((e: any) => eventsFilter === 'all' ? true : (eventsFilter === 'approved' ? e.isApproved : !e.isApproved))
                      .filter((e: any) => {
                        const q = eventsSearch.trim().toLowerCase();
                        if (!q) return true;
                        const name = String(e.name || '').toLowerCase();
                        const desc = String(e.description || '').toLowerCase();
                        const creator = String(e.createdBy?.user_role || '').toLowerCase();
                        return name.includes(q) || desc.includes(q) || creator.includes(q);
                      })
                      .map((event: any) => (
                      <div key={event._id || event.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:border-[#f09536]/20 transition-all duration-300 transform hover:-translate-y-1">
                        {/* Event Image Header */}
                        <div className="relative bg-gradient-to-br from-[#f09536]/10 to-orange-100">
                          {event.vertical_image ? (
                            <img 
                              src={event.vertical_image} 
                              alt={event.name}
                              className="w-full h-auto"
                              style={{ aspectRatio: 'auto' }}
                            />
                          ) : (
                            <div className="w-full h-48 flex items-center justify-center">
                              <div className="text-6xl text-[#f09536]/30">
                                🎪
                              </div>
                            </div>
                          )}
                          
                          {/* Status Badges Overlay */}
                          <div className="absolute top-4 left-4 flex flex-col gap-2">
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium shadow-sm ${
                              event.isApproved 
                                ? 'bg-green-500 text-white' 
                                : 'bg-yellow-500 text-white'
                            }`}>
                              {event.isApproved ? 'Approved' : '⏳ Pending'}
                            </span>
                            {event.isPriority && (
                              <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-purple-500 text-white shadow-sm">
                                ⭐ Priority
                              </span>
                            )}
                          </div>

                          {/* Creator Badge */}
                          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-white/90 text-gray-700 shadow-sm">
                              {event.createdBy?.user_role === 'OWNER' ? '👑 Owner' : '👤 Organiser'}
                            </span>
                            <button
                              onClick={() => setViewEventId((event._id || event.id)?.toString?.() || event._id || event.id)}
                              className="p-1.5 rounded-full bg-white/90 hover:bg-white text-gray-700 border border-gray-200 shadow-sm"
                              title="View details"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Event Content */}
                        <div className="p-6">
                          <div className="mb-4">
                            <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-[#f09536] transition-colors">
                              {event.name}
                            </h3>
                            
                            <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span className="font-medium">{new Date(event.date).toLocaleDateString('en-US', { 
                                  weekday: 'short', 
                                  month: 'short', 
                                  day: 'numeric' 
                                })}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <svg className="w-4 h-4 text-[#f09536]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="font-medium">{new Date(event.date).toLocaleTimeString('en-US', { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}</span>
                              </div>
                            </div>

                            {event.description && (
                              <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 mb-4">
                                {event.description}
                              </p>
                            )}

                            {/* Feature Indicators */}
                            <div className="flex items-center gap-3 mb-4">
                              {event.subscription && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5z" />
                                  </svg>
                                  Subscription
                                </span>
                              )}
                              {event.foodItem && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6" />
                                  </svg>
                                  Food Items
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Footer with Actions */}
                          <div className="border-t border-gray-100 pt-4">
                            <div className="flex items-center justify-between mb-4">
                              <div className="text-xs text-gray-500">
                                Created {new Date(event.createdAt).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric',
                                  year: 'numeric'
                                })}
                              </div>
                              {event.locationUrl && (
                                <a 
                                  href={event.locationUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-[#f09536] hover:text-orange-600 font-medium"
                                >
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  Location
                                </a>
                              )}
                            </div>

                            <div className="flex flex-col gap-3">
                              {/* Primary Actions Row */}
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => setSelectedEventId((event._id || event.id)?.toString?.() || event._id || event.id)}
                                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                  Edit
                                </button>
                                
                                <button 
                                  onClick={() => {
                                    setEventToDelete(event);
                                    setShowDeleteConfirm(true);
                                  }}
                                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  Delete
                                </button>
                              </div>

                              {/* Approve and Reject Buttons */}
                              <div className="flex flex-col gap-2">
                                <button 
                                  onClick={async () => {
                                    if (event.isApproved) return; // Don't do anything if already approved
                                    
                                    try {
                                      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                                      const res = await fetch(`/api/events/approve/${event._id || event.id}`, {
                                        method: 'PUT',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {})
                                        },
                                        body: JSON.stringify({
                                          isApprove: true,
                                          feedback: 'Event approved by owner'
                                        }),
                                      });
                                      
                                      if (res.ok) {
                                        // Update the event in the list
                                        setAllEvents((prev) => prev.map((e) => 
                                          ((e._id || e.id)?.toString?.() || e._id || e.id) === (event._id || event.id)
                                            ? { ...e, isApproved: true }
                                            : e
                                        ));
                                      }
                                    } catch (error) {
                                      console.error('Error approving event:', error);
                                      alert('Failed to approve event. Please try again.');
                                    }
                                  }}
                                  disabled={event.isApproved}
                                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 shadow-sm ${
                                    event.isApproved 
                                      ? 'text-green-700 bg-green-100 border border-green-200 cursor-not-allowed opacity-75' 
                                      : 'text-white bg-green-600 hover:bg-green-700'
                                  }`}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                  {event.isApproved ? 'Approved' : ' Approve Event'}
                                </button>

                                <button 
                                  onClick={() => {
                                    if (event.isApproved) return; // Don't do anything if already approved
                                    setEventToReject(event);
                                    setRejectionFeedback('');
                                    setShowRejectModal(true);
                                  }}
                                  disabled={event.isApproved}
                                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 shadow-sm ${
                                    event.isApproved
                                      ? 'text-gray-500 bg-gray-100 border border-gray-200 cursor-not-allowed opacity-75'
                                      : 'text-white bg-red-600 hover:bg-red-700'
                                  }`}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                  Reject Event
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
      
      
            </div>
          )}
          {/* Organiser List Section */}
          {activeSection === 'manage-organisers' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">Manage Organisers</h2>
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

          
          {/* Right Sidebar: Edit Organiser */}
          {selectedOrganiserId && (
            <div className="fixed inset-0 z-50">
              {/* backdrop */}
              <div className="absolute inset-0 bg-black/30" onClick={() => setSelectedOrganiserId(null)}></div>
              {/* drawer */}
              <div className="absolute right-0 top-0 h-full w-full sm:w-[520px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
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
                      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                      const res = await authenticatedFetch(`/api/owner/organiser/${selectedOrganiserId}`, { method: 'DELETE' });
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
                        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                        const payload = { organiser: { email: organiserDetail.email, name: organiserDetail.name, role: 'ORGANISER', mobile: organiserDetail.mobile, password: organiserDetail.password || 'Temp1234', status: organiserDetail.status || 'ACTIVE' } };
                        const res = await authenticatedFetch(`/api/owner/organiser/${selectedOrganiserId}`, { method: 'PUT', body: JSON.stringify(payload) });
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

          {/* Right Sidebar: Edit Event */}
          {selectedEventId && (
            <div className="fixed inset-0 z-50">
              {/* backdrop */}
              <div className="absolute inset-0 bg-black/30" onClick={() => setSelectedEventId(null)}></div>
              {/* drawer */}
              <div className="absolute right-0 top-0 h-full w-full sm:w-[800px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Edit Event</h3>
                    <p className="text-gray-500 text-sm">Update event details</p>
        </div>
                  <button className="text-gray-500 hover:text-gray-700" onClick={() => setSelectedEventId(null)}>✕</button>
                </div>
                <div className="p-4 space-y-4 overflow-auto">
                  {!eventDetail ? (
                    <p className="text-gray-600">Loading…</p>
                  ) : (
                    <>
                      {/* Basic Info */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Basic Info</h4>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Event Name</label>
                        <input 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.name || ''} 
                          onChange={(e) => setEventDetail({ ...eventDetail, name: e.target.value })} 
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                        <input 
                          type="datetime-local"
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.date ? new Date(eventDetail.date).toISOString().slice(0, 16) : ''} 
                          onChange={(e) => setEventDetail({ ...eventDetail, date: e.target.value })} 
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.description || ''} 
                          onChange={(e) => setEventDetail({ ...eventDetail, description: e.target.value })}
                          rows={3}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                        <input 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.address || ''} 
                          onChange={(e) => setEventDetail({ ...eventDetail, address: e.target.value })} 
                          placeholder="Enter event address"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                        <select
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                          value={eventDetail.district || ''}
                          onChange={(e) => setEventDetail({ ...eventDetail, district: e.target.value })}
                        >
                          <option value="">Select district</option>
                          {editDistricts.map((district: any) => (
                            <option key={district._id || district.id} value={district.name}>
                              {district.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                        <div className="space-y-2">
                          {editSelectedLocation ? (
                            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                              <p className="text-sm text-green-700 font-medium">{editSelectedLocation.formatted_address}</p>
                              <p className="text-xs text-green-600 mt-1">
                                Coordinates: {editSelectedLocation.lat.toFixed(6)}, {editSelectedLocation.lng.toFixed(6)}
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">No location selected</p>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditShowLocationPicker(true)}
                            className="w-full px-4 py-2 text-sm font-medium text-[#f09536] border border-[#f09536] rounded-lg hover:bg-[#f09536] hover:text-white transition-colors"
                          >
                            {editSelectedLocation ? 'Change Location' : 'Select Location on Map'}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location URL</label>
                        <input 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                          value={eventDetail.locationUrl || ''} 
                          onChange={(e) => setEventDetail({ ...eventDetail, locationUrl: e.target.value })} 
                          placeholder="Enter location URL (optional)"
                        />
                      </div>
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Assigned Organisers */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Assigned Organisers</h4>
                        {editOrganisersLoading ? (
                          <p className="text-sm text-gray-500">Loading organisers...</p>
                        ) : editOrganisers.length === 0 ? (
                          <p className="text-sm text-gray-500">No organisers available</p>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
                            {editOrganisers.map((organiser: any) => {
                              const organiserId = (organiser._id || organiser.id)?.toString?.() || organiser._id || organiser.id;
                              const isSelected = editSelectedOrganisers.includes(organiserId);
                              return (
                                <label key={organiserId} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setEditSelectedOrganisers([...editSelectedOrganisers, organiserId]);
                                      } else {
                                        setEditSelectedOrganisers(editSelectedOrganisers.filter(id => id !== organiserId));
                                      }
                                    }}
                                    className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                                  />
                                  <span className="text-sm text-gray-700">{organiser.name || organiser.email}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Types */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Types</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Booking Type</label>
                            <select
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                              value={eventDetail.bookingtype || ''}
                              onChange={(e) => setEventDetail({ ...eventDetail, bookingtype: e.target.value })}
                            >
                              <option value="">Select booking type</option>
                              <option value="random">Random Seat Selection</option>
                              <option value="manual">Manual Seat Selection</option>
                            </select>
                      </div>
                      <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Event Type</label>
                        <select 
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none" 
                              value={eventDetail.eventtype || ''}
                              onChange={(e) => setEventDetail({ ...eventDetail, eventtype: e.target.value })}
                            >
                              <option value="">Select event type</option>
                              <option value="booking">Booking</option>
                              <option value="reserve">Reserve</option>
                              <option value="viewonly">View-only</option>
                        </select>
                      </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Event Category</label>
                            <select
                              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#f09536] outline-none"
                              value={eventDetail.eventcategory || ''}
                              onChange={(e) => setEventDetail({ ...eventDetail, eventcategory: e.target.value })}
                            >
                              <option value="">Select event category</option>
                              <option value="yakshagana">Yakshagana</option>
                              <option value="play">Play</option>
                              <option value="sport">Sport</option>
                              <option value="experience">Experience</option>
                              <option value="livestream">Live Stream</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Images */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Images</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Vertical Image (500x750)</label>
                            <input
                              ref={editVerticalImageInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                setEditVerticalImage(file);
                                
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setEditVerticalImagePreview(reader.result as string);
                                  };
                                  reader.readAsDataURL(file);
                                } else {
                                  // If file is removed, show existing image if available
                                  if (eventDetail?.vertical_image) {
                                    const imageUrl = eventDetail.vertical_image.startsWith('http') 
                                      ? eventDetail.vertical_image 
                                      : `${window.location.origin}${eventDetail.vertical_image}`;
                                    setEditVerticalImagePreview(imageUrl);
                                  } else {
                                    setEditVerticalImagePreview(null);
                                  }
                                }
                              }}
                              className="w-full px-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none mb-2"
                            />
                            <p className="text-xs text-gray-500 mb-2">Required dimension: 500x750 pixels</p>
                            {editVerticalImagePreview && (
                              <div className="relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                                <img
                                  src={editVerticalImagePreview}
                                  alt="Vertical preview"
                                  className="w-full h-auto max-h-64 object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditVerticalImage(null);
                                    if (editVerticalImageInputRef.current) {
                                      editVerticalImageInputRef.current.value = '';
                                    }
                                    if (eventDetail?.vertical_image) {
                                      const imageUrl = eventDetail.vertical_image.startsWith('http') 
                                        ? eventDetail.vertical_image 
                                        : `${window.location.origin}${eventDetail.vertical_image}`;
                                      setEditVerticalImagePreview(imageUrl);
                                    } else {
                                      setEditVerticalImagePreview(null);
                                    }
                                  }}
                                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                                  title="Remove image"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Horizontal Image (1280x640)</label>
                            <input
                              ref={editHorizontalImageInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                setEditHorizontalImage(file);
                                
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setEditHorizontalImagePreview(reader.result as string);
                                  };
                                  reader.readAsDataURL(file);
                                } else {
                                  // If file is removed, show existing image if available
                                  if (eventDetail?.horizontal_image) {
                                    const imageUrl = eventDetail.horizontal_image.startsWith('http') 
                                      ? eventDetail.horizontal_image 
                                      : `${window.location.origin}${eventDetail.horizontal_image}`;
                                    setEditHorizontalImagePreview(imageUrl);
                                  } else {
                                    setEditHorizontalImagePreview(null);
                                  }
                                }
                              }}
                              className="w-full px-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#f09536] outline-none mb-2"
                            />
                            <p className="text-xs text-gray-500 mb-2">Required dimension: 1280x640 pixels</p>
                            {editHorizontalImagePreview && (
                              <div className="relative border border-gray-200 rounded-lg overflow-hidden bg-gray-50">
                                <img
                                  src={editHorizontalImagePreview}
                                  alt="Horizontal preview"
                                  className="w-full h-auto max-h-64 object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditHorizontalImage(null);
                                    if (editHorizontalImageInputRef.current) {
                                      editHorizontalImageInputRef.current.value = '';
                                    }
                                    if (eventDetail?.horizontal_image) {
                                      const imageUrl = eventDetail.horizontal_image.startsWith('http') 
                                        ? eventDetail.horizontal_image 
                                        : `${window.location.origin}${eventDetail.horizontal_image}`;
                                      setEditHorizontalImagePreview(imageUrl);
                                    } else {
                                      setEditHorizontalImagePreview(null);
                                    }
                                  }}
                                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                                  title="Remove image"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Options */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Options</h4>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center">
                          <input 
                            type="checkbox" 
                            id="subscription-edit"
                            checked={eventDetail.subscription || false} 
                            onChange={(e) => setEventDetail({ ...eventDetail, subscription: e.target.checked })}
                            className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                          />
                          <label htmlFor="subscription-edit" className="ml-2 text-sm text-gray-700">Subscription</label>
                        </div>
                        <div className="flex items-center">
                          <input 
                            type="checkbox" 
                            id="foodItem-edit"
                            checked={eventDetail.foodItem || false} 
                            onChange={(e) => setEventDetail({ ...eventDetail, foodItem: e.target.checked })}
                            className="h-4 w-4 text-[#f09536] focus:ring-[#f09536] border-gray-300 rounded"
                          />
                          <label htmlFor="foodItem-edit" className="ml-2 text-sm text-gray-700">Food Items</label>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                
                {/* Location Picker Modal for Edit */}
                {editShowLocationPicker && (
                  <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-auto">
                      <div className="p-4 border-b flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900">Select Location</h3>
                        <button
                          onClick={() => setEditShowLocationPicker(false)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="p-4">
                        <GoogleMapsLocationPicker
                          isOpen={editShowLocationPicker}
                          onLocationSelect={(location) => {
                            setEditSelectedLocation(location);
                            setEventDetail({
                              ...eventDetail,
                              address: location.formatted_address
                            });
                            setEditShowLocationPicker(false);
                          }}
                          onClose={() => setEditShowLocationPicker(false)}
                          initialLocation={editSelectedLocation || undefined}
                        />
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="p-4 border-t mt-auto flex items-center justify-between">
                  <button 
                    disabled={eventDeleting} 
                    onClick={async () => {
                      try {
                        setEventDeleting(true);
                        const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                        const res = await fetch(`/api/events/${selectedEventId}`, { 
                          method: 'DELETE', 
                          headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {} 
                        });
                        if (res.ok) {
                          setAllEvents((prev) => prev.filter((x) => ((x._id || x.id)?.toString?.() || x._id || x.id) !== selectedEventId));
                          setSelectedEventId(null);
                        }
                      } finally {
                        setEventDeleting(false);
                      }
                    }} 
                    className="px-4 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    {eventDeleting ? 'Deleting…' : 'Delete'}
                  </button>
                  <div className="space-x-2">
                    <button 
                      className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50" 
                      onClick={() => setSelectedEventId(null)}
                    >
                      Cancel
                    </button>
                    <button 
                      disabled={eventSaving || !eventDetail} 
                      onClick={async () => {
                        if (!eventDetail) return;
                        try {
                          setEventSaving(true);
                          const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                          const formData = new FormData();
                          formData.append('name', eventDetail.name);
                          formData.append('date', eventDetail.date);
                          formData.append('auditoriumId', eventDetail.auditoriumId);
                          formData.append('description', eventDetail.description || '');
                          // Use address from selectedLocation if available, otherwise use address state
                          const finalAddress = editSelectedLocation?.formatted_address || eventDetail.address || '';
                          formData.append('address', finalAddress);
                          formData.append('district', eventDetail.district || '');
                          formData.append('locationUrl', eventDetail.locationUrl || '');
                          formData.append('subscription', eventDetail.subscription?.toString() || 'false');
                          formData.append('foodItem', eventDetail.foodItem?.toString() || 'false');
                          // New required fields per PUT API
                          formData.append('bookingtype', String(eventDetail.bookingtype || ''));
                          formData.append('eventtype', String(eventDetail.eventtype || ''));
                          formData.append('eventcategory', String(eventDetail.eventcategory || ''));
                          // Always include organisers field as JSON array string
                          formData.append('organisers', JSON.stringify(editSelectedOrganisers));
                          if (editVerticalImage) { formData.append('vertical_image', editVerticalImage); }
                          if (editHorizontalImage) { formData.append('horizontal_image', editHorizontalImage); }
                          
                          // Add location data if selected
                          if (editSelectedLocation) {
                            formData.append('locationData', JSON.stringify({
                              formatted_address: editSelectedLocation.formatted_address,
                              lat: editSelectedLocation.lat,
                              lng: editSelectedLocation.lng
                            }));
                          }
                          
                          const res = await fetch(`/api/events/${selectedEventId}`, { 
                            method: 'PUT', 
                            headers: { 
                              ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {}) 
                            }, 
                            body: formData 
                          });
                          if (res.ok) {
                            setAllEvents((prev) => prev.map((x) => (((x._id || x.id)?.toString?.() || x._id || x.id) === selectedEventId ? { ...x, ...eventDetail } : x)));
                            setSelectedEventId(null);
                          }
                        } finally {
                          setEventSaving(false);
                        }
                      }} 
                      className="px-4 py-2 rounded-lg bg-[#f09536] text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {eventSaving ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Right Sidebar: View Event (Read-only) */}
          {viewEventId && (
            <div className="fixed inset-0 z-50">
              {/* backdrop */}
              <div className="absolute inset-0 bg-black/30" onClick={() => setViewEventId(null)}></div>
              {/* drawer */}
              <div className="absolute right-0 top-0 h-full w-full sm:w-[800px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
                <div className="p-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Event Details</h3>
                    <p className="text-gray-500 text-sm">View event information</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="text-gray-500 hover:text-gray-700" onClick={() => setViewEventId(null)}>✕</button>
                  </div>
                </div>
                <div className="p-4 space-y-4 overflow-auto">
                  {!viewEventDetail ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                    </div>
                  ) : (
                    <>
                      {/* Event Images Section */}
                      <div className="space-y-4 mb-6">
                        <h4 className="text-sm font-semibold text-gray-900">Event Images</h4>
                        
                        {/* Vertical Image */}
                        <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">Vertical Image</p>
                            </div>
                          </div>
                          {viewEventDetail.vertical_image ? (
                            <button
                              onClick={() => setViewingImage({ url: viewEventDetail.vertical_image, type: 'vertical' })}
                              className="flex items-center gap-2 px-3 py-2 text-sm text-[#f09536] border border-[#f09536] rounded-lg hover:bg-[#f09536] hover:text-white transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              View
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">Not uploaded</span>
                          )}
                        </div>

                        {/* Horizontal Image */}
                        <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">Horizontal Image</p>
                            </div>
                          </div>
                          {viewEventDetail.horizontal_image ? (
                            <button
                              onClick={() => setViewingImage({ url: viewEventDetail.horizontal_image, type: 'horizontal' })}
                              className="flex items-center gap-2 px-3 py-2 text-sm text-[#f09536] border border-[#f09536] rounded-lg hover:bg-[#f09536] hover:text-white transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              View
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">Not uploaded</span>
                          )}
                        </div>
                      </div>

                      <hr className="my-4 border-gray-200" />

                      {/* Basic Info */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Basic Information</h4>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Event Name</label>
                          <p className="text-sm text-gray-900 font-medium">{viewEventDetail.name || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Date & Time</label>
                          <p className="text-sm text-gray-900">
                            {viewEventDetail.date 
                              ? `${new Date(viewEventDetail.date).toLocaleDateString('en-US', { 
                                  weekday: 'long', 
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })} at ${new Date(viewEventDetail.date).toLocaleTimeString('en-US', { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}`
                              : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{viewEventDetail.description || 'No description'}</p>
                        </div>
                        {viewEventDetail.address && (
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Address</label>
                            <p className="text-sm text-gray-900">{viewEventDetail.address}</p>
                          </div>
                        )}
                        {viewEventDetail.district && (
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">District</label>
                            <p className="text-sm text-gray-900 capitalize">{viewEventDetail.district}</p>
                          </div>
                        )}
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Types */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Event Types</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Booking Type</label>
                            <p className="text-sm text-gray-900 capitalize">{viewEventDetail.bookingtype || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Event Type</label>
                            <p className="text-sm text-gray-900 capitalize">{viewEventDetail.eventtype || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
                            <p className="text-sm text-gray-900 capitalize">{viewEventDetail.eventcategory || 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Status */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Status</h4>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            viewEventDetail.isApproved 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {viewEventDetail.isApproved ? '✓ Approved' : '⏳ Pending Approval'}
                          </span>
                          {viewEventDetail.isPriority && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                              ⭐ Priority Event #{viewEventDetail.priorityId}
                            </span>
                          )}
                        </div>
                      </div>

                      <hr className="my-2 border-gray-200" />

                      {/* Options */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Features</h4>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center">
                            <span className={`text-sm ${viewEventDetail.subscription ? 'text-green-600' : 'text-gray-400'}`}>
                              {viewEventDetail.subscription ? '✓' : '✗'}
                            </span>
                            <span className="ml-2 text-sm text-gray-700">Subscription</span>
                          </div>
                          <div className="flex items-center">
                            <span className={`text-sm ${viewEventDetail.foodItem ? 'text-green-600' : 'text-gray-400'}`}>
                              {viewEventDetail.foodItem ? '✓' : '✗'}
                            </span>
                            <span className="ml-2 text-sm text-gray-700">Food Items</span>
                          </div>
                        </div>
                      </div>

                      {/* Auditorium Info */}
                      {viewEventDetail.auditoriumId && (
                        <>
                          <hr className="my-2 border-gray-200" />
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-gray-900">Venue</h4>
                            <p className="text-sm text-gray-700">Auditorium: {viewEventDetail.auditorium?.name}</p>
                          </div>
                        </>
                      )}

                      {/* Location */}
                      {(viewEventDetail.locationUrl || viewEventDetail.locationData) && (
                        <>
                          <hr className="my-2 border-gray-200" />
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-gray-900">Location</h4>
                            {viewEventDetail.locationData?.formatted_address && (
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Formatted Address</label>
                                <p className="text-sm text-gray-900">{viewEventDetail.locationData.formatted_address}</p>
                              </div>
                            )}
                            {viewEventDetail.locationData?.lat && viewEventDetail.locationData?.lng && (
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Coordinates</label>
                                <p className="text-sm text-gray-900">
                                  {viewEventDetail.locationData.lat}, {viewEventDetail.locationData.lng}
                                </p>
                                <a 
                                  href={`https://www.google.com/maps?q=${viewEventDetail.locationData.lat},${viewEventDetail.locationData.lng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[#f09536] hover:underline mt-1 inline-block"
                                >
                                  View on Google Maps →
                                </a>
                              </div>
                            )}
                            {viewEventDetail.locationUrl && (
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Location URL</label>
                                <a 
                                  href={viewEventDetail.locationUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-sm text-[#f09536] hover:underline break-all"
                                >
                                  {viewEventDetail.locationUrl}
                                </a>
                              </div>
                            )}
                          </div>
                        </>
                      )}

                      {/* Assigned Organisers */}
                      {viewEventDetail.organisers && (
                        <>
                          <hr className="my-2 border-gray-200" />
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold text-gray-900">Assigned Organisers</h4>
                            {(() => {
                              let organisersList: string[] = [];
                              if (Array.isArray(viewEventDetail.organisers)) {
                                organisersList = viewEventDetail.organisers;
                              } else if (typeof viewEventDetail.organisers === 'string') {
                                try {
                                  organisersList = JSON.parse(viewEventDetail.organisers);
                                } catch {
                                  organisersList = [];
                                }
                              }
                              
                              if (organisersList.length === 0) {
                                return <p className="text-sm text-gray-500">No organisers assigned</p>;
                              }
                              
                              return (
                                <div className="space-y-2">
                                  {organisersList.map((orgId: string, index: number) => (
                                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                                      <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-xs font-medium text-orange-700">
                                        {index + 1}
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-sm text-gray-900 font-medium">Organiser ID</p>
                                        <p className="text-xs text-gray-500 font-mono">{orgId}</p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                        </>
                      )}

                      {/* Created Info */}
                      <hr className="my-2 border-gray-200" />
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Created by:</span>
                          <span className="capitalize">{viewEventDetail.createdBy?.user_role === 'OWNER' ? 'Owner' : 'Organiser'}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Created on:</span>
                          <span>
                            {viewEventDetail.createdAt 
                              ? new Date(viewEventDetail.createdAt).toLocaleDateString('en-US', { 
                                  year: 'numeric', 
                                  month: 'short', 
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="p-4 border-t mt-auto">
                  <button
                    onClick={() => setViewEventId(null)}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteConfirm && eventToDelete && (
            <div className="fixed inset-0 z-50">
              <div className="absolute inset-0 bg-black/30" onClick={() => setShowDeleteConfirm(false)}></div>
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-red-100 rounded-full">
                      <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Delete Event</h3>
                      <p className="text-gray-600 text-sm">This action cannot be undone</p>
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <p className="text-gray-700 mb-2">Are you sure you want to delete this event?</p>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="font-medium text-gray-900">{eventToDelete.name}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(eventToDelete.date).toLocaleDateString()} at {new Date(eventToDelete.date).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700"
                    >
                      Cancel
                    </button>
                    <button 
                      disabled={eventDeleting}
                      onClick={async () => {
                        try {
                          setEventDeleting(true);
                          const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                          const res = await fetch(`/api/events/${eventToDelete._id || eventToDelete.id}`, { 
                            method: 'DELETE', 
                            headers: ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {} 
                          });
                          if (res.ok) {
                            setAllEvents((prev) => prev.filter((x) => ((x._id || x.id)?.toString?.() || x._id || x.id) !== (eventToDelete._id || eventToDelete.id)));
                            setShowDeleteConfirm(false);
                            setEventToDelete(null);
                          }
                        } finally {
                          setEventDeleting(false);
                        }
                      }}
                      className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {eventDeleting ? 'Deleting…' : 'Delete Event'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reject Event Modal with Feedback */}
      {showRejectModal && eventToReject && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => {
            setShowRejectModal(false);
            setRejectionFeedback('');
            setEventToReject(null);
          }}></div>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-100 rounded-full">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Reject Event</h3>
                  <p className="text-gray-600 text-sm">Please provide a reason for rejection</p>
                </div>
              </div>
              
              <div className="mb-6">
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <p className="font-medium text-gray-900">{eventToReject.name}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(eventToReject.date).toLocaleDateString()} at {new Date(eventToReject.date).toLocaleTimeString()}
                  </p>
                </div>
                
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason for Rejection <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectionFeedback}
                  onChange={(e) => setRejectionFeedback(e.target.value)}
                  placeholder="Please provide detailed feedback on why this event is being rejected. This will be sent to the organiser."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none resize-none"
                  rows={5}
                  required
                />
                <p className="text-xs text-gray-500 mt-2">
                  This feedback will be sent to the organiser via notification.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectionFeedback('');
                    setEventToReject(null);
                  }}
                  disabled={rejectingEvent}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  disabled={rejectingEvent || !rejectionFeedback.trim()}
                  onClick={async () => {
                    if (!rejectionFeedback.trim()) return;
                    
                    try {
                      setRejectingEvent(true);
                      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
                      const res = await fetch(`/api/events/approve/${eventToReject._id || eventToReject.id}`, {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {})
                        },
                        body: JSON.stringify({
                          isApprove: false,
                          feedback: rejectionFeedback.trim()
                        }),
                      });
                      
                      if (res.ok) {
                        // Update the event in the list
                        setAllEvents((prev) => prev.map((e) => 
                          ((e._id || e.id)?.toString?.() || e._id || e.id) === (eventToReject._id || eventToReject.id)
                            ? { ...e, isApproved: false }
                            : e
                        ));
                        alert('Event rejected successfully. Notification has been sent to the organiser.');
                        setShowRejectModal(false);
                        setRejectionFeedback('');
                        setEventToReject(null);
                      } else {
                        const error = await res.json().catch(() => ({}));
                        throw new Error(error?.error || 'Failed to reject event');
                      }
                    } catch (error: any) {
                      console.error('Error rejecting event:', error);
                      alert(error?.message || 'Failed to reject event. Please try again.');
                    } finally {
                      setRejectingEvent(false);
                    }
                  }}
                  className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {rejectingEvent ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Send Rejection
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal */}
      {showCreatePostModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Post</h3>
            
            <form onSubmit={(e) => { e.preventDefault(); createPost(); }}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={postFormData.description}
                  onChange={(e) => setPostFormData({ ...postFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                  rows={4}
                  placeholder="Write your post description..."
                  required
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPostFormData({ ...postFormData, image: e.target.files?.[0] || null })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                  required
                />
              </div>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreatePostModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPostLoading}
                  className="flex-1 px-4 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#e0852e] disabled:opacity-50"
                >
                  {createPostLoading ? 'Creating...' : 'Create Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Priority Modal */}
      {priorityModalOpen && selectedEventForPriority && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Set Event Priority
            </h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Event: {selectedEventForPriority.name}</p>
              <p className="text-xs text-gray-500">
                Current Priority: {selectedEventForPriority.priorityId || 'None'}
              </p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority Number (1 = highest priority)
              </label>
              <input
                type="number"
                min="1"
                value={targetPriority}
                onChange={(e) => setTargetPriority(parseInt(e.target.value) || 1)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter priority number (e.g., 1, 2, 3...)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Lower numbers = higher priority. Other events will be shifted accordingly.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setPriorityModalOpen(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => setEventPriority(
                  String(selectedEventForPriority._id || selectedEventForPriority.id), 
                  targetPriority
                )}
                disabled={settingPriority === String(selectedEventForPriority._id || selectedEventForPriority.id)}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-60"
              >
                {settingPriority ? 'Setting...' : 'Set Priority'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Size Image Viewer Modal */}
      {viewingImage && (
        <div 
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setViewingImage(null)}
        >
          <div 
            className="relative w-full h-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  viewingImage.type === 'vertical' ? 'bg-orange-100' : 'bg-blue-100'
                }`}>
                  <svg className={`w-5 h-5 ${
                    viewingImage.type === 'vertical' ? 'text-orange-600' : 'text-blue-600'
                  }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {viewingImage.type === 'vertical' ? 'Vertical Image' : 'Horizontal Image'}
                  </h3>
                  <p className="text-sm text-gray-300">
                    {viewingImage.type === 'vertical' ? '500x750 pixels' : '1280x640 pixels'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingImage(null)}
                className="p-2 text-white hover:bg-white/10 rounded-lg transition-colors"
                aria-label="Close image viewer"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Image Container */}
            <div className="flex-1 flex items-center justify-center overflow-auto">
              <div className="relative max-w-full max-h-full">
                <img
                  src={viewingImage.url}
                  alt={viewingImage.type === 'vertical' ? 'Vertical event image' : 'Horizontal event image'}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                  style={{
                    maxWidth: viewingImage.type === 'vertical' ? '500px' : '1280px',
                    maxHeight: viewingImage.type === 'vertical' ? '750px' : '640px',
                  }}
                />
              </div>
            </div>

            {/* Footer Info */}
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-400">
                Click outside or press ESC to close
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Auth Expired Modal */}
      <AuthExpiredModal />
    </div>
  );
}
