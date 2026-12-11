import type { Variants } from 'motion/react'
import { spring } from './transitions'

/** Contenedor que escalona la entrada de sus hijos. */
export const stagger = (delayChildren = 0.05, staggerChildren = 0.07): Variants => ({
  hidden: {},
  show: { transition: { delayChildren, staggerChildren } },
})

/** Aparece subiendo un poco. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: spring.gentle },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
}

/** Aparece creciendo desde el centro. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: spring.gentle },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.15 } },
}

/** Props listas para elementos pulsables: `<motion.button {...pressable}>`. */
export const pressable = {
  whileHover: { scale: 1.03 },
  whileTap: { scale: 0.96 },
  transition: spring.snappy,
} as const
