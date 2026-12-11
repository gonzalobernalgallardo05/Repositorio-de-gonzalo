import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { pressable, stagger } from '@/animations'
import { AnimatedNumber, GlassCard, SkyBackground } from '@/components'
import { UpdatePrompt } from '@/pwa/UpdatePrompt'
import { getSkyTheme, SKY_KINDS, type SkyKind } from '@/theme/sky'
import './App.css'

// DATOS DE EJEMPLO: se sustituirán por la previsión real (src/weather) y el recomendador (src/recommender).
const DEMO_TEMP: Record<SkyKind, number> = { clear: 24, cloudy: 17, rain: 12, storm: 15, snow: -2, fog: 8 }

export function App() {
  const [kind, setKind] = useState<SkyKind>('clear')
  const [isDay, setIsDay] = useState(true)
  const theme = getSkyTheme(kind, isDay)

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
        <GlassCard className="hero">
          <p className="hero__place">Tu ubicación</p>
          <p className="hero__temp">
            <AnimatedNumber value={DEMO_TEMP[kind]} />
            <span className="hero__unit">°</span>
          </p>
          <p className="hero__label">{theme.label}</p>
          <p className="hero__note">Datos de ejemplo</p>
        </GlassCard>

        <GlassCard>
          <h2 className="section-title">Prueba los cielos</h2>
          <div className="chips" role="radiogroup" aria-label="Tipo de cielo">
            {SKY_KINDS.map((k) => (
              <motion.button
                key={k}
                role="radio"
                aria-checked={k === kind}
                className="chip"
                onClick={() => setKind(k)}
                {...pressable}
              >
                {k === kind && <motion.span layoutId="chip-active" className="chip__bg" />}
                <span className="chip__text">{getSkyTheme(k, isDay).label}</span>
              </motion.button>
            ))}
          </div>
          <motion.button className="toggle" onClick={() => setIsDay((d) => !d)} {...pressable}>
            {isDay ? 'Ver de noche' : 'Ver de día'}
          </motion.button>
        </GlassCard>

        <GlassCard>
          <h2 className="section-title">Qué llevar hoy</h2>
          <p className="muted">Aquí aparecerá la recomendación de ropa según la previsión de tus horas fuera.</p>
        </GlassCard>
      </motion.main>

      <UpdatePrompt />
    </>
  )
}
