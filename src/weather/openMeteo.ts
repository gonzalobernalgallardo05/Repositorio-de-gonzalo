import type {
  Coordinates,
  CurrentWeather,
  DailyPoint,
  Forecast,
  HourlyPoint,
  Place,
} from "./types";

/**
 * Cliente de Open-Meteo (sin clave). Pide varios modelos a la vez y los mezcla:
 *  - best_match: Open-Meteo elige el modelo de más resolución para el punto
 *    (en España suele ser AROME 1-2 km o ICON-D2 en las primeras 48 h).
 *  - ecmwf_ifs: ECMWF IFS HRES 9 km, el modelo global de referencia.
 *  - ecmwf_ifs025: ECMWF IFS 0.25°, por si el anterior no está disponible.
 *  - knmi_seamless / dmi_seamless: HARMONIE-AROME Europa (2 km), el mismo
 *    modelo base que usa AEMET (Open-Meteo no publica el HARMONIE de AEMET).
 * Si la API rechaza algún modelo, se reintenta con un conjunto más pequeño.
 */

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

export const MODEL_SETS: string[][] = [
  ["best_match", "ecmwf_ifs", "knmi_seamless", "dmi_seamless"],
  ["best_match", "ecmwf_ifs025"],
  [],
];

/** Peso de cada modelo en la mezcla. Los no listados pesan 1. */
const MODEL_WEIGHTS: Record<string, number> = {
  best_match: 3,
  ecmwf_ifs: 2,
  ecmwf_ifs025: 1.5,
};

const HOURLY_VARS = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation_probability",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "uv_index",
  "is_day",
] as const;

const CURRENT_VARS = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "is_day",
] as const;

const DAILY_VARS = ["sunrise", "sunset"] as const;

export const FORECAST_DAYS = 8;

export function buildForecastUrl(
  { latitude, longitude }: Coordinates,
  models: string[],
): string {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    hourly: HOURLY_VARS.join(","),
    current: CURRENT_VARS.join(","),
    daily: DAILY_VARS.join(","),
    timezone: "auto",
    forecast_days: String(FORECAST_DAYS),
    wind_speed_unit: "kmh",
    temperature_unit: "celsius",
    precipitation_unit: "mm",
  });
  if (models.length) params.set("models", models.join(","));
  return `${FORECAST_URL}?${params}`;
}

export class OpenMeteoError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "OpenMeteoError";
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Descarga

/** Pide la previsión y la mezcla. Reintenta con menos modelos si hace falta. */
export async function fetchForecast(
  coords: Coordinates,
  signal?: AbortSignal,
): Promise<Forecast> {
  let lastError: unknown;
  for (const models of MODEL_SETS) {
    try {
      const res = await fetch(buildForecastUrl(coords, models), { signal });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body || body.error) {
        throw new OpenMeteoError(
          body?.reason ?? `Open-Meteo respondió ${res.status}`,
          res.status,
        );
      }
      return parseForecast(body as RawResponse, models);
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
      // Un 400 suele ser un modelo no admitido: probamos el siguiente conjunto.
      // Un fallo de red o 5xx no se arregla cambiando de modelos.
      if (!(err instanceof OpenMeteoError && err.status === 400)) break;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new OpenMeteoError("No se pudo obtener la previsión");
}

/** Búsqueda de lugares por nombre, en español. */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({
    name: q,
    count: "8",
    language: "es",
    format: "json",
  });
  const res = await fetch(`${GEOCODING_URL}?${params}`, { signal });
  if (!res.ok) throw new OpenMeteoError("No se pudo buscar el lugar", res.status);
  const body = (await res.json()) as { results?: RawPlace[] };
  return (body.results ?? []).map((p) => ({
    name: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    timezone: p.timezone,
    detail: [p.admin2, p.admin1, p.country]
      .filter((v, i, a) => v && a.indexOf(v) === i && v !== p.name)
      .join(", "),
  }));
}

interface RawPlace {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  admin1?: string;
  admin2?: string;
}

// ---------------------------------------------------------------------------
// Mezcla de modelos

type Series = (number | null)[];

export interface RawResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  current?: Record<string, number | string | null>;
  hourly: Record<string, Series | string[]> & { time: string[] };
  daily?: Record<string, (string | number | null)[]> & { time: string[] };
}

/**
 * Open-Meteo, cuando se piden varios modelos, añade el sufijo del modelo a
 * cada variable ("temperature_2m_ecmwf_ifs"). Con uno o ninguno no lo añade.
 */
function seriesByModel(
  block: Record<string, unknown>,
  variable: string,
  models: string[],
): { model: string; values: Series }[] {
  const out: { model: string; values: Series }[] = [];
  for (const m of models) {
    const v = block[`${variable}_${m}`];
    if (Array.isArray(v)) out.push({ model: m, values: v as Series });
  }
  if (!out.length && Array.isArray(block[variable])) {
    out.push({ model: models[0] ?? "best_match", values: block[variable] as Series });
  }
  return out;
}

