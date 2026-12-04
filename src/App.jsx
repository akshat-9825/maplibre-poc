import { useState } from "react";
import francePlantsCsv from "../francePlants.csv?raw";
import DeckMarkerLayers from "./components/DeckMarkerLayers";
import GeoJsonSampleControl from "./components/GeoJsonSampleControl";
import MapDrawTools from "./components/MapDrawTools";
import MapNavigation from "./components/MapNavigation";
import MapView from "./components/MapView";
import MapViewMode from "./components/MapViewMode";
import MarkerDetailDrawer from "./components/MarkerDetailDrawer";
import {
  buildGridFlows,
  parsePlantsCsv,
  TECHNOLOGY_COLORS,
} from "./utils/parsePlantsCsv";

const FRANCE_CENTER = [2.2137, 46.2276];
const FRANCE_ZOOM = 4.8;

const PLANTS = parsePlantsCsv(francePlantsCsv);
const FLOWS = buildGridFlows(PLANTS);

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
  const [selectedPlant, setSelectedPlant] = useState(null);

  return (
    <main className="h-screen w-screen">
      <MapView center={FRANCE_CENTER} zoom={FRANCE_ZOOM}>
        <MapViewMode
          mode={viewMode}
          onModeChange={setViewMode}
          resetCenter={FRANCE_CENTER}
          resetZoom={FRANCE_ZOOM}
        />
        <MapNavigation resetCenter={FRANCE_CENTER} resetZoom={FRANCE_ZOOM} />
        <MapDrawTools />
        <DeckMarkerLayers
          data={PLANTS}
          flows={FLOWS}
          config={MARKER_CONFIG}
          mode={viewMode}
          onSelect={setSelectedPlant}
        />
        <MarkerDetailDrawer
          item={selectedPlant}
          onFocus={() => setViewMode("3d")}
          onClose={() => setSelectedPlant(null)}
        />
        <GeoJsonSampleControl
          mode={viewMode}
          defaultCenter={FRANCE_CENTER}
          defaultZoom={FRANCE_ZOOM}
        />
      </MapView>
    </main>
  );
}

export default App;
