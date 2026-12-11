import { motion, type HTMLMotionProps } from 'motion/react'
import { fadeUp } from '@/animations'
import './GlassCard.css'

/** Tarjeta translúcida tipo "cristal". Hereda la animación de entrada del contenedor padre. */
export function GlassCard({ className = '', ...props }: HTMLMotionProps<'section'>) {
  return <motion.section variants={fadeUp} className={`glass-card ${className}`} {...props} />
}
