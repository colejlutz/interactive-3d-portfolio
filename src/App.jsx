import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import './App.css'
import MonitorDesktop from './components/monitor/MonitorDesktop'
import BackArrow from './components/overlays/BackArrow'
import PhoneOverlay from './components/overlays/PhoneOverlay'
import DeskScene from './components/scene/DeskScene'
import { RUBIKS_TRANSITION_TIMING } from './components/rubiks/rubiksPresentation'
import { INTERACTION_MODES, useExperienceStore } from './state/useExperienceStore'

const loadRubiksOverlay = () => import('./components/overlays/RubiksOverlay')
const RubiksOverlay = lazy(loadRubiksOverlay)
const MONITOR_DESKTOP_WIDTH = 1440
const MONITOR_DESKTOP_HEIGHT = 800
const MONITOR_SCREEN_INSET = 0
const PHONE_SCREEN_CLOSE_MS = 430
const INITIAL_LOAD_MINIMUM_MS = 1200
const INITIAL_LOAD_STARTED_AT = performance.now()
const INITIAL_CRITICAL_IMAGES = [
  '/assets/wallpaper_images/desktop_wallpaper.png',
  '/icons.svg',
  '/assets/other_images/pfpedit.jpg',
  '/assets/other_images/resume.png',
]
const PHONE_USER_AGENT_PATTERN =
  /Android.+Mobile|iPhone|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

function isLikelyPhoneDevice() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false

  if (navigator.userAgentData?.mobile === true) return true
  if (PHONE_USER_AGENT_PATTERN.test(navigator.userAgent)) return true

  return (
    window.matchMedia('(pointer: coarse)').matches &&
    Math.min(window.screen.width, window.screen.height) <= 600
  )
}

function preloadImage(src) {
  return new Promise((resolve) => {
    const image = new Image()
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }

    image.onload = () => {
      if (typeof image.decode === 'function') {
        image.decode().catch(() => undefined).then(finish)
      } else {
        finish()
      }
    }
    image.onerror = finish
    image.src = src

    if (image.complete) {
      if (image.naturalWidth > 0 && typeof image.decode === 'function') {
        image.decode().catch(() => undefined).then(finish)
      } else {
        finish()
      }
    }
  })
}

function SceneReadySignal({ onReady }) {
  const renderedFrames = useRef(0)

  useFrame(() => {
    if (renderedFrames.current >= 2) return

    renderedFrames.current += 1
    if (renderedFrames.current === 2) onReady()
  })

  return null
}

function createMonitorClipPath(frame) {
  const { width, height } = frame
  const corners =
    frame.corners?.length === 4
      ? frame.corners
      : [
          { x: 0, y: 0 },
          { x: width, y: 0 },
          { x: width, y: height },
          { x: 0, y: height },
        ]
  const centerX = width / 2
  const centerY = height / 2

  const points = corners.map((corner) => {
    const dx = centerX - corner.x
    const dy = centerY - corner.y
    const distance = Math.hypot(dx, dy) || 1
    const x = corner.x + (dx / distance) * MONITOR_SCREEN_INSET
    const y = corner.y + (dy / distance) * MONITOR_SCREEN_INSET

    return `${clamp(x, 0, width).toFixed(2)}px ${clamp(y, 0, height).toFixed(2)}px`
  })

  return `polygon(${points.join(', ')})`
}

