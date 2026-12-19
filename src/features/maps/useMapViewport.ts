import { useRef, useState, type PointerEvent } from "react";

export function useMapViewport(zoom: number, setZoom: (value: number) => void) {
  const minZoom = 10;
  const maxZoom = 16;
  const defaultZoom = 13;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ pointerX: 0, pointerY: 0, panX: 0, panY: 0 });
  const scale = 0.85 + (zoom - minZoom) * 0.17;

  const updateZoom = (next: number) => {
    setZoom(Math.max(minZoom, Math.min(maxZoom, next)));
  };

  const resetView = () => {
    setZoom(defaultZoom);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button, a") || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const limit = 70 + (zoom - minZoom) * 35;
    const x = dragStart.current.panX + event.clientX - dragStart.current.pointerX;
    const y = dragStart.current.panY + event.clientY - dragStart.current.pointerY;
    setPan({
      x: Math.max(-limit, Math.min(limit, x)),
      y: Math.max(-limit, Math.min(limit, y)),
    });
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  };
  return { minZoom, maxZoom, defaultZoom, pan, dragging, scale, updateZoom, resetView, handlePointerDown, handlePointerMove, stopDragging };
}