const weightOf = (m: string) => MODEL_WEIGHTS[m] ?? 1;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function weightedMean(samples: { model: string; value: number }[]): number | null {
  if (!samples.length) return null;
  let sum = 0;
  let w = 0;
  for (const s of samples) {
    sum += s.value * weightOf(s.model);
    w += weightOf(s.model);
  }
  return sum / w;
}

function samplesAt(series: { model: string; values: Series }[], i: number) {
  return series
    .map((s) => ({ model: s.model, value: s.values[i] }))
    .filter((s): s is { model: string; value: number } => isNum(s.value));
}

/** El valor del modelo con más peso que tenga dato (para variables no promediables). */
function preferred(samples: { model: string; value: number }[]): number | null {
  if (!samples.length) return null;
  return [...samples].sort((a, b) => weightOf(b.model) - weightOf(a.model))[0].value;
}

/** Media de ángulos en grados (para la dirección del viento). */
function circularMean(samples: { model: string; value: number }[]): number | null {
  if (!samples.length) return null;
  let x = 0;
  let y = 0;
  for (const s of samples) {
    const r = (s.value * Math.PI) / 180;
    x += Math.cos(r) * weightOf(s.model);
    y += Math.sin(r) * weightOf(s.model);
  }
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Fiabilidad de una hora: combina la dispersión de temperatura entre modelos
 * (4 °C de desviación ⇒ 0) y si coinciden en que llueve o no.
 */
function confidenceOf(temps: number[], precs: number[]): number {
  const parts: number[] = [];
  if (temps.length >= 2) {
    const mean = temps.reduce((a, b) => a + b, 0) / temps.length;
    const sd = Math.sqrt(temps.reduce((a, t) => a + (t - mean) ** 2, 0) / temps.length);
    parts.push(clamp01(1 - sd / 4));
  }
  if (precs.length >= 2) {
    const wet = precs.filter((p) => p >= 0.1).length / precs.length;
    parts.push(Math.abs(wet - 0.5) * 2);
  }
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 1;
}

export function parseForecast(raw: RawResponse, requested: string[]): Forecast {
  const h = raw.hourly as Record<string, unknown>;
  const get = (v: string) => seriesByModel(h, v, requested);

  const temp = get("temperature_2m");
  const app = get("apparent_temperature");
  const hum = get("relative_humidity_2m");
  const pop = get("precipitation_probability");
  const prec = get("precipitation");
  const code = get("weather_code");
  const wind = get("wind_speed_10m");
  const gust = get("wind_gusts_10m");
  const dir = get("wind_direction_10m");
  const uv = get("uv_index");
  const day = get("is_day");

  const used = new Set<string>();
  const hourly: HourlyPoint[] = [];

  raw.hourly.time.forEach((time, i) => {
    const t = samplesAt(temp, i);
    const temperature = weightedMean(t);
    if (temperature === null) return; // ningún modelo llega a esta hora
    t.forEach((s) => used.add(s.model));

    const p = samplesAt(prec, i);
    const precipitation = weightedMean(p) ?? 0;
    const popSamples = samplesAt(pop, i);
    // Si ningún modelo da probabilidad, la estimamos con cuántos modelos ven lluvia.
    const precipitationProbability =
      weightedMean(popSamples) ??
      (p.length ? (p.filter((s) => s.value >= 0.1).length / p.length) * 100 : 0);

    hourly.push({
      time,
      temperature: round1(temperature),
      apparentTemperature: round1(weightedMean(samplesAt(app, i)) ?? temperature),
      humidity: Math.round(weightedMean(samplesAt(hum, i)) ?? 0),
      precipitationProbability: Math.round(precipitationProbability),
      precipitation: round1(precipitation),
      weatherCode: preferred(samplesAt(code, i)) ?? 0,
      windSpeed: round1(weightedMean(samplesAt(wind, i)) ?? 0),
      windGusts: round1(weightedMean(samplesAt(gust, i)) ?? 0),
      windDirection: Math.round(circularMean(samplesAt(dir, i)) ?? 0),
      uvIndex: round1(Math.max(0, weightedMean(samplesAt(uv, i)) ?? 0)),
      isDay: (preferred(samplesAt(day, i)) ?? 1) === 1,
      confidence:
        Math.round(
          confidenceOf(
            t.map((s) => s.value),
            p.map((s) => s.value),
          ) * 100,
        ) / 100,
      modelCount: t.length,
    });
  });

  const daily = buildDaily(hourly, raw);
  const current = buildCurrent(raw, requested, hourly);

  return {
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    models: requested.length ? requested.filter((m) => used.has(m)) : ["best_match"],
    fetchedAt: Date.now(),
    current,
    hourly,
    daily,
  };
}

/** Los diarios se calculan a partir de las horas ya mezcladas, para que cuadren. */
function buildDaily(hourly: HourlyPoint[], raw: RawResponse): DailyPoint[] {
  const byDate = new Map<string, HourlyPoint[]>();
  for (const p of hourly) {
    const d = p.time.slice(0, 10);
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d)!.push(p);
  }

  const dailyBlock = (raw.daily ?? { time: [] }) as Record<string, unknown> & {
    time: string[];
  };
  const pick = (v: string, i: number): string => {
    const direct = dailyBlock[v];
    if (Array.isArray(direct) && typeof direct[i] === "string") return direct[i];
    for (const [k, arr] of Object.entries(dailyBlock)) {
      if (k.startsWith(`${v}_`) && Array.isArray(arr) && typeof arr[i] === "string") {
        return arr[i];
      }
    }
    return "";
  };

  const out: DailyPoint[] = [];
  for (const [date, hours] of byDate) {
    if (hours.length < 12) continue; // día incompleto al final del horizonte
    const i = dailyBlock.time.indexOf(date);
    const max = (f: (p: HourlyPoint) => number) => Math.max(...hours.map(f));
    const min = (f: (p: HourlyPoint) => number) => Math.min(...hours.map(f));
    out.push({
      date,
      tempMax: max((p) => p.temperature),
      tempMin: min((p) => p.temperature),
      apparentMax: max((p) => p.apparentTemperature),
      apparentMin: min((p) => p.apparentTemperature),
      precipitationSum: round1(hours.reduce((a, p) => a + p.precipitation, 0)),
      precipitationProbabilityMax: max((p) => p.precipitationProbability),
      windSpeedMax: max((p) => p.windSpeed),
      windGustsMax: max((p) => p.windGusts),
      uvIndexMax: max((p) => p.uvIndex),
      weatherCode: dominantCode(hours),
      sunrise: i >= 0 ? pick("sunrise", i) : "",
      sunset: i >= 0 ? pick("sunset", i) : "",
      confidence:
        Math.round((hours.reduce((a, p) => a + p.confidence, 0) / hours.length) * 100) /
        100,
    });
  }
  return out;
}

