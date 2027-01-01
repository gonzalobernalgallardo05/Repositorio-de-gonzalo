import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { spring } from '@/animations'
import { GlassCard } from '@/components'
import { weatherEmoji } from '@/theme/weatherEmoji'
import { describeUv, describeWeather, type DailyPoint, type Forecast, type HourlyPoint } from '@/weather'
import {
  barraTemperatura,
  colorTemperatura,
  diasDeLaSemana,
  fechaCorta,
  fiabilidad,
  horaActual,
  horasDelDia,
  nombreDia,
} from './semana.ts'
import './WeekForecast.css'

/** Previsión de siete días: una fila por día que se despliega con sus horas y detalles. */
export function WeekForecast({ forecast }: { forecast: Forecast }) {
  const [abierto, setAbierto] = useState<string | null>(null)
  const ahora = horaActual(forecast)
  const hoy = ahora.slice(0, 10)
  const semana = diasDeLaSemana(forecast.daily, hoy)
  if (!semana.length) return null

  return (
    <GlassCard className="week">
      <h2 className="section-title">Esta semana</h2>
      <div className="week__cols" aria-hidden>
        <span className="week-day__min">Mín.</span>
        <span className="week-day__max">Máx.</span>
      </div>
      <ol className="week__list">
        {semana.map((d) => {
          const activo = abierto === d.date
          const barra = barraTemperatura(d, semana)
          const lluvia = Math.round(d.precipitationProbabilityMax)
          return (
            <li key={d.date} className={`week-day ${activo ? 'week-day--open' : ''}`}>
              <motion.button
                type="button"
                className="week-day__btn"
                aria-expanded={activo}
                onClick={() => setAbierto(activo ? null : d.date)}
                whileTap={{ scale: 0.98 }}
                transition={spring.snappy}
              >
                <span className="week-day__name">
                  {nombreDia(d.date, hoy)}
                  <small>{fechaCorta(d.date)}</small>
                </span>
                <span className="week-day__sky">
                  <span role="img" aria-label={describeWeather(d.weatherCode).label}>
                    {weatherEmoji(d.weatherCode)}
                  </span>
                  {lluvia >= 10 && (
                    <small>
                      <span className="sr-only">Lluvia </span>
                      {lluvia}%
                    </small>
                  )}
                </span>
                <span className="week-day__min">
                  <span className="sr-only">Mínima </span>
                  {Math.round(d.tempMin)}°
                </span>
                <span className="week-day__track" aria-hidden>
                  <motion.span
                    className="week-day__bar"
                    initial={false}
                    animate={{ left: `${barra.left}%`, right: `${barra.right}%` }}
                    transition={spring.gentle}
                    style={{
                      background: `linear-gradient(90deg, ${colorTemperatura(d.tempMin)}, ${colorTemperatura(d.tempMax)})`,
                    }}
                  />
                </span>
                <span className="week-day__max">
                  <span className="sr-only">Máxima </span>
                  {Math.round(d.tempMax)}°
                </span>
                <motion.span className="week-day__chevron" aria-hidden animate={{ rotate: activo ? 180 : 0 }} transition={spring.snappy}>
                  ▾
                </motion.span>
              </motion.button>
              <AnimatePresence initial={false}>
                {activo && (
                  <motion.div
                    className="week-day__panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={spring.gentle}
                  >
                    <Detalle dia={d} horas={horasDelDia(forecast.hourly, d.date, ahora)} fiable={fiabilidad(d, forecast.hourly)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ol>
    </GlassCard>
  )
}

function Detalle({ dia, horas, fiable }: { dia: DailyPoint; horas: HourlyPoint[]; fiable: string | null }) {
  const colocada = useRef(false)
  // La tira empieza a las 8 h; la madrugada queda a la izquierda, deslizando.
  const colocar = (el: HTMLOListElement | null) => {
    if (!el || colocada.current) return
    colocada.current = true
    const ocho = el.querySelector<HTMLElement>('[data-hora="08"]')
    const primera = el.firstElementChild as HTMLElement | null
    if (ocho && primera) el.scrollLeft = ocho.offsetLeft - primera.offsetLeft
  }
  const mm = dia.precipitationSum.toLocaleString('es-ES', { maximumFractionDigits: 1 })
  const datos = [
    { icono: '☔', nombre: 'Lluvia', valor: `${mm} mm` },
    { icono: '💨', nombre: 'Viento máx.', valor: `${Math.round(dia.windSpeedMax)} km/h` },
    { icono: '🕶️', nombre: 'UV máx.', valor: `${Math.round(dia.uvIndexMax)} ${describeUv(dia.uvIndexMax).level.toLowerCase()}` },
    dia.sunrise && { icono: '🌅', nombre: 'Amanece', valor: dia.sunrise.slice(11, 16) },
    dia.sunset && { icono: '🌇', nombre: 'Anochece', valor: dia.sunset.slice(11, 16) },
    fiable && { icono: '🎯', nombre: 'Fiabilidad', valor: fiable },
  ].filter((x) => !!x)

  return (
    <div className="week-detail">
      <p className="week-detail__label">{describeWeather(dia.weatherCode).label}</p>
      <ol className="hours" ref={colocar} tabIndex={0} aria-label="Hora a hora">
        {horas.map((h) => (
          <li key={h.time} className="hour" data-hora={h.time.slice(11, 13)}>
            <span className="hour__time">{h.time.slice(11, 13)} h</span>
            <span className="hour__icon" aria-hidden>{weatherEmoji(h.weatherCode, h.isDay)}</span>
            <span className="hour__temp">{Math.round(h.temperature)}°</span>
            <span className="hour__rain">{h.precipitationProbability >= 10 ? `${Math.round(h.precipitationProbability)}%` : ' '}</span>
          </li>
        ))}
      </ol>
      <dl className="week-detail__data">
        {datos.map((x) => (
          <div key={x.nombre}>
            <dt>
              <span aria-hidden>{x.icono} </span>
              {x.nombre}
            </dt>
            <dd>{x.valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
