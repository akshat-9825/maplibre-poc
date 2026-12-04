import { useEffect, useState } from "react";
import { useMap } from "./MapContext";

const SATELLITE_STYLE = {
  version: 8,
  sources: {
    "esri-satellite": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 17,
      attribution: "Tiles &copy; Esri",
    },
    "terrain-dem": {
      type: "raster-dem",
      tiles: [
        "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      encoding: "terrarium",
      maxzoom: 15,
    },
  },
  layers: [
    {
      id: "esri-satellite-layer",
      type: "raster",
      source: "esri-satellite",
    },
  ],
};

const MAP_STYLES = [
  {
    id: "liberty",
    label: "Liberty",
    style: "https://tiles.openfreemap.org/styles/liberty",
  },
  {
    id: "bright",
    label: "Bright",
    style: "https://tiles.openfreemap.org/styles/bright",
  },
  {
    id: "positron",
    label: "Positron",
    style: "https://tiles.openfreemap.org/styles/positron",
  },
  {
    id: "dark",
    label: "Dark",
    style: "https://tiles.openfreemap.org/styles/dark",
  },
  {
    id: "satellite",
    label: "Satellite",
    style: SATELLITE_STYLE,
  },
];

function normalizeBearing(deg) {
  return ((Math.round(deg) % 360) + 360) % 360;
}

function MapViewMode({
  onModeChange,
  resetCenter = [78.235, 9.293],
  resetZoom = 15,
}) {
  const map = useMap();
  const [mode, setMode] = useState("2d");
  const [activeStyle, setActiveStyle] = useState("liberty");
  const [flyover, setFlyover] = useState(false);
  const [camera, setCamera] = useState({
    pitch: 0,
    bearing: 0,
    zoom: resetZoom,
  });

  useEffect(() => {
    if (!map) return;

    const syncTerrain = () => {
      if (mode === "3d" && map.getSource("terrain-dem")) {
        map.setTerrain({ source: "terrain-dem", exaggeration: 1.5 });
      } else {
        map.setTerrain(null);
      }
    };

    if (map.isStyleLoaded()) {
      syncTerrain();
    }
    map.on("style.load", syncTerrain);

    return () => {
      map.off("style.load", syncTerrain);
    };
  }, [map, mode]);

  useEffect(() => {
    if (!map) return;

    const syncCamera = () => {
      setCamera({
        pitch: Math.round(map.getPitch()),
        bearing: normalizeBearing(map.getBearing()),
        zoom: Number(map.getZoom().toFixed(1)),
      });
    };

    syncCamera();
    map.on("move", syncCamera);

    return () => {
      map.off("move", syncCamera);
    };
  }, [map]);

  useEffect(() => {
    if (!map || !flyover) return;

    let frameId;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const nextBearing = (map.getBearing() + dt * 12) % 360;
      map.setBearing(nextBearing);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [map, flyover]);

  if (!map) return null;

  const handleModeSelect = (nextMode) => {
    setMode(nextMode);
    map.easeTo({ pitch: nextMode === "3d" ? 60 : 0 });
    if (onModeChange) {
      onModeChange(nextMode);
    }
  };

  const handleFlyoverToggle = (enabled) => {
    if (enabled && mode !== "3d") {
      handleModeSelect("3d");
    }
    setFlyover(enabled);
  };

  const handleReset = () => {
    setFlyover(false);
    setMode("2d");
    if (onModeChange) {
      onModeChange("2d");
    }
    map.flyTo({
      center: resetCenter,
      zoom: resetZoom,
      pitch: 0,
      bearing: 0,
    });
  };

  const handleStyleSelect = (styleOption) => {
    if (styleOption.id === activeStyle) return;
    setActiveStyle(styleOption.id);
    map.setStyle(styleOption.style);
  };

  return (
    <div className="pointer-events-auto absolute top-4 left-4 z-10 flex w-72 flex-col gap-2">
      {/* Camera & View Mode Card */}
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-950/90 p-3 text-neutral-100 shadow-lg backdrop-blur">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-300">Map</span>
          <button
            type="button"
            onClick={handleReset}
            className="cursor-pointer text-[11px] font-semibold tracking-wider text-neutral-400 uppercase hover:text-white transition"
          >
            Reset
          </button>
        </div>

        {/* Mode: 3D / 2D */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-200">Mode</span>
          <div className="flex rounded-lg bg-neutral-900 p-0.5 border border-neutral-800">
            {["3d", "2d"].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleModeSelect(option)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition ${
                  mode === option
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {/* Flyover: On / Off + Stop */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-200">Flyover</span>
          <div className="flex items-center gap-1.5">
            <div className="flex rounded-lg bg-neutral-900 p-0.5 border border-neutral-800">
              <button
                type="button"
                onClick={() => handleFlyoverToggle(true)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  flyover
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                On
              </button>
              <button
                type="button"
                onClick={() => handleFlyoverToggle(false)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  !flyover
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                Off
              </button>
            </div>
            <button
              type="button"
              aria-label="Stop flyover"
              title="Stop flyover"
              onClick={() => handleFlyoverToggle(false)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-red-500/60 bg-neutral-900 text-red-500 hover:bg-red-500/10 transition"
            >
              <span className="h-2 w-2 rounded-[1px] bg-red-500" />
            </button>
          </div>
        </div>

        {/* Tilt / Bearing / Zoom Readouts + Sliders */}
        <div className="grid grid-cols-3 divide-x divide-neutral-800 rounded-lg border border-neutral-800 bg-neutral-900/90">
          <label className="flex flex-col items-center gap-1 px-2 py-2 cursor-pointer">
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
                if (pitch > 0 && mode !== "3d") {
                  setMode("3d");
                  onModeChange?.("3d");
                }
              }}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </label>

          <label className="flex flex-col items-center gap-1 px-2 py-2 cursor-pointer">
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
              className="w-full accent-blue-500 cursor-pointer"
            />
          </label>

          <label className="flex flex-col items-center gap-1 px-2 py-2 cursor-pointer">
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
              className="w-full accent-blue-500 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Style Switcher */}
      <div className="flex overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950/90 shadow-md divide-x divide-neutral-800">
        {MAP_STYLES.map((styleOption) => (
          <button
            key={styleOption.id}
            type="button"
            onClick={() => handleStyleSelect(styleOption)}
            className={`flex-1 py-1.5 text-[11px] font-medium transition cursor-pointer ${
              activeStyle === styleOption.id
                ? "bg-blue-600 text-white"
                : "text-neutral-300 hover:bg-neutral-800"
            }`}
          >
            {styleOption.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default MapViewMode;
