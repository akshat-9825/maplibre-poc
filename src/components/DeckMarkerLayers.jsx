import { TripsLayer } from "@deck.gl/geo-layers";
import {
  ColumnLayer,
  PathLayer,
  ScatterplotLayer,
  TextLayer,
} from "@deck.gl/layers";
import { useEffect, useId, useMemo, useState } from "react";
import Supercluster from "supercluster";
import DeckGLOverlay from "./DeckGLOverlay";
import GeoJsonLayer from "./GeoJsonLayer";
import { useMap } from "./MapContext";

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

const CLUSTER_MAX_ZOOM = 6;
const TRIP_LOOP_LENGTH = 190;

function DeckMarkerLayers({
  data = [],
  flows = [],
  config,
  mode = "2d",
  showLegend = true,
  onSelect,
}) {
  const map = useMap();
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
      group.items.push({ item, coords, weight, category });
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
  const [clusterEnabled, setClusterEnabled] = useState(true);
  const [showFlows, setShowFlows] = useState(true);
  const [tripTime, setTripTime] = useState(0);
  const [zoomInt, setZoomInt] = useState(() =>
    map ? Math.floor(map.getZoom()) : 5,
  );

  useEffect(() => {
    if (!map) return;

    const syncZoom = () => {
      const nextZoom = Math.floor(map.getZoom());
      setZoomInt((prev) => (prev === nextZoom ? prev : nextZoom));
    };

    syncZoom();
    map.on("zoom", syncZoom);

    return () => {
      map.off("zoom", syncZoom);
    };
  }, [map]);

  useEffect(() => {
    if (!showFlows || flows.length === 0) return;

    let frameId;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setTripTime((prev) => (prev + dt * 12) % TRIP_LOOP_LENGTH);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [showFlows, flows.length]);

  const allSelected = disabledCategories.size === 0;
  const totalWeightAll = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.totalWeight, 0),
    [categories],
  );

  const toggleAllCategories = () => {
    if (allSelected) {
      setDisabledCategories(new Set(categories.map((cat) => cat.name)));
    } else {
      setDisabledCategories(new Set());
    }
  };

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

  const enabledEntries = useMemo(
    () =>
      categories
        .filter((cat) => !disabledCategories.has(cat.name))
        .flatMap((cat) => grouped.get(cat.name)?.items ?? []),
    [categories, grouped, disabledCategories],
  );

  const { clusterIndex, clusteredFeatures } = useMemo(() => {
    if (
      layerType !== "markers" ||
      !clusterEnabled ||
      zoomInt > CLUSTER_MAX_ZOOM
    ) {
      return { clusterIndex: null, clusteredFeatures: null };
    }

    const index = new Supercluster({
      radius: 55,
      maxZoom: CLUSTER_MAX_ZOOM + 1,
      map: (props) => ({ totalWeight: props.weight }),
      reduce: (acc, props) => {
        acc.totalWeight += props.totalWeight;
      },
    });

    index.load(
      enabledEntries.map((entry) => ({
        type: "Feature",
        properties: {
          weight: entry.weight,
          entry,
        },
        geometry: {
          type: "Point",
          coordinates: entry.coords,
        },
      })),
    );

    const features = index.getClusters([-180, -85, 180, 85], zoomInt);
    return { clusterIndex: index, clusteredFeatures: features };
  }, [layerType, clusterEnabled, zoomInt, enabledEntries]);

  const { heatmapGeoJson, maxWeight } = useMemo(() => {
    if (layerType !== "heatmap" || enabledEntries.length === 0) {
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
  }, [enabledEntries, layerType]);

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

  const zoomFactor = 2 ** Math.max(zoomInt - 5, 0);
  const adaptiveColumnRadius = Math.max(
    60,
    Math.round(columnRadius / zoomFactor),
  );
  const adaptiveElevationScale = Math.max(
    1.5,
    elevationScale / 2 ** Math.max(zoomInt - 6, 0),
  );
  const minColumnHeight = Math.max(120, Math.round(3000 / zoomFactor));

  const markerLayers = useMemo(() => {
    if (layerType !== "markers") return [];

    if (clusteredFeatures) {
      const clusters = [];
      const singles = [];

      for (const feat of clusteredFeatures) {
        if (feat.properties.cluster) {
          clusters.push({
            isCluster: true,
            clusterId: feat.properties.cluster_id,
            count: feat.properties.point_count,
            weight: feat.properties.totalWeight ?? 0,
            coords: feat.geometry.coordinates,
          });
        } else if (feat.properties.entry) {
          singles.push(feat.properties.entry);
        }
      }

      const result = [];

      if (singles.length > 0) {
        if (mode === "3d") {
          result.push(
            new ColumnLayer({
              id: `${baseId}-singles-3d`,
              data: singles,
              diskResolution: 12,
              radius: adaptiveColumnRadius,
              extruded: true,
              pickable: true,
              elevationScale: 1,
              getPosition: (d) => d.coords,
              getFillColor: (d) => [
                ...(colorMap[d.category] ?? [251, 146, 60]),
                220,
              ],
              getLineColor: [255, 255, 255, 100],
              getElevation: (d) =>
                Math.max(d.weight * adaptiveElevationScale, minColumnHeight),
            }),
          );
        } else {
          result.push(
            new ScatterplotLayer({
              id: `${baseId}-singles-2d`,
              data: singles,
              pickable: true,
              stroked: true,
              filled: true,
              radiusUnits: "meters",
              radiusMinPixels: 2.5,
              radiusMaxPixels: 16,
              lineWidthMinPixels: 1,
              getPosition: (d) => d.coords,
              getRadius: (d) => 1000 + Math.sqrt(Math.max(d.weight, 0)) * 140,
              getFillColor: (d) => [
                ...(colorMap[d.category] ?? [251, 146, 60]),
                210,
              ],
              getLineColor: [255, 255, 255, 220],
            }),
          );
        }
      }

      if (clusters.length > 0) {
        if (mode === "3d") {
          result.push(
            new ColumnLayer({
              id: `${baseId}-clusters-3d`,
              data: clusters,
              diskResolution: 16,
              radius: adaptiveColumnRadius * 2.2,
              extruded: true,
              pickable: true,
              elevationScale: 1,
              getPosition: (d) => d.coords,
              getFillColor: [56, 189, 248, 220],
              getLineColor: [255, 255, 255, 180],
              getElevation: (d) => Math.max(d.weight * 25, 15000),
            }),
          );
        } else {
          result.push(
            new ScatterplotLayer({
              id: `${baseId}-clusters-2d`,
              data: clusters,
              pickable: true,
              stroked: true,
              filled: true,
              radiusUnits: "pixels",
              lineWidthMinPixels: 2,
              getPosition: (d) => d.coords,
              getRadius: (d) => Math.min(14 + Math.sqrt(d.count) * 4, 34),
              getFillColor: [14, 165, 233, 210],
              getLineColor: [255, 255, 255, 240],
            }),
          );
        }

        result.push(
          new TextLayer({
            id: `${baseId}-cluster-labels`,
            data: clusters,
            characterSet: "auto",
            getPosition: (d) =>
              mode === "3d"
                ? [
                    d.coords[0],
                    d.coords[1],
                    Math.max(d.weight * 25, 15000) + 4000,
                  ]
                : d.coords,
            getText: (d) => String(d.count),
            getSize: 13,
            getColor: [255, 255, 255, 255],
            getTextAnchor: "middle",
            getAlignmentBaseline: "center",
            fontWeight: "bold",
          }),
        );
      }

      return result;
    }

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
            radius: adaptiveColumnRadius,
            extruded: true,
            pickable: true,
            elevationScale: 1,
            getPosition: (d) => d.coords,
            getFillColor: [...color, 220],
            getLineColor: [255, 255, 255, 100],
            getElevation: (d) =>
              Math.max(d.weight * adaptiveElevationScale, minColumnHeight),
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
    clusteredFeatures,
    layerType,
    mode,
    adaptiveColumnRadius,
    adaptiveElevationScale,
    minColumnHeight,
  ]);

  const enabledFlows = useMemo(
    () =>
      showFlows
        ? flows.filter((f) => !disabledCategories.has(f.technology))
        : [],
    [showFlows, flows, disabledCategories],
  );

  const flowArcLayer = useMemo(() => {
    if (enabledFlows.length === 0) return null;

    return new PathLayer({
      id: `${baseId}-arcs-${mode}`,
      data: enabledFlows,
      widthUnits: "pixels",
      widthMinPixels: 1,
      getPath: (d) => (mode === "3d" ? d.path3d : d.path2d),
      getColor: (d) => [...(colorMap[d.technology] ?? [148, 163, 184]), 65],
      getWidth: 1.5,
    });
  }, [baseId, enabledFlows, mode, colorMap]);

  const flowTripsLayer = useMemo(() => {
    if (enabledFlows.length === 0) return null;

    return new TripsLayer({
      id: `${baseId}-trips-${mode}`,
      data: enabledFlows,
      getPath: (d) => (mode === "3d" ? d.path3d : d.path2d),
      getTimestamps: (d) => d.timestamps,
      getColor: (d) => colorMap[d.technology] ?? [255, 255, 255],
      widthMinPixels: 3,
      capRounded: true,
      jointRounded: true,
      trailLength: 28,
      fadeTrail: true,
      currentTime: tripTime,
    });
  }, [baseId, enabledFlows, mode, colorMap, tripTime]);

  const layers = useMemo(() => {
    const combined = layerType === "markers" ? [...markerLayers] : [];
    if (flowArcLayer) combined.push(flowArcLayer);
    if (flowTripsLayer) combined.push(flowTripsLayer);
    return combined;
  }, [layerType, markerLayers, flowArcLayer, flowTripsLayer]);

  const getTooltip = ({ object }) => {
    if (!object) return null;

    if (object.isCluster) {
      const unitSuffix = unit ? ` ${unit}` : "";
      return {
        text: `Cluster: ${object.count} items\nTotal: ${Math.round(object.weight).toLocaleString()}${unitSuffix}\nClick to zoom in`,
      };
    }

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

  const handleDeckClick = (info) => {
    const obj = info?.object;
    if (!obj) return;

    if (obj.isCluster && clusterIndex && map) {
      const expansionZoom = Math.min(
        clusterIndex.getClusterExpansionZoom(obj.clusterId),
        11,
      );
      map.flyTo({
        center: obj.coords,
        zoom: expansionZoom,
        duration: 800,
      });
      return;
    }

    if (obj.item && onSelect) {
      onSelect(obj.item);
    }
  };

  return (
    <>
      <DeckGLOverlay
        layers={layers}
        getTooltip={getTooltip}
        onClick={handleDeckClick}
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
        <div className="pointer-events-auto absolute bottom-6 left-4 z-10 flex w-64 flex-col gap-1.5 rounded-xl border border-neutral-800 bg-neutral-950/90 p-3 text-neutral-100 shadow-lg backdrop-blur">
          <div className="mb-0.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-300">
              {title} ({data.length})
            </span>
            {unit && (
              <span className="text-[10px] text-neutral-400">
                Weight: {unit}
              </span>
            )}
          </div>

          <div className="flex rounded-lg border border-neutral-800 bg-neutral-900 p-0.5">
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

          <div className="mb-1 flex gap-1.5">
            <button
              type="button"
              onClick={() => setClusterEnabled((prev) => !prev)}
              className={`flex-1 cursor-pointer rounded-md border py-1 text-[11px] font-medium transition ${
                clusterEnabled
                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                  : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              Cluster: {clusterEnabled ? "On" : "Off"}
            </button>
            {flows.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFlows((prev) => !prev)}
                className={`flex-1 cursor-pointer rounded-md border py-1 text-[11px] font-medium transition ${
                  showFlows
                    ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                    : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200"
                }`}
              >
                Trips: {showFlows ? "On" : "Off"}
              </button>
            )}
          </div>

          <div className="flex max-h-52 flex-col gap-1 overflow-y-auto pr-0.5">
            <button
              type="button"
              onClick={toggleAllCategories}
              className={`flex cursor-pointer items-center justify-between rounded-md border px-2 py-1 text-xs font-semibold transition ${
                allSelected
                  ? "border-neutral-700 bg-neutral-800/90 text-white"
                  : "border-neutral-800 bg-neutral-900/50 text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <span>All ({data.length})</span>
              <span className="tabular-nums text-[11px] text-neutral-400">
                {Math.round(totalWeightAll).toLocaleString()}
                {unit ? ` ${unit}` : ""}
              </span>
            </button>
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
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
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
        </div>
      )}
    </>
  );
}

export default DeckMarkerLayers;
