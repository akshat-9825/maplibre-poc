import { useEffect, useState } from "react";
import { useMap } from "./MapContext";

const SATELLITE_STYLE = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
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
    openmaptiles: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
    },
  },
  layers: [
    {
      id: "esri-satellite-layer",
      type: "raster",
      source: "esri-satellite",
    },
    {
      id: "satellite-boundaries",
      type: "line",
      source: "openmaptiles",
      "source-layer": "boundary",
      filter: ["in", ["get", "admin_level"], ["literal", [2, 4]]],
      paint: {
        "line-color": "rgba(255, 255, 255, 0.45)",
        "line-width": ["case", ["==", ["get", "admin_level"], 2], 1.5, 0.8],
      },
    },
    {
      id: "satellite-road-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 12,
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
      },
      paint: {
        "text-color": "#ffffff",
        "text-halo-color": "rgba(0, 0, 0, 0.8)",
        "text-halo-width": 1.5,
      },
    },
    {
      id: "satellite-place-labels",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      layout: {
        "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
        "text-font": ["Noto Sans Bold"],
        "text-size": [
          "match",
          ["get", "class"],
          "country",
          15,
          "state",
          13,
          "city",
          14,
          "town",
          12,
          11,
        ],
      },
      paint: {
        "text-color": "#ffffff",
        "text-halo-color": "rgba(0, 0, 0, 0.85)",
        "text-halo-width": 1.5,
      },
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
  mode: controlledMode,
  onModeChange,
  resetCenter = [78.235, 9.293],
  resetZoom = 15,
}) {
  const map = useMap();
  const [internalMode, setInternalMode] = useState("2d");
  const mode = controlledMode ?? internalMode;
  const [projection, setProjection] = useState("mercator");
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

    const syncProjection = () => {
      map.setProjection({ type: projection });
      if (projection === "globe") {
        map.getContainer().style.backgroundColor = "#000000";
        map.setSky({
          "sky-color": "#000000",
          "horizon-color": "#000000",
          "atmosphere-blend": 0,
        });
      } else {
        map.getContainer().style.backgroundColor = "";
      }
    };

    if (map.isStyleLoaded()) {
      syncProjection();
    }
    map.on("style.load", syncProjection);

    return () => {
      map.off("style.load", syncProjection);
    };
  }, [map, projection]);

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
    setInternalMode(nextMode);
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
    setInternalMode("2d");
    setProjection("mercator");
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

        {/* Mode: 3D / 2D & Projection: Flat / Globe */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-200">Mode</span>
          <div className="flex items-center gap-1.5">
            <div className="flex rounded-lg bg-neutral-900 p-0.5 border border-neutral-800">
              <button
                type="button"
                aria-label="Flat map projection"
                title="Flat map"
                onClick={() => setProjection("mercator")}
                className={`cursor-pointer rounded-md p-1.5 transition ${
                  projection === "mercator"
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                  <line x1="9" y1="3" x2="9" y2="18" />
                  <line x1="15" y1="6" x2="15" y2="21" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Globe projection"
                title="Globe view"
                onClick={() => setProjection("globe")}
                className={`cursor-pointer rounded-md p-1.5 transition ${
                  projection === "globe"
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </button>
            </div>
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
                  setInternalMode("3d");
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
