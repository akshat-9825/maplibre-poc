import { useState } from "react";
import { useFlyover } from "../hooks/useFlyover";
import { useMapEnvironment } from "../hooks/useMapEnvironment";
import CameraControls from "./CameraControls";
import FlyoverControl from "./FlyoverControl";
import { useMap } from "./MapContext";
import MapStyleSwitcher from "./MapStyleSwitcher";
import Button from "./ui/Button";
import { FlatMapIcon, GlobeIcon } from "./ui/Icons";
import SegmentedControl from "./ui/SegmentedControl";

const PROJECTION_OPTIONS = [
  {
    id: "mercator",
    label: <FlatMapIcon />,
    title: "Flat map",
    ariaLabel: "Flat map projection",
  },
  {
    id: "globe",
    label: <GlobeIcon />,
    title: "Globe view",
    ariaLabel: "Globe projection",
  },
];

const MODE_OPTIONS = [
  { id: "3d", label: "3D" },
  { id: "2d", label: "2D" },
];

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

  useMapEnvironment({ mode, projection });

  const handleModeSelect = (nextMode) => {
    setInternalMode(nextMode);
    map?.easeTo({ pitch: nextMode === "3d" ? 60 : 0 });
    onModeChange?.(nextMode);
  };

  const flyover = useFlyover({
    onStart: () => {
      if (mode !== "3d") {
        handleModeSelect("3d");
      }
    },
  });

  if (!map) return null;

  const handleReset = () => {
    flyover.stop();
    setInternalMode("2d");
    setProjection("mercator");
    onModeChange?.("2d");
    map.flyTo({
      center: resetCenter,
      zoom: resetZoom,
      pitch: 0,
      bearing: 0,
    });
  };

  return (
    <div className="pointer-events-auto absolute top-4 left-4 z-10 flex w-72 flex-col gap-2">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-950/90 p-3 text-neutral-100 shadow-lg backdrop-blur">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-300">Map</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={handleReset}
            className="tracking-wider uppercase"
          >
            Reset
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-200">Mode</span>
          <div className="flex items-center gap-1.5">
            <SegmentedControl
              options={PROJECTION_OPTIONS}
              value={projection}
              onChange={setProjection}
              buttonClassName="p-1.5"
            />
            <SegmentedControl
              options={MODE_OPTIONS}
              value={mode}
              onChange={handleModeSelect}
              buttonClassName="px-2.5 py-1 text-xs font-semibold"
            />
          </div>
        </div>

        <FlyoverControl controller={flyover} />

        <CameraControls
          initialZoom={resetZoom}
          onPitchChange={(pitch) => {
            if (pitch > 0 && mode !== "3d") {
              setInternalMode("3d");
              onModeChange?.("3d");
            }
          }}
        />
      </div>

      <MapStyleSwitcher />
    </div>
  );
}

export default MapViewMode;
