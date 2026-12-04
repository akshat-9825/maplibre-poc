import { useMap } from "./MapContext";

const PAN_OFFSET = 150;

function MapNavigation({ resetCenter = [-74.006, 40.7128], resetZoom = 11 }) {
  const map = useMap();

  if (!map) return null;

  const buttonClass =
    "flex h-9 w-9 items-center justify-center bg-white text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition cursor-pointer text-sm font-semibold";

  return (
    <div className="pointer-events-auto absolute top-4 right-4 z-10 flex flex-col gap-2">
      {/* Zoom & Reset North */}
      <div className="flex flex-col overflow-hidden rounded-lg border border-slate-200 shadow-md divide-y divide-slate-200">
        <button
          type="button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => map.zoomIn()}
          className={buttonClass}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => map.zoomOut()}
          className={buttonClass}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Reset bearing and pitch"
          title="Reset north"
          onClick={() => map.easeTo({ bearing: 0, pitch: 0 })}
          className={buttonClass}
        >
          N
        </button>
        <button
          type="button"
          aria-label="Reset view"
          title="Reset view"
          onClick={() =>
            map.flyTo({
              center: resetCenter,
              zoom: resetZoom,
              bearing: 0,
              pitch: 0,
            })
          }
          className={buttonClass}
        >
          ⌂
        </button>
      </div>

      {/* Directional Pan */}
      <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-md">
        <div />
        <button
          type="button"
          aria-label="Pan north"
          title="Pan up"
          onClick={() => map.panBy([0, -PAN_OFFSET])}
          className={buttonClass}
        >
          ↑
        </button>
        <div />
        <button
          type="button"
          aria-label="Pan west"
          title="Pan left"
          onClick={() => map.panBy([-PAN_OFFSET, 0])}
          className={buttonClass}
        >
          ←
        </button>
        <div />
        <button
          type="button"
          aria-label="Pan east"
          title="Pan right"
          onClick={() => map.panBy([PAN_OFFSET, 0])}
          className={buttonClass}
        >
          →
        </button>
        <div />
        <button
          type="button"
          aria-label="Pan south"
          title="Pan down"
          onClick={() => map.panBy([0, PAN_OFFSET])}
          className={buttonClass}
        >
          ↓
        </button>
        <div />
      </div>
    </div>
  );
}

export default MapNavigation;
