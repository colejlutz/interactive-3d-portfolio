import { useCallback, useEffect, useRef, useState } from 'react'
import RubiksCube from './components/Rubiks'

const formatTimer = (hundredths) => {
  const minutes = Math.floor(hundredths / 6000)
  const seconds = Math.floor((hundredths % 6000) / 100)
  const centiseconds = hundredths % 100

  return `${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} : ${String(centiseconds).padStart(2, '0')}`
}

function TimerDisplay({ hundredths, solved }) {
  return (
    <div className={`rubiks-timer ${solved ? 'is-solved' : ''}`}>
      {formatTimer(hundredths)}
    </div>
  )
}

function App({
  controlsVisible = true,
  interactive = true,
  rendering = true,
  returnRequested = false,
  resetView = false,
  onReturnReady,
  onCubeReady,
}) {
  const cubeRef = useRef(null)
  const [shuffling, setShuffling] = useState(true)
  const [snapToFace, setSnapToFace] = useState(false)
  const [fadeArrowFaces, setFadeArrowFaces] = useState(true)
  const [attemptActive, setAttemptActive] = useState(false)
  const [solved, setSolved] = useState(false)
  const [elapsedHundredths, setElapsedHundredths] = useState(0)
  const [counterFlash, setCounterFlash] = useState(false)
  const [solveStats, setSolveStats] = useState({
    moveCount: 0,
    canUndo: false,
    canRedo: false,
  })
  const timerRunning =
    attemptActive && interactive && !shuffling && !solved && !returnRequested

  useEffect(() => {
    if (!timerRunning) return undefined

    const interval = window.setInterval(() => {
      setElapsedHundredths((current) => current + 1)
    }, 10)

    return () => window.clearInterval(interval)
  }, [timerRunning])

  const startShuffling = useCallback(() => {
    setShuffling(true)
    setAttemptActive(false)
    setSolved(false)
    setElapsedHundredths(0)
    setCounterFlash(false)
    cubeRef.current?.resetSolveHistory()
  }, [])

  const handleShuffleToggle = () => {
    if (shuffling) {
      setShuffling(false)
      return
    }

    startShuffling()
  }

  const handleZeroUndo = useCallback(() => {
    setCounterFlash(false)
    window.requestAnimationFrame(() => {
      setCounterFlash(true)
      window.setTimeout(() => setCounterFlash(false), 420)
    })
  }, [])

  const handleManualMoveStart = useCallback(() => {
    setAttemptActive(true)
  }, [])

  const handleSolved = useCallback(() => {
    setAttemptActive(false)
    setSolved(true)
  }, [])

  return (
    <main className="rubiks-workspace relative h-screen w-screen overflow-hidden bg-[radial-gradient(circle_at_50%_15%,#f5d8ad_0%,#d69f71_28%,#8fb0ce_58%,#42658a_100%)]">
      <div className="rubiks-cube-anchor">
        <div className="rubiks-cube-frame">
          <RubiksCube
            ref={cubeRef}
            shuffling={interactive && shuffling && !returnRequested}
            snapToFace={snapToFace}
            fadeArrowFaces={fadeArrowFaces}
            controlsVisible={controlsVisible}
            interactive={interactive}
            rendering={rendering}
            returnRequested={returnRequested}
            onReturnReady={onReturnReady}
            onReady={onCubeReady}
            onShuffleChange={setShuffling}
            onSolveStatsChange={setSolveStats}
            onMoveCounterZeroUndo={handleZeroUndo}
            onManualMoveStart={handleManualMoveStart}
            onSolved={handleSolved}
            solved={solved}
            resetView={resetView}
          />
        </div>

        <section
          className={`rubiks-control-panel ${shuffling ? 'is-shuffling' : 'is-paused'} ${controlsVisible ? 'is-visible' : ''}`}
          aria-hidden={!controlsVisible}
        >
          {shuffling ? (
            <button
              id="shuffle-button"
              type="button"
              onWheel={(event) => event.preventDefault()}
              onClick={handleShuffleToggle}
              className="rubiks-primary-action is-stop"
            >
              <span className="rubiks-pause-icon" aria-hidden="true" />
              <span>Stop Shuffling</span>
            </button>
          ) : (
            <>
              <div className="rubiks-dock-top-row">
                <div className="rubiks-history-controls">
                  <button
                    type="button"
                    aria-label="Undo move"
                    disabled={solved || !solveStats.canUndo}
                    onClick={() => cubeRef.current?.undo()}
                    className="rubiks-history-button"
                  >
                    {'\u21B6'}
                  </button>
                  <button
                    type="button"
                    aria-label="Redo move"
                    disabled={solved || !solveStats.canRedo}
                    onClick={() => cubeRef.current?.redo()}
                    className="rubiks-history-button"
                  >
                    {'\u21B7'}
                  </button>
                </div>

                <div className="rubiks-move-stat">
                  <span>Moves</span>
                  <strong className={counterFlash ? 'move-counter-flash' : ''}>
                    {solveStats.moveCount}
                  </strong>
                </div>

                <TimerDisplay
                  hundredths={elapsedHundredths}
                  solved={solved}
                />

                <button
                  id="shuffle-button"
                  type="button"
                  onWheel={(event) => event.preventDefault()}
                  onClick={startShuffling}
                  className={`rubiks-primary-action ${solved ? 'is-solved' : 'is-resume'}`}
                >
                  {solved ? (
                    <span className="rubiks-solved-label">
                      <strong>{'\u2713 SOLVED!'}</strong>
                      <span>Restart?</span>
                    </span>
                  ) : (
                    '\u25B6 Resume Shuffling'
                  )}
                </button>
              </div>

              <div className="rubiks-dock-toggle-row">
                <label className="rubiks-toggle">
                  <input
                    type="checkbox"
                    checked={snapToFace}
                    onChange={(event) => setSnapToFace(event.target.checked)}
                  />
                  Snap to nearest face
                </label>

                <label className="rubiks-toggle">
                  <input
                    type="checkbox"
                    checked={fadeArrowFaces}
                    onChange={(event) => setFadeArrowFaces(event.target.checked)}
                  />
                  Crossfade face arrows
                </label>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default App
