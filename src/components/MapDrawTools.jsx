import { useEffect, useRef, useState } from "react";
import {
  TerraDraw,
  TerraDrawCircleMode,
  TerraDrawFreehandMode,
  TerraDrawLineStringMode,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawRectangleMode,
  TerraDrawRenderMode,
  TerraDrawSelectMode,
} from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import { useMap } from "./MapContext";

const STORAGE_KEY = "maplibre-poc-drawings";

const DRAW_MODES = [
  { id: "static", label: "Pan" },
  { id: "select", label: "Select" },
  { id: "point", label: "Point" },
  { id: "linestring", label: "Line" },
  { id: "polygon", label: "Polygon" },
  { id: "rectangle", label: "Rect" },
  { id: "circle", label: "Circle" },
  { id: "freehand", label: "Free" },
];

function loadSavedDrawings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDrawings(features) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(features));
  } catch (err) {
    console.error("Failed to save drawings:", err);
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function createDrawInstance(map) {
  return new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawRenderMode({ modeName: "static", styles: {} }),
      new TerraDrawSelectMode({
        flags: {
          point: { feature: { draggable: true } },
          linestring: {
            feature: {
              draggable: true,
              coordinates: {
                midpoints: true,
                draggable: true,
                deletable: true,
              },
            },
          },
          polygon: {
            feature: {
              draggable: true,
              coordinates: {
                midpoints: true,
                draggable: true,
                deletable: true,
              },
            },
          },
          rectangle: { feature: { draggable: true } },
          circle: { feature: { draggable: true } },
          freehand: { feature: { draggable: true } },
        },
      }),
      new TerraDrawPointMode(),
      new TerraDrawLineStringMode(),
      new TerraDrawPolygonMode(),
      new TerraDrawRectangleMode(),
      new TerraDrawCircleMode(),
      new TerraDrawFreehandMode(),
    ],
  });
}

function MapDrawTools() {
  const map = useMap();
  const drawRef = useRef(null);
  const activeModeRef = useRef("static");
  const [activeMode, setActiveMode] = useState("static");
  const [featureCount, setFeatureCount] = useState(
    () => loadSavedDrawings().length,
  );

  useEffect(() => {
    if (!map) return;

    const startDraw = () => {
      if (drawRef.current) {
        try {
          drawRef.current.stop();
        } catch {
          // ignore if already stopped on style reload
        }
      }

      const draw = createDrawInstance(map);
      drawRef.current = draw;
      draw.start();

      const saved = loadSavedDrawings();
      if (saved.length > 0) {
        draw.addFeatures(saved);
        setFeatureCount(draw.getSnapshot().length);
      }

      draw.setMode(activeModeRef.current);

      const syncSnapshot = () => {
        const snapshot = draw.getSnapshot();
        saveDrawings(snapshot);
        setFeatureCount(snapshot.length);
      };

      draw.on("finish", syncSnapshot);
      draw.on("change", syncSnapshot);
    };

    if (map.isStyleLoaded() || map.loaded()) {
      startDraw();
    } else {
      map.once("load", startDraw);
    }

    map.on("style.load", startDraw);

    return () => {
      map.off("load", startDraw);
      map.off("style.load", startDraw);
      if (drawRef.current) {
        try {
          drawRef.current.stop();
        } catch {
          // ignore cleanup errors if map already removed
        }
        drawRef.current = null;
      }
    };
  }, [map]);

  if (!map) return null;

  const handleModeChange = (modeId) => {
    activeModeRef.current = modeId;
    setActiveMode(modeId);
    drawRef.current?.setMode(modeId);
  };

  const handleClear = () => {
    if (!drawRef.current) return;
    drawRef.current.clear();
    saveDrawings([]);
    setFeatureCount(0);
  };

  const handleExportGeoJson = () => {
    const features = drawRef.current?.getSnapshot() ?? [];
    const collection = {
      type: "FeatureCollection",
      features,
    };
    const blob = new Blob([JSON.stringify(collection, null, 2)], {
      type: "application/geo+json",
    });
    downloadBlob(blob, "drawings.geojson");
  };

  const handleExportPng = () => {
    map.triggerRepaint();
    const mapCanvas = map.getCanvas();
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = mapCanvas.width;
    exportCanvas.height = mapCanvas.height;

    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    const canvases = map.getContainer().querySelectorAll("canvas");
    for (const canvas of canvases) {
      if (canvas.width > 0 && canvas.height > 0) {
        ctx.drawImage(canvas, 0, 0, exportCanvas.width, exportCanvas.height);
      }
    }

    exportCanvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, "map-export.png");
      }
    }, "image/png");
  };

  return (
    <div className="pointer-events-auto absolute top-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-neutral-800 bg-neutral-950/90 p-1.5 text-neutral-100 shadow-lg backdrop-blur">
      <div className="flex items-center gap-0.5">
        {DRAW_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => handleModeChange(mode.id)}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              activeMode === mode.id
                ? "bg-blue-600 text-white"
                : "text-neutral-300 hover:bg-neutral-800"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div className="mx-1 h-4 w-px bg-neutral-800" />

      <button
        type="button"
        disabled={featureCount === 0}
        onClick={handleClear}
        className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium text-red-400 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
      >
        Clear ({featureCount})
      </button>

      <button
        type="button"
        disabled={featureCount === 0}
        onClick={handleExportGeoJson}
        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-neutral-100 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
      >
        .geojson
      </button>

      <button
        type="button"
        onClick={handleExportPng}
        className="cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-neutral-100 hover:bg-neutral-800 transition"
      >
        PNG
      </button>
    </div>
  );
}

export default MapDrawTools;
