/** Códigos WMO que devuelve Open-Meteo, con texto en español y un icono genérico. */

export type WeatherIcon =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "freezing-rain"
  | "snow"
  | "showers"
  | "thunderstorm";

interface CodeInfo {
  label: string;
  icon: WeatherIcon;
}

const CODES: Record<number, CodeInfo> = {
  0: { label: "Despejado", icon: "clear" },
  1: { label: "Mayormente despejado", icon: "clear" },
  2: { label: "Parcialmente nublado", icon: "partly-cloudy" },
  3: { label: "Nublado", icon: "cloudy" },
  45: { label: "Niebla", icon: "fog" },
  48: { label: "Niebla con escarcha", icon: "fog" },
  51: { label: "Llovizna débil", icon: "drizzle" },
  53: { label: "Llovizna", icon: "drizzle" },
  55: { label: "Llovizna intensa", icon: "drizzle" },
  56: { label: "Llovizna helada", icon: "freezing-rain" },
  57: { label: "Llovizna helada intensa", icon: "freezing-rain" },
  61: { label: "Lluvia débil", icon: "rain" },
  63: { label: "Lluvia", icon: "rain" },
  65: { label: "Lluvia fuerte", icon: "rain" },
  66: { label: "Lluvia helada", icon: "freezing-rain" },
  67: { label: "Lluvia helada fuerte", icon: "freezing-rain" },
  71: { label: "Nevada débil", icon: "snow" },
  73: { label: "Nevada", icon: "snow" },
  75: { label: "Nevada fuerte", icon: "snow" },
  77: { label: "Granizo fino", icon: "snow" },
  80: { label: "Chubascos débiles", icon: "showers" },
  81: { label: "Chubascos", icon: "showers" },
  82: { label: "Chubascos fuertes", icon: "showers" },
  85: { label: "Chubascos de nieve", icon: "snow" },
  86: { label: "Chubascos de nieve fuertes", icon: "snow" },
  95: { label: "Tormenta", icon: "thunderstorm" },
  96: { label: "Tormenta con granizo", icon: "thunderstorm" },
  99: { label: "Tormenta con granizo fuerte", icon: "thunderstorm" },
};

export function describeWeather(code: number): CodeInfo {
  return CODES[code] ?? { label: "Desconocido", icon: "cloudy" };
}

/** Nivel de UV según la OMS, con el consejo corto. */
export function describeUv(uv: number): { level: string; advice: string } {
  if (uv < 3) return { level: "Bajo", advice: "Sin protección especial" };
  if (uv < 6) return { level: "Moderado", advice: "Gafas de sol y crema" };
  if (uv < 8) return { level: "Alto", advice: "Crema, gorra y busca sombra a mediodía" };
  if (uv < 11) return { level: "Muy alto", advice: "Evita el sol de 12 a 17 h" };
  return { level: "Extremo", advice: "Evita el sol, protección total" };
}

const DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

/** 225 → "SO". Indica de dónde viene el viento. */
export function windDirectionLabel(deg: number): string {
  return DIRS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}
