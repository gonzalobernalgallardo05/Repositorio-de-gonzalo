import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { fadeUp, pressable, stagger } from '@/animations'
import { AnimatedNumber, GlassCard, SkyBackground } from '@/components'
import { UpdatePrompt } from '@/pwa/UpdatePrompt'
import { WhatToWear } from '@/recommender'
import { getSkyTheme, skyFromWmo } from '@/theme/sky'
import { describeUv, describeWeather, upcomingHours, useForecast, useGeolocation, windDirectionLabel, type WeatherIcon } from '@/weather'
import './App.css'

const hourLabel = (iso: string) => iso.slice(11, 13) + ' h'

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
const icono = (code: number, isDay: boolean) => ICONOS[describeWeather(code).icon][isDay ? 'day' : 'night']

export function App() {
  const { place, status: geoStatus, following, locate } = useGeolocation()
  const { data, status, error, refresh } = useForecast(place)

  const current = data?.current
  const kind = current ? skyFromWmo(current.weatherCode) : 'cloudy'
  const isDay = current?.isDay ?? true
  const theme = getSkyTheme(kind, isDay)
  const today = data?.daily[0]
  const hours = useMemo(() => (data ? upcomingHours(data, 12) : []), [data])

  // El tema del cielo también tiñe el texto, el acento y la barra del navegador.
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--sky-ink', theme.ink)
    root.style.setProperty('--sky-accent', theme.accent)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.gradient[0])
  }, [theme])

  return (
    <>
      <SkyBackground theme={theme} id={`${kind}-${isDay}`} />

      <motion.main className="app" variants={stagger()} initial="hidden" animate="show">
        <GlassCard className="hero" aria-busy={!current}>
          <p className="hero__place">{place.name}</p>
          {place.detail && !place.detail.startsWith('±') && <p className="hero__detail">{place.detail}</p>}
          {current ? (
            <>
              <div className="hero__main">
                <motion.span
                  key={current.weatherCode}
                  className="hero__icon"
                  aria-hidden
                  initial={{ scale: 0.6, rotate: -15, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                >
                  {icono(current.weatherCode, isDay)}
                </motion.span>
                <p className="hero__temp">
                  <AnimatedNumber value={current.temperature} />
                  <span className="hero__unit">°</span>
                </p>
              </div>
              <p className="hero__label">{describeWeather(current.weatherCode).label}</p>
              <p className="hero__meta">
                Sensación <AnimatedNumber value={current.apparentTemperature} />°
                {today && (
                  <>
                    {' · '}
                    <span className="hero__max">↑<AnimatedNumber value={today.tempMax} />°</span>{' '}
                    <span className="hero__min">↓<AnimatedNumber value={today.tempMin} />°</span>
                  </>
                )}
              </p>

              <ul className="stats" aria-label="Condiciones actuales">
                <li className="stat">
                  <span className="stat__icon" aria-hidden>💧</span>
                  <span className="stat__value">
                    <AnimatedNumber value={current.humidity} />%
                  </span>
                  <span className="stat__label">Humedad</span>
                </li>
                <li className="stat">
                  <span className="stat__icon" aria-hidden>💨</span>
                  <span className="stat__value">
                    <AnimatedNumber value={current.windSpeed} />
                    <small> km/h</small>
                  </span>
                  <span className="stat__label">Viento {windDirectionLabel(current.windDirection)}</span>
                </li>
                <li className="stat">
                  <span className="stat__icon" aria-hidden>🌂</span>
                  <span className="stat__value">{today ? Math.round(today.precipitationProbabilityMax) : 0}%</span>
                  <span className="stat__label">Lluvia hoy</span>
                </li>
                <li className="stat">
                  <span className="stat__icon" aria-hidden>{isDay ? '🕶️' : '✨'}</span>
                  <span className="stat__value">{Math.round(current.uvIndex)}</span>
                  <span className="stat__label">UV {describeUv(current.uvIndex).level.toLowerCase()}</span>
                </li>
              </ul>
            </>
          ) : (
            <p className="hero__label">{status === 'error' ? 'No se pudo cargar la previsión' : 'Cargando previsión…'}</p>
          )}

          <div className="hero__actions">
            {!following && (
              <motion.button className="pill" onClick={locate} {...pressable}>
                Usar mi ubicación
              </motion.button>
            )}
            {status === 'error' && (
              <motion.button className="pill" onClick={refresh} {...pressable}>
                Reintentar
              </motion.button>
            )}
          </div>
          <AnimatePresence>
            {geoStatus === 'denied' && (
              <motion.p className="hero__note" variants={fadeUp} initial="hidden" animate="show" exit="exit">
                Sin permiso de ubicación: mostrando {place.name}.
              </motion.p>
            )}
            {error && status !== 'error' && (
              <motion.p className="hero__note" variants={fadeUp} initial="hidden" animate="show" exit="exit">
                Sin conexión: mostrando la última previsión guardada.
              </motion.p>
            )}
          </AnimatePresence>
        </GlassCard>

        {hours.length > 0 && (
          <GlassCard>
            <h2 className="section-title">Próximas horas</h2>
            <ol className="hours">
              {hours.map((h) => (
                <li key={h.time} className="hour">
                  <span className="hour__time">{hourLabel(h.time)}</span>
                  <span className="hour__icon" aria-hidden>{icono(h.weatherCode, h.isDay)}</span>
                  <span className="hour__temp">{Math.round(h.temperature)}°</span>
                  <span className="hour__rain">{h.precipitationProbability >= 10 ? `${Math.round(h.precipitationProbability)}%` : ' '}</span>
                </li>
              ))}
            </ol>
          </GlassCard>
        )}

        {data && <WhatToWear hourly={data.hourly} now={data.current.time} />}
      </motion.main>

      <UpdatePrompt />
    </>
  )
}
