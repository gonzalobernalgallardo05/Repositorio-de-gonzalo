import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { fadeUp, pressable, stagger } from '@/animations'
import { AnimatedNumber, GlassCard, SkyBackground } from '@/components'
import { UpdatePrompt } from '@/pwa/UpdatePrompt'
import { getSkyTheme, skyFromWmo } from '@/theme/sky'
import { describeWeather, upcomingHours, useForecast, useGeolocation } from '@/weather'
import './App.css'

const hourLabel = (iso: string) => iso.slice(11, 13) + ' h'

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
              <p className="hero__temp">
                <AnimatedNumber value={current.temperature} />
                <span className="hero__unit">°</span>
              </p>
              <p className="hero__label">{describeWeather(current.weatherCode).label}</p>
              <p className="hero__meta">
                Sensación <AnimatedNumber value={current.apparentTemperature} />°
                {today && (
                  <>
                    {' · '}Máx <AnimatedNumber value={today.tempMax} />° · Mín <AnimatedNumber value={today.tempMin} />°
                  </>
                )}
              </p>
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
                  <span className="hour__temp">{Math.round(h.temperature)}°</span>
                  <span className="hour__rain">{h.precipitationProbability >= 10 ? `${Math.round(h.precipitationProbability)}%` : ' '}</span>
                </li>
              ))}
            </ol>
          </GlassCard>
        )}

        <GlassCard>
          <h2 className="section-title">Qué llevar hoy</h2>
          <p className="muted">Aquí aparecerá la recomendación de ropa según la previsión de tus horas fuera.</p>
        </GlassCard>
      </motion.main>

      <UpdatePrompt />
    </>
  )
}
