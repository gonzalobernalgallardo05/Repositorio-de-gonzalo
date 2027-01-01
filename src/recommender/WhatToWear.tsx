import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { fadeUp, pressable, spring } from '@/animations'
import { GlassCard } from '@/components'
import { ahoraLocal, construirFranja, partesHora } from './franja.ts'
import {
  horasEnFranja,
  recomendar,
  type Desplazamiento,
  type Estilo,
  type HourlyWeather,
  type PerfilTermico,
  type Preferencias,
} from './recommender.ts'
import './WhatToWear.css'

interface Props {
  /** Previsión horaria (forecast.hourly). */
  hourly: HourlyWeather[]
  /** Hora local actual del lugar (forecast.current.time). Si falta, se usa la del dispositivo. */
  now?: string
}

interface Ajustes extends Preferencias {
  salida: number
  vuelta: number
}

const CLAVE = 'zalo.queLlevar.v1'
/** [SUPOSICIÓN] Por defecto: sales a las 8 y vuelves a las 20. */
const POR_DEFECTO: Ajustes = { salida: 8, vuelta: 20, estilo: 'arreglado', perfilTermico: 'normal', desplazamiento: 'andando' }

function cargarAjustes(): Ajustes {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Ajustes>
    return { ...POR_DEFECTO, ...guardado }
  } catch {
    return POR_DEFECTO
  }
}

const ESTILOS: { valor: Estilo; emoji: string; texto: string }[] = [
  { valor: 'arreglado', emoji: '👔', texto: 'Arreglado' },
  { valor: 'deportivo', emoji: '🏃', texto: 'Deportivo' },
]
const PERFILES: { valor: PerfilTermico; emoji: string; texto: string }[] = [
  { valor: 'friolero', emoji: '🥶', texto: 'Friolero' },
  { valor: 'normal', emoji: '🙂', texto: 'Normal' },
  { valor: 'caluroso', emoji: '🥵', texto: 'Caluroso' },
]
const DESPLAZAMIENTOS: { valor: Desplazamiento; emoji: string; texto: string }[] = [
  { valor: 'andando', emoji: '🚶', texto: 'Andando' },
  { valor: 'bici', emoji: '🚲', texto: 'Bici' },
  { valor: 'transporte', emoji: '🚌', texto: 'Transporte' },
  { valor: 'coche', emoji: '🚗', texto: 'Coche' },
]
const NIVELES = ['Mucho calor', 'Calor', 'Templado', 'Fresco', 'Frío', 'Mucho frío', 'Frío extremo']
const COLORES_NIVEL = ['#ff6b3d', '#ffa53d', '#ffd66b', '#9fe3c4', '#7cc4ff', '#5a8dff', '#9b7bff']

const hh = (h: number) => `${String(h % 24).padStart(2, '0')}:00`

/** Botones de opción única con fondo animado. */
function Segmentado<T extends string | number>({
  id,
  opciones,
  valor,
  onChange,
  etiqueta,
}: {
  id: string
  opciones: { valor: T; emoji?: string; texto: string }[]
  valor: T
  onChange: (v: T) => void
  etiqueta: string
}) {
  return (
    <div className="wtw-seg" role="radiogroup" aria-label={etiqueta}>
      {opciones.map((o) => (
        <motion.button
          key={String(o.valor)}
          type="button"
          role="radio"
          aria-checked={o.valor === valor}
          className="wtw-seg__opt"
          onClick={() => onChange(o.valor)}
          {...pressable}
        >
          {o.valor === valor && <motion.span layoutId={`${id}-activo`} className="wtw-seg__bg" transition={spring.snappy} />}
          <span className="wtw-seg__txt">
            {o.emoji && <span aria-hidden>{o.emoji} </span>}
            {o.texto}
          </span>
        </motion.button>
      ))}
    </div>
  )
}

