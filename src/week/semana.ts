/** Cálculos del apartado "Esta semana" (sin interfaz, para poder probarlos). */
import type { DailyPoint, Forecast, HourlyPoint } from '../weather/types.ts'

export const DIAS_SEMANA = 7

/** Fecha y hora locales del lugar: "2026-12-11T14:00". */
export function horaActual(f: Pick<Forecast, 'utcOffsetSeconds'>, ahora = Date.now()): string {
  return new Date(ahora + f.utcOffsetSeconds * 1000).toISOString().slice(0, 13) + ':00'
}

/** Siete días desde hoy. Descarta los ya pasados si la previsión guardada es antigua. */
export function diasDeLaSemana(daily: DailyPoint[], hoy: string): DailyPoint[] {
  return daily.filter((d) => d.date >= hoy).slice(0, DIAS_SEMANA)
}

/** Horas de un día; las de hoy, solo desde la hora actual. */
export function horasDelDia(hourly: HourlyPoint[], fecha: string, desde: string): HourlyPoint[] {
  return hourly.filter((h) => h.time.startsWith(fecha) && h.time >= desde)
}

const formato = (fecha: string, opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' }).format(new Date(`${fecha}T12:00:00Z`))

/** "Hoy", "Mañana" o "Lunes". */
export function nombreDia(fecha: string, hoy: string): string {
  const dias = Math.round((Date.parse(fecha) - Date.parse(hoy)) / 86_400_000)
  if (dias === 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  const n = formato(fecha, { weekday: 'long' })
  return n[0].toUpperCase() + n.slice(1)
}

/** "11 dic" */
export const fechaCorta = (fecha: string) => formato(fecha, { day: 'numeric', month: 'short' })

/** Posición (en %) de la barra de un día dentro del rango de temperaturas de la semana. */
export function barraTemperatura(d: DailyPoint, semana: DailyPoint[]): { left: number; right: number } {
  const min = Math.min(...semana.map((x) => x.tempMin))
  const max = Math.max(...semana.map((x) => x.tempMax))
  const rango = max - min
  if (rango === 0) return { left: 0, right: 0 }
  return { left: ((d.tempMin - min) / rango) * 100, right: ((max - d.tempMax) / rango) * 100 }
}

const COLORES: [hasta: number, color: string][] = [
  [0, '#9b7bff'],
  [7, '#5a8dff'],
  [13, '#7cc4ff'],
  [19, '#9fe3c4'],
  [25, '#ffd66b'],
  [31, '#ffa53d'],
]
/** Color de una temperatura: de violeta (helada) a rojo (mucho calor). */
export const colorTemperatura = (t: number) => COLORES.find(([hasta]) => t < hasta)?.[1] ?? '#ff6b3d'

/** Cuánto coinciden los modelos ese día; null si solo hay uno y no se puede comparar. */
export function fiabilidad(d: DailyPoint, hourly: HourlyPoint[]): 'Alta' | 'Media' | 'Baja' | null {
  const horas = hourly.filter((h) => h.time.startsWith(d.date))
  if (horas.filter((h) => h.modelCount >= 2).length < horas.length / 2) return null
  return d.confidence >= 0.75 ? 'Alta' : d.confidence >= 0.5 ? 'Media' : 'Baja'
}
