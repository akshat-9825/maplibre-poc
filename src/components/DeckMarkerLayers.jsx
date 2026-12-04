import { ColumnLayer, ScatterplotLayer } from "@deck.gl/layers";
import { useId, useMemo, useState } from "react";
import DeckGLOverlay from "./DeckGLOverlay";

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
    columnRadius = 7500,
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

  const layers = useMemo(() => {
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
          radiusMinPixels: 4,
          radiusMaxPixels: 28,
          lineWidthMinPixels: 1,
          getPosition: (d) => d.coords,
          getRadius: (d) => 2500 + Math.sqrt(Math.max(d.weight, 0)) * 280,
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
    mode,
    columnRadius,
    elevationScale,
  ]);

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
      <DeckGLOverlay layers={layers} getTooltip={getTooltip} />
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