function MonitorDesktopOverlay() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const monitorScreenFrame = useExperienceStore((state) => state.monitorScreenFrame)
  const monitorFocusKey = useExperienceStore((state) => state.monitorFocusKey)
  const [readyFocusKey, setReadyFocusKey] = useState(-1)
  const visible =
    interactionMode === INTERACTION_MODES.MONITOR ||
    interactionMode === INTERACTION_MODES.MONITOR_RETURN
  const opening = interactionMode === INTERACTION_MODES.MONITOR
  const hasMonitorScreenFrame = Boolean(monitorScreenFrame)

  useEffect(() => {
    if (!opening || !hasMonitorScreenFrame) return undefined

    let secondFrame = 0
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        setReadyFocusKey(monitorFocusKey)
      })
    })

    return () => {
      window.cancelAnimationFrame(firstFrame)
      window.cancelAnimationFrame(secondFrame)
    }
  }, [hasMonitorScreenFrame, monitorFocusKey, opening])

  if (!visible || !monitorScreenFrame) return null
  if (opening && readyFocusKey !== monitorFocusKey) return null

  const width = Math.max(0, monitorScreenFrame.width)
  const height = Math.max(0, monitorScreenFrame.height)
  const scale = Math.max(
    width / MONITOR_DESKTOP_WIDTH,
    height / MONITOR_DESKTOP_HEIGHT,
  )
  const desktopWidth = MONITOR_DESKTOP_WIDTH * scale
  const desktopHeight = MONITOR_DESKTOP_HEIGHT * scale
  const desktopLeft = (width - desktopWidth) / 2
  const desktopTop = (height - desktopHeight) / 2
  const clipPath = createMonitorClipPath({ ...monitorScreenFrame, width, height })

  return (
    <div className="monitor-desktop-overlay" aria-label="Monitor desktop">
      <div
        className="monitor-desktop-stage"
        style={{
          '--monitor-desktop-scale': scale,
          '--monitor-desktop-left': `${desktopLeft}px`,
          '--monitor-desktop-top': `${desktopTop}px`,
          width,
          height,
          transform: `translate3d(${monitorScreenFrame.left}px, ${monitorScreenFrame.top}px, 0)`,
          clipPath,
          WebkitClipPath: clipPath,
        }}
      >
        <MonitorDesktop isReturning={interactionMode === INTERACTION_MODES.MONITOR_RETURN} />
      </div>
    </div>
  )
}

function RubiksTransition() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const rubiksStageVisible = useExperienceStore((state) => state.rubiksStageVisible)
  const rubiksPreviewArrived = useExperienceStore((state) => state.rubiksPreviewArrived)
  const rubiksReturnRequested = useExperienceStore((state) => state.rubiksReturnRequested)
  const [workspaceReady, setWorkspaceReady] = useState(false)
  const handoffStarted = useRef(false)
  const setRubiksStageVisible = useExperienceStore((state) => state.setRubiksStageVisible)
  const completeRubiksTransition = useExperienceStore((state) => state.completeRubiksTransition)
  const finishRubiksReturn = useExperienceStore((state) => state.finishRubiksReturn)
  const interactive = interactionMode === INTERACTION_MODES.RUBIKS
  const acceptingInput = interactive && !rubiksReturnRequested

  useEffect(() => {
    if (
      interactionMode !== INTERACTION_MODES.RUBIKS_TRANSITION ||
      !rubiksPreviewArrived ||
      !workspaceReady ||
      handoffStarted.current
    ) {
      return undefined
    }

    handoffStarted.current = true
    setRubiksStageVisible(true)
    const timeout = window.setTimeout(
      completeRubiksTransition,
      RUBIKS_TRANSITION_TIMING.crossfadeMilliseconds,
    )

    return () => window.clearTimeout(timeout)
  }, [
    completeRubiksTransition,
    interactionMode,
    rubiksPreviewArrived,
    setRubiksStageVisible,
    workspaceReady,
  ])

  useEffect(() => {
    if (interactionMode === INTERACTION_MODES.HOME) {
      handoffStarted.current = false
    }
  }, [interactionMode])

  return (
    <motion.div
      className="rubiks-sequence"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.38 }}
    >
      <Suspense fallback={null}>
        <RubiksOverlay
          visible={rubiksStageVisible}
          controlsVisible={rubiksStageVisible && !rubiksReturnRequested}
          interactive={acceptingInput}
          rendering={!workspaceReady || rubiksStageVisible || interactive}
          returnRequested={rubiksReturnRequested}
          resetView={interactionMode === INTERACTION_MODES.RUBIKS_TRANSITION}
          onReturnReady={finishRubiksReturn}
          onReady={() => setWorkspaceReady(true)}
        />
      </Suspense>
    </motion.div>
  )
}

