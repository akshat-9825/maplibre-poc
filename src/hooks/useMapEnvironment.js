import { useEffect } from "react";
import { useMap } from "../components/MapContext";

/**
 * Syncs MapLibre 3D terrain and map projection (mercator / globe) across style loads.
 */
export function useMapEnvironment({ mode, projection }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const syncTerrain = () => {
      if (mode === "3d" && map.getSource("terrain-dem")) {
        map.setTerrain({ source: "terrain-dem", exaggeration: 1.5 });
      } else {
        map.setTerrain(null);
      }
    };

    if (map.isStyleLoaded()) {
      syncTerrain();
    }

    map.on("style.load", syncTerrain);

    return () => {
      map.off("style.load", syncTerrain);
    };
  }, [map, mode]);

  useEffect(() => {
    if (!map) return;

    const syncProjection = () => {
      map.setProjection({ type: projection });
      if (projection === "globe") {
        map.getContainer().style.backgroundColor = "#000000";
        map.setSky({
          "sky-color": "#000000",
          "horizon-color": "#000000",
          "atmosphere-blend": 0,
        });
      } else {
        map.getContainer().style.backgroundColor = "";
      }
    };

    if (map.isStyleLoaded()) {
      syncProjection();
    }

    map.on("style.load", syncProjection);

    return () => {
      map.off("style.load", syncProjection);
    };
  }, [map, projection]);
}
