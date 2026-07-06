import { motion } from 'framer-motion'
import LegacyRubiksApp from '../rubiks/src/App'
import { RUBIKS_TRANSITION_TIMING } from '../rubiks/rubiksPresentation'

export default function RubiksOverlay({
  visible,
  controlsVisible,
  interactive,
  rendering,
  returnRequested,
  resetView,
  onReturnReady,
  onReady,
}) {
  return (
    <motion.section
      className={`rubiks-overlay ${controlsVisible ? 'has-controls' : ''} ${interactive ? 'is-interactive' : ''}`}
      aria-label="Interactive Rubik's cube"
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: RUBIKS_TRANSITION_TIMING.crossfadeMilliseconds / 1000,
        ease: 'easeInOut',
      }}
    >
      <div className="rubiks-stage">
        <LegacyRubiksApp
          controlsVisible={controlsVisible}
          interactive={interactive}
          rendering={rendering}
          returnRequested={returnRequested}
          resetView={resetView}
          onReturnReady={onReturnReady}
          onCubeReady={onReady}
        />
      </div>
    </motion.section>
  )
}
