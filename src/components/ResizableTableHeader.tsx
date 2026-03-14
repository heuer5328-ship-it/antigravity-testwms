'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';

interface ResizableTableHeaderProps {
  children?: ReactNode;
  defaultWidth?: number;
  className?: string;
}

export default function ResizableTableHeader({ 
  children, 
  defaultWidth = 150,
  className = ''
}: ResizableTableHeaderProps) {
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const headerRef = useRef<HTMLTableCellElement>(null);
  
  // Track start coordinates
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      
      const newWidth = Math.max(50, startWidthRef.current + (e.clientX - startXRef.current));
      setWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none'; // Prevent text selection while dragging
    } else {
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  return (
    <th 
      ref={headerRef}
      className={`relative h-full ${className} ${isResizing ? 'bg-slate-100/50' : ''}`}
      style={{ 
        width: `${width}px`, 
        minWidth: `${width}px`, 
        maxWidth: `${width}px` 
      }}
    >
      <div className="flex-1 w-full truncate px-4 py-3">
        {children}
      </div>
      
      {/* Resizer Handle */}
      <div 
        onMouseDown={handleMouseDown}
        className={`absolute top-0 right-0 h-full w-2 cursor-col-resize z-10 group flex items-center justify-center`}
      >
        <div className={`h-1/2 w-0.5 rounded-full transition-colors ${isResizing ? 'bg-blue-500' : 'bg-transparent group-hover:bg-slate-300'}`} />
      </div>
    </th>
  );
}
