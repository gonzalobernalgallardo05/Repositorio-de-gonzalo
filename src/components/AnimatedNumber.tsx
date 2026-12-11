import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { spring } from '@/animations'

/** Número que "rueda" suavemente hasta el nuevo valor (p. ej. temperatura). */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const mv = useMotionValue(value)
  const rounded = useTransform(mv, (v) => Math.round(v).toString())
  useEffect(() => {
    const controls = animate(mv, value, spring.soft)
    return () => controls.stop()
  }, [mv, value])
  return <motion.span className={className}>{rounded}</motion.span>
}
