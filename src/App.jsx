import { useState } from "react";
import plotGeoJsonUrl from "../final-plot2520252812529_173c29b849f80bcf77ecbea4e15caef6_35ba1028e7ec472f715f854bbf1b1a73_1782988998617.geojson?url";
import GeoJsonLayer from "./components/GeoJsonLayer";
import MapNavigation from "./components/MapNavigation";
import MapView from "./components/MapView";
import MapViewMode from "./components/MapViewMode";

const INDIA_CENTER = [78.9629, 20.5937];
const INDIA_ZOOM = 4.5;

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
  "fill-color": PLOT_COLOR,
  "fill-opacity": 0.45,
  "fill-outline-color": "#0f172a",
};

const EXTRUSION_PAINT = {
  "fill-extrusion-color": PLOT_COLOR,
  "fill-extrusion-height": ["+", 15, ["*", PLOT_BUCKET, 10]],
  "fill-extrusion-opacity": 0.85,
};

function App() {
  const [viewMode, setViewMode] = useState("2d");

  return (
    <main className="h-screen w-screen">
      <MapView center={INDIA_CENTER} zoom={INDIA_ZOOM}>
        <MapViewMode
          onModeChange={setViewMode}
          resetCenter={INDIA_CENTER}
          resetZoom={INDIA_ZOOM}
        />
        <MapNavigation resetCenter={INDIA_CENTER} resetZoom={INDIA_ZOOM} />
        <GeoJsonLayer
          id="plots"
          type={viewMode === "3d" ? "fill-extrusion" : "fill"}
          data={plotGeoJsonUrl}
          fitBounds
          paint={viewMode === "3d" ? EXTRUSION_PAINT : FILL_PAINT}
          onClick={(e) => {
            const plotNo = e.features?.[0]?.properties?.PLOT_NO;
            if (plotNo !== undefined) {
              alert(`Plot No: ${plotNo}`);
            }
          }}
        />
      </MapView>
    </main>
  );
}

export default App;
