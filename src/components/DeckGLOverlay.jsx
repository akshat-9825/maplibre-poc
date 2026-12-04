import { MapboxOverlay } from "@deck.gl/mapbox";
import { useEffect, useRef } from "react";
import { useMap } from "./MapContext";

function DeckGLOverlay({ layers = [], getTooltip }) {
  const map = useMap();
  const overlayRef = useRef(null);
  const layersRef = useRef(layers);
  const getTooltipRef = useRef(getTooltip);

  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  useEffect(() => {
    getTooltipRef.current = getTooltip;
  }, [getTooltip]);

  useEffect(() => {
    if (!map) return;

    const overlay = new MapboxOverlay({
      interleaved: false,
      layers: layersRef.current,
      getTooltip: (info) => getTooltipRef.current?.(info) ?? null,
    });

    overlayRef.current = overlay;
    map.addControl(overlay);

    return () => {
      map.removeControl(overlay);
      overlayRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.setProps({ layers });
    }
  }, [layers]);

  return null;
}

export default DeckGLOverlay;
