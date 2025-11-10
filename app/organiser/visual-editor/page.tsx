"use client";

import React, { useEffect, useState, useRef } from 'react';
import { authenticatedFetch } from '@/lib/api-utils';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

// Custom scrollbar styles
const scrollbarStyles = `
  .custom-scrollbar::-webkit-scrollbar {
    height: 8px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: #f1f5f9;
    border-radius: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }
`;

// Simple inline SVG icons (no external dependency)
function IconPlus({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 5v14M5 12h14"/>
    </svg>
  );
}
function IconTrash({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      <line x1="10" y1="11" x2="10" y2="17"/>
      <line x1="14" y1="11" x2="14" y2="17"/>
    </svg>
  );
}
function IconX({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}
function IconEye({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * Next.js visual seat editor (single-file page)
 * - Put this file in `app/editor/page.tsx` (Next.js 13+ / App Router)
 * - Uses Tailwind CSS for styling (make sure Tailwind is configured)
 * - No external drag-drop libraries used — uses simple HTML5 drag & drop
 * - Features:
 *   - Add / remove rows
 *   - Set seat count per row
 *   - Toggle seats as blocked/empty
 *   - Reorder rows via drag & drop
 *   - Export / Import JSON layout
 *   - Live preview (simple) that mirrors the layout structure
 */

type SeatRow = {
  id: string; // e.g. 'A'
  label: string;
  totalSeats: number;
  category?: string;
  price?: number;
  disabledSeats?: number[]; // 1-indexed seat numbers
  sections?: {
    left?: number;
    center?: number;
    right?: number;
    columns?: number[];
    alignments?: ("left" | "center" | "right")[];
  } | null;
};

type EditorProps = {
  initialData?: any;
  submitLabel?: string;
  onSubmit?: (payload: any) => Promise<void> | void;
  hideAuditoriumDropdown?: boolean;
  isCreateMode?: boolean; // New prop to indicate create venue mode
  isOrganiserMode?: boolean; // New prop to indicate organiser-only mode (price editing only)
  isEventMode?: boolean; // New prop to indicate event creation/editing mode
  onCustomAuditoriumChange?: (auditoriumJson: string) => void; // Callback for custom auditorium changes
};

export default function Page({ initialData, submitLabel, onSubmit, hideAuditoriumDropdown = false, isCreateMode = false, isOrganiserMode = false, isEventMode = false, onCustomAuditoriumChange }: EditorProps) {
  const [auditoriumsList, setAuditoriumsList] = useState<any[]>([]);
  const [selectedAuditoriumId, setSelectedAuditoriumId] = useState<string | null>(null);
  
  // Auto-detect organiser mode if not explicitly set
  const [userRole, setUserRole] = useState<string | null>(() => {
    // Check user role from localStorage synchronously on initial render
    if (typeof window !== 'undefined') {
      const token = sessionStorage.getItem('orgToken'); // Fixed: was 'organiserToken'
      if (token) {
        return 'ORGANISER';
      }
      const ownerToken = sessionStorage.getItem('ownerToken');
      if (ownerToken) {
        return 'OWNER';
      }
    }
    return null;
  });
  
  const actualIsOrganiserMode = isOrganiserMode || (userRole === 'ORGANISER');
  
  // Debug logging (can be removed in production)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Visual Editor - User Role:', userRole, '| Organiser Mode:', actualIsOrganiserMode);
    }
  }, [userRole, actualIsOrganiserMode]);
  const [rows, setRows] = useState<SeatRow[]>(() => Array.isArray(initialData?.rows) && initialData.rows.length > 0 ? initialData.rows : [
    { id: 'row-A', label: 'A', totalSeats: 10, category: '', price: undefined, disabledSeats: [] },
    { id: 'row-B', label: 'B', totalSeats: 12, category: '', price: undefined, disabledSeats: [] },
    { id: 'row-C', label: 'C', totalSeats: 14, category: '', price: undefined, disabledSeats: [] }
  ]);

  // Price categories start empty; user adds as needed
  const [categories, setCategories] = useState<{name: string, price: number}[]>(() => Array.isArray(initialData?.priceCategories) ? initialData.priceCategories : []);
  const [newCategory, setNewCategory] = useState<string>('');
  const [newPrice, setNewPrice] = useState<string>('');
  const [auditoriumName, setAuditoriumName] = useState<string>(() => initialData?.name || '');
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [showPreferenceDropdown, setShowPreferenceDropdown] = useState(false);
  const [headerAlignments, setHeaderAlignments] = useState<('left' | 'center' | 'right' | null)[]>(() => Array.isArray(initialData?.headerAlignments) ? initialData.headerAlignments : []);
  const [columnOffsets, setColumnOffsets] = useState<number[]>(() => {
    if (Array.isArray(initialData?.columnOffsets)) {
      return initialData.columnOffsets;
    } else if (typeof initialData?.rightOffset === 'number') {
      // Legacy migration - no longer supported
      return [0, 0, 0];
    }
    return [0, 0, 70]; // Default: no offset for first two columns, 70px for third+
  });
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [alphabetPosition, setAlphabetPosition] = useState<'left' | 'center' | 'right' | 'hidden'>(() => initialData?.alphabetPosition || 'center');
  const [stagePosition, setStagePosition] = useState<{ x: number; y: number }>(() => initialData?.stagePosition || { x: 0, y: 0 });
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [isDraggingLayout, setIsDraggingLayout] = useState(false);
  const [seatLayoutPosition, setSeatLayoutPosition] = useState<{ x: number; y: number }>(() => initialData?.seatLayoutPosition || { x: 0, y: 0 });
  const [isDraggingSeatLayout, setIsDraggingSeatLayout] = useState(false);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [initialLayoutPos, setInitialLayoutPos] = useState<{ x: number; y: number } | null>(null);
  const [initialStagePos, setInitialStagePos] = useState<{ x: number; y: number } | null>(null);
  const [alphabetOffset, setAlphabetOffset] = useState<{ x: number; y: number }>(() => initialData?.alphabetOffset || { x: 0, y: 0 });
  const [isDraggingAlphabet, setIsDraggingAlphabet] = useState(false);
  const [initialAlphabetPos, setInitialAlphabetPos] = useState<{ x: number; y: number } | null>(null);
  
  // Clean up preferred categories when categories are removed
  useEffect(() => {
    const currentCategoryNames = categories.map(c => c.name);
    const validPreferredCategories = preferredCategories.filter(name => currentCategoryNames.includes(name));
    
    if (validPreferredCategories.length !== preferredCategories.length) {
      setPreferredCategories(validPreferredCategories);
    }
  }, [categories, preferredCategories]);

  // Clean up rows that have categories that no longer exist
  useEffect(() => {
    const currentCategoryNames = categories.map(c => c.name);
    const hasInvalidCategories = rows.some(row => row.category && !currentCategoryNames.includes(row.category));
    
    if (hasInvalidCategories) {
      setRows(prev => prev.map(row => ({
        ...row,
        category: row.category && currentCategoryNames.includes(row.category) ? row.category : '',
        price: row.category && currentCategoryNames.includes(row.category) ? row.price : undefined
      })));
    }
  }, [categories, rows]);

  // Call onCustomAuditoriumChange whenever data changes (for event mode)
  useEffect(() => {
    if (isEventMode && onCustomAuditoriumChange) {
      const currentData = {
        id: initialData?._id || initialData?.id,
        name: auditoriumName.trim() || initialData?.name || 'Custom Auditorium',
        layoutType: 'sectioned',
        rows: rows,
        priceCategories: categories,
        headerAlignments,
        columnOffsets,
        alphabetPosition,
        stagePosition,
        seatLayoutPosition,
        alphabetOffset,
      };
      onCustomAuditoriumChange(JSON.stringify(currentData));
    }
  }, [rows, categories, headerAlignments, columnOffsets, auditoriumName, isEventMode, onCustomAuditoriumChange, initialData, alphabetPosition, stagePosition, seatLayoutPosition, alphabetOffset]);

  // Load auditoriums list for organiser to choose from (only if dropdown is not hidden)
  useEffect(() => {
    if (hideAuditoriumDropdown) return;
    
    const load = async () => {
      try {
        const res = await authenticatedFetch('/api/auditoriums');
        if (res.ok) {
          const data = await res.json();
          setAuditoriumsList(Array.isArray(data) ? data : []);
        }
      } catch {}
    };
    load();
  }, [hideAuditoriumDropdown]);

  function getColumnsArray(r: SeatRow): number[] {
    if (r.sections?.columns && r.sections.columns.length > 0) return r.sections.columns;
    if (r.sections && (r.sections.left || r.sections.center || r.sections.right)) {
      return [r.sections.left || 0, r.sections.center || 0, r.sections.right || 0].filter((n)=>n && n>0);
    }
    return [r.totalSeats];
  }
  function renderRowBlocks(r: SeatRow, sectionMaxSeatCounts?: number[]) {
    const blocks: React.JSX.Element[] = [];
    let seatCounter = 1;
    const columns = getColumnsArray(r);
    const SEAT = 28; // px - original desktop size
    const GAP = 8;   // px - original desktop size
    const categoryAllowed = preferredCategories.length === 0 || (r.category ? preferredCategories.includes(r.category) : true);
    
    columns.forEach((count, blockIdx) => {
      const seats = Array.from({ length: count }).map((_, i) => {
        const no = seatCounter + i;
        const disabled = r.disabledSeats?.includes(no) || false;
        return (
          <div key={`s_${blockIdx}_${no}`} className={`w-7 h-7 rounded flex items-center justify-center text-[11px] font-bold border-2 ${disabled || !categoryAllowed ? 'bg-gray-300 text-gray-700 border-gray-400' : 'bg-white text-gray-600 border-green-500'}`}>
            {no}
          </div>
        );
      });
      seatCounter += count;
      
      const maxCountAtIndex = sectionMaxSeatCounts && sectionMaxSeatCounts[blockIdx] ? sectionMaxSeatCounts[blockIdx] : count;
      const widthPx = maxCountAtIndex * SEAT + Math.max(0, maxCountAtIndex - 1) * GAP;
      
      // Get alignment for this section (default to center)
      const alignment = r.sections?.alignments?.[blockIdx] || 'center';
      const alignClass = alignment === 'left' ? 'justify-start' : alignment === 'right' ? 'justify-end' : 'justify-center';
      
      blocks.push(
        <div key={`blk_${blockIdx}`} className={`flex gap-2 items-center ${alignClass} mr-10 md:mr-14 flex-shrink-0`} style={{ width: `${widthPx}px` }}>
          {seats}
        </div>
      );
    });
    
    return (
      <div className="w-full">
        <div className="flex flex-nowrap items-start justify-center">
          {blocks}
        </div>
      </div>
    );
  }

  // Helpers
  const nextLabel = () => String.fromCharCode(65 + rows.length);
  const generateId = (label: string) => `row-${label}`;
  
  // Calculate seat layout width for dynamic stage centering
  const calculateSeatLayoutWidth = () => {
    if (rows.length === 0) return 0;
    
    let maxWidth = 0;
    rows.forEach(row => {
      const columns = getColumnsArray(row);
      const SEAT = 28;
      const GAP = 8;
      let rowWidth = 0;
      
      columns.forEach(count => {
        rowWidth += count * SEAT + Math.max(0, count - 1) * GAP;
      });
      
      // Add spacing for alphabet columns if needed
      if (alphabetPosition === 'left' || alphabetPosition === 'right') {
        rowWidth += 40; // Approximate width for alphabet column
      }
      
      maxWidth = Math.max(maxWidth, rowWidth);
    });
    
    return maxWidth;
  };
  
  // Calculate center position for stage
  const getStageCenterPosition = () => {
    const layoutWidth = calculateSeatLayoutWidth();
    return {
      x: Math.max(0, (layoutWidth - 160) / 2), // 160px is approximate stage width
      y: 0
    };
  };
  
  // Stage drag and drop handlers
  const handleStageMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingStage(true);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialStagePos({ x: stagePosition.x, y: stagePosition.y });
    // Disable text selection during drag
    document.body.style.userSelect = 'none';
  };
  
  const handleStageMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingStage(false);
    setDragStartPos(null);
    setInitialStagePos(null);
    // Re-enable text selection
    document.body.style.userSelect = '';
  };

  // Seat layout drag and drop handlers
  const handleSeatLayoutMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingSeatLayout(true);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialLayoutPos({ x: seatLayoutPosition.x, y: seatLayoutPosition.y });
    // Disable text selection during drag
    document.body.style.userSelect = 'none';
  };
  
  const handleSeatLayoutMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingSeatLayout(false);
    setDragStartPos(null);
    setInitialLayoutPos(null);
    // Re-enable text selection
    document.body.style.userSelect = '';
  };

  // Alphabet drag and drop handlers
  const handleAlphabetMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingAlphabet(true);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialAlphabetPos({ x: alphabetOffset.x, y: alphabetOffset.y });
    // Disable text selection during drag
    document.body.style.userSelect = 'none';
  };
  
  const handleAlphabetMouseUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingAlphabet(false);
    setDragStartPos(null);
    setInitialAlphabetPos(null);
    // Re-enable text selection
    document.body.style.userSelect = '';
  };

  // Global mouse handlers for stage dragging
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDraggingStage || !dragStartPos || !initialStagePos) return;
      e.preventDefault();
      
      // Calculate delta (how much the mouse has moved)
      const deltaX = e.clientX - dragStartPos.x;
      const deltaY = e.clientY - dragStartPos.y;
      
      // Apply delta to initial position
      const newX = initialStagePos.x + deltaX;
      const newY = initialStagePos.y + deltaY;
      
      // Set position with bounds to prevent going too far off-screen
      setStagePosition({ 
        x: Math.max(-200, Math.min(2000, newX)), // Allow some negative for flexibility
        y: Math.max(-200, Math.min(2000, newY)) 
      });
    };

    const handleGlobalMouseUp = () => {
      if (isDraggingStage) {
        setIsDraggingStage(false);
        setDragStartPos(null);
        setInitialStagePos(null);
        // Re-enable text selection
        document.body.style.userSelect = '';
      }
    };

    if (isDraggingStage) {
      document.addEventListener('mousemove', handleGlobalMouseMove, { passive: false });
      document.addEventListener('mouseup', handleGlobalMouseUp);
      document.addEventListener('mouseleave', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.removeEventListener('mouseleave', handleGlobalMouseUp);
    };
  }, [isDraggingStage, dragStartPos, initialStagePos]);

  // Global mouse handlers for seat layout dragging
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDraggingSeatLayout || !dragStartPos || !initialLayoutPos) return;
      e.preventDefault();
      
      // Calculate delta (how much the mouse has moved)
      const deltaX = e.clientX - dragStartPos.x;
      const deltaY = e.clientY - dragStartPos.y;
      
      // Apply delta to initial position
      const newX = initialLayoutPos.x + deltaX;
      const newY = initialLayoutPos.y + deltaY;
      
      // Set position with bounds to prevent going too far off-screen
      setSeatLayoutPosition({ 
        x: Math.max(-500, Math.min(2000, newX)), // Allow some negative for flexibility
        y: Math.max(-500, Math.min(2000, newY)) 
      });
    };

    const handleGlobalMouseUp = () => {
      if (isDraggingSeatLayout) {
        setIsDraggingSeatLayout(false);
        setDragStartPos(null);
        setInitialLayoutPos(null);
        // Re-enable text selection
        document.body.style.userSelect = '';
      }
    };

    if (isDraggingSeatLayout) {
      document.addEventListener('mousemove', handleGlobalMouseMove, { passive: false });
      document.addEventListener('mouseup', handleGlobalMouseUp);
      document.addEventListener('mouseleave', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.removeEventListener('mouseleave', handleGlobalMouseUp);
    };
  }, [isDraggingSeatLayout, dragStartPos, initialLayoutPos]);

  // Global mouse handlers for alphabet dragging
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDraggingAlphabet || !dragStartPos || !initialAlphabetPos) return;
      e.preventDefault();
      
      // Calculate delta (how much the mouse has moved)
      const deltaX = e.clientX - dragStartPos.x;
      const deltaY = e.clientY - dragStartPos.y;
      
      // Apply delta to initial position
      const newX = initialAlphabetPos.x + deltaX;
      const newY = initialAlphabetPos.y + deltaY;
      
      // Set position with bounds to prevent going too far off-screen
      setAlphabetOffset({ 
        x: Math.max(-500, Math.min(2000, newX)), // Allow some negative for flexibility
        y: Math.max(-500, Math.min(2000, newY)) 
      });
    };

    const handleGlobalMouseUp = () => {
      if (isDraggingAlphabet) {
        setIsDraggingAlphabet(false);
        setDragStartPos(null);
        setInitialAlphabetPos(null);
        // Re-enable text selection
        document.body.style.userSelect = '';
      }
    };

    if (isDraggingAlphabet) {
      document.addEventListener('mousemove', handleGlobalMouseMove, { passive: false });
      document.addEventListener('mouseup', handleGlobalMouseUp);
      document.addEventListener('mouseleave', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.removeEventListener('mouseleave', handleGlobalMouseUp);
    };
  }, [isDraggingAlphabet, dragStartPos, initialAlphabetPos]);
  
  // Removed auto-centering to keep stage position manual-only
  
  // Header alignment helpers
  const getHeaderAlignment = (sectionIndex: number): 'left' | 'center' | 'right' | null => {
    return headerAlignments[sectionIndex] || null;
  };
  
  const setHeaderAlignment = (sectionIndex: number, alignment: 'left' | 'center' | 'right' | null) => {
    setHeaderAlignments(prev => {
      const newAlignments = [...prev];
      newAlignments[sectionIndex] = alignment;
      return newAlignments;
    });
  };

  const deleteHeaderAlignment = (sectionIndex: number) => {
    setHeaderAlignments(prev => {
      const newAlignments = [...prev];
      newAlignments[sectionIndex] = null;
      return newAlignments;
    });
  };

  // Column offset helpers
  const getColumnOffset = (columnIndex: number): number => {
    return columnOffsets[columnIndex] || 0;
  };
  
  const setColumnOffset = (columnIndex: number, offset: number) => {
    setColumnOffsets(prev => {
      const newOffsets = [...prev];
      newOffsets[columnIndex] = Math.max(0, offset);
      return newOffsets;
    });
  };

  // Actions
  function addRow() {
    const label = nextLabel();
    const newRow: SeatRow = { id: generateId(label), label, totalSeats: 10, category: '', price: undefined, disabledSeats: [] };
    setRows(prev => [...prev, newRow]);
    setSelectedRowIndex(rows.length);
  }

  function removeRow(index: number) {
    setRows(prev => prev.filter((_, i) => i !== index));
    setSelectedRowIndex(null);
  }

  function updateRow(index: number, partial: Partial<SeatRow>) {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, ...partial } : r));
  }

  function setSeatCount(index: number, count: number) {
    if (count < 0) count = 0;
    setRows(prev => prev.map((r, i) => i === index ? { ...r, totalSeats: count, disabledSeats: r.disabledSeats?.filter(s => s <= count) || [] } : r));
  }

  function toggleSeatDisabled(rowIndex: number, seatNumber: number) {
    setRows(prev => prev.map((r, i) => {
      if (i !== rowIndex) return r;
      // Respect preferred categories: if row category is not allowed, ignore toggles
      const rowCategoryAllowed = preferredCategories.length === 0 || (r.category ? preferredCategories.includes(r.category) : true);
      if (!rowCategoryAllowed) return r;
      const ds = new Set(r.disabledSeats || []);
      if (ds.has(seatNumber)) ds.delete(seatNumber); else ds.add(seatNumber);
      return { ...r, disabledSeats: Array.from(ds).sort((a,b)=>a-b) };
    }));
  }

  // Sections (dynamic multi-section per row)
  function ensureColumnsTotal(rowIndex: number, columns: number[]) {
    const safe = columns.map(n => Math.max(0, Number(n) || 0));
    const total = safe.reduce((a,b)=>a+b, 0);
    setRows(prev => prev.map((r,i)=> {
      if (i !== rowIndex) return r;
      const nextSections = { ...(r.sections||{}), columns: safe } as NonNullable<SeatRow['sections']>;
      // Keep alignments array in sync (default center)
      const currentAlign = r.sections?.alignments || [];
      const needed = safe.length;
      const aligned = Array.from({ length: needed }, (_, idx) => currentAlign[idx] || 'center');
      nextSections.alignments = aligned;
      return { ...r, totalSeats: total, sections: nextSections };
    }));
  }

  // Drag & Drop rows (HTML5)
  function onDragStart(e: React.DragEvent, index: number) {
    dragIndexRef.current = index;
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function onDrop(e: React.DragEvent, index: number) {
    e.preventDefault();
    const from = dragIndexRef.current;
    const to = index;
    if (from === null || from === undefined) return;
    if (from === to) { dragIndexRef.current = null; return; }
    setRows(prev => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    dragIndexRef.current = null;
  }

  // Import JSON layout
  function normalizeImportedRows(raw: any): SeatRow[] {
    // Accept shapes:
    // 1) { rows: [...] }
    // 2) [ { rows: [...] , priceCategories?: [...], name?: string } ] (Mongo export)
    // 3) [ row, row, ... ]
    let source: any[] = [];
    if (Array.isArray(raw)) {
      // If it's an array of auditoriums, merge rows from all
      if (raw.length > 0 && raw.every((x:any)=> typeof x === 'object' && Array.isArray(x?.rows))) {
        source = raw.flatMap((x:any)=> x.rows || []);
      } else {
        source = raw;
      }
    } else if (Array.isArray(raw?.rows)) {
      source = raw.rows;
    }
    const normalized: SeatRow[] = source.map((r: any, idx: number) => {
      const label: string = String(r.label ?? String.fromCharCode(65 + idx));
      const totalSeats: number = Number(
        r.totalSeats ?? r.total ?? r.seatCount ?? (Array.isArray(r.seats) ? r.seats.length : 0) ?? 0
      ) || 0;
      const disabledSeats: number[] = Array.isArray(r.disabledSeats)
        ? r.disabledSeats.map((n: any) => Number(n)).filter((n) => !isNaN(n))
        : [];

      // Handle sections from various shapes
      let sections: SeatRow['sections'] = null;
      if (r.sections && (Array.isArray(r.sections.columns) || r.sections.left || r.sections.center || r.sections.right)) {
        const cols = Array.isArray(r.sections.columns)
          ? r.sections.columns.map((n: any) => Number(n) || 0)
          : [r.sections.left || 0, r.sections.center || 0, r.sections.right || 0].filter((n: any) => n && n > 0);
        const alignments = Array.isArray(r.sections.alignments) ? r.sections.alignments : Array.from({ length: cols.length }, () => 'center');
        sections = { columns: cols, alignments } as any;
      } else if (Array.isArray(r.columns)) {
        const cols = r.columns.map((n: any) => Number(n) || 0);
        sections = { columns: cols, alignments: Array.from({ length: cols.length }, () => 'center') } as any;
      }

      // Derive id if missing
      const id: string = String(r.id ?? `row-${label}`);

      return {
        id,
        label,
        totalSeats,
        category: r.category ?? r.priceCategory ?? 'Regular',
        price: typeof r.price === 'number' ? r.price : Number(r.price ?? 0) || undefined,
        disabledSeats,
        sections,
      } as SeatRow;
    });

    return normalized;
  }

  function handleImportClick() {
    importInputRef.current?.click();
  }

  function safeApplyImported(data: any) {
    try {
      const importedRows: SeatRow[] = normalizeImportedRows(data);
      
      // Import categories first to prevent cleanup effect from clearing row categories
      let importedCategories: { name: string; price: number }[] = [];
      if (Array.isArray(data?.categories)) {
        importedCategories = data.categories as { name: string; price: number }[];
      } else if (Array.isArray(data?.priceCategories)) {
        importedCategories = data.priceCategories as { name: string; price: number }[];
      } else if (Array.isArray(data) && data[0]?.priceCategories) {
        importedCategories = data[0].priceCategories as { name: string; price: number }[];
      }
      
      // Set categories first, then rows to prevent cleanup effect from clearing valid categories
      setCategories(importedCategories);
      
      // If rows have categories that aren't in the imported categories, add them to categories
      // Use case-insensitive comparison to handle case mismatches
      const rowCategories = importedRows
        .map(row => row.category)
        .filter((cat): cat is string => Boolean(cat && cat !== 'Regular'))
        .filter(cat => !importedCategories.some(impCat => impCat.name.toLowerCase() === cat.toLowerCase()));
      
      if (rowCategories.length > 0) {
        const additionalCategories = rowCategories.map(cat => ({
          name: cat,
          price: 0 // Default price for categories found in rows but not in price categories
        }));
        setCategories(prev => [...prev, ...additionalCategories]);
      }
      
      setRows(importedRows);
      if (typeof data?.name === 'string') {
        setAuditoriumName(data.name);
      } else if (Array.isArray(data) && typeof data[0]?.name === 'string') {
        setAuditoriumName(data[0].name);
      }
      
      // Import header alignments and right offset
      if (Array.isArray(data?.headerAlignments)) {
        // Keep null values as null (disabled alignments)
        const cleanAlignments = data.headerAlignments.map((alignment: any) => {
          if (alignment === null || alignment === undefined) {
            return null; // Keep null values as null (disabled)
          }
          return alignment;
        });
        setHeaderAlignments(cleanAlignments);
      } else if (Array.isArray(data) && Array.isArray(data[0]?.headerAlignments)) {
        const cleanAlignments = data[0].headerAlignments.map((alignment: any) => {
          if (alignment === null || alignment === undefined) {
            return null; // Keep null values as null (disabled)
          }
          return alignment;
        });
        setHeaderAlignments(cleanAlignments);
      }
      
      // Handle column offsets (new format only)
      if (Array.isArray(data?.columnOffsets)) {
        setColumnOffsets(data.columnOffsets);
      } else if (Array.isArray(data) && Array.isArray(data[0]?.columnOffsets)) {
        setColumnOffsets(data[0].columnOffsets);
      }
      
      // Import alphabet position
      if (typeof data?.alphabetPosition === 'string') {
        setAlphabetPosition(data.alphabetPosition as 'left' | 'center' | 'right' | 'hidden');
      } else if (Array.isArray(data) && typeof data[0]?.alphabetPosition === 'string') {
        setAlphabetPosition(data[0].alphabetPosition as 'left' | 'center' | 'right' | 'hidden');
      }
      
      // Import stage position
      if (data?.stagePosition && typeof data.stagePosition === 'object') {
        setStagePosition(data.stagePosition);
      } else if (Array.isArray(data) && data[0]?.stagePosition && typeof data[0].stagePosition === 'object') {
        setStagePosition(data[0].stagePosition);
      }
      
      // Import seat layout position
      if (data?.seatLayoutPosition && typeof data.seatLayoutPosition === 'object') {
        setSeatLayoutPosition(data.seatLayoutPosition);
      } else if (Array.isArray(data) && data[0]?.seatLayoutPosition && typeof data[0].seatLayoutPosition === 'object') {
        setSeatLayoutPosition(data[0].seatLayoutPosition);
      }
      
      // Import alphabet offset
      if (data?.alphabetOffset && typeof data.alphabetOffset === 'object') {
        setAlphabetOffset(data.alphabetOffset);
      } else if (Array.isArray(data) && data[0]?.alphabetOffset && typeof data[0].alphabetOffset === 'object') {
        setAlphabetOffset(data[0].alphabetOffset);
      }
      
      setSelectedRowIndex(null);
      setShowPreview(false);
      alert('Layout imported successfully');
    } catch (e) {
      alert('Invalid layout format');
    }
  }

  function onImportFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const json = JSON.parse(text);
        safeApplyImported(json);
      } catch (err) {
        alert('Failed to parse JSON');
      } finally {
        if (importInputRef.current) importInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  }

  // Create auditorium function
  async function createAuditorium() {
    if (!auditoriumName.trim()) {
      alert('Please enter an auditorium name');
      return;
    }
    if (rows.length === 0) {
      alert('Please add at least one row');
      return;
    }

    try {
      // Apply preference-based disabled seats to rows before saving
      const rowsWithPreferences = rows.map((row: any) => {
        // Get manually disabled seats
        const manualDisabled = row.disabledSeats || [];
        
        // Get preference-based disabled seats (if preferences are set)
        let preferenceDisabled: number[] = [];
        if (preferredCategories.length > 0 && row.category && !preferredCategories.includes(row.category)) {
          // If this row's category is not in preferred categories, disable all seats
          preferenceDisabled = Array.from({ length: row.totalSeats }, (_, i) => i + 1);
        }
        
        // Combine both types of disabled seats
        const allDisabled = Array.from(new Set([...manualDisabled, ...preferenceDisabled])).sort((a, b) => a - b);
        
        return {
          ...row,
          disabledSeats: allDisabled
        };
      });

      // Use owner API
      const ownerToken = typeof window !== 'undefined' ? sessionStorage.getItem('ownerToken') : null;
      const base = process.env.NEXT_PUBLIC_API_BASE_URL || '';
      const response = await fetch(`${base}/api/auditoriums`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(ownerToken ? { authorization: `Bearer ${ownerToken}` } : {})
        },
        body: JSON.stringify({
          name: auditoriumName.trim(),
          layoutType: 'sectioned',
          rows: rowsWithPreferences,
          priceCategories: categories,
          headerAlignments: headerAlignments,
          columnOffsets: columnOffsets,
          alphabetPosition,
          stagePosition,
          seatLayoutPosition,
          alphabetOffset,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Auditorium "${result.name}" created successfully!`);
        setAuditoriumName('');
        // Optionally reset the editor
        // setRows([]);
        // setCategories([]);
      } else {
        const errorData = await response.json();
        alert('Failed to create auditorium: ' + (errorData.error || 'Unknown error'));
      }
    } catch (error) {
      
      alert('Error creating auditorium. Please try again.');
    }
  }

  // Save/update auditorium via callback if provided
  async function saveAuditorium() {
    if (!onSubmit) return;
    if (rows.length === 0) {
      alert('Please add at least one row');
      return;
    }

    // Apply preference-based disabled seats to rows before saving
    const rowsWithPreferences = rows.map((row: any) => {
      const manualDisabled = row.disabledSeats || [];
      let preferenceDisabled: number[] = [];
      if (preferredCategories.length > 0 && row.category && !preferredCategories.includes(row.category)) {
        preferenceDisabled = Array.from({ length: row.totalSeats }, (_, i) => i + 1);
      }
      const allDisabled = Array.from(new Set([...manualDisabled, ...preferenceDisabled])).sort((a, b) => a - b);
      return { ...row, disabledSeats: allDisabled };
    });

    const payload = {
      id: initialData?._id || initialData?.id,
      name: auditoriumName.trim() || initialData?.name || 'Updated Auditorium',
      layoutType: 'sectioned',
      rows: rowsWithPreferences,
      priceCategories: categories,
      headerAlignments,
      columnOffsets,
      alphabetPosition,
      stagePosition,
      seatLayoutPosition,
      alphabetOffset,
    };
    await onSubmit(payload);
  }

  // Update auditorium directly for organiser
  async function updateAuditoriumDirect() {
    if (rows.length === 0) {
      alert('Please add at least one row');
      return;
    }

    if (!selectedAuditoriumId) {
      alert('Please select an auditorium to update');
      return;
    }

    setIsUpdating(true);

    // Apply preference-based disabled seats to rows before saving
    const rowsWithPreferences = rows.map((row: any) => {
      const manualDisabled = row.disabledSeats || [];
      let preferenceDisabled: number[] = [];
      if (preferredCategories.length > 0 && row.category && !preferredCategories.includes(row.category)) {
        preferenceDisabled = Array.from({ length: row.totalSeats }, (_, i) => i + 1);
      }
      const allDisabled = Array.from(new Set([...manualDisabled, ...preferenceDisabled])).sort((a, b) => a - b);
      return { ...row, disabledSeats: allDisabled };
    });

    try {
      const response = await authenticatedFetch(`/api/auditoriums/${selectedAuditoriumId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: auditoriumName.trim() || initialData?.name || 'Updated Auditorium',
          layoutType: 'sectioned',
          rows: rowsWithPreferences,
          priceCategories: categories,
          headerAlignments,
          columnOffsets,
          alphabetPosition,
          stagePosition,
          seatLayoutPosition,
          alphabetOffset,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setUpdateMessage(`Auditorium "${result.name}" updated successfully!`);
        setTimeout(() => setUpdateMessage(null), 5000); // Clear message after 5 seconds
      } else {
        const errorData = await response.json();
        setUpdateMessage('Failed to update auditorium: ' + (errorData.error || 'Unknown error'));
        setTimeout(() => setUpdateMessage(null), 5000); // Clear message after 5 seconds
      }
    } catch (error) {
      console.error('Error updating auditorium:', error);
      alert('Error updating auditorium. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }

  // Create venue directly for owner
  async function createVenueDirect() {
    if (!auditoriumName.trim()) {
      alert('Please enter a venue name');
      return;
    }
    if (rows.length === 0) {
      alert('Please add at least one row');
      return;
    }

    // Apply preference-based disabled seats to rows before saving
    const rowsWithPreferences = rows.map((row: any) => {
      const manualDisabled = row.disabledSeats || [];
      let preferenceDisabled: number[] = [];
      if (preferredCategories.length > 0 && row.category && !preferredCategories.includes(row.category)) {
        preferenceDisabled = Array.from({ length: row.totalSeats }, (_, i) => i + 1);
      }
      const allDisabled = Array.from(new Set([...manualDisabled, ...preferenceDisabled])).sort((a, b) => a - b);
      return { ...row, disabledSeats: allDisabled };
    });

    try {
      const response = await authenticatedFetch('/api/auditoriums', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: auditoriumName.trim() || 'New Venue',
          layoutType: 'sectioned',
          rows: rowsWithPreferences,
          priceCategories: categories,
          headerAlignments,
          columnOffsets,
          alphabetPosition,
          stagePosition,
          seatLayoutPosition,
          alphabetOffset,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Venue "${result.name}" created successfully!`);
        // Reset form after successful creation
        setAuditoriumName('');
        setRows([
          { id: 'row-A', label: 'A', totalSeats: 10, category: '', price: undefined, disabledSeats: [] },
          { id: 'row-B', label: 'B', totalSeats: 12, category: '', price: undefined, disabledSeats: [] },
        ]);
        setCategories([]);
        setHeaderAlignments([]);
        setColumnOffsets([0, 0, 0]);
      } else {
        const errorData = await response.json();
        alert('Failed to create venue: ' + (errorData.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error creating venue:', error);
      alert('Error creating venue. Please try again.');
    }
  }

  return (
    <>
    <style jsx>{`
      .custom-scrollbar::-webkit-scrollbar {
        height: 4px;
      }
      .custom-scrollbar::-webkit-scrollbar-track {
        background: #f1f5f9;
        border-radius: 4px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #10b981;
        border-radius: 4px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #059669;
      }
      
      /* Responsive translateX for row labels */
      @media (min-width: 768px) {
        [style*="--translate-x-mobile"] {
          transform: translateX(var(--translate-x-desktop)) !important;
        }
      }
      
      /* Layout preview containment */
      .layout-preview-container {
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
      }
      
      .layout-preview-content {
        position: relative;
        box-sizing: border-box;
      }
      
      /* Stage drag improvements */
      .stage-dragging {
        user-select: none;
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
      }
      
      .stage-dragging * {
        pointer-events: none;
      }
    `}</style>
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto"> 
        {/* Editor Column */}
        
        <div className="bg-white/90 backdrop-blur rounded-xl sm:rounded-2xl lg:rounded-3xl p-3 sm:p-4 md:p-6 shadow-xl ring-1 ring-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-4 sm:mb-5 gap-3 sm:gap-0">
            <div className="flex-1">
              <div className="flex items-center gap-2 sm:gap-3 mb-2">
                <a
                  href="/organiser/dashboard"
                  className="inline-flex items-center px-2 sm:px-3 py-1.5 sm:py-2 font-medium text-red-500 text-lg sm:text-xl lg:text-2xl hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-200"
                  title="Back to Events"
                >
                  <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="hidden xs:inline">Back to Events</span>
                  <span className="xs:hidden">Back</span>
                </a>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {actualIsOrganiserMode ? 'Price Category Editor' : 'Visual Seat Editor'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {actualIsOrganiserMode ? 'Edit price categories for your assigned auditorium.' : 'Add rows, set categories and preview your layout.'}
              </p>
            </div>



          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {!hideAuditoriumDropdown && (
              <div className="flex items-center gap-2">
                <label className="text-xs sm:text-sm text-slate-700">Auditorium</label>
                <select
                  value={selectedAuditoriumId || ''}
                  onChange={async (e) => {
                    const id = e.target.value || null;
                    setSelectedAuditoriumId(id);
                    if (!id) return;
                    try {
                      const res = await authenticatedFetch(`/api/auditoriums/${id}`);
                      if (res.ok) {
                        const data = await res.json();
                        const item = Array.isArray(data) ? data[0] : data;
                        // Apply into editor
                        safeApplyImported(item || {});
                      }
                    } catch {}
                  }}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="">Select auditorium…</option>
                  {auditoriumsList.map((a: any) => (
                    <option key={a._id || a.id} value={(a._id || a.id)?.toString?.() || a._id || a.id}>{a.name}</option>
                  ))}
                </select>
                {/* Update Auditorium Button for organiser mode - positioned near dropdown */}
                {actualIsOrganiserMode && (
                  <button
                    onClick={updateAuditoriumDirect}
                    disabled={isUpdating || !selectedAuditoriumId}
                    className="px-3 py-1.5 sm:py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1 sm:gap-2 text-sm font-medium whitespace-nowrap shadow-sm"
                    title={!selectedAuditoriumId ? "Please select an auditorium first" : "Update Auditorium"}
                    aria-label="Update Auditorium"
                  >
                    {isUpdating ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white"></div>
                        <span className="hidden sm:inline">Updating...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span className="hidden sm:inline">Update Audi</span>
                        <span className="sm:hidden">Update</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
              {!actualIsOrganiserMode && (
                <button className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-cyan-500 text-white hover:bg-cyan-400 transition-colors inline-flex items-center gap-1 sm:gap-2 text-sm" onClick={addRow} title="Add Row" aria-label="Add Row">
                  <IconPlus className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Add Row</span>
                  <span className="sm:hidden">Add</span>
                </button>
              )}
              {!actualIsOrganiserMode && (
                <button className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors inline-flex items-center gap-1 sm:gap-2 text-sm" onClick={handleImportClick} title="Import JSON" aria-label="Import JSON">
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12 3v12" /><path d="M8 11l4 4 4-4" /><path d="M20 21H4" />
                  </svg>
                  <span className="hidden sm:inline">Import JSON</span>
                  <span className="sm:hidden">Import</span>
                </button>
              )}
              {/* Preview button - Available for both owners and organisers */}
              <button className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-lime-300 transition-colors inline-flex items-center gap-1 sm:gap-2 text-sm" onClick={()=>setShowPreview(true)} title="Preview" aria-label="Preview">
                <IconEye className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Preview</span>
                <span className="sm:hidden">View</span>
              </button>
            </div>
          </div>

          {/* Venue/Auditorium Name Input */}
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <label className="font-semibold text-slate-700 text-sm sm:text-base min-w-0 sm:w-32">
                {isCreateMode ? 'Venue Name' : 'Auditorium Name'}
              </label>
              <input
                type="text"
                value={auditoriumName}
                onChange={(e) => setAuditoriumName(e.target.value)}
                placeholder={isCreateMode ? 'Enter venue name...' : 'Enter auditorium name...'}
                disabled={actualIsOrganiserMode}
                className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm ${actualIsOrganiserMode ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              />
              {/* Create/Update Button positioned near the name field - hidden for organiser mode */}
              {!actualIsOrganiserMode && (
                <button 
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap shadow-sm" 
                  onClick={onSubmit ? saveAuditorium : (isCreateMode ? createVenueDirect : updateAuditoriumDirect)} 
                  title={submitLabel || (isCreateMode ? "Create Venue" : "Update Auditorium")} 
                  aria-label={submitLabel || (isCreateMode ? "Create Venue" : "Update Auditorium")}
                >
                  <IconPlus className="w-4 h-4" />
                  <span>{submitLabel || (isCreateMode ? "Create Venue" : "Update Auditorium")}</span>
                </button>
              )}
            </div>
            {actualIsOrganiserMode && (
              <div className="mt-2 space-y-2">
                {updateMessage && (
                  <div className={`p-3 rounded-lg text-sm ${
                    updateMessage.includes('successfully') 
                      ? 'bg-green-50 border border-green-200 text-green-800' 
                      : 'bg-red-50 border border-red-200 text-red-800'
                  }`}>
                    {updateMessage}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <p className="text-xs text-gray-500">Note: You can only edit price categories and seat availability as an organiser.</p>
                </div>
              </div>
            )}
          </div>

          {/* Preferred Categories - Available for organisers */}
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-blue-50">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Preferred Categories</span>
              <div className="relative w-full sm:w-auto">
                <button
                  onClick={()=>setShowPreferenceDropdown(prev=>!prev)}
                  className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 transition-colors inline-flex items-center justify-between gap-2 text-sm"
                >
                  <span>{preferredCategories.length === 0 ? 'All Categories' : `${preferredCategories.length} Selected`}</span>
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showPreferenceDropdown && (
                  <div className="absolute top-full left-0 right-0 sm:right-auto mt-1 w-full sm:w-64 bg-white border border-gray-300 rounded-lg shadow-lg z-10 p-2 sm:p-3">
                    <div className="mb-2">
                      <label className="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={preferredCategories.length === 0}
                          onChange={(e)=>{
                            if (e.target.checked) setPreferredCategories([]); // All
                            else setPreferredCategories(categories.map(c=>c.name));
                          }}
                        />
                        <span>All Categories</span>
                      </label>
                    </div>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {categories.map(({name})=> (
                        <label key={name} className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer hover:bg-gray-50 p-1 rounded">
                          <input
                            type="checkbox"
                            checked={preferredCategories.length===0 ? true : preferredCategories.includes(name)}
                            onChange={(e)=>{
                              if (preferredCategories.length === 0) {
                                // When switching from All to explicit, seed with all then toggle one
                                const all = categories.map(c=>c.name);
                                const next = e.target.checked ? all : all.filter(n=>n!==name);
                                setPreferredCategories(next);
                              } else {
                                setPreferredCategories(prev => e.target.checked ? Array.from(new Set([...prev, name])) : prev.filter(n=>n!==name));
                              }
                            }}
                          />
                          <span>{name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="text-xs text-slate-600">Select which price categories to show. Unselected categories will appear greyed out.</div>
          </div>

          {/* Manage price categories - Always visible, this is what organisers can edit */}
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 sm:gap-3">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Price Categories</span>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                <input
                  className="px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg w-full sm:w-44 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm"
                  placeholder="Add category"
                  value={newCategory}
                  onChange={(e)=>setNewCategory(e.target.value)}
                />
                <input
                  className="px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg w-full sm:w-24 focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm"
                  placeholder="Price"
                  type="number"
                  value={newPrice}
                  onChange={(e)=>setNewPrice(e.target.value)}
                />
                <button
                  className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-cyan-500 text-white hover:bg-cyan-400 transition-colors inline-flex items-center justify-center gap-1 sm:gap-2 text-sm w-full sm:w-auto"
                  onClick={()=>{
                    const name = newCategory.trim();
                    const price = Number(newPrice);
                    if (!name || isNaN(price)) return;
                    setCategories(prev => prev.some(c => c.name === name) ? prev : [...prev, {name, price}]);
                    setNewCategory('');
                    setNewPrice('');
                  }}
                  title="Add Category"
                  aria-label="Add Category"
                >
                  <IconPlus className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Add</span>
                  <span className="sm:hidden">Add Category</span>
                </button>
              </div>
            </div>
            {categories.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 sm:gap-2">
                {categories.map((cat) => (
                  <span key={cat.name} className="inline-flex items-center gap-1 sm:gap-2 px-2 sm:px-2.5 py-1 text-xs font-medium border rounded-full bg-white text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block px-1 sm:px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">₹{cat.price}</span>
                      <span className="text-xs">{cat.name}</span>
                    </span>
                    <button
                      className="text-red-500 hover:text-red-600 inline-flex items-center p-0.5"
                      title={`Remove ${cat.name}`}
                      onClick={()=>{
                        setCategories(prev => prev.filter(c => c.name !== cat.name));
                        // If any row uses a removed category, keep the value on the row; it will still show in the select as fallback option
                      }}
                    >
                      <IconX className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Alphabet Alignment Controls */}
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Alphabet Alignment</span>
              <div className="flex items-center gap-2">
                <label className="text-xs sm:text-sm text-slate-600">Position:</label>
                <select
                  value={alphabetPosition}
                  onChange={(e) => setAlphabetPosition(e.target.value as 'left' | 'center' | 'right' | 'hidden')}
                  className="px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm bg-white"
                  title="Choose alphabet label position"
                >
                  <option value="left">Left Side</option>
                  <option value="center">Center (Between Seats)</option>
                  <option value="right">Right Side</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Choose where to display the row alphabet labels (A, B, C, etc.) in your seat layout.
            </div>
          </div>

          {/* Global Header Alignment Controls - Disabled for organiser mode */}
          {!actualIsOrganiserMode && (
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-1 sm:gap-0">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Header Alignment</span>
              <span className="text-xs text-slate-500">Price category position per column</span>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
              {(() => {
                // Get the maximum number of columns across all rows
                const maxColumns = Math.max(0, ...rows.map(r => {
                  const cols = getColumnsArray(r);
                  return cols.length;
                }));
                
                if (maxColumns === 0) {
                  return <span className="text-xs sm:text-sm text-slate-500">Add sections to rows to configure header alignment</span>;
                }
                
                return Array.from({ length: maxColumns }, (_, idx) => {
                  const currentAlignment = getHeaderAlignment(idx);
                  return (
                    <div key={`header-${idx}`} className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2 w-full sm:w-auto">
                      <span className="text-xs sm:text-sm font-medium text-slate-600">Column {idx + 1}</span>
                      <div className="flex items-center gap-1 sm:gap-2">
                        <select
                          value={currentAlignment || ''}
                          onChange={(e)=>{
                            const value = e.target.value;
                            setHeaderAlignment(idx, value === '' ? null : value as 'left'|'center'|'right');
                          }}
                          className="px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 w-full sm:w-auto"
                        >
                          <option value="">No alignment</option>
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                        {currentAlignment && (
                          <button
                            onClick={() => deleteHeaderAlignment(idx)}
                            className="px-1.5 py-1.5 text-red-600 hover:bg-red-50 rounded-lg inline-flex items-center text-xs"
                            title="Delete alignment"
                          >
                            <IconX className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
          )}

          {/* Column Offset Controls - Disabled for organiser mode */}
          {!actualIsOrganiserMode && (
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-1 sm:gap-0">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Column Offsets</span>
              <span className="text-xs text-slate-500">Adjust horizontal position of column headers</span>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
              {(() => {
                // Get the maximum number of columns across all rows
                const maxColumns = Math.max(0, ...rows.map(r => {
                  const cols = getColumnsArray(r);
                  return cols.length;
                }));
                
                if (maxColumns === 0) {
                  return <span className="text-xs sm:text-sm text-slate-500">Add sections to rows to configure column offsets</span>;
                }
                
                return Array.from({ length: maxColumns }, (_, idx) => (
                  <div key={`offset-${idx}`} className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2 w-full sm:w-auto">
                    <span className="text-xs sm:text-sm font-medium text-slate-600">Column {idx + 1}</span>
                    <div className="flex items-center gap-1 sm:gap-2">
                      <input
                        type="number"
                        value={getColumnOffset(idx)}
                        onChange={(e) => setColumnOffset(idx, Number(e.target.value) || 0)}
                        className="w-16 sm:w-20 px-2 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-xs"
                        min="0"
                        max="200"
                        placeholder="0"
                      />
                      <span className="text-xs text-slate-500">px</span>
                    </div>
                  </div>
                ));
              })()}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Higher values move text further right. Set to 0 for no offset.
            </div>
          </div>
          )}

          {/* Layout Statistics - Disabled for organiser mode */}
          {!actualIsOrganiserMode && (
          <div className="mb-4 sm:mb-5 p-3 sm:p-4 border rounded-xl bg-gradient-to-r from-green-50 to-blue-50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-1 sm:gap-0">
              <span className="font-semibold text-slate-700 text-sm sm:text-base">Layout Statistics</span>
              <span className="text-xs text-slate-500">Current layout overview</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-white p-2 rounded-lg">
                <div className="text-slate-500">Total Seats</div>
                <div className="font-bold text-lg">{rows.reduce((sum, row) => sum + row.totalSeats, 0)}</div>
              </div>
              <div className="bg-white p-2 rounded-lg">
                <div className="text-slate-500">Total Rows</div>
                <div className="font-bold text-lg text-blue-600">{rows.length}</div>
              </div>
              <div className="bg-white p-2 rounded-lg">
                <div className="text-slate-500">Disabled Seats</div>
                <div className="font-bold text-lg text-red-600">
                  {rows.reduce((sum, row) => sum + (row.disabledSeats?.length || 0), 0)}
                </div>
              </div>
              <div className="bg-white p-2 rounded-lg">
                <div className="text-slate-500">Available Seats</div>
                <div className="font-bold text-lg text-green-600">
                  {rows.reduce((sum, row) => sum + row.totalSeats, 0) - rows.reduce((sum, row) => sum + (row.disabledSeats?.length || 0), 0)}
                </div>
              </div>
            </div>
          </div>
          )}

          <div className="space-y-3">
            {rows.length === 0 && (
              <div className="p-4 bg-yellow-50 text-yellow-900 rounded">No rows yet. Click Add Row to start.</div>
            )}

            <div className="space-y-2">
              {rows.map((row, rowIndex) => (
                <div key={row.id}
                  draggable
                  onDragStart={(e)=>onDragStart(e, rowIndex)}
                  onDragOver={(e)=>onDragOver(e, rowIndex)}
                  onDrop={(e)=>onDrop(e, rowIndex)}
                  className={`p-3 sm:p-4 rounded-xl border border-slate-200 ${selectedRowIndex===rowIndex ? 'ring-2 ring-slate-300' : 'hover:shadow-md'} bg-white flex flex-col gap-3 transition-shadow`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-sm sm:text-base">{row.label}</div>
                      <div>
                        <div className="font-semibold text-sm sm:text-base">Row {row.label}</div>
                        <div className="text-xs sm:text-sm text-slate-500">Category: {row.category || 'None selected'}</div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
                      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        {!actualIsOrganiserMode ? (
                          <input 
                            type="number" 
                            min={0} 
                            value={row.totalSeats} 
                            onChange={(e)=>setSeatCount(rowIndex, Number(e.target.value))} 
                            className="w-full sm:w-24 px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm" 
                            placeholder="Seats"
                          />
                        ) : (
                          <div className="w-full sm:w-24 px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg bg-gray-100 text-sm text-gray-500 flex items-center">
                            {row.totalSeats} seats
                          </div>
                        )}
                        <select 
                          value={row.category} 
                          onChange={(e)=>{ const sel = e.target.value; const cat = categories.find(c=>c.name===sel); updateRow(rowIndex, { category: sel, price: cat?.price }); }} 
                          className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-sm"
                        >
                          <option value="">Select category...</option>
                          {/* Ensure current row category is selectable even if not in the managed list */}
                          {row.category && !categories.some(c => c.name === row.category) && (
                            <option value={row.category}>{row.category}</option>
                          )}
                          {categories.map((cat)=> (
                            <option key={cat.name} value={cat.name}>{cat.name} - ₹{cat.price}</option>
                          ))}
                        </select>
                      </div>
                      {!actualIsOrganiserMode && (
                        <button className="px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm text-red-600 hover:bg-red-50 rounded-lg inline-flex items-center gap-1 sm:gap-2 w-full sm:w-auto justify-center" onClick={()=>removeRow(rowIndex)} title="Delete Row" aria-label="Delete Row">
                          <IconTrash className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Delete</span>
                          <span className="sm:hidden">Delete Row</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Seat quick toggle - Enabled for organisers */}
                  <div className="overflow-x-auto">
                    <div className={`flex gap-1 sm:gap-1.5 items-center py-2 min-w-max justify-center`}>
                      {Array.from({ length: row.totalSeats }).map((_, seatIdx) => {
                        const seatNo = seatIdx + 1;
                        const rowCategoryAllowed = preferredCategories.length === 0 || (row.category ? preferredCategories.includes(row.category) : true);
                        const disabled = (row.disabledSeats?.includes(seatNo) || false) || !rowCategoryAllowed;
                        return (
                          <button key={seatNo} onClick={()=>toggleSeatDisabled(rowIndex, seatNo)} disabled={!rowCategoryAllowed} className={`w-6 h-6 sm:w-8 sm:h-8 rounded-md border flex items-center justify-center text-[10px] sm:text-[11px] font-bold transition-colors touch-manipulation ${disabled ? 'bg-gray-200 text-gray-600 border-gray-300' : 'bg-emerald-500 text-white hover:bg-emerald-600 border-emerald-600'}`} title={`Seat ${seatNo}`}>
                            {seatNo}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sections editor (multi-section) - Disabled for organiser mode */}
                  {!actualIsOrganiserMode && (
                  <div className="flex flex-col gap-2 text-xs sm:text-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-medium">Sections</span>
                      <button
                        className="px-2 sm:px-2.5 py-1.5 border rounded-lg hover:bg-slate-50 inline-flex items-center gap-1 sm:gap-2 text-xs sm:text-sm w-full sm:w-auto justify-center"
                        onClick={()=>{
                          const current = row.sections?.columns || [];
                          ensureColumnsTotal(rowIndex, [...current, 0]);
                        }}
                      >
                        <IconPlus className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">Add Section</span>
                        <span className="sm:hidden">Add Section</span>
                      </button>
                    </div>

                    {row.sections?.columns && row.sections.columns.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center">
                        {row.sections.columns.map((val:number, ci:number) => (
                          <div key={ci} className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-1 p-2 border rounded-lg bg-slate-50">
                            <span className="text-xs text-slate-500 font-medium">S{ci+1}</span>
                            <div className="flex flex-col sm:flex-row gap-1 sm:gap-1">
                              <input
                                type="number"
                                value={val}
                                min={0}
                                onChange={(e)=>{
                                  const next = [...(row.sections?.columns||[])];
                                  next[ci] = Number(e.target.value);
                                  ensureColumnsTotal(rowIndex, next);
                                }}
                                className="w-16 sm:w-20 px-2 py-1 border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300 text-xs"
                                placeholder="Seats"
                              />
                              <select
                                value={row.sections?.alignments?.[ci] || 'center'}
                                onChange={(e)=>{
                                  const nextAlign = [...(row.sections?.alignments||[])];
                                  nextAlign[ci] = e.target.value as 'left'|'center'|'right';
                                  setRows(prev => prev.map((r,i)=> i===rowIndex ? { ...r, sections: { ...(r.sections||{}), columns: row.sections?.columns, alignments: nextAlign } } : r));
                                }}
                                className="px-2 py-1 border rounded-lg text-xs w-16 sm:w-20"
                              >
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                              </select>
                              <button
                                className="px-1.5 py-1 text-red-600 hover:bg-red-50 rounded-lg inline-flex items-center text-xs"
                                onClick={()=>{
                                  const next = (row.sections?.columns||[]).filter((_:any,idx:number)=>idx!==ci);
                                  // Also remove matching alignment index
                                  const nextAlign = (row.sections?.alignments||[]).filter((_:any,idx:number)=>idx!==ci);
                                  setRows(prev => prev.map((r,i)=> i===rowIndex ? { ...r, sections: { ...(r.sections||{}), columns: next, alignments: nextAlign } } : r));
                                  ensureColumnsTotal(rowIndex, next);
                                }}
                                title="Remove section"
                              >
                                <IconX className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">No sections yet. Click "+ Add Section" to start.</div>
                    )}
                    <div className="text-xs text-slate-500">Row total seats auto-sum from section sizes.</div>
                  </div>
                  )}
                </div>
              ))}
            </div>
          </div>


        </div>

        {/* Right Column (hidden) */}
        <div className="hidden"></div>
      </div>
    </div>
    {showPreview && (
      <>
        <style dangerouslySetInnerHTML={{ __html: scrollbarStyles }} />
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-2 sm:p-4" onClick={()=>setShowPreview(false)}>
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full h-full max-h-[95vh] flex flex-col" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-3 sm:p-4 border-b">
              <h3 className="text-base sm:text-lg font-semibold">Layout Preview</h3>
              <button className="px-2 sm:px-3 py-1 sm:py-1.5 border rounded text-sm" onClick={()=>setShowPreview(false)}>Close</button>
            </div>
            <div className="flex-1 p-2 sm:p-4 overflow-hidden">
              {/* Zoom Controls - Outside the transform wrapper */}
              <div className="flex flex-col sm:flex-row items-center justify-end mb-3 gap-2">
                <span className="text-xs sm:text-sm text-slate-600">Zoom & Pan:</span>
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      // We'll need to access the transform instance
                      const transformInstance = (window as any).transformInstance;
                      if (transformInstance) transformInstance.zoomOut();
                    }}
                    className="px-2 sm:px-3 py-1 rounded-md border text-slate-700 hover:bg-slate-50 text-sm"
                    title="Zoom Out"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const transformInstance = (window as any).transformInstance;
                      if (transformInstance) transformInstance.zoomIn();
                    }}
                    className="px-2 sm:px-3 py-1 rounded-md border text-slate-700 hover:bg-slate-50 text-sm"
                    title="Zoom In"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const transformInstance = (window as any).transformInstance;
                      if (transformInstance) transformInstance.resetTransform();
                    }}
                    className="px-2 sm:px-3 py-1 rounded-md border text-slate-700 hover:bg-slate-50 text-sm"
                    title="Reset Zoom"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const transformInstance = (window as any).transformInstance;
                      if (transformInstance) transformInstance.centerView();
                    }}
                    className="px-2 sm:px-3 py-1 rounded-md border text-slate-700 hover:bg-slate-50 text-sm"
                    title="Fit to Screen"
                  >
                    Fit
                  </button>
                </div>
              </div>
              
              <div 
                className="w-full h-full border border-gray-200 rounded-lg overflow-hidden transition-all duration-200 relative layout-preview-container"
                style={{ cursor: isDraggingLayout ? 'grabbing' : 'grab' }}
              >
                <TransformWrapper
                  initialScale={1}
                  minScale={0.1}
                  maxScale={3}
                  centerOnInit={false}
                  wheel={{ step: 0.1 }}
                  pinch={{ step: 5 }}
                  doubleClick={{ disabled: false, step: 0.7 }}
                  centerZoomedOut={false}
                  limitToBounds={false}
                  panning={{ 
                    disabled: false
                  }}
                  onPanningStart={() => setIsDraggingLayout(true)}
                  onPanningStop={() => setIsDraggingLayout(false)}
                  onInit={(ref) => {
                    (window as any).transformInstance = ref;
                  }}
                >
                {({ zoomIn, zoomOut, resetTransform, centerView, instance }) => (
                  <>
                    
                    <TransformComponent
                      wrapperClass="w-full h-full transform-component-wrapper"
                      contentClass="w-full"
                      wrapperStyle={{
                        cursor: isDraggingLayout ? 'grabbing' : 'grab',
                        overflow: 'visible',
                        position: 'relative'
                      }}
                    >
                      <div className="p-4 layout-preview-content" style={{ 
                        minWidth: '3000px', 
                        minHeight: '3000px',
                        position: 'relative',
                        boxSizing: 'border-box'
                      }}>
                        {/* Stage - Now with dynamic positioning and drag-and-drop */}
                        <div 
                          className="relative mb-3 sm:mb-4"
                        >
                          <div 
                            className="absolute select-none cursor-move"
                            style={{ 
                              left: `${stagePosition.x}px`,
                              top: `${stagePosition.y}px`
                            }}
                            onMouseDown={handleStageMouseDown}
                            onMouseUp={handleStageMouseUp}
                          >
                            <div className="w-32 sm:w-40 h-3 sm:h-4 rounded-t-lg bg-amber-300 mx-auto mb-2 shadow-md"></div>
                            <div className="text-xs sm:text-sm font-semibold text-slate-700 uppercase text-center">
                              Stage
                            </div>
                          </div>
                          
                          {/* Invisible spacer to maintain layout height */}
                          <div className="h-8 sm:h-10"></div>
                        </div>
                        
                        {/* Draggable Alphabet Labels */}
                        {alphabetPosition !== 'hidden' && (() => {
                          // Build groups to calculate proper Y positions
                          const groups: { key: string; category?: string; price?: number; rows: typeof rows }[] = [] as any;
                          rows.forEach((r) => {
                            const key = `${r.category || ''}-${r.price || 0}`;
                            const last = groups[groups.length - 1];
                            if (last && last.key === key) {
                              (last.rows as any).push(r);
                            } else {
                              groups.push({ key, category: r.category, price: r.price, rows: [r] as any });
                            }
                          });
                          
                          // Calculate Y positions for each row
                          let currentY = 0;
                          const rowPositions: { rowId: string; y: number; label: string }[] = [];
                          
                          groups.forEach((g, groupIdx) => {
                            // Add space for group gap (space-y-6 = 24px)
                            if (groupIdx > 0) {
                              currentY += 24;
                            }
                            
                            // Account for header height + margin
                            const hasHeader = headerAlignments.some(a => a !== null);
                            if (hasHeader) {
                              currentY += 32; // Approximate header height with spacing
                            }
                            
                            // Position each row in the group
                            (g.rows as any).forEach((r: any, rowIdx: number) => {
                              // Add row spacing (space-y-3 = 12px)
                              if (rowIdx > 0) {
                                currentY += 12;
                              }
                              
                              rowPositions.push({
                                rowId: r.id,
                                y: currentY,
                                label: r.label
                              });
                              
                              // Add row height (seat height = 28px)
                              currentY += 28;
                            });
                          });
                          
                          return (
                            <div 
                              className="absolute select-none cursor-move z-10"
                          style={{ 
                                left: `${alphabetOffset.x}px`,
                                top: `${alphabetOffset.y}px`,
                                pointerEvents: 'auto'
                              }}
                              onMouseDown={handleAlphabetMouseDown}
                              onMouseUp={handleAlphabetMouseUp}
                            >
                              <div className="relative">
                                {rowPositions.map((pos) => (
                                  <div 
                                    key={`alphabet-${pos.rowId}`}
                                    className="absolute w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-md border-2 border-blue-400 hover:border-blue-600 transition-colors"
                                    style={{ 
                                      top: `${pos.y}px`,
                                      left: 0
                                    }}
                                  >
                                    <span className="text-sm font-bold text-slate-700">{pos.label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                        
                        <div 
                          className="space-y-6 w-auto pr-4 select-none cursor-move inline-block" 
                          style={{ 
                            position: 'relative',
                            boxSizing: 'border-box',
                            left: `${seatLayoutPosition.x}px`,
                            top: `${seatLayoutPosition.y}px`
                          }}
                          onMouseDown={handleSeatLayoutMouseDown}
                          onMouseUp={handleSeatLayoutMouseUp}
                        >
                        {(() => {
                          // Build contiguous groups by category + price
                          const groups: { key: string; category?: string; price?: number; rows: typeof rows }[] = [] as any;
                          rows.forEach((r) => {
                            const key = `${r.category || ''}-${r.price || 0}`;
                            const last = groups[groups.length - 1];
                            if (last && last.key === key) {
                              (last.rows as any).push(r);
                            } else {
                              groups.push({ key, category: r.category, price: r.price, rows: [r] as any });
                            }
                          });

                          // Precompute max seats per section index across all rows for consistent block widths
                          const cols = rows.map(getColumnsArray);
                          const maxPerIndex: number[] = [];
                          cols.forEach(arr => { arr.forEach((n, i) => { maxPerIndex[i] = Math.max(maxPerIndex[i]||0, n||0); }); });

                          return groups.map((g, gi) => (
                            <div key={`grp_${gi}`} className="space-y-3">
                              {/* Per-column header with price and category aligned for each section */}
                              <div className="w-full">
                                <div className="flex items-center justify-start">
                                  {maxPerIndex.map((cnt, idx) => {
                                    const widthPx = (cnt > 0
                                      ? cnt * 28 + Math.max(0, cnt - 1) * 8
                                      : 28);
                                    // Get alignment for this column index (global across all rows)
                                    const alignment = getHeaderAlignment(idx);
                                    
                                    // If no alignment is set, don't show header for this column
                                    if (!alignment) {
                                      return (
                                        <div key={`hdr_${gi}_${idx}`} className="flex items-center justify-end mr-10 md:mr-14 flex-shrink-0" style={{ width: `${widthPx}px` }}>
                                          {/* Empty div for column with no header alignment */}
                                        </div>
                                      );
                                    }
                                    
                                    const alignClass = alignment === 'left' ? 'justify-start' : alignment === 'right' ? 'justify-end' : 'justify-center';
                                    
                                    // Get offset for this specific column
                                    const currentColumnOffset = getColumnOffset(idx);
                                    
                                    return (
                                      <div key={`hdr_${gi}_${idx}`} className={`flex items-center ${alignClass} mr-10 md:mr-14 flex-shrink-0`} style={{ width: `${widthPx}px` }}>
                                        <div 
                                          className="text-[11px] md:text-sm font-semibold text-slate-700 whitespace-nowrap text-center"
                                          style={{ transform: `translateX(${currentColumnOffset}px)` }}
                                        >
                                          ₹{g.price || 0} {String(g.category || '').toUpperCase()}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Rows in this group */}
                              <div className="space-y-3">
                                {(g.rows as any).map((r: any) => (
                                  <div key={r.id} className="flex items-center gap-4 w-full">
                                    <div className="flex-1">
                                      {renderRowBlocks(r, maxPerIndex)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ));
                        })()}
                        </div>
                        {/* Add extra space for better panning */}
                        <div className="h-20"></div>
                        <div className="absolute top-0 left-0 w-20 h-full pointer-events-none"></div>
                        <div className="absolute top-0 right-0 w-20 h-full pointer-events-none"></div>
                      </div>
                    </TransformComponent>
                  </>
                )}
                </TransformWrapper>
              </div>
            </div>
          </div>
        </div>
      </>
    )}
    {/* Hidden file input for importing JSON */}
    <input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFileChange} />
    </>
  );
}


