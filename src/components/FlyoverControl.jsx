import { useFlyover } from "../hooks/useFlyover";
import Button from "./ui/Button";
import SegmentedControl from "./ui/SegmentedControl";

const FLYOVER_OPTIONS = [
  { id: "on", label: "On" },
  { id: "off", label: "Off" },
];

/**
 * Standalone Flyover On / Off / Stop control.
 * Uses an external `controller` from `useFlyover()` if provided, or manages its own.
 */
function FlyoverControl({ controller, speed, onStart, onStop }) {
  const internalController = useFlyover({ speed, onStart, onStop });
  const { isActive, start, stop } = controller ?? internalController;

  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-neutral-200">Flyover</span>
      <div className="flex items-center gap-1.5">
        <SegmentedControl
          options={FLYOVER_OPTIONS}
          value={isActive ? "on" : "off"}
          onChange={(next) => (next === "on" ? start() : stop())}
          buttonClassName="px-2.5 py-1 text-xs font-semibold"
        />
        <Button
          variant="dangerOutline"
          size="icon"
          aria-label="Stop flyover"
          title="Stop flyover"
          onClick={stop}
        >
          <span className="h-2 w-2 rounded-[1px] bg-red-500" />
        </Button>
      </div>
    </div>
  );
}

export default FlyoverControl;