/**
 * Código representativo del día: el más "severo" que se repita al menos 2 horas
 * durante el día (8-21 h). Así una sola hora de chubasco no marca todo el día.
 */
function dominantCode(hours: HourlyPoint[]): number {
  const daytime = hours.filter((p) => {
    const hh = Number(p.time.slice(11, 13));
    return hh >= 8 && hh <= 21;
  });
  const pool = daytime.length ? daytime : hours;
  const counts = new Map<number, number>();
  pool.forEach((p) => counts.set(p.weatherCode, (counts.get(p.weatherCode) ?? 0) + 1));
  const repeated = [...counts].filter(([, n]) => n >= 2).map(([c]) => c);
  const candidates = repeated.length ? repeated : [...counts.keys()];
  return Math.max(...candidates);
}

function buildCurrent(
  raw: RawResponse,
  requested: string[],
  hourly: HourlyPoint[],
): CurrentWeather {
  // Hora local del lugar en formato "YYYY-MM-DDTHH:00".
  const local = new Date(Date.now() + raw.utc_offset_seconds * 1000);
  const hourKey = local.toISOString().slice(0, 13) + ":00";
  const nowH = hourly.find((p) => p.time === hourKey) ?? hourly[0];

  const c = (raw.current ?? {}) as Record<string, unknown>;
  const cur = (v: string): number | null => {
    for (const m of requested) {
      const val = c[`${v}_${m}`];
      if (isNum(val)) return val;
    }
    return isNum(c[v]) ? (c[v] as number) : null;
  };

  return {
    time: typeof c.time === "string" ? c.time : (nowH?.time ?? ""),
    temperature: round1(cur("temperature_2m") ?? nowH?.temperature ?? 0),
    apparentTemperature: round1(
      cur("apparent_temperature") ?? nowH?.apparentTemperature ?? 0,
    ),
    humidity: Math.round(cur("relative_humidity_2m") ?? nowH?.humidity ?? 0),
    precipitation: round1(cur("precipitation") ?? nowH?.precipitation ?? 0),
    weatherCode: cur("weather_code") ?? nowH?.weatherCode ?? 0,
    windSpeed: round1(cur("wind_speed_10m") ?? nowH?.windSpeed ?? 0),
    windGusts: round1(cur("wind_gusts_10m") ?? nowH?.windGusts ?? 0),
    windDirection: Math.round(cur("wind_direction_10m") ?? nowH?.windDirection ?? 0),
    uvIndex: nowH?.uvIndex ?? 0,
    isDay: (cur("is_day") ?? (nowH?.isDay ? 1 : 0)) === 1,
  };
}
