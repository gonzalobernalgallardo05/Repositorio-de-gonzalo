/**
 * Temas de cielo: el fondo de la app cambia según el tiempo y la hora.
 * El hilo de datos meteorológicos debería traducir el código WMO de Open-Meteo
 * a uno de estos SkyKind (ver skyFromWmo más abajo como punto de partida).
 */
export type SkyKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog'

export interface SkyTheme {
  /** Colores del degradado de arriba a abajo. */
  gradient: [string, string, string]
  /** Color de acento para detalles (iconos, chips activos). */
  accent: string
  /** Color del texto principal sobre este cielo. */
  ink: string
  label: string
}

const day: Record<SkyKind, SkyTheme> = {
  clear: { gradient: ['#3a8dff', '#69b4ff', '#ffd59e'], accent: '#ffb23f', ink: '#ffffff', label: 'Despejado' },
  cloudy: { gradient: ['#6b88a8', '#94aac2', '#cfd9e4'], accent: '#e8eef5', ink: '#ffffff', label: 'Nublado' },
  rain: { gradient: ['#3b4f6b', '#5a7190', '#8ea3ba'], accent: '#7fd1ff', ink: '#ffffff', label: 'Lluvia' },
  storm: { gradient: ['#1f2437', '#3a3f5c', '#6b6a8a'], accent: '#ffe066', ink: '#ffffff', label: 'Tormenta' },
  snow: { gradient: ['#8fb3d9', '#c3d7ec', '#f2f6fb'], accent: '#5b8cc7', ink: '#14304f', label: 'Nieve' },
  fog: { gradient: ['#8a97a6', '#b2bcc6', '#dde2e7'], accent: '#ffffff', ink: '#1e2a36', label: 'Niebla' },
}

const night: Record<SkyKind, SkyTheme> = {
  clear: { gradient: ['#0b1026', '#1b2350', '#3d3a78'], accent: '#c9b8ff', ink: '#ffffff', label: 'Despejado' },
  cloudy: { gradient: ['#151a2b', '#2a3149', '#4a5370'], accent: '#a9b4d0', ink: '#ffffff', label: 'Nublado' },
  rain: { gradient: ['#0e1420', '#1d2a3d', '#34465e'], accent: '#7fd1ff', ink: '#ffffff', label: 'Lluvia' },
  storm: { gradient: ['#07080f', '#181a2c', '#33304d'], accent: '#ffe066', ink: '#ffffff', label: 'Tormenta' },
  snow: { gradient: ['#1c2940', '#3a4d6c', '#7489a8'], accent: '#dbe8ff', ink: '#ffffff', label: 'Nieve' },
  fog: { gradient: ['#1d2229', '#3a424c', '#5e6772'], accent: '#d0d6dd', ink: '#ffffff', label: 'Niebla' },
}

export function getSkyTheme(kind: SkyKind, isDay: boolean): SkyTheme {
  return (isDay ? day : night)[kind]
}

/** Traducción aproximada de códigos WMO (Open-Meteo `weather_code`) a SkyKind. */
export function skyFromWmo(code: number): SkyKind {
  if (code === 0 || code === 1) return 'clear'
  if (code === 2 || code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  return 'rain'
}

export const SKY_KINDS: SkyKind[] = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog']
