
"use client";
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import SeatMap from '@/components/SeatMap';
import WhatsAppShareButton from '@/components/WhatsAppShareButton';
import OrganiserHeader from '@/components/OrganiserHeader';
// @ts-ignore - html2canvas types not available
import html2canvas from 'html2canvas';
import { authenticatedFetch } from '@/lib/api-utils';

function MakeBookingContent() {
  const [events, setEvents] = useState<any[]>([]);
  const [eventId, setEventId] = useState('');
  const [eventName, setEventName] = useState('');
  const [eventBookingType, setEventBookingType] = useState<string>(''); // 'random' or 'manual'
  const [auditorium, setAuditorium] = useState<any[]>([]);
  const [auditoriumMeta, setAuditoriumMeta] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [booked, setBooked] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [blockMode, setBlockMode] = useState(false);
  const [blockSelection, setBlockSelection] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [paid, setPaid] = useState('');
  const [paidError, setPaidError] = useState('');
  const [remaining, setRemaining] = useState('');
  const [remainingError, setRemainingError] = useState('');
  const [showUnPaidStatus, setShowUnPaidStatus] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState<any>(null);
  const [editTotal, setEditTotal] = useState('');
  const [editRemaining, setEditRemaining] = useState('');
  const [editShowUnPaidStatus, setEditShowUnPaidStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastBooking, setLastBooking] = useState<any>(null);
  const [showStats, setShowStats] = useState(false);
  const [showBookings, setShowBookings] = useState(false);
  const [showSeatsByRow, setShowSeatsByRow] = useState(false);
  const [showCategoryWarning, setShowCategoryWarning] = useState(false);
  const [pendingSeatId, setPendingSeatId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showAmount, setShowAmount] = useState(true);
  const [headerAlignments, setHeaderAlignments] = useState<('left' | 'center' | 'right')[]>([]);
  const [columnOffsets, setColumnOffsets] = useState<number[]>([]);
  const [alphabetPosition, setAlphabetPosition] = useState<string>('center');
  const [stagePosition, setStagePosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [seatLayoutPosition, setSeatLayoutPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [alphabetOffset, setAlphabetOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  // Random seat selection state
  const [randomSelectedCategory, setRandomSelectedCategory] = useState('');
  const [randomSeatCount, setRandomSeatCount] = useState(0);
  const [randomLoading, setRandomLoading] = useState(false);
  const [randomAvailableCategories, setRandomAvailableCategories] = useState<any[]>([]);
  // Removed category filter from make booking page
  const searchParams = useSearchParams();
  const seatMapRef = useRef<HTMLDivElement | null>(null);
  // Dropdown menu state for booking actions
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.booking-dropdown')) {
        setOpenDropdownId(null);
      }
    };

    if (openDropdownId) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openDropdownId]);

  const downloadSeatMapImage = async () => {
    const node = seatMapRef.current;
    if (!node) return;

    const previousZoom = zoom;
    try {
      // Ensure intrinsic sizing
      setZoom(1);
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      // Clone into an offscreen container to avoid viewport clipping/overlays
      const offscreen = document.createElement('div');
      offscreen.style.position = 'fixed';
      offscreen.style.left = '-10000px';
      offscreen.style.top = '0';
      offscreen.style.background = '#ffffff';
      offscreen.style.zIndex = '-1';

      const clone = node.cloneNode(true) as HTMLElement;
      // Remove any transforms that depend on runtime zoom
      (clone as HTMLElement).style.transform = 'none';
      (clone as HTMLElement).style.position = 'static';
      offscreen.appendChild(clone);
      document.body.appendChild(offscreen);

      // Allow layout
      await new Promise(requestAnimationFrame);

      const fullWidth = Math.max(clone.scrollWidth, clone.clientWidth);
      const fullHeight = Math.max(clone.scrollHeight, clone.clientHeight);

      const canvas = await html2canvas(clone, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        width: fullWidth,
        height: fullHeight,
        logging: false
      });

      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      const ts = new Date();
      const tsStr = `${ts.getFullYear()}-${String(ts.getMonth()+1).padStart(2,'0')}-${String(ts.getDate()).padStart(2,'0')}_${String(ts.getHours()).padStart(2,'0')}${String(ts.getMinutes()).padStart(2,'0')}`;
      link.download = `seatmap-${eventName || 'event'}-${tsStr}.png`;
      link.href = dataUrl;
      link.click();

      // Cleanup
      document.body.removeChild(offscreen);
    } catch (e) {
      console.error('Screenshot error:', e);
      alert('Failed to export seat map image. Please try again.');
    } finally {
      setZoom(previousZoom);
    }
  };

  useEffect(() => {
    async function loadEvents() {
      try {
        // Check for any valid authentication token
        const orgToken = sessionStorage.getItem('orgToken');
        const userToken = sessionStorage.getItem('userToken');
        const ownerToken = sessionStorage.getItem('ownerToken');
        const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
        
        const token = orgToken || userToken || ownerToken || gatekeeperToken;
        if (!token) {
          setError('No authentication token found. Please log in to access this page.');
          setLoading(false);
          return;
        }

        // Get organiser user ID from sessionStorage
        let organiserUserId = '';
        const orgUser = sessionStorage.getItem('orgUser');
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
          setLoading(false);
          return;
        }

        // Call organiser profile API which returns events for this organiser
        const apiUrl = `/api/owner/organiser/${organiserUserId}/profile`;
        const response = await authenticatedFetch(apiUrl);
        
        if (response.ok) {
          const data = await response.json();
          // Extract events from the response
          setEvents(Array.isArray(data.events) ? data.events : []);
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

  // Auto-select event if provided via query param ?event=...
  useEffect(() => {
    try {
      const preSelected = searchParams?.get('event') || '';
      if (preSelected && !eventId) {
        setEventId(preSelected);
      }
    } catch {}
  }, [searchParams]);

  // Function to load event data (bookings, auditorium, groups)
  const loadEventData = async () => {
    if (!eventId) {
      setAuditorium([]);
      setAuditoriumMeta(null);
      setGroups([]);
      setBooked([]);
      setEventBookingType('');
      return;
    }

    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) return;

      // Load event details to get bookingtype
      const eventResponse = await fetch(`/api/events/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (eventResponse.ok) {
        const eventData = await eventResponse.json();
        setEventBookingType(eventData.bookingtype || 'manual'); // Default to 'manual' if not set
      }

      // Load auditorium data
      const audResponse = await fetch(`/api/events/${eventId}/auditorium`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (audResponse.ok) {
        const audData = await audResponse.json();
        
        setAuditorium(audData.rows || []);
        setAuditoriumMeta({
          layoutType: audData.layoutType,
          curved: audData.curved
        });
        // Load layout settings from auditorium data
        setHeaderAlignments(audData.headerAlignments || []);
        setColumnOffsets(audData.columnOffsets || [0, 0, 0]);
        // Load visual layout positioning fields
        setAlphabetPosition(audData.alphabetPosition || 'center');
        setStagePosition(audData.stagePosition || { x: 0, y: 0 });
        setSeatLayoutPosition(audData.seatLayoutPosition || { x: 0, y: 0 });
        setAlphabetOffset(audData.alphabetOffset || { x: 0, y: 0 });
      } else {
        
      }

      // Load groups data
      const groupsResponse = await fetch(`/api/events/${eventId}/groups`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (groupsResponse.ok) {
        const groupsData = await groupsResponse.json();
        
        setGroups(Array.isArray(groupsData) ? groupsData : []);
      } else {
        
      }

      // Load bookings data
      const bookingsResponse = await fetch(`/api/events/${eventId}/bookings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (bookingsResponse.ok) {
        const bookingsData = await bookingsResponse.json();
        setAllBookings(Array.isArray(bookingsData) ? bookingsData : []);
        const bookedSeats = bookingsData.flatMap((booking: any) => booking.seats || []);
        setBooked(bookedSeats);
      } else {
        
      }

      // Load blocked seats
      const blockedRes = await fetch(`/api/events/${eventId}/blocks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (blockedRes.ok) {
        const data = await blockedRes.json();
        setBlocked(Array.isArray(data?.seats) ? data.seats : []);
      }
    } catch (error) {
      
    }
  };

  useEffect(() => {
    loadEventData();
  }, [eventId]);

  // Load available categories for random selection
  const loadRandomAvailableCategories = async () => {
    if (!eventId || eventBookingType !== 'random') {
      setRandomAvailableCategories([]);
      return;
    }
    
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) return;
      
      const response = await fetch(`/api/events/${eventId}/random`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ category: '', seatCount: 0 }) // This will return all categories
      });
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.data && data.data.availableSeats) {
          const categories = Object.entries(data.data.availableSeats).map(([name, info]: [string, any]) => ({
            name,
            price: info.price,
            availableCount: info.availableCount,
            totalSeats: info.totalSeats
          }));
          setRandomAvailableCategories(categories);
        }
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  // Load categories when event is random
  useEffect(() => {
    if (eventBookingType === 'random' && eventId) {
      loadRandomAvailableCategories();
    } else {
      setRandomAvailableCategories([]);
      setRandomSelectedCategory('');
      setRandomSeatCount(0);
    }
  }, [eventBookingType, eventId]);

  // Random seat selection function
  const handleRandomSeatSelection = async () => {
    if (!randomSelectedCategory) return;
    
    // If 0 seats selected, clear current selection
    if (randomSeatCount === 0) {
      setSelected([]);
      return;
    }
    
    try {
      setRandomLoading(true);
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        setRandomLoading(false);
        return;
      }
      
      const response = await fetch(`/api/events/${eventId}/random`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ category: randomSelectedCategory, seatCount: randomSeatCount })
      });
      
      if (response.ok) {
        const data = await response.json();
        setSelected(data.data.selectedSeats);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to select random seats');
      }
    } catch (error) {
      console.error('Error selecting random seats:', error);
      alert('Failed to select random seats');
    } finally {
      setRandomLoading(false);
    }
  };

  useEffect(() => {
    if (!eventId) { setEventName(''); return; }
    const ev = events.find((e:any)=> (e._id||e.id) === eventId);
    setEventName(ev?.name || '');
  }, [eventId, events]);

  // Helper function to get seat category
  const getSeatCategory = (seatId: string) => {
    // First try to find in seat groups (new system)
    let group = groups.find((g: any) => g.seats.includes(seatId));
    if (group) {
      return group.category || 'Standard';
    }
    
    // Fallback to auditorium price categories (visual editor system)
    const seatRow = seatId.charAt(0); // Get row letter (A, B, C, etc.)
    const rowData = auditorium.find((row: any) => row.label === seatRow);
    if (rowData && rowData.category) {
      return rowData.category;
    }
    
    return 'Standard';
  };

  // Format a list of seats grouped by their category, e.g. "First Class (P1, P2)"
  const formatSeatsByCategoryList = (seats: string[]) => {
    if (!Array.isArray(seats) || seats.length === 0) return '';
    const grouped: Record<string, string[]> = {};
    seats.forEach((s) => {
      const cat = getSeatCategory(s);
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(s);
    });
    return Object.entries(grouped)
      .map(([cat, list]) => `${cat} (${list.join(', ')})`)
      .join(', ');
  };

  // Return only unique seat categories for the provided seats
  const formatSeatCategoriesOnly = (seats: string[]) => {
    if (!Array.isArray(seats) || seats.length === 0) return '';
    const set = new Set<string>();
    seats.forEach((s) => set.add(getSeatCategory(s)));
    return Array.from(set).join(', ');
  };

  // Display formatter for Created column: date without year, time without seconds
  const formatCreatedDisplay = (value: any) => {
    if (!value) return '-';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '-';
    const dateStr = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const timeStr = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return `${dateStr}, ${timeStr}`;
  };

  // Get the single category for a booking (we enforce one-category selection)
  const getBookingCategory = (b: any): string => {
    const seats: string[] = Array.isArray(b?.seats) ? b.seats : [];
    if (seats.length === 0) return '';
    return getSeatCategory(seats[0]) || '';
  };

  // Preferred ordering for categories
  const preferredCategoryOrder = useMemo(() => [
    'ಗೌರವ ಪ್ರವೇಶ',
    'Book My Show',
    'First Class'
  ], []);

  // Sorted bookings list by newest first (createdAt descending)
  const sortedBookingsByCategory = useMemo(() => {
    const list = Array.isArray(allBookings) ? [...allBookings] : [];
    return list.sort((a: any, b: any) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [allBookings]);

  // Map each seat id (e.g., "A1") to its booking for quick lookup
  const seatIdToBooking = useMemo(() => {
    const map = new Map<string, any>();
    const bookings = Array.isArray(allBookings) ? allBookings : [];
    bookings.forEach((b: any) => {
      const seats = Array.isArray(b?.seats) ? b.seats : [];
      seats.forEach((s: string) => {
        if (s) {
          map.set(s, b);
        }
      });
    });
    return map;
  }, [allBookings]);

  // Unique categories present in current bookings list (sorted by preferred order then alphabetically)
  const availableCategories = useMemo(() => {
    const categories = new Set<string>();
    (Array.isArray(allBookings) ? allBookings : []).forEach((b: any) => {
      const cat = getBookingCategory(b);
      if (cat) categories.add(cat);
    });
    const list = Array.from(categories);
    const prefIndex = (c: string) => {
      const i = preferredCategoryOrder.indexOf(c);
      return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    return list.sort((a, b) => {
      const pa = prefIndex(a);
      const pb = prefIndex(b);
      if (pa !== pb) return pa - pb;
      return a.localeCompare(b);
    });
  }, [allBookings, preferredCategoryOrder]);

  // Category filter and search filter for bookings modal
  const filteredBookings = useMemo(() => {
    let base = sortedBookingsByCategory;
    
    // Apply category filter
    if (selectedCategory && selectedCategory !== 'ALL') {
      base = base.filter((b: any) => getBookingCategory(b) === selectedCategory);
    }
    
    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      base = base.filter((b: any) => 
        (b.name && b.name.toLowerCase().includes(term)) ||
        (b.bookingId && b.bookingId.toLowerCase().includes(term)) ||
        (b.phone && b.phone.includes(term))
      );
    }
    
    return base;
  }, [sortedBookingsByCategory, selectedCategory, searchTerm]);

  const toggle = (id: string) => {
    if (blockMode) {
      setBlockSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
      return;
    }
    setSelected(prev => {
    if (prev.includes(id)) {
      // If seat is already selected, remove it
      return prev.filter(x => x !== id);
    } else {
      // If no seats selected yet, allow selection
      if (prev.length === 0) {
        return [...prev, id];
      }
      
      // Check if the new seat is from the same category as already selected seats
      const newSeatCategory = getSeatCategory(id);
      const existingSeatCategory = getSeatCategory(prev[0]);
      
      if (newSeatCategory === existingSeatCategory) {
        return [...prev, id];
      } else {
        // Open custom modal and store the intended seat id
        setPendingSeatId(id);
        setShowCategoryWarning(true);
        return prev; // Do not change selection until user confirms
      }
      }
    });
  };

  async function applyBlockSeats() {
    if (!eventId || blockSelection.length === 0) return;
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) return;
      const res = await fetch(`/api/events/${eventId}/blocks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ seats: blockSelection })
      });
      if (res.ok) {
        const data = await res.json();
        setBlocked(Array.isArray(data?.seats) ? data.seats : []);
        setBlockSelection([]);
        setBlockMode(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to block seats');
      }
    } catch {}
  }

  async function applyUnblockSeats() {
    if (!eventId || blockSelection.length === 0) return;
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) return;
      const res = await fetch(`/api/events/${eventId}/blocks`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ seats: blockSelection })
      });
      if (res.ok) {
        const data = await res.json();
        setBlocked(Array.isArray(data?.seats) ? data.seats : []);
        setBlockSelection([]);
        setBlockMode(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to unblock seats');
      }
    } catch {}
  }

  // Handle modal actions for cross-category selection
  const confirmStartFreshWithPendingSeat = () => {
    if (pendingSeatId) {
      setSelected([pendingSeatId]);
      setError('');
    }
    setPendingSeatId(null);
    setShowCategoryWarning(false);
  };

  const cancelCategoryWarning = () => {
    setPendingSeatId(null);
    setShowCategoryWarning(false);
  };

  // Phone number validation function
  const validatePhone = (phoneNumber: string) => {
    const cleanPhone = phoneNumber.replace(/\D/g, ''); // Remove all non-digits
    if (cleanPhone.length === 0) {
      return { isValid: false, error: 'Phone number is required' };
    }
    if (cleanPhone.length !== 10) {
      return { isValid: false, error: 'Phone number must be exactly 10 digits' };
    }
    if (!/^[6-9]/.test(cleanPhone)) {
      return { isValid: false, error: 'Phone number must start with 6, 7, 8, or 9' };
    }
    return { isValid: true, error: '', cleanPhone };
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    const validation = validatePhone(input);
    
    if (validation.isValid) {
      setPhone(validation.cleanPhone);
      setPhoneError('');
    } else {
      setPhone(input);
      setPhoneError(validation.error);
    }
  };

  // Amount paid validation function
  const validateAmountPaid = (amount: string, totalAmount: number) => {
    const paidAmount = Number(amount);
    
    if (isNaN(paidAmount) || paidAmount < 0) {
      return { isValid: false, error: 'Amount must be a valid positive number' };
    }
    
    // Allow overpayment - removed the restriction that prevented paying more than total amount
    
    return { isValid: true, error: '', cleanAmount: paidAmount };
  };

  const handlePaidChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setPaid(input);
    
    // Only validate if there's a total amount and input is not empty
    if (total > 0 && input.trim() !== '') {
      const validation = validateAmountPaid(input, total);
      setPaidError(validation.isValid ? '' : validation.error);
    } else {
      setPaidError('');
    }
  };

  const handleRemainingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setRemaining(input);
    
    // Validate remaining amount if provided
    if (input.trim() !== '') {
      const remainingAmount = Number(input);
      if (isNaN(remainingAmount) || remainingAmount < 0) {
        setRemainingError('Remaining amount must be a valid positive number');
      } else {
        setRemainingError('');
      }
    } else {
      setRemainingError('');
    }
  };

  const total = useMemo(() => {
    let sum = 0;
    
    
    selected.forEach(seat => {
      // First try to find in seat groups (new system)
      let group = groups.find((g: any) => g.seats.includes(seat));
      let price = 0;
      
      if (group) {
        price = Number(group.price || 0);
        
      } else {
        // Fallback to auditorium price categories (visual editor system)
        const seatRow = seat.charAt(0); // Get row letter (A, B, C, etc.)
        const seatNumber = parseInt(seat.slice(1)); // Get seat number
        
        const rowData = auditorium.find((row: any) => row.label === seatRow);
        if (rowData && rowData.price) {
          price = Number(rowData.price);
          
        } else {
          
        }
      }
      
      sum += price;
    });
    
    
    return sum;
  }, [selected, groups, auditorium]);

  // Re-validate amount paid when total changes
  useEffect(() => {
    if (paid.trim() !== '' && total > 0) {
      const validation = validateAmountPaid(paid, total);
      setPaidError(validation.isValid ? '' : validation.error);
    } else {
      setPaidError('');
    }
  }, [total, paid]);

  // Per-category stats (booked, blocked, available, available+blocked)
  const categoryStats = useMemo(() => {
    const map = new Map<string, { price?: number; total: number; blocked: number; booked: number }>();
    const keyOf = (r: any) => `${r.category || 'Uncategorized'}|${r.price ?? ''}`;

    auditorium.forEach((r: any) => {
      const key = keyOf(r);
      if (!map.has(key)) map.set(key, { price: r.price, total: 0, blocked: 0, booked: 0 });
      const agg = map.get(key)!;
      agg.total += Number(r.totalSeats || 0);
      agg.blocked += Number(r.disabledSeats?.length || 0);

      const rowLabel = String(r.label || '');
      const bookedInRow = booked.filter((s) => s.startsWith(rowLabel));
      agg.booked += bookedInRow.length;
    });

    return Array.from(map.entries()).map(([key, v]) => {
      const [category, priceStr] = key.split('|');
      const available = Math.max(0, v.total - v.booked - v.blocked);
      return { category, price: v.price ?? (priceStr ? Number(priceStr) : undefined), total: v.total, booked: v.booked, blocked: v.blocked, available };
    });
  }, [auditorium, booked]);

  function exportBookingsCsv(list: any[]) {
    // Use the same category-wise sorting as the table
    const data = Array.isArray(list) ? [...list] : [];
    const rows = [
      ['Booking ID','Order No','Name','Phone','Seats','Seat Category','Paid','Remaining','Created At'],
      ...sortedBookingsByCategory.map((b: any) => [
        b.bookingId || b.id || '',
        (typeof b.bookingNumber === 'number' ? b.bookingNumber : ''),
        b.name || '',
        b.phone || '',
        (b.seats || []).join(' '),
        formatSeatCategoriesOnly(b.seats || []),
        b.paid ?? '',
        (b.total ?? 0) - (b.paid ?? 0),
        b.createdAt ? formatCreatedDisplay(b.createdAt) : ''
      ])
    ];

    // Create Excel-friendly CSV with proper formatting
    const bom = '\uFEFF';
    
    // Calculate column widths based on content
    const columnWidths = [0, 0, 0, 0, 0, 0, 0, 0]; // 8 columns
    rows.forEach(row => {
      row.forEach((cell, index) => {
        const cellLength = String(cell).length;
        if (cellLength > columnWidths[index]) {
          columnWidths[index] = cellLength;
        }
      });
    });

    // Add padding to make columns more uniform and readable
    const paddedRows = rows.map((row, rowIndex) => {
      return row.map((cell, colIndex) => {
        const cellStr = String(cell || '');
        const targetWidth = Math.max(columnWidths[colIndex], 8); // Minimum 8 characters
        const padding = ' '.repeat(Math.max(0, targetWidth - cellStr.length));
        
        // For header row, add extra padding for better visibility
        if (rowIndex === 0) {
          return cellStr + padding + ' '; // Extra space for headers
        }
        
        return cellStr + padding;
      });
    });

    // Create CSV with proper formatting
    const wrapAsText = (v: any) => `"\u200E${String(v ?? '').replace(/"/g,'""')}"`;
    const csv = paddedRows
      .map(r => r.map(wrapAsText).join(','))
      .join('\r\n');
    
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportBookingsExcel(list: any[]) {
    // CSV (UTF-8 with BOM) with all cells wrapped as text for left alignment
    const headers = ['Booking ID','Order No','Name','Phone','Seats','Seat Category','Paid','Remaining','Created At'];
    const wrapAsText = (v: any) => `"\u200E${String(v ?? '').replace(/"/g,'""')}"`;
    const rows = (Array.isArray(list) ? list : sortedBookingsByCategory).map((b: any) => [
      b.bookingId || b.id || '',
      (typeof b.bookingNumber === 'number' ? b.bookingNumber : ''),
      b.name || '',
      b.phone || '',
      (b.seats || []).join(' '),
      formatSeatCategoriesOnly(b.seats || []),
      b.paid ?? '',
      (b.remaining ?? ((b.total ?? 0) - (b.paid ?? 0))),
      b.createdAt ? formatCreatedDisplay(b.createdAt) : ''
    ]);
    const csv = [headers, ...rows].map(r => r.map(wrapAsText).join(',')).join('\r\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportSeatsByRowCsv() {
    const rows = [
      ['Row', 'Seat', 'Name', 'Phone', 'Booking ID', 'All Seats In Booking']
    ];

    auditorium.forEach((row: any) => {
      Array.from({ length: Number(row.totalSeats || 0) }).forEach((_, idx) => {
        const seatNo = idx + 1;
        const seatId = `${row.label}${seatNo}`;
        const b = seatIdToBooking.get(seatId);
        rows.push([
          row.label,
          seatId,
          b?.name || '',
          b?.phone || '',
          b?.bookingId || b?.id || '',
          Array.isArray(b?.seats) ? b.seats.join(', ') : ''
        ]);
      });
    });

    // Create Excel-friendly CSV with proper formatting
    const bom = '\uFEFF';
    
    // Calculate column widths based on content
    const columnWidths = [0, 0, 0, 0, 0, 0]; // 6 columns
    rows.forEach(row => {
      row.forEach((cell, index) => {
        const cellLength = String(cell).length;
        if (cellLength > columnWidths[index]) {
          columnWidths[index] = cellLength;
        }
      });
    });

    // Add padding to make columns more uniform and readable
    const paddedRows = rows.map((row, rowIndex) => {
      return row.map((cell, colIndex) => {
        const cellStr = String(cell || '');
        const targetWidth = Math.max(columnWidths[colIndex], 8); // Minimum 8 characters
        const padding = ' '.repeat(Math.max(0, targetWidth - cellStr.length));
        
        // For header row, add extra padding for better visibility
        if (rowIndex === 0) {
          return cellStr + padding + ' '; // Extra space for headers
        }
        
        return cellStr + padding;
      });
    });

    // Create CSV with proper formatting
    const wrapAsText = (v: any) => `"\u200E${String(v ?? '').replace(/"/g,'""')}"`;
    const csv = paddedRows
      .map(r => r.map(wrapAsText).join(','))
      .join('\r\n');
    
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seats-by-row-${eventName || 'event'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportSeatsByRowExcel() {
    // Switch to CSV (UTF-8 with BOM)
    const headers = ['Seat','Name','Phone','Booking ID','All Seats In Booking'];
    const escapeCsv = (v: any) => {
      const s = (v ?? '').toString();
      if (s.includes('"') || s.includes(',') || s.includes('\n')) return '"' + s.replace(/"/g,'""') + '"';
      return s;
    };
    const rows: any[][] = [];
    auditorium.forEach((row: any) => {
      Array.from({ length: Number(row.totalSeats || 0) }).forEach((_, idx) => {
        const seatNo = idx + 1;
        const seatId = `${row.label}${seatNo}`;
        const b = seatIdToBooking.get(seatId);
        rows.push([
          seatId,
          b?.name || '',
          b?.phone || '',
          b?.bookingId || b?.id || '',
          Array.isArray(b?.seats) ? b.seats.join(', ') : ''
        ]);
      });
    });
    const csv = [headers].concat(rows).map(r => r.map(escapeCsv).join(',')).join('\r\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seats-by-row-${eventName || 'event'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Validate phone number
      const phoneValidation = validatePhone(phone);
      if (!phoneValidation.isValid) {
        setPhoneError(phoneValidation.error);
        setLoading(false);
        return;
      }
      
      // Validate that seats are selected and total is greater than 0
      if (selected.length === 0) {
        alert('Please select at least one seat');
        setLoading(false);
        return;
      }
      
      if (total === 0) {
        alert('No price found for selected seats. Please check if seat groups are properly configured.');
        setLoading(false);
        return;
      }
      
      // Check for any valid authentication token
      const orgToken = sessionStorage.getItem('orgToken');
      const userToken = sessionStorage.getItem('userToken');
      const ownerToken = sessionStorage.getItem('ownerToken');
      const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
      
      const token = orgToken || userToken || ownerToken || gatekeeperToken;
      if (!token) {
        alert('No authentication token found. Please log in to make a booking.');
        setLoading(false);
        return;
      }

      const response = await fetch(`/api/events/${eventId}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          eventId, 
          name, 
          phone: phoneValidation.cleanPhone, 
          seats: selected, 
          total, 
          paid: parseFloat(paid) || 0, 
          remaining: remaining.trim() !== '' ? parseFloat(remaining) : (total - (parseFloat(paid) || 0)),
          showAmount,
          showUnPaidStatus
        })
      });

      if (response.ok) {
        const responseData = await response.json();
        const booking = responseData.message || responseData;
        setLastBooking(booking);
        setShowSuccess(true);
        // Reset form
        setName('');
        setPhone('');
        setPhoneError('');
        setSelected([]);
        // Reset random selection if it was used
        if (eventBookingType === 'random') {
          setRandomSelectedCategory('');
          setRandomSeatCount(0);
        }
        // Dispatch event to notify booking page to refresh seats
        if (typeof window !== 'undefined' && eventId) {
          window.dispatchEvent(new CustomEvent('booking:created', {
            detail: {
              eventId: eventId,
              bookedSeats: Array.isArray(booking.seats) ? booking.seats : []
            }
          }));
        }
        // Refresh all booking data so UI reflects new state immediately
        try {
          if (eventId) {
            const token2 = sessionStorage.getItem('orgToken');
            if (token2) {
              const bookingsResponse = await fetch(`/api/events/${eventId}/bookings`, {
                headers: { Authorization: `Bearer ${token2}` }
              });
              if (bookingsResponse.ok) {
                const bookingsData = await bookingsResponse.json();
                setAllBookings(Array.isArray(bookingsData) ? bookingsData : []);
                const bookedSeats = bookingsData.flatMap((b: any) => b.seats || []);
                setBooked(bookedSeats);
              }
            }
          }
        } catch (error) {
          
        }
      } else {
        const errorData = await response.json();
        
        
        // Show user-friendly error message
        if (errorData.error === 'Database Configuration Error') {
          alert(`Database Setup Required\n\n${errorData.message}\n\nPlease contact your system administrator to configure MongoDB properly.`);
        } else {
          alert(`Error ${response.status}: ${errorData.message || errorData.error || 'Failed to create booking'}`);
        }
      }
    } catch (error) {
      
      alert('Failed to create booking');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <OrganiserHeader title="Make Booking" subtitle="Create bookings for your events" />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading bookings...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <OrganiserHeader title="Make Booking" subtitle="Create bookings for your events" />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-red-600 mb-4">{error}</div>
            <a href={`/organiser/make-booking?event=${eventId}`} className="text-blue-600 hover:underline">Go to Booking Page</a>
          </div>
        </div>
      </div>
    );
  }

  // WhatsApp share function (legacy - now using WhatsAppShareButton component)
  function shareViaWhatsApp() {
    if (!lastBooking) return;
    
    const phoneNumber = lastBooking.phone || '';
    const ticketUrl = `${window.location.origin}/ticket/${lastBooking.bookingId}`;
    const message = `🎫 *Your Ticket Details*\n\n` +
      `📋 *Booking ID:* ${lastBooking.bookingId}\n` +
      `👤 *Name:* ${lastBooking.name}\n` +
      `📞 *Phone:* ${lastBooking.phone || 'N/A'}\n` +
      `🎫 *Seats:* ${Array.isArray(lastBooking.seats) ? lastBooking.seats.join(', ') : (lastBooking.seats || 'N/A')}\n` +
      `💰 *Total:* ₹${lastBooking.total}\n` +
      `✅ *Paid:* ₹${lastBooking.paid}\n` +
      `⏳ *Remaining:* ₹${lastBooking.remaining}\n\n` +
      `🔗 *View your ticket:* ${ticketUrl}\n\n` +
      `📱 *QR Code for entry:*\n` +
      `(QR code will be sent as an image)`;
    
    const whatsappUrl = phoneNumber ? 
      `https://wa.me/${phoneNumber.replace(/[^0-9+]/g, '')}?text=${encodeURIComponent(message)}` : 
      `https://wa.me/?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
  }

  function viewTicket() {
    if (lastBooking) {
      window.open(`/ticket/${lastBooking.bookingId}`, '_blank');
    }
  }

  function createNewBooking() {
    setShowSuccess(false);
    setLastBooking(null);
  }

  async function cancelLastBooking() {
    if (!lastBooking) return;
    const confirmCancel = confirm(`Cancel booking ${lastBooking.bookingId}? This will free the seats.`);
    if (!confirmCancel) return;
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        return;
      }
      const res = await fetch(`/api/bookings/${lastBooking.bookingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        alert('Booking cancelled');
        setShowSuccess(false);
        setLastBooking(null);
        // Refresh booked seats
        if (eventId) {
          const token2 = sessionStorage.getItem('orgToken');
          if (token2) {
            const bookingsResponse = await fetch(`/api/events/${eventId}/bookings`, {
              headers: { Authorization: `Bearer ${token2}` }
            });
            if (bookingsResponse.ok) {
              const bookingsData = await bookingsResponse.json();
              const bookedSeats = bookingsData.flatMap((booking: any) => booking.seats || []);
              setBooked(bookedSeats);
            }
          }
        }
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to cancel booking');
      }
    } catch (e) {
      alert('Failed to cancel booking');
    }
  }

  async function deleteBooking(bookingId: string) {
    const confirmDelete = confirm(`Delete booking ${bookingId}? This will permanently remove the booking and free the seats.`);
    if (!confirmDelete) return;
    
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        return;
      }
      
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (res.ok) {
        alert('Booking deleted successfully');
        // Refresh the bookings list and seat map
        loadEventData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to delete booking');
      }
    } catch (e) {
      alert('Failed to delete booking');
    }
  }

  async function changeBookingStatus(bookingId: string, newStatus: string) {
    const statusText = newStatus === 'PAID' ? 'BOOKED' : newStatus;
    const confirmChange = confirm(`Change booking ${bookingId} status to ${statusText}?`);
    if (!confirmChange) return;
    
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        return;
      }
      
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (res.ok) {
        alert(`Booking status changed to ${statusText} successfully`);
        // Refresh the bookings list and seat map
        loadEventData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to change booking status');
      }
    } catch (e) {
      alert('Failed to change booking status');
    }
  }

  function editBooking(booking: any) {
    setEditingBooking(booking);
    setEditTotal(booking.total?.toString() || '');
    setEditRemaining(booking.remaining?.toString() || '');
    setEditShowUnPaidStatus(booking.showUnPaidStatus || false);
    setShowBookings(false);
    setShowEditModal(true);
  }

  async function saveBookingEdit() {
    if (!editingBooking) return;
    
    try {
      const token = sessionStorage.getItem('orgToken');
      if (!token) {
        alert('No authentication token found');
        return;
      }
      
      const res = await fetch(`/api/bookings/${editingBooking.bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          total: parseFloat(editTotal) || editingBooking.total,
          remaining: parseFloat(editRemaining) || 0,
          showUnPaidStatus: editShowUnPaidStatus
        })
      });
      
      if (res.ok) {
        alert('Booking updated successfully');
        setShowEditModal(false);
        setEditingBooking(null);
        // Refresh the bookings list
        loadEventData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err?.error || 'Failed to update booking');
      }
    } catch (e) {
      alert('Failed to update booking');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <OrganiserHeader title="Make Booking" subtitle="Create bookings for your events" />
      <div className="p-2 sm:p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-6 shadow-xl ring-1 ring-slate-200 mb-4 sm:mb-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-4 sm:mb-5 gap-3">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Make Booking</h1>
              <p className="text-xs sm:text-sm text-slate-500">Select seats and create bookings for your customers</p>
              {eventName && (
                <p className="mt-1 text-xs sm:text-sm text-slate-700"><span className="font-semibold">Event:</span> {eventName}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <button className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-slate-700 hover:bg-slate-50 text-sm" onClick={()=>setShowStats(true)}>View Category Stats</button>
              <button className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-slate-700 hover:bg-slate-50 text-sm" onClick={()=>{loadEventData(); setShowBookings(true);}}>View All Bookings</button>
              <button className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-slate-700 hover:bg-slate-50 text-sm" onClick={()=>{loadEventData(); setShowSeatsByRow(true);}}>View Seats by Row</button>
              {/* Category Filter removed from make booking header */}
            </div>
          </div>
          
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Select Event</label>
            <select 
              className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
              value={eventId} 
              onChange={e => setEventId(e.target.value)}
            >
              <option value="">Choose an event...</option>
              {events.map((event: any) => (
                <option key={event._id || event.id} value={event._id || event.id}>
                  {event.name} - {new Date(event.date).toLocaleDateString()}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Random Seat Selection Panel - Show when event is random booking */}
          {eventBookingType === 'random' && eventId && (
            <div className="bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-6 shadow-xl ring-1 ring-slate-200">
              <div className="mb-8 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 rounded-2xl p-8 border border-purple-200 shadow-lg">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full mb-4 shadow-lg">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">Random Seat Selection</h3>
                  <p className="text-gray-600 max-w-md mx-auto">Choose a category and number of seats, and we'll assign them automatically from available options</p>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Category Selection */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-800 mb-3">Seat Category</label>
                    <select
                      value={randomSelectedCategory}
                      onChange={(e) => {
                        setRandomSelectedCategory(e.target.value);
                        setRandomSeatCount(0);
                        setSelected([]);
                      }}
                      className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-white shadow-sm"
                    >
                      <option value="">Choose a category</option>
                      {randomAvailableCategories.map((category) => (
                        <option key={category.name} value={category.name}>
                          {category.name} - ₹{category.price} ({category.availableCount} available)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Seat Count Selection */}
                  <div className="space-y-3">
                    <label className="block text-sm font-semibold text-gray-800 mb-3">Number of Seats</label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRandomSeatCount(Math.max(0, randomSeatCount - 1))}
                        className="p-3 rounded-xl border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={randomSeatCount <= 0}
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                        </svg>
                      </button>
                      <div className="flex-1">
                        <input
                          type="number"
                          min="0"
                          max={randomSelectedCategory ? randomAvailableCategories.find(c => c.name === randomSelectedCategory)?.availableCount || 1 : 1}
                          value={randomSeatCount}
                          onChange={(e) => setRandomSeatCount(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl text-center text-lg font-semibold focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200 bg-white shadow-sm"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setRandomSeatCount(Math.min(
                          randomSelectedCategory ? randomAvailableCategories.find(c => c.name === randomSelectedCategory)?.availableCount || 1 : 1,
                          randomSeatCount + 1
                        ))}
                        className="p-3 rounded-xl border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={randomSeatCount >= (randomSelectedCategory ? (randomAvailableCategories.find(c => c.name === randomSelectedCategory)?.availableCount || 1) : 1)}
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Price Display */}
                {randomSelectedCategory && (
                  <div className="mt-8 p-6 bg-gradient-to-r from-white to-purple-50 rounded-2xl border-2 border-purple-200 shadow-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-sm font-medium text-gray-600">
                          {randomSeatCount === 0 ? 'No Seats Selected' : 'Total Price'}
                        </span>
                        <div className="text-xs text-gray-500 mt-1">
                          {randomSeatCount === 0 
                            ? 'Click "Clear Selection" to remove any selected seats'
                            : `${randomSeatCount} seat${randomSeatCount > 1 ? 's' : ''} × ₹${randomAvailableCategories.find(c => c.name === randomSelectedCategory)?.price || 0}`
                          }
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-bold text-purple-600">
                          {randomSeatCount === 0 ? '₹0' : `₹${randomAvailableCategories.find(c => c.name === randomSelectedCategory)?.price * randomSeatCount || 0}`}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-8 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setRandomSelectedCategory('');
                      setRandomSeatCount(0);
                      setSelected([]);
                    }}
                    className="px-8 py-3 text-gray-600 hover:text-gray-800 font-semibold transition-all duration-200 hover:bg-gray-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomSeatSelection}
                    disabled={!randomSelectedCategory || randomLoading}
                    className="px-10 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl font-bold hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-3 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
                  >
                    {randomLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        <span>Selecting Seats...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                        </svg>
                        <span>{randomSeatCount === 0 ? 'Clear Selection' : 'Select Random Seats'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Seat Map - Show for manual booking */}
          {eventBookingType !== 'random' && (
            <div className="bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-6 shadow-xl ring-1 ring-slate-200">
              {eventId && auditorium.length > 0 ? (
                <div>
                  <div ref={seatMapRef} data-seatmap="true">
                    <SeatMap 
                      rows={auditorium} 
                      booked={booked}
                      blocked={blocked}
                      groups={groups} 
                      selected={blockMode ? blockSelection : selected} 
                      onToggle={toggle}
                      curved={auditoriumMeta?.curved || false}
                      sectioned={auditoriumMeta?.layoutType === 'sectioned'}
                      zoom={zoom}
                      headerAlignments={headerAlignments}
                      columnOffsets={columnOffsets}
                      interactionMode={blockMode ? 'block' : 'book'}
                      alphabetPosition={alphabetPosition}
                      stagePosition={stagePosition}
                      seatLayoutPosition={seatLayoutPosition}
                      alphabetOffset={alphabetOffset}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-gray-500">
                  <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <p className="text-lg font-medium">Select an event to view seats</p>
                  <p className="text-sm">Choose an event from the dropdown above to start booking</p>
                  {eventId && auditorium.length === 0 && (
                    <p className="text-sm text-red-600 mt-2">
                      No auditorium data found for this event
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Booking / Block Controls Section - Show for manual seat selection and random booking when seats are selected */}
          {(eventBookingType !== 'random' || selected.length > 0) && (
          <div className="bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-6 shadow-xl ring-1 ring-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Booking Details</h2>
              {eventBookingType !== 'random' && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-700">Block/Unblock</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={blockMode}
                      onClick={()=>{ setBlockMode(v => { const next = !v; if (!next) setBlockSelection([]); return next; }); }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${blockMode ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      aria-label="Toggle block mode"
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${blockMode ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  {blockMode && (
                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1.5 rounded bg-slate-600 text-white hover:bg-slate-700" onClick={applyBlockSeats} disabled={blockSelection.length===0}>Block selected</button>
                      <button className="px-3 py-1.5 rounded bg-slate-100 text-slate-800 border hover:bg-slate-200" onClick={applyUnblockSeats} disabled={blockSelection.length===0}>Unblock selected</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            {eventBookingType !== 'random' && blockMode && (
              <div className="mb-4 p-3 rounded bg-slate-50 border text-sm text-slate-700">
                <div className="flex flex-wrap gap-2 mb-2">
                  <span className="font-semibold">Selected seats to {blockSelection.some(s=>blocked.includes(s)) ? 'unblock' : 'block'}:</span>
                  {blockSelection.length === 0 ? <span>None</span> : blockSelection.map(s => <span key={s} className="px-2 py-0.5 rounded bg-slate-200">{s}</span>)}
                </div>
              </div>
            )}
            {!blockMode && (
            <>
            <h2 className="sr-only">Booking Details</h2>
            
                          {selected.length > 0 && (
                <div className="mb-6 p-4 bg-blue-50 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold text-blue-900">Selected Seats</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected([]);
                        setError('');
                      }}
                      className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors duration-200"
                    >
                      Clear Selection
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selected.map(seat => (
                      <span key={seat} className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-sm font-medium">
                        {seat}
                      </span>
                    ))}
                  </div>
                  {selected.length > 0 && (
                    <p className="text-xs text-blue-700 mt-2">
                      Category: {getSeatCategory(selected[0])}
                    </p>
                  )}
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-blue-900">Total Amount:</span>
                      <span className="text-lg font-bold text-blue-900">₹{total}</span>
                    </div>
                    {total === 0 && groups.length === 0 && auditorium.length > 0 && (
                      <div className="mt-2 p-2 bg-yellow-100 border border-yellow-300 rounded text-yellow-800 text-sm">
                        ⚠️ No pricing found for selected seats. Check if price categories are set in the auditorium.
                      </div>
                    )}
                    {total === 0 && groups.length === 0 && auditorium.length === 0 && (
                      <div className="mt-2 p-2 bg-yellow-100 border border-yellow-300 rounded text-yellow-800 text-sm">
                        ⚠️ No auditorium data found for this event.
                      </div>
                    )}
                    {total === 0 && groups.length > 0 && (
                      <div className="mt-2 p-2 bg-yellow-100 border border-yellow-300 rounded text-yellow-800 text-sm">
                        ⚠️ Selected seats are not assigned to any price group.
                      </div>
                    )}
                  </div>
                </div>
              )}

            <form onSubmit={createBooking} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Customer Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base"
                    placeholder="Enter customer name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base ${
                      phoneError ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Enter 10-digit phone number"
                    maxLength={10}
                    required
                  />
                  {phoneError && (
                    <p className="mt-1 text-xs sm:text-sm text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Amount Paid</label>
                  <input
                    type="number"
                    value={paid}
                    onChange={handlePaidChange}
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base ${
                      paidError ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Enter amount paid"
                    min="0"
                    step="0.01"
                    required
                  />
                  {paidError && (
                    <p className="mt-1 text-xs sm:text-sm text-red-600">{paidError}</p>
                  )}
                  <div className="mt-2">
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={showAmount}
                        onChange={(e) => setShowAmount(e.target.checked)}
                      />
                      <span>Show amount on ticket/scan</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Remaining Amount (Optional)</label>
                  <input
                    type="number"
                    value={remaining}
                    onChange={handleRemainingChange}
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none text-sm sm:text-base ${
                      remainingError ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Enter remaining amount (optional)"
                    min="0"
                    step="0.01"
                  />
                  {remainingError && (
                    <p className="mt-1 text-xs sm:text-sm text-red-600">{remainingError}</p>
                  )}
                  <div className="mt-2">
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={showUnPaidStatus}
                        onChange={(e) => setShowUnPaidStatus(e.target.checked)}
                      />
                      <span>Show unpaid status to gatekeeper</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-center">
                <button
                  type="submit"
                  disabled={selected.length === 0 || loading}
                  className="w-full sm:w-auto px-8 py-4 bg-[#f09536] text-white rounded-lg hover:bg-[#f09536]/80 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 font-semibold text-lg shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>Creating Booking...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Booking</span>
                      {selected.length > 0 && total > 0 && (
                        <span className="text-lg font-bold">₹{total}</span>
                      )}
                    </>
                  )}
                </button>
              </div>
            </form>
            </>
            )}
          </div>
          )}
        </div>

        {/* Success Modal */}
        {showSuccess && lastBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
              <button
                onClick={() => setShowSuccess(false)}
                aria-label="Close"
                className="absolute top-3 right-3 p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700"
                title="Close"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <div className="text-center mb-6">
                <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Booking Created!</h3>
                <p className="text-gray-600">Share the ticket with your customer</p>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-600">Customer: <span className="font-medium text-gray-900">{lastBooking.name}</span></p>
                  { (lastBooking.eventName || eventName) && (
                    <p className="text-sm text-gray-600">Event: <span className="font-medium text-gray-900">{lastBooking.eventName || eventName}</span></p>
                  )}
                  <p className="text-sm text-gray-600">Phone: <span className="font-medium text-gray-900">{lastBooking.phone}</span></p>
                  <p className="text-sm text-gray-600">Seats: <span className="font-medium text-gray-900">{Array.isArray(lastBooking.seats) ? lastBooking.seats.join(', ') : (lastBooking.seats || 'N/A')}</span></p>
                
                </div>
              </div>
              
              <div className="flex flex-col space-y-3">
                <div className="w-full">
                  <WhatsAppShareButton 
                    booking={{...lastBooking, eventName: eventName}} 
                    phoneNumber={lastBooking.phone}
                    auditorium={auditorium}
                    groups={groups}
                  />
                </div>
                
                <button
                  onClick={viewTicket}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  View Ticket
                </button>
                
                <button
                  onClick={createNewBooking}
                  className="w-full bg-gray-500 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 inline-flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Create Another Booking
                </button>

                <button
                  onClick={cancelLastBooking}
                  className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 inline-flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Cancel This Booking
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Booking Modal */}
        {showEditModal && editingBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
              <button
                onClick={() => setShowEditModal(false)}
                aria-label="Close"
                className="absolute top-3 right-3 p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700"
                title="Close"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Edit Booking</h3>
                <p className="text-gray-600">Booking ID: {editingBooking.bookingId}</p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Amount</label>
                  <input
                    type="number"
                    value={editTotal}
                    onChange={(e) => setEditTotal(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
                    placeholder="Enter total amount"
                    min="0"
                    step="0.01"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Remaining Amount</label>
                  <input
                    type="number"
                    value={editRemaining}
                    onChange={(e) => setEditRemaining(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 outline-none"
                    placeholder="Enter remaining amount"
                    min="0"
                    step="0.01"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={editShowUnPaidStatus}
                      onChange={(e) => setEditShowUnPaidStatus(e.target.checked)}
                    />
                    <span>Show unpaid status to gatekeeper</span>
                  </label>
                </div>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-500 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={saveBookingEdit}
                  className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors duration-200"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Stats Modal */}
      {showStats && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={()=>setShowStats(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl p-6" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Category Stats</h3>
              <button className="px-3 py-1 border rounded" onClick={()=>setShowStats(false)}>Close</button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Price</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Booked</th>
                    <th className="py-2 pr-4">Blocked</th>
                    <th className="py-2 pr-4">Available</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryStats.map((c) => (
                    <tr key={`${c.category}-${c.price ?? ''}`} className="border-t">
                      <td className="py-2 pr-4">{c.category}</td>
                      <td className="py-2 pr-4">{c.price ?? '-'}</td>
                      <td className="py-2 pr-4">{c.total}</td>
                      <td className="py-2 pr-4">{c.booked}</td>
                      <td className="py-2 pr-4">{c.blocked}</td>
                      <td className="py-2 pr-4">{c.available}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* Cross-Category Warning Modal */}
      {showCategoryWarning && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={cancelCategoryWarning}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5" onClick={(e)=>e.stopPropagation()}>
            <div className="text-center">
              <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <svg className="h-7 w-7 text-yellow-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <h4 className="text-base font-semibold text-slate-900 mb-2">Different Category Selected</h4>
              <p className="text-sm text-slate-600 mb-4">Not Allowed</p>
            </div>
            <div className="flex justify-center gap-2">
              <button className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700" onClick={confirmStartFreshWithPendingSeat}>Ok</button>
            </div>
          </div>
        </div>
      )}

      {/* Bookings Modal */}
      {showBookings && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={()=>setShowBookings(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl p-6" onClick={(e)=>e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Bookings{eventName ? ` for ${eventName}` : ''}</h3>
                <div className="flex gap-2 items-center">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-full border border-gray-300 bg-white py-1.5 px-3 text-sm shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500"
                  aria-label="Filter by seat category"
                >
                  <option value="ALL">All Categories</option>
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button className="px-3 py-1 border rounded bg-green-600 text-white hover:bg-green-700" onClick={()=>exportBookingsExcel(filteredBookings)}>Download CSV</button>
                <button className="px-3 py-1 border rounded" onClick={()=>setShowBookings(false)}>Close</button>
              </div>
            </div>
            <div className="mb-4">
              <div className="relative max-w-md">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <svg className="h-4 w-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search by name, booking ID, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full rounded-full border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500"
                  aria-label="Search bookings"
                />
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto pr-1">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Booking ID</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Order No</th>
                    <th className="py-2 pr-4 text-left">Name</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Phone</th>
                    <th className="py-2 pr-4 text-left">Seats</th>
                    <th className="py-2 pr-4 text-left">Seat Category</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Status</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Paid</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Remaining</th>
                    <th className="py-2 pr-4 whitespace-nowrap text-left">Created</th>
                    <th className="py-2 pl-2 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b: any) => {
                    const getStatusDisplay = (status: string) => {
                      switch (status) {
                        case 'RESERVED':
                          return { text: 'RESERVED', color: 'text-yellow-800 bg-yellow-100' };
                        case 'PAID':
                          return { text: 'BOOKED', color: 'text-green-800 bg-green-100' };
                        case 'PENDING':
                          return { text: 'PENDING', color: 'text-orange-800 bg-orange-100' };
                        default:
                          return { text: status || 'PENDING', color: 'text-gray-800 bg-gray-100' };
                      }
                    };
                    const statusDisplay = getStatusDisplay(b.status);
                    
                    return (
                    <tr key={b.bookingId || b.id || b._id} className="border-t">
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{b.bookingId || b.id || b._id || '-'}</td>
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{b.ticketnumber || b.bookingNumber || b.ticketNumber || '-'}</td>
                      <td className="py-2 pr-4 text-left">{b.name ?? '-'}</td>
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{b.phone ?? '-'}</td>
                      <td className="py-2 pr-4 max-w-[140px] truncate text-left">{(b.seats || []).join(', ')}</td>
                      <td className="py-2 pr-4 max-w-[160px] truncate text-left">{formatSeatCategoriesOnly(b.seats || [])}</td>
                        <td className="py-2 pr-4 whitespace-nowrap text-left">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusDisplay.color}`}>
                            {statusDisplay.text}
                          </span>
                        </td>
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{b.paid ?? '-'}</td>
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{(b.remaining ?? ((b.total ?? 0) - (b.paid ?? 0)))}</td>
                      <td className="py-2 pr-4 whitespace-nowrap text-left">{b.createdAt ? formatCreatedDisplay(b.createdAt) : '-'}</td>
                      <td className="py-2 pr-4 text-left">
                        <div className="flex gap-1 relative">
                          <button
                            onClick={() => window.open(`/ticket/${b.bookingId || b.id}`, '_blank')}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 text-xs font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                            title="View Ticket"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View
                          </button>
                          
                          {/* Dropdown Menu */}
                          <div className="relative booking-dropdown">
                            <button
                              onClick={() => setOpenDropdownId(openDropdownId === (b.bookingId || b.id) ? null : (b.bookingId || b.id))}
                              className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-800 text-xs font-medium px-2 py-1 rounded hover:bg-gray-50 transition-colors"
                              title="More Actions"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                              </svg>
                              More
                            </button>
                            
                            {openDropdownId === (b.bookingId || b.id) && (
                              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50 booking-dropdown">
                                <div className="py-1">
                                  {b.status === 'RESERVED' && (
                                    <button
                                      onClick={() => {
                                        changeBookingStatus(b.bookingId || b.id, 'PAID');
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full text-left px-4 py-2 text-sm text-green-600 hover:bg-green-50 flex items-center gap-2"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                      Change Status to Paid
                                    </button>
                                  )}
                                  {b.status === 'PAID' && (
                                    <button
                                      onClick={() => {
                                        changeBookingStatus(b.bookingId || b.id, 'RESERVED');
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full text-left px-4 py-2 text-sm text-yellow-600 hover:bg-yellow-50 flex items-center gap-2"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                      Change Status to Reserved
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      editBooking(b);
                                      setOpenDropdownId(null);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Edit Booking
                                  </button>
                                  <button
                                    onClick={() => {
                                      deleteBooking(b.bookingId || b.id);
                                      setOpenDropdownId(null);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                    Delete Booking
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
                </table>
                {filteredBookings.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    {searchTerm.trim() || selectedCategory !== 'ALL' 
                      ? 'No bookings found' 
                      : 'No bookings found for this event.'
                    }
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Seats by Row Modal */}
      {showSeatsByRow && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={()=>setShowSeatsByRow(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl p-6" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Seats by Row{eventName ? ` for ${eventName}` : ''}</h3>
              <div className="flex gap-2">
                <button className="px-3 py-1 border rounded bg-green-600 text-white hover:bg-green-700" onClick={()=>exportSeatsByRowExcel()}>Download Excel</button>
                <button className="px-3 py-1 border rounded" onClick={()=>setShowSeatsByRow(false)}>Close</button>
              </div>
            </div>
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
              {auditorium.map((row: any) => (
                <div key={`row_${row.label}`} className="border rounded-xl">
                  <div className="px-4 py-2 bg-slate-50 rounded-t-xl text-sm font-semibold text-slate-700">Row {row.label}</div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm border-collapse">
                      <thead className="text-left text-slate-600">
                        <tr>
                          <th className="py-2 pr-4 border-r border-slate-300">Seat</th>
                          <th className="py-2 pr-4 border-r border-slate-300">Name</th>
                          <th className="py-2 pr-4 border-r border-slate-300">Phone</th>
                          <th className="py-2 pr-4 border-r border-slate-300">Booking ID</th>
                          <th className="py-2 pr-4">All Seats In Booking</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: Number(row.totalSeats || 0) }).map((_, idx) => {
                          const seatNo = idx + 1;
                          const seatId = `${row.label}${seatNo}`;
                          const b = seatIdToBooking.get(seatId);
                          return (
                            <tr key={seatId} className="border-t">
                              <td className="py-2 pr-4 font-medium text-slate-800 border-r border-slate-300">{seatId}</td>
                              <td className="py-2 pr-4 border-r border-slate-300">{b?.name ?? ''}</td>
                              <td className="py-2 pr-4 border-r border-slate-300">{b?.phone ?? ''}</td>
                              <td className="py-2 pr-4 border-r border-slate-300">{b?.bookingId || b?.id || ''}</td>
                              <td className="py-2 pr-4">{Array.isArray(b?.seats) ? b.seats.join(', ') : ''}</td>
                            </tr>
                          );
                        })}
                        {Number(row.totalSeats || 0) === 0 && (
                          <tr>
                            <td className="py-3 text-slate-500 border-r border-slate-200" colSpan={1}>No seats configured in this row.</td>
                            <td className="py-3 text-slate-500 border-r border-slate-200" colSpan={1}></td>
                            <td className="py-3 text-slate-500 border-r border-slate-200" colSpan={1}></td>
                            <td className="py-3 text-slate-500 border-r border-slate-200" colSpan={1}></td>
                            <td className="py-3 text-slate-500" colSpan={1}></td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
  );
}

export default function MakeBooking() {
  return (
    <Suspense>
      <MakeBookingContent />
    </Suspense>
  );
}