export default function App() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const returnHome = useExperienceStore((state) => state.returnHome)
  const startPhoneReturn = useExperienceStore((state) => state.startPhoneReturn)
  const [rubiksPrepared, setRubiksPrepared] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [criticalImagesReady, setCriticalImagesReady] = useState(false)
  const [phoneDevice] = useState(isLikelyPhoneDevice)
  const [initialLoadComplete, setInitialLoadComplete] = useState(false)
  const [introReady, setIntroReady] = useState(false)
  const sceneDimmed = interactionMode !== INTERACTION_MODES.HOME
  const showMobileWarning = phoneDevice && initialLoadComplete && !introReady
  const prepareRubiksWorkspace = useCallback(() => {
    setRubiksPrepared(true)
  }, [])
  const markSceneReady = useCallback(() => {
    setSceneReady(true)
  }, [])

  useEffect(() => {
    let cancelled = false

    Promise.all(INITIAL_CRITICAL_IMAGES.map(preloadImage)).then(() => {
      if (!cancelled) setCriticalImagesReady(true)
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!sceneReady || !criticalImagesReady) return undefined

    const elapsed = performance.now() - INITIAL_LOAD_STARTED_AT
    const timeout = window.setTimeout(
      () => {
        setInitialLoadComplete(true)
        if (!phoneDevice) setIntroReady(true)
      },
      Math.max(0, INITIAL_LOAD_MINIMUM_MS - elapsed),
    )

    return () => window.clearTimeout(timeout)
  }, [criticalImagesReady, phoneDevice, sceneReady])

  useEffect(() => {
    if (rubiksPrepared) return undefined

    if ('requestIdleCallback' in window) {
      const idleCallback = window.requestIdleCallback(prepareRubiksWorkspace, { timeout: 900 })
      return () => window.cancelIdleCallback(idleCallback)
    }

    const timeout = window.setTimeout(prepareRubiksWorkspace, 300)
    return () => window.clearTimeout(timeout)
  }, [prepareRubiksWorkspace, rubiksPrepared])

  useEffect(() => {
    if (interactionMode !== INTERACTION_MODES.PHONE_CLOSING) {
      return undefined
    }

    const timeout = window.setTimeout(startPhoneReturn, PHONE_SCREEN_CLOSE_MS)
    return () => window.clearTimeout(timeout)
  }, [interactionMode, startPhoneReturn])

  useEffect(() => {
    if (
      interactionMode !== INTERACTION_MODES.MONITOR_RETURN &&
      interactionMode !== INTERACTION_MODES.PHONE_RETURN
    ) {
      return undefined
    }

    const timeout = window.setTimeout(
      returnHome,
      interactionMode === INTERACTION_MODES.MONITOR_RETURN ? 720 : 520,
    )
    return () => window.clearTimeout(timeout)
  }, [interactionMode, returnHome])

  return (
    <main
      className={`experience ${introReady ? 'is-loaded' : 'is-loading'} ${sceneDimmed ? 'is-focused' : ''} mode-${interactionMode}`}
    >
      <div className={`scene-canvas ${introReady ? 'is-ready' : ''}`}>
        <Canvas
          shadows
          frameloop={interactionMode === INTERACTION_MODES.RUBIKS ? 'demand' : 'always'}
          dpr={[1.5, 2]}
          camera={{ position: [0, 3.05, 8.75], fov: 43, near: 0.1, far: 40 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.14 }}
        >
          <Suspense fallback={null}>
            <DeskScene onPrepareRubiks={prepareRubiksWorkspace} />
            <SceneReadySignal onReady={markSceneReady} />
          </Suspense>
        </Canvas>
      </div>
      <div className="cinematic-grade" aria-hidden="true" />

      <AnimatePresence>
        {interactionMode === INTERACTION_MODES.HOME && (
          <motion.div
            className={`desk-home-copy ${introReady ? 'is-ready' : 'is-loading'}`}
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="desk-intro">
              <p>[ COLE&apos;S DESK ]</p>
              <span className="desk-intro-version">
                <span className="desk-intro-version-prefix">v</span>
                1.0.0
              </span>
              <span className="desk-intro-subtitle">
                INTERACTIVE PORTFOLIO
              </span>
              <span className="desk-intro-subtitle">ENVIRONMENT</span>
            </div>
            {showMobileWarning ? (
              <div className="desk-mobile-warning" role="alert" aria-live="assertive">
                <p>Mobile Devices Not Supported, No Promises</p>
                <button type="button" onClick={() => setIntroReady(true)}>
                  Okay
                </button>
              </div>
            ) : (
              <div
                className="desk-loading-indicator"
                role="status"
                aria-label="Loading interactive portfolio"
                aria-hidden={introReady}
              >
                <span />
              </div>
            )}
            <div className="desk-credit">
              <p>© 2026 Cole Jacoby Lutz</p>
              <p>Original Design</p>
              <p>and</p>
              <p>Implementation</p>
            </div>
          </motion.div>
        )}
        {(interactionMode === INTERACTION_MODES.PHONE ||
          interactionMode === INTERACTION_MODES.PHONE_CLOSING) && (
          <PhoneOverlay key="phone" />
        )}
      </AnimatePresence>

      <MonitorDesktopOverlay />

      {rubiksPrepared && <RubiksTransition />}

      <BackArrow />
    </main>
  )
}
