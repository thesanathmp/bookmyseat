
'use client';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useGesture } from '@use-gesture/react';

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
  
  /* Ensure cursor styles work properly */
  .seat-map-container {
    cursor: grab !important;
  }
  .seat-map-container:active {
    cursor: grabbing !important;
  }
  .seat-map-container.dragging {
    cursor: grabbing !important;
  }
  
  /* Fallback cursor styles */
  .seat-map-container:hover {
    cursor: grab !important;
  }
  .seat-map-container:active:hover {
    cursor: grabbing !important;
  }
`;

export default function SeatMap({ rows, booked, blocked = [], groups, selected, onToggle, curved = false, sectioned = false, zoom = 1, headerAlignments = [], columnOffsets = [], interactionMode = 'book', highlight = [], alphabetPosition = 'center', stagePosition = { x: 0, y: 0 }, seatLayoutPosition = { x: 0, y: 0 }, alphabetOffset = { x: 0, y: 0 } }: any) {
  // Safety check for rows
  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <div className="text-lg font-medium mb-2">No seating data available</div>
          <div className="text-sm">Please contact the event organizer</div>
        </div>
      </div>
    );
  }

  // Gesture state management
  const [gestureState, setGestureState] = useState({
    scale: 0.7, // Default to 70%
    x: 0,
    y: 0,
    isDragging: false,
    isZooming: false
  });

  // Calculate optimal seat size based on total seats
  const maxSeatsInRow = Math.max(...rows.map((r: any) => r.totalSeats));
  // Track scroll container to compute full-width divider line independent of viewport
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const hasCenteredRef = useRef<boolean>(false);
  const [lineMetrics, setLineMetrics] = useState<{ width: number; left: number }>({ width: 0, left: 0 });
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    const contentEl = contentRef.current;
    if (!el || !contentEl) return;
    const update = () => {
      // Use the actual content width instead of scroll width
      const contentWidth = contentEl.scrollWidth;
      setLineMetrics({ width: contentWidth, left: -el.scrollLeft });
    };
    update();
    el.addEventListener('scroll', update, { passive: true } as any);
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update as any);
      window.removeEventListener('resize', update);
    };
  }, [rows]);

  // Compute center offsets for given scale
  const computeCenterOffsets = (scale: number): { x: number; y: number } => {
    const container = scrollRef.current;
    const inner = contentRef.current;
    if (!container || !inner) return { x: 0, y: 0 };
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const contentWidth = inner.scrollWidth; // unscaled intrinsic
    const contentHeight = inner.scrollHeight; // unscaled intrinsic
    const x = (containerWidth - contentWidth * scale) / 2;
    const y = (containerHeight - contentHeight * scale) / 2;
    return { x, y };
  };

  // Center once on initial mount/default view
  useEffect(() => {
    if (hasCenteredRef.current) return;
    const { x, y } = computeCenterOffsets(gestureState.scale);
    setGestureState(prev => ({ ...prev, x, y }));
    hasCenteredRef.current = true;
  }, [rows]);

  // Re-center on resize when at default zoom and not interacting
  useEffect(() => {
    const onResize = () => {
      if (gestureState.scale !== 0.7 || gestureState.isDragging || gestureState.isZooming) return;
      const { x, y } = computeCenterOffsets(0.7);
      setGestureState(prev => ({ ...prev, x, y }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [gestureState.scale, gestureState.isDragging, gestureState.isZooming]);

  // Track viewport to tweak label offsets on mobile like in visual editor
  useEffect(() => {
    const checkIsMobile = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  // Keyboard shortcuts for zoom and pan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target !== document.body) return; // Only handle when no input is focused
      
      switch (e.key) {
        case '+':
        case '=':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, scale: Math.min(0.9, prev.scale + 0.1) }));
          break;
        case '-':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, scale: Math.max(0.7, prev.scale - 0.1) }));
          break;
        case '0':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, scale: 0.7, x: 0, y: 0 }));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, y: Math.max(-500, prev.y - 20) }));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, y: Math.min(500, prev.y + 20) }));
          break;
        case 'ArrowLeft':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, x: Math.max(-500, prev.x - 20) }));
          break;
        case 'ArrowRight':
          e.preventDefault();
          setGestureState(prev => ({ ...prev, x: Math.min(500, prev.x + 20) }));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Direct wheel event handler for better zoom control
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const container = scrollRef.current;
      if (!container || !container.contains(e.target as Node)) return;
      
      e.preventDefault();
      const deltaY = e.deltaY;
      const scaleChange = deltaY > 0 ? -0.05 : 0.05; // Scroll down = zoom out, scroll up = zoom in
      
      setGestureState(prev => {
        const nextScale = Math.max(0.7, Math.min(0.9, prev.scale + scaleChange));
        // Keep current center while zooming around center by re-centering only when at default scale
        if (nextScale === 0.7) {
          const { x, y } = computeCenterOffsets(nextScale);
          return { ...prev, scale: nextScale, x, y };
        }
        return { ...prev, scale: nextScale };
      });
    };

    const container = scrollRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }
  }, []);

  // Gesture handlers for pan and zoom
  const bind = useGesture(
    {
      onDrag: ({ active, offset: [x, y] }) => {
        setGestureState(prev => ({
          ...prev,
          x,
          y,
          isDragging: active
        }));
      },
      onPinch: ({ active, offset: [scale] }) => {
        setGestureState(prev => ({
          ...prev,
          scale: Math.max(0.7, Math.min(0.9, scale)),
          isZooming: active
        }));
      },
    },
    {
      drag: {
        bounds: { left: -500, right: 500, top: -500, bottom: 500 },
        rubberband: true
      },
      pinch: {
        scaleBounds: { min: 0.7, max: 0.9 },
        rubberband: true
      }
    }
  );
  
  // Use smaller, compact sizes with better spacing
  const getSeatSize = () => {
    if (maxSeatsInRow > 40) return { width: '18px', height: '18px', fontSize: '9px' };
    if (maxSeatsInRow > 30) return { width: '22px', height: '22px', fontSize: '10px' };
    if (maxSeatsInRow > 20) return { width: '26px', height: '26px', fontSize: '11px' };
    return { width: '30px', height: '30px', fontSize: '12px' };
  };
  
  const seatSize = getSeatSize();
  const seatGap = maxSeatsInRow > 40 ? 'gap-0.5' : maxSeatsInRow > 30 ? 'gap-1' : 'gap-2';
  const BLOCK_SEAT_PX = 28;
  const BLOCK_GAP_PX = 8;
  
  // Determine maximum number of columns across all rows for alignment
  const maxColumns = Math.max(
    0,
    ...rows.map((r: any) => (r?.sections?.columns ? r.sections.columns.length : 0))
  );
  
  // Compute dynamic column width and gap so buttons never overlap
  const seatWidthPx = Number(String(seatSize.width).replace('px', '')) || 30;
  const tailwindGapPx = seatGap === 'gap-0.5' ? 2 : seatGap === 'gap-1' ? 4 : 8; // approximations
  // Determine max seats at each column index across all rows
  const maxSeatsPerColumnIndex: number[] = Array.from({ length: maxColumns }, (_, idx) =>
    Math.max(
      0,
      ...rows.map((r: any) => (r?.sections?.columns && r.sections.columns[idx] ? r.sections.columns[idx] : 0))
    )
  );
  // Each column width fits the widest seat count for that column index across rows
  const columnWidthsPx: number[] = maxSeatsPerColumnIndex.map((seatsAtIndex) =>
    Math.max(
      100,
      seatsAtIndex > 0
        ? seatsAtIndex * seatWidthPx + Math.max(0, seatsAtIndex - 1) * tailwindGapPx + 8
        : 100
    )
  );
  // Small consistent gap between columns
  const columnGapPx = Math.max(8, Math.round(seatWidthPx));




  // Compute total content width so container can expand dynamically
  const gridTotalWidthPx = (sectioned || curved) && columnWidthsPx.length
    ? columnWidthsPx.reduce((sum, w) => sum + w, 0) + Math.max(0, maxColumns - 1) * columnGapPx
    : 0;
  const simpleTotalWidthPx = !sectioned && !curved && maxSeatsInRow > 0
    ? maxSeatsInRow * seatWidthPx + Math.max(0, maxSeatsInRow - 1) * tailwindGapPx
    : 0;
  // Add some padding to account for row labels and internal paddings
  const contentMinWidthPx = Math.max(gridTotalWidthPx, simpleTotalWidthPx) + 160;

  // Common row content width to align all rows (simple and sectioned)
  const commonRowAreaWidthPx = gridTotalWidthPx > 0 ? gridTotalWidthPx + 32 : 0;
  
  const getSeatColor = (id: string, isBooked: boolean, isSelected: boolean, category?: string, isBlocked?: boolean) => {
    if (isBooked) return 'bg-red-500 text-white cursor-not-allowed border-red-600';
    if (isSelected) return 'bg-blue-600 text-green-600 border-green-500 shadow-lg ring-2 ring-blue-300';
    
    // Check for seat groups first
    const grp = groups?.find((g: any) => g.seats?.includes(id));
    if (grp) {
      switch (grp.name?.toLowerCase()) {
        case 'platinum':
        case 'diamond':
          return 'bg-purple-500 hover:bg-purple-600 text-green-600 border-green-500';
        case 'gold':
          return 'bg-yellow-400 hover:bg-yellow-500 text-green-600 border-green-500';
        case 'silver':
          return 'bg-gray-400 hover:bg-gray-500 text-green-600 border-green-500';
        default:
          return 'bg-green-500 hover:bg-green-600 text-green-600 border-green-500';
      }
    }
    
    // Use category from curved layout if available
    if (category) {
      switch (category.toLowerCase()) {
        case 'diamond':
          return 'bg-purple-600 hover:bg-purple-700 text-green-600 border-green-500';
        case 'bookmyshow':
          return 'bg-pink-500 hover:bg-pink-600 text-green-600 border-green-500';
        case 'platinum':
          return 'bg-purple-500 hover:bg-purple-600 text-green-600 border-green-500';
        case 'gold':
          return 'bg-yellow-400 hover:bg-yellow-500 text-green-600 border-green-500';
        case 'silver':
          return 'bg-gray-400 hover:bg-gray-500 text-green-600 border-green-500';
        case 'regular':
          return 'bg-green-500 hover:bg-green-600 text-green-600 border-green-500';
        default:
          return 'bg-green-500 hover:bg-green-600 text-green-600 border-green-500';
      }
    }
    
    return 'bg-green-500 hover:bg-green-600 text-green-600 border-green-500';
  };

  const renderSeatSection = (row: any, section: 'left' | 'center' | 'right', startNumber: number) => {
    const seatCount = row.sections?.[section] || 0;
    if (seatCount === 0) return null;

    return (
      <div className={`flex ${seatGap}`}>
        {Array.from({ length: seatCount }).map((_, i) => {
          const seatNumber = startNumber + i;
          const id = `${row.label}${seatNumber}`;
          const isBooked = booked?.includes(id);
          const isSelected = selected?.includes(id);
          const isBlocked = blocked?.includes(id);
          if (isBooked) console.log('Seat booked:', id, 'Booked array:', booked);
          const grp = groups?.find((g: any) => g.seats?.includes(id));
          const isBlockMode = interactionMode === 'block';
          const isViewMode = interactionMode === 'view';
          
          return (
            <button
              key={id}
              title={isBlocked ? `Seat ${id} (Disabled)` : (grp ? `${grp.name} - ₹${grp.price}` : `${row.category || 'Regular'} - Seat ${id}`)}
              disabled={isViewMode || isBooked || (!isBlockMode && isBlocked)}
              onClick={(e) => {
                e.stopPropagation();
                if (!isViewMode) {
                  onToggle(id);
                }
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              style={{
                width: seatSize.width,
                height: seatSize.height,
                fontSize: seatSize.fontSize,
                minWidth: seatSize.width,
                minHeight: seatSize.height,
                touchAction: 'manipulation'
              }}
              className={`
                rounded font-bold transition-all duration-300 border-2 shadow-md relative overflow-hidden flex items-center justify-center
                ${isBlocked ? (isBlockMode ? 'bg-gray-300 text-gray-700 border-gray-400' : 'bg-gray-300 text-gray-700 border-gray-400 cursor-not-allowed') : getSeatColor(id, isBooked, isSelected, row.category)}
                ${!isViewMode && !isBooked && (!isBlocked || isBlockMode) ? 'hover:border-slate-400 hover:shadow-lg hover:-translate-y-1' : 'opacity-80'}
                ${isSelected ? 'scale-110 z-10' : ''}
                ${!isViewMode && maxSeatsInRow > 30 ? '' : (isViewMode ? '' : 'hover:scale-110')}
                ${isViewMode ? 'cursor-default' : ''}
              `}
            >
              <span className="relative z-10 leading-none">
                {seatNumber}
              </span>
              {!isViewMode && !isBooked && (!isBlocked || isBlockMode) && (
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const renderMultiColumnSection = (row: any) => {
    if (!row.sections?.columns) return null;
    
    const columns = row.sections.columns;
    // Center rows that have fewer columns by front-padding zeros
    const offset = Math.max(0, Math.floor((maxColumns - columns.length) / 2));
    const paddedColumns = Array.from({ length: maxColumns }, (_, idx) => {
      const sourceIndex = idx - offset;
      return sourceIndex >= 0 && sourceIndex < columns.length ? columns[sourceIndex] : 0;
    });
    let seatNumber = 1;
    
    return (
      <div className="flex justify-start items-center w-full relative px-4">
        <div className="flex items-start min-w-max px-4" style={{ paddingRight: '12px' }}>
          {paddedColumns.map((columnSeats: number, columnIndex: number) => {
            const columnStartNumber = seatNumber;
            seatNumber += columnSeats;
            
            return (
              <div
                key={columnIndex}
                className="flex flex-col items-center relative flex-shrink-0 overflow-hidden"
                style={{
                  width: `${columnWidthsPx[columnIndex] || 100}px`,
                  marginRight: columnIndex < maxColumns - 1 ? `${columnGapPx}px` : undefined
                }}
              >
                {/* Column Seats */}
                <div className={`flex ${seatGap} justify-center flex-nowrap`}>
                  {Array.from({ length: columnSeats }).map((_, i) => {
                    const currentSeatNumber = columnStartNumber + i;
                    const id = `${row.label}${currentSeatNumber}`;
                    const isBooked = booked?.includes(id);
                    const isSelected = selected?.includes(id);
                    const isBlocked = blocked?.includes(id);
                    const grp = groups?.find((g: any) => g.seats?.includes(id));
                    const isBlockMode = interactionMode === 'block';
                    const isViewMode = interactionMode === 'view';
                    
                    return (
                      <button
                        key={id}
                        title={isBlocked ? `Seat ${id} (Disabled)` : (grp ? `${grp.name} - ₹${grp.price}` : `${row.category || 'Regular'} - Seat ${id}`)}
                        disabled={isViewMode || isBooked || (!isBlockMode && isBlocked)}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isViewMode) {
                            onToggle(id);
                          }
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        style={{
                          width: seatSize.width,
                          height: seatSize.height,
                          fontSize: seatSize.fontSize,
                          minWidth: seatSize.width,
                          minHeight: seatSize.height,
                          touchAction: 'manipulation'
                        }}
                        className={`
                          rounded font-bold transition-all duration-300 border-2 shadow-md relative overflow-hidden flex items-center justify-center
                          ${isBlocked ? (isBlockMode ? 'bg-gray-300 text-gray-700 border-gray-400' : 'bg-gray-300 text-gray-700 border-gray-400 cursor-not-allowed') : getSeatColor(id, isBooked, isSelected, row.category)}
                          ${!isViewMode && !isBooked && (!isBlocked || isBlockMode) ? 'hover:border-slate-400 hover:shadow-lg' : 'opacity-80'}
                          ${isSelected ? 'z-10' : ''}
                          ${isViewMode ? 'cursor-default' : ''}
                        `}
                      >
                        <span className="relative z-10 leading-none">
                          {currentSeatNumber}
                        </span>
                        {!isViewMode && !isBooked && (!isBlocked || isBlockMode) && (
                          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                        )}
                      </button>
                    );
                  })}
                </div>
                
                {/* No absolute separators to avoid overlap when using flex */}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Group rows by category and price (like in visual editor preview)
  const groupedRows = useMemo(() => {
    const groups: { key: string; category?: string; price?: number; rows: any[] }[] = [];
    rows.forEach((r: any) => {
      const key = `${r.category || ''}-${r.price || 0}`;
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.rows.push(r);
      } else {
        groups.push({ key, category: r.category, price: r.price, rows: [r] });
      }
    });
    return groups;
  }, [rows]);

  // Helper function to get columns array (like in visual editor)
  const getColumnsArray = (r: any): number[] => {
    if (r.sections?.columns && r.sections.columns.length > 0) return r.sections.columns;
    if (r.sections && (r.sections.left || r.sections.center || r.sections.right)) {
      return [r.sections.left || 0, r.sections.center || 0, r.sections.right || 0].filter((n) => n && n > 0);
    }
    return [r.totalSeats];
  };

  // Render row blocks (like in visual editor preview)
  const renderRowBlocks = (r: any, sectionMaxSeatCounts?: number[]) => {
    const blocks: React.JSX.Element[] = [];
    let seatCounter = 1;
    const columns = getColumnsArray(r);
    const SEAT = 28; // px
    const GAP = 8;   // px
    
    columns.forEach((count, blockIdx) => {
      const seats = Array.from({ length: count }).map((_, i) => {
        const no = seatCounter + i;
        const id = `${r.label}${no}`;
        const isBooked = booked?.includes(id);
        const isSelected = selected?.includes(id);
        const isBlocked = blocked?.includes(id);
        const isBlockMode = interactionMode === 'block';
        const isViewMode = interactionMode === 'view';
        const disabled = (r.disabledSeats?.includes(no) || false) || (!isBlockMode && isBlocked);
        
        return (
          <button
            key={`s_${blockIdx}_${no}`}
            disabled={isViewMode || isBooked || disabled}
            onClick={(e) => {
              e.stopPropagation();
              if (!isViewMode) {
                onToggle(id);
              }
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            style={{ touchAction: 'manipulation' }}
            className={`
              w-7 h-7 rounded flex items-center justify-center text-[11px] font-bold border-2 transition-all duration-200
              ${disabled ? 'bg-gray-300 text-gray-700 border-gray-400 cursor-not-allowed' : 
                isBooked ? 'bg-red-500 text-white border-red-600 cursor-not-allowed' :
                isSelected ? 'bg-blue-600 text-white border-blue-700 shadow-lg ring-2 ring-blue-300' :
                (isBlocked ? 'bg-gray-300 text-gray-700 border-gray-400' : (isViewMode ? 'bg-white text-gray-600 border-green-500 cursor-default' : 'bg-white text-gray-600 border-green-500 hover:bg-green-50 hover:border-green-600 cursor-pointer'))}
            `}
            title={disabled ? `Seat ${no} (Disabled)` : isBooked ? `Seat ${no} (Booked)` : (isBlocked ? `Seat ${no} (Disabled)` : `Seat ${no}`)}
          >
            {no}
          </button>
        );
      });
      seatCounter += count;
      
      // Remove inline label rendering - labels are now positioned absolutely based on alphabetPosition
      // Labels will be rendered separately via rowLabelPositions calculation
      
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
  };

  // Precompute max seats per section index across all rows for consistent block widths
  const cols = rows.map(getColumnsArray);
  const maxPerIndex: number[] = [];
  cols.forEach(arr => { 
    arr.forEach((n, i) => { 
      maxPerIndex[i] = Math.max(maxPerIndex[i] || 0, n || 0); 
    }); 
  });

  // Calculate row label positions based on alphabetPosition and alphabetOffset
  // This matches the calculation in the visual editor
  const calculateRowLabelPositions = useMemo(() => {
    if (alphabetPosition === 'hidden') return [];
    if (!rows || rows.length === 0) return [];
    
    const positions: { rowId: string; y: number; label: string }[] = [];
    let currentY = 0;
    
    groupedRows.forEach((g, groupIdx) => {
      // Add space for group gap (space-y-6 = 24px)
      if (groupIdx > 0) {
        currentY += 24;
      }
      
      // Account for header height + margin
      const hasHeader = headerAlignments.some((a: any) => a !== null);
      if (hasHeader) {
        currentY += 32; // Approximate header height with spacing
      }
      
      // Position each row in the group
      g.rows.forEach((r: any, rowIdx: number) => {
        // Add row spacing (space-y-3 = 12px)
        if (rowIdx > 0) {
          currentY += 12;
        }
      
      positions.push({
          rowId: r.id || `row-${groupIdx}-${rowIdx}`,
          y: currentY,
          label: r.label || r.id || String.fromCharCode(65 + rowIdx) // Fallback to A, B, C, etc.
        });
        
        // Add row height (seat height = 28px)
        currentY += 28;
      });
    });
    
    return positions;
  }, [groupedRows, alphabetPosition, headerAlignments]);

  const rowLabelPositions = calculateRowLabelPositions;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: scrollbarStyles }} />
      <div className="bg-white rounded-2xl shadow-2xl w-full overflow-hidden">
        <div className="p-4">
          {/* Zoom Controls */}
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-4">
              <div className="text-xs text-gray-500 hidden sm:block">
                {gestureState.isDragging ? (
                  <span className="text-blue-600 font-medium">🖐️ Dragging to pan</span>
                ) : gestureState.isZooming ? (
                  <span className="text-blue-600 font-medium">🔍 Zooming</span>
                ) : (
                  "Drag to pan • Pinch to zoom • Use +/- keys or arrow keys"
                )}
              </div>
            </div>
            </div>
          
          {/* Seat Map with Gesture Controls */}
          <div 
            ref={scrollRef} 
            className="seat-map-container overflow-hidden w-full h-96 relative transition-all duration-200 rounded-lg"
            {...bind()}
            style={{ 
              touchAction: 'none',
              userSelect: 'none',
              cursor: gestureState.isDragging ? 'grabbing' : 'grab'
            }}
          >
            <div 
              style={{ 
                transform: `translate3d(${gestureState.x}px, ${gestureState.y}px, 0) scale(${gestureState.scale})`,
                transformOrigin: 'center center',
                transition: gestureState.isDragging || gestureState.isZooming ? 'none' : 'transform 0.1s ease-out'
              }}
            >
              <div className="relative" style={{ minHeight: '100px' }}>
                {/* Alphabet Labels positioned absolutely - matches visual editor behavior */}
                {alphabetPosition !== 'hidden' && rowLabelPositions && rowLabelPositions.length > 0 && (
                  <div 
                    className="absolute select-none z-20"
                    style={{ 
                      left: `${(alphabetOffset?.x || 0)}px`,
                      top: `${alphabetOffset?.y || 0}px`,
                      pointerEvents: 'auto',
                      minWidth: '32px'
                    }}
                  >
                    <div className="relative">
                      {rowLabelPositions.map((pos) => {
                        if (!pos.label && !pos.rowId) return null;
                        return (
                          <div 
                            key={`alphabet-${pos.rowId}`}
                            className="absolute w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-md border-2 border-blue-400 hover:border-blue-600 transition-colors"
                            style={{ 
                              top: `${pos.y}px`,
                              left: 0,
                              zIndex: 21
                            }}
                          >
                            <span className="text-sm font-bold text-slate-700">{pos.label || pos.rowId || ''}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {/* Stage - positioned absolutely like in visual editor */}
                <div 
                  className="relative mb-3 sm:mb-4"
                >
                  <div 
                    className="absolute select-none"
                    style={{ 
                      left: `${stagePosition?.x || 0}px`,
                      top: `${stagePosition?.y || 0}px`
                    }}
                  >
                    <div className="w-32 sm:w-40 h-3 sm:h-4 rounded-t-lg bg-amber-300 mx-auto mb-2 shadow-md"></div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-700 uppercase text-center">
                      Stage
                    </div>
                  </div>
                  
                  {/* Invisible spacer to maintain layout height */}
                  <div className="h-8 sm:h-10"></div>
                </div>
                
                {/* Seat Layout with position offset */}
                <div 
                  ref={contentRef} 
                  className="space-y-6 w-full pr-4"
                  style={{ 
                    position: 'relative',
                    left: `${seatLayoutPosition?.x || 0}px`,
                    top: `${seatLayoutPosition?.y || 0}px`
                  }}
                >
              {groupedRows.map((g, gi) => (
                <div key={`grp_${gi}`} className="space-y-3">
                  {/* Per-column header with price and category aligned for each section */}
                  <div className="w-full">
                    <div className="flex items-center justify-start">
                      {maxPerIndex.map((cnt, idx) => {
                        const widthPx = (cnt > 0
                          ? cnt * BLOCK_SEAT_PX + Math.max(0, cnt - 1) * BLOCK_GAP_PX
                          : BLOCK_SEAT_PX);
                        
                        // Get alignment for this column index (global across all rows)
                        const alignment = headerAlignments[idx];
                        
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
                        const currentColumnOffset = columnOffsets[idx] || 0;
                        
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
                    {g.rows.map((r: any) => (
                      <div key={r.id} className="flex items-center gap-4 w-full">
                        <div className="flex-1">
                          {renderRowBlocks(r, maxPerIndex)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
