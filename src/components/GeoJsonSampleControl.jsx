import { useRef, useState } from "react";
import samplePlotUrl from "../../final-plot2520252812529_173c29b849f80bcf77ecbea4e15caef6_35ba1028e7ec472f715f854bbf1b1a73_1782988998617.geojson?url";
import GeoJsonLayer from "./GeoJsonLayer";
import { useMap } from "./MapContext";

const PLOT_STR = ["to-string", ["get", "PLOT_NO"]];
const SLASH_IDX = ["index-of", "/", PLOT_STR];
const BASE_PLOT_NUM = [
  "to-number",
  ["case", ["==", SLASH_IDX, -1], PLOT_STR, ["slice", PLOT_STR, 0, SLASH_IDX]],
  0,
];
const PLOT_BUCKET = ["%", ["*", BASE_PLOT_NUM, 7], 10];

const PLOT_COLOR = [
  "match",
  PLOT_BUCKET,
  0,
  "#38bdf8",
  1,
  "#f59e0b",
  2,
  "#10b981",
  3,
  "#f43f5e",
  4,
  "#a855f7",
  5,
  "#eab308",
  6,
  "#3b82f6",
  7,
  "#ec4899",
  8,
  "#14b8a6",
  "#fb923c",
];

const FILL_PAINT = {
  "fill-color": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    "#ffffff",
    PLOT_COLOR,
  ],
  "fill-opacity": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    0.75,
    0.4,
  ],
  "fill-outline-color": "#0f172a",
};

const EXTRUSION_PAINT = {
  "fill-extrusion-color": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    "#ffffff",
    PLOT_COLOR,
  ],
  "fill-extrusion-height": ["+", 15, ["*", PLOT_BUCKET, 10]],
  "fill-extrusion-opacity": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    0.95,
    0.75,
  ],
};

function GeoJsonSampleControl({
  mode = "2d",
  defaultCenter = [2.2137, 46.2276],
  defaultZoom = 5.5,
}) {
  const map = useMap();
  const fileInputRef = useRef(null);
  const [geoJsonData, setGeoJsonData] = useState(null);
  const [sourceLabel, setSourceLabel] = useState("");
  const [hovered, setHovered] = useState(null);
  const [error, setError] = useState("");

  const handleLoadSample = () => {
    setError("");
    setGeoJsonData(samplePlotUrl);
    setSourceLabel("Sample Plots");
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed?.type) {
        throw new Error("Invalid GeoJSON: missing 'type' field.");
      }
      setError("");
      setGeoJsonData(parsed);
      setSourceLabel(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse GeoJSON.");
    }
  };

  const handleClear = () => {
    setGeoJsonData(null);
    setSourceLabel("");
    setHovered(null);
    setError("");
    map?.flyTo({
      center: defaultCenter,
      zoom: defaultZoom,
      duration: 1800,
    });
  };

  const hoveredProps = hovered?.feature?.properties ?? {};
  const propEntries = Object.entries(hoveredProps).slice(0, 5);

  return (
    <>
      <GeoJsonLayer
        id="user-geojson"
        type={mode === "3d" ? "fill-extrusion" : "fill"}
        data={geoJsonData}
        fitBounds
        paint={mode === "3d" ? EXTRUSION_PAINT : FILL_PAINT}
        onHover={setHovered}
      />

      {/* Floating Zone Hover Tooltip */}
      {hovered && (
        <div
          className="pointer-events-none fixed z-30 min-w-48 rounded-xl border border-neutral-700 bg-neutral-950/95 p-3 text-neutral-100 shadow-xl backdrop-blur"
          style={{
            left: hovered.point.x + 14,
            top: hovered.point.y + 14,
          }}
        >
          <div className="text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
            Zone
          </div>
          <div className="mb-1.5 text-sm font-semibold text-white">
            {hoveredProps.name ??
              (hoveredProps.PLOT_NO !== undefined
                ? `Plot ${hoveredProps.PLOT_NO}`
                : "Feature")}
          </div>
          {propEntries.length > 0 && (
            <div className="flex flex-col gap-0.5 border-t border-neutral-800 pt-1.5 text-xs">
              {propEntries.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4">
                  <span className="text-neutral-400">{key}</span>
                  <span className="font-mono text-neutral-100">
                    {String(value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom-Right GeoJSON Sample / Upload Card */}
      <div className="pointer-events-auto absolute right-4 bottom-6 z-10 flex w-60 flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-950/90 p-3 text-neutral-100 shadow-lg backdrop-blur">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-300">
            GeoJSON Overlay
          </span>
          {geoJsonData && (
            <button
              type="button"
              onClick={handleClear}
              className="cursor-pointer text-[11px] font-medium text-neutral-400 hover:text-white transition"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="flex-1 cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-100 hover:bg-neutral-800 transition"
          >
            Try Sample
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition"
          >
            Upload
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".geojson,.json,application/geo+json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {sourceLabel && (
          <div className="truncate text-[11px] text-emerald-400">
            Loaded: {sourceLabel}
          </div>
        )}
        {error && <div className="text-[11px] text-red-400">{error}</div>}
      </div>
    </>
  );
}

export default GeoJsonSampleControl;
