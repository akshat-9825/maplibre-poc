import { createContext, useContext } from "react";

export const MapContext = createContext(null);

export function useMap() {
  const map = useContext(MapContext);
  if (map === undefined) {
    throw new Error("useMap must be used inside a <MapView> component.");
  }
  return map;
}
