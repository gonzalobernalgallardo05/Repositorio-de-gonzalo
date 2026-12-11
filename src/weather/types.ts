/** Unidades: temperatura °C, precipitación mm, viento km/h, probabilidad %, humedad %. */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Place extends Coordinates {
  name: string;
  /** Provincia / región / país, para mostrar debajo del nombre. */
  detail?: string;
  timezone?: string;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  windGusts: number;
  windDirection: number;
  uvIndex: number;
  isDay: boolean;
}

export interface HourlyPoint {
  /** Hora local del lugar, ISO sin zona: "2026-12-11T14:00". */
  time: string;
  temperature: number;
  apparentTemperature: number;
  /** % (0-100). */
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  windGusts: number;
  windDirection: number;
  uvIndex: number;
  humidity: number;
  isDay: boolean;
  /**
   * Fiabilidad 0-1 según cuánto coinciden los modelos en esa hora
   * (1 = todos dicen lo mismo). Sin varios modelos disponibles vale 1.
   */
  confidence: number;
  /** Número de modelos que han aportado datos a esa hora. */
  modelCount: number;
}

export interface DailyPoint {
  /** Fecha local "2026-12-11". */
  date: string;
  tempMax: number;
  tempMin: number;
  apparentMax: number;
  apparentMin: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  windGustsMax: number;
  uvIndexMax: number;
  weatherCode: number;
  sunrise: string;
  sunset: string;
  confidence: number;
}

export interface Forecast {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  /** Modelos que respondieron, p. ej. ["best_match", "ecmwf_ifs"]. */
  models: string[];
  fetchedAt: number;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export type ForecastStatus = "idle" | "locating" | "loading" | "ready" | "error";
