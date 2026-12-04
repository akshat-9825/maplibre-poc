import { MapboxOverlay } from "@deck.gl/mapbox";
import { useEffect, useRef } from "react";
import { useMap } from "./MapContext";

function DeckGLOverlay({ layers = [], getTooltip, onClick }) {
  const map = useMap();
  const overlayRef = useRef(null);
  const layersRef = useRef(layers);
  const getTooltipRef = useRef(getTooltip);
  const onClickRef = useRef(onClick);

  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  useEffect(() => {
    getTooltipRef.current = getTooltip;
  }, [getTooltip]);

  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  useEffect(() => {
    if (!map) return;

    const overlay = new MapboxOverlay({
      interleaved: false,
      layers: layersRef.current,
      glOptions: { preserveDrawingBuffer: true },
      getTooltip: (info) => getTooltipRef.current?.(info) ?? null,
      onClick: (info) => onClickRef.current?.(info),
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
