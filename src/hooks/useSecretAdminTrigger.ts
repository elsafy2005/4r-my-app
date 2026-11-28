import React, { useEffect, useRef } from 'react';

export function useSecretAdminTrigger(enabled: boolean, onTrigger: () => void) {
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearLongPress();
    };
  }, []);

  if (!enabled) {
    return {};
  }

  return {
    onClick: () => {
      if (longPressFiredRef.current) {
        longPressFiredRef.current = false;
        return;
      }
      const now = Date.now();
      if (now - lastTapRef.current > 1500) {
        tapCountRef.current = 0;
      }
      lastTapRef.current = now;
      tapCountRef.current += 1;
      if (tapCountRef.current >= 5) {
        tapCountRef.current = 0;
        onTrigger();
      }
    },
    onPointerDown: (e: React.PointerEvent) => {
      longPressFiredRef.current = false;
      clearLongPress();
      startPosRef.current = { x: e.clientX, y: e.clientY };
      longPressTimerRef.current = window.setTimeout(() => {
        longPressFiredRef.current = true;
        tapCountRef.current = 0;
        longPressTimerRef.current = null;
        onTrigger();
      }, 650);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > 12 || dy > 12) {
        clearLongPress();
      }
    },
    onPointerUp: clearLongPress,
    onPointerCancel: clearLongPress,
    onPointerLeave: clearLongPress,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
    }
  };
}
