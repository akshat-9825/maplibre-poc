import { useEffect, useState } from "react";
import { useMap } from "./MapContext";

function normalizeBearing(deg) {
  return ((Math.round(deg) % 360) + 360) % 360;
}

/**
 * Displays and adjusts live Tilt (pitch), Bearing, and Zoom via range sliders.
 */
function CameraControls({ initialZoom = 5, onPitchChange }) {
  const map = useMap();
  const [camera, setCamera] = useState({
    pitch: 0,
    bearing: 0,
    zoom: initialZoom,
  });

  useEffect(() => {
    if (!map) return;

    const syncCamera = () => {
      const next = {
        pitch: Math.round(map.getPitch()),
        bearing: normalizeBearing(map.getBearing()),
        zoom: Number(map.getZoom().toFixed(1)),
      };
      setCamera((prev) =>
        prev.pitch === next.pitch &&
        prev.bearing === next.bearing &&
        prev.zoom === next.zoom
          ? prev
          : next,
      );
    };

    syncCamera();
    map.on("move", syncCamera);

    return () => {
      map.off("move", syncCamera);
    };
  }, [map]);

  if (!map) return null;

  return (
    <div className="grid grid-cols-3 divide-x divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-900/90">
      <label className="flex cursor-pointer flex-col items-center gap-1 px-2 py-2">
        <span className="text-[10px] text-neutral-400">Tilt</span>
        <span className="text-xs font-semibold tabular-nums">
          {camera.pitch}°
        </span>
        <input
          type="range"
          min={0}
          max={85}
          value={camera.pitch}
          onChange={(e) => {
            const pitch = Number(e.target.value);
            map.setPitch(pitch);
            onPitchChange?.(pitch);
          }}
          className="w-full cursor-pointer accent-blue-500"
        />
      </label>

      <label className="flex cursor-pointer flex-col items-center gap-1 px-2 py-2">
        <span className="text-[10px] text-neutral-400">Bearing</span>
        <span className="text-xs font-semibold tabular-nums">
          {camera.bearing}°
        </span>
        <input
          type="range"
          min={0}
          max={360}
          value={camera.bearing}
          onChange={(e) => map.setBearing(Number(e.target.value))}
          className="w-full cursor-pointer accent-blue-500"
        />
      </label>

      <label className="flex cursor-pointer flex-col items-center gap-1 px-2 py-2">
        <span className="text-[10px] text-neutral-400">Zoom</span>
        <span className="text-xs font-semibold tabular-nums">
          {camera.zoom}
        </span>
        <input
          type="range"
          min={1}
          max={20}
          step={0.1}
          value={camera.zoom}
          onChange={(e) => map.setZoom(Number(e.target.value))}
          className="w-full cursor-pointer accent-blue-500"
        />
      </label>
    </div>
  );
}

export default CameraControls;
