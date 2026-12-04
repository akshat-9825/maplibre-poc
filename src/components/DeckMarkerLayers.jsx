import { ColumnLayer, ScatterplotLayer } from "@deck.gl/layers";
import { useId, useMemo, useState } from "react";
import DeckGLOverlay from "./DeckGLOverlay";
import GeoJsonLayer from "./GeoJsonLayer";

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r;
  let g;
  let b;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function getCategoryColor(index) {
  const hue = (index * 137.508) % 360;
  const lightness = index % 2 === 0 ? 0.58 : 0.68;
  return hslToRgb(hue, 0.75, lightness);
}

function resolveValue(item, keyOrFn, fallback) {
  if (typeof keyOrFn === "function") return keyOrFn(item);
  if (typeof keyOrFn === "string" && item != null) return item[keyOrFn];
  return fallback;
}

function DeckMarkerLayers({
  data = [],
  config,
  mode = "2d",
  showLegend = true,
  onSelect,
}) {
  const baseId = useId().replaceAll(":", "");
  const {
    getCoordinates = (d) => d.coordinates,
    categoryKey = "category",
    weightKey = "weight",
    labelKey = "name",
    title = "Categories",
    unit = "",
    colors = {},
    elevationScale = 35,
    columnRadius = 3000,
    heatmapRadius = 50,
    formatTooltip,
  } = config ?? {};

  const { categories, grouped, colorMap } = useMemo(() => {
    const groups = new Map();

    for (const item of data) {
      const coords = resolveValue(item, getCoordinates);
      if (!Array.isArray(coords) || coords.length < 2) continue;

      const category = String(
        resolveValue(item, categoryKey, "other") ?? "other",
      );
      const weight = Number(resolveValue(item, weightKey, 0)) || 0;

      if (!groups.has(category)) {
        groups.set(category, { items: [], totalWeight: 0 });
      }
      const group = groups.get(category);
      group.items.push({ item, coords, weight });
      group.totalWeight += weight;
    }

    const sorted = [...groups.entries()].sort(
      (a, b) => b[1].totalWeight - a[1].totalWeight,
    );

    const assignedColors = {};
    sorted.forEach(([cat], index) => {
      assignedColors[cat] = colors[cat] ?? getCategoryColor(index);
    });

    return {
      categories: sorted.map(([cat, stats]) => ({
        name: cat,
        count: stats.items.length,
        totalWeight: stats.totalWeight,
      })),
      grouped: groups,
      colorMap: assignedColors,
    };
  }, [data, getCoordinates, categoryKey, weightKey, colors]);

  const [disabledCategories, setDisabledCategories] = useState(() => new Set());
  const [layerType, setLayerType] = useState("markers");

  const toggleCategory = (cat) => {
    setDisabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const { heatmapGeoJson, maxWeight } = useMemo(() => {
    if (layerType !== "heatmap") {
      return { heatmapGeoJson: null, maxWeight: 1 };
    }

    const enabledEntries = categories
      .filter((cat) => !disabledCategories.has(cat.name))
      .flatMap((cat) => grouped.get(cat.name)?.items ?? []);

    if (enabledEntries.length === 0) {
      return { heatmapGeoJson: null, maxWeight: 1 };
    }

    let peak = 1;
    const features = enabledEntries.map((entry) => {
      const weight = Math.max(entry.weight, 1);
      if (weight > peak) peak = weight;
      return {
        type: "Feature",
        properties: { weight },
        geometry: { type: "Point", coordinates: entry.coords },
      };
    });

    return {
      heatmapGeoJson: { type: "FeatureCollection", features },
      maxWeight: peak,
    };
  }, [categories, grouped, disabledCategories, layerType]);

  const heatmapPaint = useMemo(
    () => ({
      "heatmap-weight": [
        "interpolate",
        ["linear"],
        ["get", "weight"],
        0,
        0,
        maxWeight,
        1,
      ],
      "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 0, 1, 9, 3],
      "heatmap-radius": [
        "interpolate",
        ["linear"],
        ["zoom"],
        0,
        Math.max(Math.round(heatmapRadius * 0.4), 8),
        9,
        heatmapRadius,
      ],
      "heatmap-opacity": 0.85,
      "heatmap-color": [
        "interpolate",
        ["linear"],
        ["heatmap-density"],
        0,
        "rgba(33,102,172,0)",
        0.2,
        "rgb(103,169,207)",
        0.4,
        "rgb(209,229,240)",
        0.6,
        "rgb(253,219,199)",
        0.8,
        "rgb(239,138,98)",
        1,
        "rgb(178,24,43)",
      ],
    }),
    [maxWeight, heatmapRadius],
  );

  const markerLayers = useMemo(() => {
    if (layerType !== "markers") return [];

    return categories
      .filter((cat) => !disabledCategories.has(cat.name))
      .map((cat) => {
        const entries = grouped.get(cat.name)?.items ?? [];
        const color = colorMap[cat.name];

        if (mode === "3d") {
          return new ColumnLayer({
            id: `${baseId}-${cat.name}-3d`,
            data: entries,
            diskResolution: 12,
            radius: columnRadius,
            extruded: true,
            pickable: true,
            elevationScale: 1,
            getPosition: (d) => d.coords,
            getFillColor: [...color, 220],
            getLineColor: [255, 255, 255, 100],
            getElevation: (d) => Math.max(d.weight * elevationScale, 3000),
          });
        }

        return new ScatterplotLayer({
          id: `${baseId}-${cat.name}-2d`,
          data: entries,
          pickable: true,
          stroked: true,
          filled: true,
          radiusUnits: "meters",
          radiusMinPixels: 2.5,
          radiusMaxPixels: 16,
          lineWidthMinPixels: 1,
          getPosition: (d) => d.coords,
          getRadius: (d) => 1000 + Math.sqrt(Math.max(d.weight, 0)) * 140,
          getFillColor: [...color, 210],
          getLineColor: [255, 255, 255, 220],
        });
      });
  }, [
    baseId,
    categories,
    grouped,
    colorMap,
    disabledCategories,
    layerType,
    mode,
    columnRadius,
    elevationScale,
  ]);

  const layers = layerType === "markers" ? markerLayers : [];

  const getTooltip = ({ object }) => {
    if (!object) return null;
    if (formatTooltip) return formatTooltip(object.item);

    const label = resolveValue(object.item, labelKey, "Item");
    const category = resolveValue(object.item, categoryKey, "");
    const weightText = unit
      ? `${object.weight.toLocaleString()} ${unit}`
      : object.weight.toLocaleString();

    return {
      text: `${label}\n${String(category).toUpperCase()} • ${weightText}`,
    };
  };

  return (
    <>
      <DeckGLOverlay
        layers={layers}
        getTooltip={getTooltip}
        onClick={(info) => {
          if (info?.object?.item && onSelect) {
            onSelect(info.object.item);
          }
        }}
      />
      {layerType === "heatmap" && heatmapGeoJson && (
        <GeoJsonLayer
          id={`${baseId}-heatmap`}
          type="heatmap"
          data={heatmapGeoJson}
          paint={heatmapPaint}
        />
      )}
      {showLegend && categories.length > 0 && (
        <div className="pointer-events-auto absolute bottom-6 left-4 z-10 flex w-60 flex-col gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950/90 p-3 text-neutral-100 shadow-lg backdrop-blur">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-300">
              {title} ({data.length})
            </span>
            {unit && (
              <span className="text-[10px] text-neutral-400">
                Weight: {unit}
              </span>
            )}
          </div>

          <div className="mb-1 flex rounded-lg border border-neutral-800 bg-neutral-900 p-0.5">
            {[
              { id: "markers", label: "Markers" },
              { id: "heatmap", label: "Heatmap" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setLayerType(option.id)}
                className={`flex-1 cursor-pointer rounded-md py-1 text-[11px] font-semibold transition ${
                  layerType === option.id
                    ? "bg-neutral-800 text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {categories.map((cat) => {
            const rgb = colorMap[cat.name];
            const isEnabled = !disabledCategories.has(cat.name);

            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => toggleCategory(cat.name)}
                className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-xs transition ${
                  isEnabled
                    ? "bg-neutral-900/90 text-neutral-100 hover:bg-neutral-800"
                    : "text-neutral-500 opacity-50 hover:opacity-80"
                }`}
              >
                <span className="flex items-center gap-2 capitalize">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: `rgb(${rgb.join(",")})` }}
                  />
                  {cat.name.replaceAll("_", " ")} ({cat.count})
                </span>
                <span className="tabular-nums text-[11px] text-neutral-400">
                  {Math.round(cat.totalWeight).toLocaleString()}
                  {unit ? ` ${unit}` : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

export default DeckMarkerLayers;
