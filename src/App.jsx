import React, { useState, useRef, useEffect } from 'react';
import generateRandomColor from './lib/generateRandomColor';

const App = () => {
  const [pills, setPills] = useState([]);
  const [splitLinePosition, setSplitLinePosition] = useState({ x: 0, y: 0 });
  const [isDrawing, setIsDrawing] = useState(false);
  const [startDrawCoords, setStartDrawCoords] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [draggedPillId, setDraggedPillId] = useState(null);
  const [dragStartCoords, setDragStartCoords] = useState({ x: 0, y: 0 });
  const [dragStartPillCoords, setDragStartPillCoords] = useState({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState(false); // Track if we actually dragged
  const containerRef = useRef(null);

  const MIN_PILL_SIZE = 48;
  const MIN_SPLIT_PART_SIZE = 20;
  const GAP_SIZE = 4; 

  const handleMouseDown = (e) => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    
    const relativeX = e.clientX - containerRect.left;
    const relativeY = e.clientY - containerRect.top;

    setHasDragged(false); // Reset drag flag

    if (e.target.dataset.pillId) {
      // Start dragging
      const pill = pills.find(p => p.id === e.target.dataset.pillId);
      if (pill) {
        setIsDragging(true);
        setDraggedPillId(e.target.dataset.pillId);
        setDragStartCoords({ x: relativeX, y: relativeY });
        setDragStartPillCoords({ x: pill.x, y: pill.y });
      }
    } else {
      // Start drawing
      setIsDrawing(true);
      setStartDrawCoords({ x: relativeX, y: relativeY });
      const newPill = {
        id: crypto.randomUUID(),
        x: relativeX,
        y: relativeY,
        width: 0,
        height: 0,
        color: generateRandomColor(),
        isSplit: false,
      };
      setPills((prevPills) => [...prevPills, newPill]);
    }
  };

  const handleMouseMove = (e) => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    
    const relativeX = e.clientX - containerRect.left;
    const relativeY = e.clientY - containerRect.top;
    
    setSplitLinePosition({
      x: relativeX,
      y: relativeY
    });

    if (isDrawing) {
      setHasDragged(true); // Mark that we've moved while drawing
      setPills((prevPills) => {
        const lastPill = prevPills[prevPills.length - 1];
        if (!lastPill) return prevPills;

        const newPills = [...prevPills];
        const newWidth = Math.abs(relativeX - startDrawCoords.x);
        const newHeight = Math.abs(relativeY - startDrawCoords.y);

        newPills[newPills.length - 1] = {
          ...lastPill,
          x: Math.min(startDrawCoords.x, relativeX),
          y: Math.min(startDrawCoords.y, relativeY),
          width: newWidth,
          height: newHeight,
        };
        return newPills;
      });
    }

    if (isDragging && draggedPillId) {
      // Check if we've actually moved enough to consider it a drag
      const dx = relativeX - dragStartCoords.x;
      const dy = relativeY - dragStartCoords.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance > 3) { // Only consider it dragging if moved more than 3 pixels
        setHasDragged(true);
      }

      setPills((prevPills) =>
        prevPills.map((pill) => {
          if (pill.id === draggedPillId) {
            return {
              ...pill,
              x: dragStartPillCoords.x + dx,
              y: dragStartPillCoords.y + dy,
            };
          }
          return pill;
        })
      );
    }
  };

  const handleMouseUp = () => {
    if (isDrawing) {
      setPills((prevPills) => {
        const lastPill = prevPills[prevPills.length - 1];
        if (!lastPill) return prevPills;
        if (lastPill.width < MIN_PILL_SIZE || lastPill.height < MIN_PILL_SIZE) {
          return prevPills.slice(0, -1);
        }
        return prevPills;
      });
    }
    setIsDrawing(false);
    setIsDragging(false);
    setDraggedPillId(null);
  };
  
  const handleSplitClick = (e) => {
    // Don't split if we just finished dragging or drawing
    if (hasDragged) {
      setHasDragged(false); // Reset for next interaction
      return;
    }

    // Only split if we're not currently drawing or dragging
    if (isDrawing || isDragging) return;

    let newPills = [];

    pills.forEach(pill => {
      // Don't split pills smaller than minimum size
      if (pill.width < 20 || pill.height < 20) {
        newPills.push(pill);
        return;
      }

      const isHorizontalSplit = splitLinePosition.y >= pill.y && splitLinePosition.y <= pill.y + pill.height;
      const isVerticalSplit = splitLinePosition.x >= pill.x && splitLinePosition.x <= pill.x + pill.width;

      if (isHorizontalSplit && isVerticalSplit) {
        // Split into 4 parts with gaps
        const leftWidth = splitLinePosition.x - pill.x - GAP_SIZE / 2;
        const rightWidth = (pill.x + pill.width) - splitLinePosition.x - GAP_SIZE / 2;
        const topHeight = splitLinePosition.y - pill.y - GAP_SIZE / 2;
        const bottomHeight = (pill.y + pill.height) - splitLinePosition.y - GAP_SIZE / 2;

        // Only split if all parts would be large enough
        if (leftWidth >= MIN_SPLIT_PART_SIZE && rightWidth >= MIN_SPLIT_PART_SIZE && 
            topHeight >= MIN_SPLIT_PART_SIZE && bottomHeight >= MIN_SPLIT_PART_SIZE) {
          
          // Top-left
          newPills.push({
            id: crypto.randomUUID(),
            x: pill.x,
            y: pill.y,
            width: leftWidth,
            height: topHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '20px 0 0 0' // top-left, top-right, bottom-right, bottom-left
          });

          // Top-right
          newPills.push({
            id: crypto.randomUUID(),
            x: splitLinePosition.x + GAP_SIZE / 2,
            y: pill.y,
            width: rightWidth,
            height: topHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '0 20px 0 0'
          });

          // Bottom-left
          newPills.push({
            id: crypto.randomUUID(),
            x: pill.x,
            y: splitLinePosition.y + GAP_SIZE / 2,
            width: leftWidth,
            height: bottomHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '0 0 0 20px'
          });

          // Bottom-right
          newPills.push({
            id: crypto.randomUUID(),
            x: splitLinePosition.x + GAP_SIZE / 2,
            y: splitLinePosition.y + GAP_SIZE / 2,
            width: rightWidth,
            height: bottomHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '0 0 20px 0'
          });
        } else {
          // Keep original if parts would be too small
          newPills.push({ ...pill, isSplit: true });
        }
      } else if (isHorizontalSplit) {
        // Split horizontally into 2 parts with gap
        const topHeight = splitLinePosition.y - pill.y - GAP_SIZE / 2;
        const bottomHeight = (pill.y + pill.height) - splitLinePosition.y - GAP_SIZE / 2;

        if (topHeight >= MIN_SPLIT_PART_SIZE && bottomHeight >= MIN_SPLIT_PART_SIZE) {
          // Top part
          newPills.push({
            id: crypto.randomUUID(),
            x: pill.x,
            y: pill.y,
            width: pill.width,
            height: topHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '20px 20px 0 0' // Keep top corners rounded, flatten bottom
          });

          // Bottom part
          newPills.push({
            id: crypto.randomUUID(),
            x: pill.x,
            y: splitLinePosition.y + GAP_SIZE / 2,
            width: pill.width,
            height: bottomHeight,
            color: pill.color,
            isSplit: true,
            borderRadius: '0 0 20px 20px' // Keep bottom corners rounded, flatten top
          });
        } else {
          // Keep original if parts would be too small
          newPills.push({ ...pill, isSplit: true });
        }
      } else if (isVerticalSplit) {
        // Split vertically into 2 parts with gap
        const leftWidth = splitLinePosition.x - pill.x - GAP_SIZE / 2;
        const rightWidth = (pill.x + pill.width) - splitLinePosition.x - GAP_SIZE / 2;

        if (leftWidth >= MIN_SPLIT_PART_SIZE && rightWidth >= MIN_SPLIT_PART_SIZE) {
          // Left part
          newPills.push({
            id: crypto.randomUUID(),
            x: pill.x,
            y: pill.y,
            width: leftWidth,
            height: pill.height,
            color: pill.color,
            isSplit: true,
            borderRadius: '20px 0 0 20px' // Keep left corners rounded, flatten right
          });

          // Right part
          newPills.push({
            id: crypto.randomUUID(),
            x: splitLinePosition.x + GAP_SIZE / 2,
            y: pill.y,
            width: rightWidth,
            height: pill.height,
            color: pill.color,
            isSplit: true,
            borderRadius: '0 20px 20px 0' // Keep right corners rounded, flatten left
          });
        } else {
          // Keep original if parts would be too small
          newPills.push({ ...pill, isSplit: true });
        }
      } else {
        // No intersection, keep original
        newPills.push(pill);
      }
    });

    setPills(newPills);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-screen h-screen bg-gray-800 overflow-hidden cursor-crosshair select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleSplitClick}
    >
      <h1 className="absolute top-4 left-4 p-4 font-bold text-xl text-white z-50">Pill Splitter</h1>

      {/* Split lines that follow the cursor */}
      <div
        className="absolute bg-white/50 z-20 pointer-events-none"
        style={{
          top: splitLinePosition.y,
          left: 0,
          width: '100vw',
          height: '2px',
        }}
      />
      <div
        className="absolute bg-white/50 z-20 pointer-events-none"
        style={{
          left: splitLinePosition.x,
          top: 0,
          width: '2px',
          height: '100vh',
        }}
      />

      {/* Render all the pills */}
      {pills.map((pill) => (
        <div
          key={pill.id}
          data-pill-id={pill.id}
          className={`absolute cursor-move transition-all duration-75 ease-out ${
            pill.isSplit ? 'border-2 border-white' : 'border-1 border-transparent'
          }`}
          style={{
            top: pill.y,
            left: pill.x,
            width: pill.width,
            height: pill.height,
            backgroundColor: pill.color,
            borderRadius: pill.borderRadius || '20px',
          }}
        />
      ))}
    </div>
    
  );
};

export default App;
