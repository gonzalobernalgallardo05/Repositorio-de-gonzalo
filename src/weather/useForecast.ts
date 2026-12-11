import { useCallback, useEffect, useRef, useState } from "react";
import { fetchForecast } from "./openMeteo";
import type { Coordinates, Forecast, ForecastStatus, HourlyPoint } from "./types";

/** Los modelos se actualizan cada hora; refrescamos cada 30 min como mucho. */
const MAX_AGE_MS = 30 * 60_000;
const CACHE_KEY = "weather:forecast";

const sameSpot = (a: Coordinates, b: Coordinates) =>
  Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;

function readCache(coords: Coordinates): Forecast | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const f = JSON.parse(raw) as Forecast;
    return sameSpot(f, coords) ? f : null;
  } catch {
    return null;
  }
}

/**
 * Previsión para unas coordenadas. Muestra al instante la última guardada
 * (aunque sea antigua) y la renueva en segundo plano si tiene más de 30 min.
 */
export function useForecast(coords: Coordinates | null) {
  const [data, setData] = useState<Forecast | null>(null);
  const [status, setStatus] = useState<ForecastStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const lat = coords?.latitude;
  const lon = coords?.longitude;

  const load = useCallback(
    async (force = false) => {
      if (lat === undefined || lon === undefined) return;
      const here = { latitude: lat, longitude: lon };
      const cached = readCache(here);
      if (cached) setData(cached);
      if (!force && cached && Date.now() - cached.fetchedAt < MAX_AGE_MS) {
        setStatus("ready");
        return;
      }

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStatus("loading");
      setError(null);
      try {
        const f = await fetchForecast(here, ctrl.signal);
        setData(f);
        setStatus("ready");
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(f));
        } catch {
          /* sin espacio o modo privado */
        }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setError(
          navigator.onLine === false
            ? "Sin conexión. Mostrando la última previsión guardada."
            : "No se pudo cargar la previsión. Inténtalo de nuevo.",
        );
        setStatus(cached ? "ready" : "error");
        console.warn("[weather]", e);
      }
    },
    [lat, lon],
  );

  useEffect(() => {
    load();
    return () => abortRef.current?.abort();
  }, [load]);

  // Renovar al volver a la pestaña y cada 30 min mientras está abierta.
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    const id = window.setInterval(() => load(), MAX_AGE_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(id);
    };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { data, status, error, refresh };
}

/** Las próximas `count` horas desde la hora actual del lugar. */
export function upcomingHours(f: Forecast, count = 24): HourlyPoint[] {
  const local = new Date(Date.now() + f.utcOffsetSeconds * 1000);
  const hourKey = local.toISOString().slice(0, 13) + ":00";
  const start = f.hourly.findIndex((p) => p.time >= hourKey);
  return f.hourly.slice(Math.max(0, start), Math.max(0, start) + count);
}
