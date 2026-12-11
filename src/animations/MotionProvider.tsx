import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'

/**
 * Configuración global de animaciones.
 * reducedMotion="user": si el sistema pide reducir movimiento, se quitan
 * desplazamientos y escalados y se mantienen solo los fundidos.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
