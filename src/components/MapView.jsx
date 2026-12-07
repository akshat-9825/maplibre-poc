import { Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { MapContext } from "./MapContext";

setWorkerUrl(workerUrl);

const DEFAULT_STYLE = "https://tiles.openfreemap.org/styles/liberty";

function MapView({
  style = DEFAULT_STYLE,
  center = [-74.006, 40.7128],
  zoom = 11,
  maplibreLogo = true,
  className = "h-full w-full",
  onLoad,
  children,
}) {
  const containerRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);
  const initialConfigRef = useRef({
    style,
    center,
    zoom,
    maplibreLogo,
    onLoad,
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const config = initialConfigRef.current;
    const map = new MapLibreMap({
      container: containerRef.current,
      style: config.style,
      center: config.center,
      zoom: config.zoom,
      maplibreLogo: config.maplibreLogo,
      renderWorldCopies: false,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });

    setMapInstance(map);

    if (config.onLoad) {
      map.on("load", () => config.onLoad(map));
    }

    return () => {
      map.remove();
      setMapInstance(null);
    };
  }, []);

  return (
    <MapContext.Provider value={mapInstance}>
      <div className={`relative ${className}`}>
        <div ref={containerRef} className="h-full w-full" />
        {children}
      </div>
    </MapContext.Provider>
  );
}

export default MapView;
