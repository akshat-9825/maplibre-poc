import { useEffect, useId, useRef } from "react";
import { useMap } from "./MapContext";

function extendBoundsFromCoords(coords, bounds) {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === "number" && typeof coords[1] === "number") {
    const [lng, lat] = coords;
    if (lng < bounds[0]) bounds[0] = lng;
    if (lat < bounds[1]) bounds[1] = lat;
    if (lng > bounds[2]) bounds[2] = lng;
    if (lat > bounds[3]) bounds[3] = lat;
    return;
  }
  for (const child of coords) {
    extendBoundsFromCoords(child, bounds);
  }
}

function extendBoundsFromGeometry(geometry, bounds) {
  if (!geometry) return;
  if (geometry.type === "GeometryCollection") {
    for (const child of geometry.geometries ?? []) {
      extendBoundsFromGeometry(child, bounds);
    }
    return;
  }
  extendBoundsFromCoords(geometry.coordinates, bounds);
}

function getGeoJsonBounds(geojson) {
  if (!geojson) return null;
  const bounds = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];

  if (geojson.type === "FeatureCollection") {
    for (const feature of geojson.features ?? []) {
      extendBoundsFromGeometry(feature.geometry, bounds);
    }
  } else if (geojson.type === "Feature") {
    extendBoundsFromGeometry(geojson.geometry, bounds);
  } else {
    extendBoundsFromGeometry(geojson, bounds);
  }

  if (!Number.isFinite(bounds[0])) return null;
  return [
    [bounds[0], bounds[1]],
    [bounds[2], bounds[3]],
  ];
}

function GeoJsonLayer({
  id,
  data,
  type = "fill",
  paint = {},
  layout = {},
  fitBounds = false,
  onClick,
  onHover,
}) {
  const map = useMap();
  const generatedId = useId();
  const baseId = id ?? `geojson-${generatedId.replaceAll(":", "")}`;
  const sourceId = `${baseId}-source`;
  const layerId = `${baseId}-layer`;

  const onClickRef = useRef(onClick);
  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  const onHoverRef = useRef(onHover);
  useEffect(() => {
    onHoverRef.current = onHover;
  }, [onHover]);

  const hoveredIdRef = useRef(null);

  const latestConfigRef = useRef({ data, paint, layout });
  useEffect(() => {
    latestConfigRef.current = { data, paint, layout };
  }, [data, paint, layout]);

  useEffect(() => {
    if (!map || !data) return;

    const handleLayerClick = (event) => {
      if (onClickRef.current) {
        onClickRef.current(event);
      }
    };

    const clearHoverState = () => {
      if (hoveredIdRef.current !== null && map.getSource(sourceId)) {
        map.setFeatureState(
          { source: sourceId, id: hoveredIdRef.current },
          { hover: false },
        );
        hoveredIdRef.current = null;
      }
    };

    const handleMouseMove = (event) => {
      const feature = event.features?.[0];
      if (!feature) return;

      if (feature.id !== undefined && feature.id !== hoveredIdRef.current) {
        clearHoverState();
        hoveredIdRef.current = feature.id;
        map.setFeatureState(
          { source: sourceId, id: feature.id },
          { hover: true },
        );
      }

      if (onClickRef.current || onHoverRef.current) {
        map.getCanvas().style.cursor = "pointer";
      }
      if (onHoverRef.current) {
        onHoverRef.current({
          feature,
          point: event.point,
          lngLat: event.lngLat,
        });
      }
    };

    const handleMouseLeave = () => {
      clearHoverState();
      map.getCanvas().style.cursor = "";
      if (onHoverRef.current) {
        onHoverRef.current(null);
      }
    };

    const addSourceAndLayer = () => {
      const config = latestConfigRef.current;
      if (!config.data) return;

      if (!map.getSource(sourceId)) {
        map.addSource(sourceId, {
          type: "geojson",
          data: config.data,
          generateId: true,
        });
      }

      if (!map.getLayer(layerId)) {
        map.addLayer({
          id: layerId,
          type,
          source: sourceId,
          paint: config.paint,
          layout: config.layout,
        });
      }

      map.off("click", layerId, handleLayerClick);
      map.off("mousemove", layerId, handleMouseMove);
      map.off("mouseleave", layerId, handleMouseLeave);

      map.on("click", layerId, handleLayerClick);
      map.on("mousemove", layerId, handleMouseMove);
      map.on("mouseleave", layerId, handleMouseLeave);
    };

    if (map.isStyleLoaded() || map.loaded()) {
      addSourceAndLayer();
    } else {
      map.once("load", addSourceAndLayer);
    }

    map.on("style.load", addSourceAndLayer);

    return () => {
      clearHoverState();
      map.off("load", addSourceAndLayer);
      map.off("style.load", addSourceAndLayer);
      map.off("click", layerId, handleLayerClick);
      map.off("mousemove", layerId, handleMouseMove);
      map.off("mouseleave", layerId, handleMouseLeave);

      if (map.getLayer(layerId)) {
        map.removeLayer(layerId);
      }
      if (map.getSource(sourceId)) {
        map.removeSource(sourceId);
      }
    };
  }, [map, sourceId, layerId, type, data]);

  useEffect(() => {
    if (!map || !data) return;
    const source = map.getSource(sourceId);
    if (source) {
      source.setData(data);
    }
  }, [map, sourceId, data]);

  useEffect(() => {
    if (!map || !fitBounds || !data) return;

    const controller = new AbortController();

    const animateToBounds = async () => {
      try {
        const geojson =
          typeof data === "string"
            ? await fetch(data, { signal: controller.signal }).then((res) =>
                res.json(),
              )
            : data;
        if (controller.signal.aborted) return;

        const bounds = getGeoJsonBounds(geojson);
        if (bounds) {
          map.fitBounds(bounds, { padding: 40, duration: 2000 });
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("Failed to fit bounds to GeoJSON:", error);
        }
      }
    };

    animateToBounds();

    return () => {
      controller.abort();
    };
  }, [map, fitBounds, data]);

  useEffect(() => {
    if (!map?.getLayer(layerId)) return;
    for (const [key, value] of Object.entries(paint)) {
      map.setPaintProperty(layerId, key, value);
    }
  }, [map, layerId, paint]);

  useEffect(() => {
    if (!map?.getLayer(layerId)) return;
    for (const [key, value] of Object.entries(layout)) {
      map.setLayoutProperty(layerId, key, value);
    }
  }, [map, layerId, layout]);

  return null;
}

export default GeoJsonLayer;
