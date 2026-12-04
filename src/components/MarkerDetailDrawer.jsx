import { TECHNOLOGY_COLORS } from "../utils/parsePlantsCsv";
import { useMap } from "./MapContext";

function MarkerDetailDrawer({ item, maxCapacity = 5500, onFocus, onClose }) {
  const map = useMap();

  if (!item) return null;

  const rgb = TECHNOLOGY_COLORS[item.technology] ?? TECHNOLOGY_COLORS.other;
  const capacityPct = Math.min(
    Math.round((item.capacityMw / maxCapacity) * 100),
    100,
  );

  const handleFocus = () => {
    onFocus?.();
    map?.flyTo({
      center: item.coordinates,
      zoom: 11,
      pitch: 55,
    });
  };

  return (
    <aside className="pointer-events-auto fixed top-0 right-0 z-30 flex h-full w-80 flex-col border-l border-neutral-800 bg-neutral-950/95 text-neutral-100 shadow-2xl backdrop-blur">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: `rgb(${rgb.join(",")})` }}
          />
          <span className="text-xs font-semibold tracking-wider text-neutral-300 uppercase">
            {item.technology.replaceAll("_", " ")}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="cursor-pointer rounded-md px-2 py-1 text-base leading-none text-neutral-400 hover:bg-neutral-800 hover:text-white transition"
        >
          ×
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div>
          <div className="text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
            Power Plant
          </div>
          <h2 className="mt-1 text-base font-semibold text-white">
            {item.name}
          </h2>
          <p className="mt-1 break-all font-mono text-[11px] text-neutral-500">
            {item.id}
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-neutral-400">Capacity</span>
            <span className="text-base font-semibold tabular-nums text-white">
              {item.capacityMw.toLocaleString()} MW
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${capacityPct}%`,
                backgroundColor: `rgb(${rgb.join(",")})`,
              }}
            />
          </div>
          <div className="text-right text-[11px] text-neutral-500">
            {capacityPct}% of max plant capacity
          </div>
        </div>

        <div className="flex flex-col divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900/60 px-4">
          <div className="flex items-center justify-between py-3 text-xs">
            <span className="text-neutral-400">Units</span>
            <span className="font-semibold tabular-nums text-neutral-100">
              {item.units}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-xs">
            <span className="text-neutral-400">Latitude</span>
            <span className="font-mono text-neutral-200">
              {item.coordinates[1].toFixed(5)}
            </span>
          </div>
          <div className="flex items-center justify-between py-3 text-xs">
            <span className="text-neutral-400">Longitude</span>
            <span className="font-mono text-neutral-200">
              {item.coordinates[0].toFixed(5)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      {map && (
        <div className="border-t border-neutral-800 p-4">
          <button
            type="button"
            onClick={handleFocus}
            className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition"
          >
            Focus on Map
          </button>
        </div>
      )}
    </aside>
  );
}

export default MarkerDetailDrawer;
