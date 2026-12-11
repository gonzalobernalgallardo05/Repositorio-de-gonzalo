/** Utilidades para elegir la franja "salgo a las… / vuelvo a las…" a partir de la hora local del lugar. */
import type { FranjaFuera } from './recommender.ts'

const pad = (n: number) => String(n).padStart(2, '0')

/** "2026-12-11T14:37" → { fecha: "2026-12-11", hora: 14 } */
export function partesHora(iso: string): { fecha: string; hora: number } {
  return { fecha: iso.slice(0, 10), hora: Number(iso.slice(11, 13)) }
}

/** Suma días a una fecha "YYYY-MM-DD" sin depender de la zona horaria del dispositivo. */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** Hora local del dispositivo en formato ISO sin zona, por si la previsión no trae la hora actual. */
export function ahoraLocal(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Construye la franja en que estarás fuera.
 * - `dia`: 0 hoy, 1 mañana (respecto a `ahora`, hora local del lugar).
 * - Si vuelves antes de la hora de salida (p. ej. sales 20 y vuelves 2), la vuelta es al día siguiente.
 * - Hoy, si ya has salido, la franja empieza en la hora actual: lo pasado no cuenta.
 *   Si incluso la vuelta ya pasó, devuelve `null`.
 */
export function construirFranja(ahora: string, dia: 0 | 1, salida: number, vuelta: number): FranjaFuera | null {
  const { fecha: hoy, hora: horaAhora } = partesHora(ahora)
  const fecha = sumarDias(hoy, dia)
  const fechaVuelta = vuelta <= salida ? sumarDias(fecha, 1) : fecha
  let inicio = `${fecha}T${pad(salida)}:00`
  const fin = `${fechaVuelta}T${pad(vuelta)}:00`
  if (dia === 0) {
    const actual = `${hoy}T${pad(horaAhora)}:00`
    if (fin <= actual) return null
    if (inicio < actual) inicio = actual
  }
  return { inicio, fin }
}
