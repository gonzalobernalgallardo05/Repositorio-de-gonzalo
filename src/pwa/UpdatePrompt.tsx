import { AnimatePresence, motion } from 'motion/react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { fadeUp, pressable } from '@/animations'
import './UpdatePrompt.css'

/** Aviso cuando la app ya funciona sin conexión o cuando hay una versión nueva. */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  const close = () => {
    setOfflineReady(false)
    setNeedRefresh(false)
  }
  const visible = offlineReady || needRefresh

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="pwa-toast" role="status" variants={fadeUp} initial="hidden" animate="show" exit="exit">
          <span>{needRefresh ? 'Hay una versión nueva disponible.' : 'Lista para usarse sin conexión.'}</span>
          {needRefresh && (
            <motion.button {...pressable} onClick={() => updateServiceWorker(true)}>
              Actualizar
            </motion.button>
          )}
          <motion.button {...pressable} className="pwa-toast__ghost" onClick={close}>
            Cerrar
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
