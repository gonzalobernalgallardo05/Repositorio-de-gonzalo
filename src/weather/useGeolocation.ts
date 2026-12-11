import { useCallback, useEffect, useState } from "react";
import type { Place } from "./types";

const STORAGE_KEY = "weather:place";

/** Si no hay permiso de ubicación ni lugar guardado, se usa Madrid. */
export const FALLBACK_PLACE: Place = {
  name: "Madrid",
  detail: "Comunidad de Madrid, España",
  latitude: 40.4168,
  longitude: -3.7038,
};

export type GeoStatus = "idle" | "locating" | "located" | "denied" | "unavailable";

function loadSaved(): Place | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Place) : null;
  } catch {
    return null;
  }
}

/**
 * Lugar para el que se muestra la previsión.
 * - Al arrancar usa el último lugar guardado (o Madrid) y pide la ubicación real.
 * - `setPlace` fija un lugar elegido a mano (buscador) y deja de seguir el GPS.
 * - `locate` vuelve a usar la ubicación actual.
 */
export function useGeolocation() {
  const [place, setPlaceState] = useState<Place>(() => loadSaved() ?? FALLBACK_PLACE);
  const [status, setStatus] = useState<GeoStatus>("idle");

  const save = (p: Place) => {
    setPlaceState(p);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {
      /* modo privado: no pasa nada */
    }
  };

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("located");
        save({
          name: "Mi ubicación",
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          detail: `±${Math.round(pos.coords.accuracy)} m`,
        });
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  useEffect(() => {
    const saved = loadSaved();
    // Si el usuario eligió un lugar a mano, lo respetamos.
    if (!saved || saved.name === "Mi ubicación") locate();
  }, [locate]);

  const setPlace = useCallback((p: Place) => {
    setStatus("idle");
    save(p);
  }, []);

  return { place, status, locate, setPlace };
}
