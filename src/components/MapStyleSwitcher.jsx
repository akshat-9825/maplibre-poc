import { useState } from "react";
import { MAP_STYLES } from "../constants/mapStyles";
import { useMap } from "./MapContext";
import SegmentedControl from "./ui/SegmentedControl";

const STYLE_OPTIONS = MAP_STYLES.map(({ id, label }) => ({ id, label }));

/**
 * Switches between configured MapLibre basemap styles.
 */
function MapStyleSwitcher({ defaultStyleId = "liberty" }) {
  const map = useMap();
  const [activeStyle, setActiveStyle] = useState(defaultStyleId);

  if (!map) return null;

  const handleStyleChange = (styleId) => {
    if (styleId === activeStyle) return;
    const selected = MAP_STYLES.find((s) => s.id === styleId);
    if (!selected) return;
    setActiveStyle(styleId);
    map.setStyle(selected.style);
  };

  return (
    <SegmentedControl
      options={STYLE_OPTIONS}
      value={activeStyle}
      onChange={handleStyleChange}
      variant="accent"
      fullWidth
      divided
    />
  );
}

export default MapStyleSwitcher;
