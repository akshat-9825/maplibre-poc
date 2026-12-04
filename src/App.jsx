import { useState } from "react";
import francePlantsCsv from "../francePlants.csv?raw";
import DeckMarkerLayers from "./components/DeckMarkerLayers";
import GeoJsonSampleControl from "./components/GeoJsonSampleControl";
import MapNavigation from "./components/MapNavigation";
import MapView from "./components/MapView";
import MapViewMode from "./components/MapViewMode";
import { parsePlantsCsv, TECHNOLOGY_COLORS } from "./utils/parsePlantsCsv";

const FRANCE_CENTER = [2.2137, 46.2276];
const FRANCE_ZOOM = 5.5;

const PLANTS = parsePlantsCsv(francePlantsCsv);

const MARKER_CONFIG = {
  title: "Technology",
  categoryKey: "technology",
  weightKey: "capacityMw",
  labelKey: "name",
  unit: "MW",
  getCoordinates: (d) => d.coordinates,
  colors: TECHNOLOGY_COLORS,
  formatTooltip: (plant) => ({
    text: `${plant.name}\n${plant.technology.toUpperCase()} • ${plant.capacityMw} MW (${plant.units} units)`,
  }),
};

function App() {
  const [viewMode, setViewMode] = useState("2d");

  return (
    <main className="h-screen w-screen">
      <MapView center={FRANCE_CENTER} zoom={FRANCE_ZOOM}>
        <MapViewMode
          onModeChange={setViewMode}
          resetCenter={FRANCE_CENTER}
          resetZoom={FRANCE_ZOOM}
        />
        <MapNavigation resetCenter={FRANCE_CENTER} resetZoom={FRANCE_ZOOM} />
        <DeckMarkerLayers
          data={PLANTS}
          config={MARKER_CONFIG}
          mode={viewMode}
        />
        <GeoJsonSampleControl mode={viewMode} />
      </MapView>
    </main>
  );
}

export default App;