export function WhatToWear({ hourly, now }: Props) {
  const [ajustes, setAjustes] = useState<Ajustes>(cargarAjustes)
  // Si hoy ya has vuelto a casa, empieza mostrando mañana.
  const [dia, setDia] = useState<0 | 1>(() =>
    construirFranja(now ?? ahoraLocal(), 0, ajustes.salida, ajustes.vuelta) ? 0 : 1,
  )
  const [abierto, setAbierto] = useState<string | null>(null)
  const [verAjustes, setVerAjustes] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(ajustes))
    } catch {
      /* modo privado: no se guardan */
    }
  }, [ajustes])

  const cambiar = (parcial: Partial<Ajustes>) => setAjustes((a) => ({ ...a, ...parcial }))
  const ahora = now ?? ahoraLocal()

  const { resultado, horas, error } = useMemo(() => {
    const franja = construirFranja(ahora, dia, ajustes.salida, ajustes.vuelta)
    if (!franja) return { resultado: null, horas: [], error: 'Hoy ya has vuelto a casa. Mira la recomendación de mañana.' }
    try {
      return { resultado: recomendar(hourly, franja, ajustes), horas: horasEnFranja(hourly, franja), error: null }
    } catch {
      return { resultado: null, horas: [], error: 'La previsión todavía no llega a esas horas.' }
    }
  }, [hourly, ahora, dia, ajustes])

  const temps = horas.map((h) => h.apparentTemperature)
  const tMin = Math.min(...temps)
  const tMax = Math.max(...temps)

  return (
    <GlassCard className="wtw">
      <div className="wtw__head">
        <h2 className="section-title">Qué llevar {dia === 0 ? 'hoy' : 'mañana'}</h2>
        <Segmentado
          id="wtw-dia"
          etiqueta="Día"
          valor={dia}
          onChange={setDia}
          opciones={[
            { valor: 0, texto: 'Hoy' },
            { valor: 1, texto: 'Mañana' },
          ]}
        />
      </div>

      {/* Franja: salgo / vuelvo */}
      <div className="wtw-franja">
        <label className="wtw-franja__ctl">
          <span>
            Salgo a las <strong>{hh(ajustes.salida)}</strong>
          </span>
          <input type="range" min={0} max={23} value={ajustes.salida} onChange={(e) => cambiar({ salida: Number(e.target.value) })} />
        </label>
        <label className="wtw-franja__ctl">
          <span>
            Vuelvo a las <strong>{hh(ajustes.vuelta)}</strong>
            {ajustes.vuelta <= ajustes.salida && <em> (del día siguiente)</em>}
          </span>
          <input type="range" min={0} max={23} value={ajustes.vuelta} onChange={(e) => cambiar({ vuelta: Number(e.target.value) })} />
        </label>
      </div>

      {/* Mini línea temporal de las horas que estarás fuera */}
      {horas.length > 0 && (
        <div className="wtw-timeline" aria-hidden>
          {horas.map((h) => {
            const alto = tMax === tMin ? 0.6 : 0.25 + (0.75 * (h.apparentTemperature - tMin)) / (tMax - tMin)
            return (
              <div key={h.time} className="wtw-timeline__col" title={`${h.time.slice(11, 16)} · ${Math.round(h.apparentTemperature)}° · ${h.precipitationProbability}% lluvia`}>
                <span className="wtw-timeline__t">{Math.round(h.apparentTemperature)}°</span>
                <motion.span
                  className="wtw-timeline__bar"
                  initial={false}
                  animate={{ scaleY: alto }}
                  transition={spring.gentle}
                  style={{ opacity: 0.45 + 0.55 * alto }}
                />
                <span className="wtw-timeline__rain" style={{ opacity: h.precipitationProbability / 100 }}>
                  💧
                </span>
                <span className="wtw-timeline__h">{partesHora(h.time).hora}</span>
              </div>
            )
          })}
        </div>
      )}

      <AnimatePresence mode="wait">
        {error || !resultado ? (
          <motion.p key="error" className="muted" variants={fadeUp} initial="hidden" animate="show" exit="exit">
            {error}
          </motion.p>
        ) : (
          <motion.div key={`${dia}`} variants={fadeUp} initial="hidden" animate="show" exit="exit">
            <motion.p key={resultado.clima} className="wtw__titular" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {resultado.clima}
            </motion.p>

            {/* Nivel de abrigo */}
            <div className="wtw-nivel" role="meter" aria-valuemin={0} aria-valuemax={6} aria-valuenow={resultado.nivelAbrigo} aria-label="Nivel de abrigo">
              {NIVELES.map((n, i) => (
                <span key={n} className="wtw-nivel__seg" style={{ background: COLORES_NIVEL[i] }}>
                  {i === resultado.nivelAbrigo && <motion.span layoutId="wtw-nivel-marca" className="wtw-nivel__marca" transition={spring.snappy} />}
                </span>
              ))}
            </div>
            <p className="wtw-nivel__txt">Nivel de abrigo: {NIVELES[resultado.nivelAbrigo].toLowerCase()}</p>

            <AnimatePresence>
              {resultado.avisos.map((a) => (
                <motion.p key={a} className="wtw-aviso" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  ⚠️ {a}
                </motion.p>
              ))}
            </AnimatePresence>

            <p className="wtw__desc">{resultado.tiempo}</p>

            <div className="wtw-estilo">
              <Segmentado id="wtw-estilo" etiqueta="Estilo de ropa" opciones={ESTILOS} valor={ajustes.estilo ?? 'arreglado'} onChange={(v) => cambiar({ estilo: v })} />
            </div>

            <ul className="wtw-lista">
              <AnimatePresence initial={false}>
                {resultado.recomendaciones.map((r) => (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={spring.gentle}
                    className={`wtw-item wtw-item--${r.prioridad}`}
                  >
                    <motion.button
                      type="button"
                      className="wtw-item__btn"
                      aria-expanded={abierto === r.id}
                      onClick={() => setAbierto((a) => (a === r.id ? null : r.id))}
                      {...pressable}
                    >
                      <span className="wtw-item__emoji" aria-hidden>
                        {r.emoji}
                      </span>
                      <span className="wtw-item__nombre">
                        {r.nombre}
                        {r.alternativas && <span className="wtw-item__alt">o {r.alternativas.join(' · ').toLowerCase()}</span>}
                      </span>
                      {r.prioridad === 'imprescindible' && <span className="wtw-item__tag">Imprescindible</span>}
                      {r.prioridad === 'opcional' && <span className="wtw-item__tag wtw-item__tag--soft">Por si acaso</span>}
                    </motion.button>
                    <AnimatePresence initial={false}>
                      {abierto === r.id && (
                        <motion.p className="wtw-item__motivo" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                          {r.motivo}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preferencias */}
      <motion.button type="button" className="wtw-ajustes__toggle" aria-expanded={verAjustes} onClick={() => setVerAjustes((v) => !v)} {...pressable}>
        {verAjustes ? 'Ocultar mis preferencias' : '⚙️ Mis preferencias'}
      </motion.button>
      <AnimatePresence initial={false}>
        {verAjustes && (
          <motion.div className="wtw-ajustes" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <p className="wtw-ajustes__label">Cómo llevas el frío</p>
            <Segmentado id="wtw-perfil" etiqueta="Perfil térmico" opciones={PERFILES} valor={ajustes.perfilTermico ?? 'normal'} onChange={(v) => cambiar({ perfilTermico: v })} />
            <p className="wtw-ajustes__label">Cómo te mueves</p>
            <Segmentado id="wtw-desp" etiqueta="Desplazamiento" opciones={DESPLAZAMIENTOS} valor={ajustes.desplazamiento ?? 'andando'} onChange={(v) => cambiar({ desplazamiento: v })} />
            <label className="wtw-check">
              <input type="checkbox" checked={!!ajustes.pielSensible} onChange={(e) => cambiar({ pielSensible: e.target.checked })} />
              Piel sensible al sol
            </label>
            <label className="wtw-check">
              <input type="checkbox" checked={!!ajustes.prefiereChubasquero} onChange={(e) => cambiar({ prefiereChubasquero: e.target.checked })} />
              Prefiero chubasquero a paraguas
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  )
}
