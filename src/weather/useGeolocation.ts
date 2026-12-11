import { useCallback, useEffect, useRef, useState } from "react";
import type { Coordinates, Place } from "./types";

const STORAGE_KEY = "weather:place";
const MY_LOCATION = "Mi ubicación";

/** Distancia mínima (km) para considerar que te has movido y recargar la previsión. */
const MIN_MOVE_KM = 1;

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

/** Distancia en km entre dos puntos (haversine). */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Lugar para el que se muestra la previsión.
 * - Por defecto sigue tu ubicación: al abrir la app, mientras está abierta
 *   (si te mueves más de 1 km) y al volver a ella. La previsión de useForecast
 *   se recarga sola cuando cambian las coordenadas.
 * - `setPlace` fija un lugar elegido a mano (buscador) y deja de seguir el GPS.
 * - `locate` vuelve a seguir tu ubicación.
 */
export function useGeolocation() {
  const [place, setPlaceState] = useState<Place>(() => loadSaved() ?? FALLBACK_PLACE);
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [following, setFollowing] = useState(() => {
    const saved = loadSaved();
    return !saved || saved.name === MY_LOCATION;
  });
  const placeRef = useRef(place);
  useEffect(() => {
    placeRef.current = place;
  }, [place]);

  const save = (p: Place) => {
    setPlaceState(p);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {
      /* modo privado: no pasa nada */
    }
  };

  const onPosition = useCallback((pos: GeolocationPosition) => {
    setStatus("located");
    const next: Place = {
      name: MY_LOCATION,
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      detail: `±${Math.round(pos.coords.accuracy)} m`,
    };
    const prev = placeRef.current;
    // Evita recargar la previsión por el pequeño "baile" del GPS.
    if (prev.name !== MY_LOCATION || distanceKm(prev, next) >= MIN_MOVE_KM) save(next);
  }, []);

  const onError = useCallback((err: GeolocationPositionError) => {
    setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
  }, []);

  const requestOnce = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }
    setStatus((s) => (s === "located" ? s : "locating"));
    navigator.geolocation.getCurrentPosition(onPosition, onError, {
      enableHighAccuracy: false,
      timeout: 10_000,
      maximumAge: 5 * 60_000,
    });
  }, [onPosition, onError]);

  // Mientras seguimos tu ubicación: posición inicial + vigilancia + al volver a la app.
  useEffect(() => {
    if (!following || !("geolocation" in navigator)) return;
    requestOnce();
    const watchId = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: false,
      maximumAge: 5 * 60_000,
    });
    const onVisible = () => document.visibilityState === "visible" && requestOnce();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      navigator.geolocation.clearWatch(watchId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [following, requestOnce, onPosition, onError]);

  const locate = useCallback(() => {
    setFollowing(true);
    requestOnce();
  }, [requestOnce]);

  const setPlace = useCallback((p: Place) => {
    setFollowing(false);
    setStatus("idle");
    save(p);
  }, []);

  return { place, status, following, locate, setPlace };
}
