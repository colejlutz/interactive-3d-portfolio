import { AnimatePresence, motion } from 'framer-motion'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'

export default function BackArrow() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const returnHome = useExperienceStore((state) => state.returnHome)
  const startMonitorReturn = useExperienceStore((state) => state.startMonitorReturn)
  const startPhoneScreenClose = useExperienceStore((state) => state.startPhoneScreenClose)
  const requestRubiksReturn = useExperienceStore((state) => state.requestRubiksReturn)
  const visible =
    interactionMode !== INTERACTION_MODES.HOME &&
    interactionMode !== INTERACTION_MODES.PHONE_CLOSING
  const handleReturn =
    interactionMode === INTERACTION_MODES.RUBIKS
      ? requestRubiksReturn
      : interactionMode === INTERACTION_MODES.MONITOR
        ? startMonitorReturn
        : interactionMode === INTERACTION_MODES.PHONE
          ? startPhoneScreenClose
          : returnHome

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          className="back-arrow"
          aria-label="Return to desk"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          onClick={handleReturn}
        >
          <span>Back to desk</span>
          <i aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
