import { AnimatePresence, motion } from 'motion/react'
import { duration } from '@/animations'
import type { SkyTheme } from '@/theme/sky'
import './SkyBackground.css'

/**
 * Fondo a pantalla completa. Al cambiar de tema, el cielo nuevo aparece
 * fundiéndose sobre el anterior, y unas "nubes de luz" flotan despacio.
 */
export function SkyBackground({ theme, id }: { theme: SkyTheme; id: string }) {
  const [top, mid, bottom] = theme.gradient
  return (
    <div className="sky" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="sky__layer"
          style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 55%, ${bottom} 100%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: duration.sky, ease: 'easeInOut' }}
        />
      </AnimatePresence>
      <motion.div
        className="sky__glow sky__glow--a"
        animate={{ x: [0, 40, -20, 0], y: [0, -30, 20, 0], backgroundColor: theme.accent }}
        transition={{ x: { duration: 24, repeat: Infinity }, y: { duration: 24, repeat: Infinity }, backgroundColor: { duration: duration.sky } }}
      />
      <motion.div
        className="sky__glow sky__glow--b"
        animate={{ x: [0, -50, 30, 0], y: [0, 25, -15, 0] }}
        transition={{ duration: 30, repeat: Infinity }}
      />
    </div>
  )
}
