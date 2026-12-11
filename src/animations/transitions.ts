import type { Transition } from 'motion/react'

/** Presets de movimiento compartidos. Úsalos en vez de números sueltos para que toda la app se mueva igual. */
export const spring = {
  /** Respuesta rápida a toques: botones, chips. */
  snappy: { type: 'spring', stiffness: 500, damping: 32 } satisfies Transition,
  /** Entrada de tarjetas y bloques. */
  gentle: { type: 'spring', stiffness: 180, damping: 24 } satisfies Transition,
  /** Movimientos grandes: cambios de pantalla, hojas inferiores. */
  soft: { type: 'spring', stiffness: 110, damping: 20 } satisfies Transition,
} as const

export const ease = {
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
}

export const duration = {
  fast: 0.18,
  base: 0.35,
  slow: 0.8,
  /** Fundido del cielo al cambiar el tiempo. */
  sky: 1.6,
} as const
