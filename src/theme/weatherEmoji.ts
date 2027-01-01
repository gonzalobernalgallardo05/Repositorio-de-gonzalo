import { describeWeather, type WeatherIcon } from '@/weather'

const ICONOS: Record<WeatherIcon, { day: string; night: string }> = {
  clear: { day: '☀️', night: '🌙' },
  'partly-cloudy': { day: '⛅', night: '☁️' },
  cloudy: { day: '☁️', night: '☁️' },
  fog: { day: '🌫️', night: '🌫️' },
  drizzle: { day: '🌦️', night: '🌧️' },
  rain: { day: '🌧️', night: '🌧️' },
  'freezing-rain': { day: '🧊', night: '🧊' },
  snow: { day: '❄️', night: '❄️' },
  showers: { day: '🌦️', night: '🌧️' },
  thunderstorm: { day: '⛈️', night: '⛈️' },
}

/** Emoji de un código WMO, según sea de día o de noche. */
export const weatherEmoji = (code: number, isDay = true) => ICONOS[describeWeather(code).icon][isDay ? 'day' : 'night']
