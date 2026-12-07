import { useCallback, useEffect, useRef, useState } from "react";
import { useMap } from "../components/MapContext";

/**
 * Controls a continuous orbital flyover animation around the current map center.
 */
export function useFlyover({ speed = 12, onStart, onStop } = {}) {
  const map = useMap();
  const [isActive, setIsActive] = useState(false);

  const onStartRef = useRef(onStart);
  const onStopRef = useRef(onStop);

  useEffect(() => {
    onStartRef.current = onStart;
  }, [onStart]);

  useEffect(() => {
    onStopRef.current = onStop;
  }, [onStop]);

  useEffect(() => {
    if (!map || !isActive) return;

    let frameId;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const nextBearing = (map.getBearing() + dt * speed) % 360;
      map.setBearing(nextBearing);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [map, isActive, speed]);

  const start = useCallback(() => {
    setIsActive(true);
    onStartRef.current?.();
  }, []);

  const stop = useCallback(() => {
    setIsActive(false);
    onStopRef.current?.();
  }, []);

  const toggle = useCallback(() => {
    setIsActive((prev) => {
      const next = !prev;
      if (next) {
        onStartRef.current?.();
      } else {
        onStopRef.current?.();
      }
      return next;
    });
  }, []);

  return { isActive, start, stop, toggle };
}
