import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import * as THREE from 'three'
import Cubelet from './Cubelet'
import { RUBIKS_PRESENTATION } from '../../rubiksPresentation'
import {
  FACES,
  FACE_NAMES,
  applyMove,
  coordToPosition,
  createSolvedCube,
  faceFromCameraPosition,
  invertMove,
  isCubieInMove,
  isSolvedCube,
  randomMove,
  visibleFaceControls,
} from '../rubiks/cubeMath'

const TURN_RADIANS = Math.PI / 2
const TURN_SPEED = 4.8
const SHUFFLE_DELAY = 80
const INITIAL_SHUFFLE_DELAY = 80
const ARROW_DISTANCE = 2.18
const ARROW_OFFSET = 1.06
// sRGB equivalent of the control panel's Tailwind `bg-emerald-600` token.
const ARROW_IDLE_COLOR = '#009966'
const ARROW_HOVER_COLOR = '#ef233c'

const CUBE_CAMERA = RUBIKS_PRESENTATION.solverCamera

const PEDESTAL_SCALE = {
  x: 1.95,
  y: 0.58,
}
const PEDESTAL_ARROW_GAP = 0.16
const MAX_BOTTOM_ARROW_EXTENT = 2.5
const MAX_CAMERA_DISTANCE = 16
const FACE_SWITCH_RATIO = 0.6

const arrowRotations = {
  left: [0, 0, Math.PI / 2],
  right: [0, 0, -Math.PI / 2],
  top: [0, 0, 0],
  bottom: [0, 0, Math.PI],
}

const faceControlRotation = {
  front: [0, 0, 0],
  back: [0, Math.PI, 0],
  right: [0, Math.PI / 2, 0],
  left: [0, -Math.PI / 2, 0],
  top: [-Math.PI / 2, 0, 0],
  bottom: [Math.PI / 2, 0, 0],
}

const faceControlPosition = (faceName) =>
  FACES[faceName].normal.map((value) => value * 1.78)

const baseArrowPosition = (side, slot) => {
  if (side === 'left') return [-ARROW_DISTANCE, slot * ARROW_OFFSET, 0]
  if (side === 'right') return [ARROW_DISTANCE, slot * ARROW_OFFSET, 0]
  if (side === 'top') return [slot * ARROW_OFFSET, ARROW_DISTANCE, 0]
  return [slot * ARROW_OFFSET, -ARROW_DISTANCE, 0]
}

const reportSolveStats = (onSolveStatsChange, history, redoStack) => {
  onSolveStatsChange?.({
    moveCount: history.length,
    canUndo: history.length > 0,
    canRedo: redoStack.length > 0,
  })
}

const createArrowHeadGeometry = () => {
  const base = 0.46
  const height = (Math.sqrt(3) / 2) * base
  const depth = 0.2
  const halfBase = base / 2
  const halfDepth = depth / 2
  const bottom = -height / 2
  const top = height / 2

  const vertices = new Float32Array([
    -halfBase, bottom, halfDepth,
    halfBase, bottom, halfDepth,
    0, top, halfDepth,
    -halfBase, bottom, -halfDepth,
    halfBase, bottom, -halfDepth,
    0, top, -halfDepth,
  ])

  const indices = [
    0, 1, 2,
    5, 4, 3,
    0, 3, 4,
    0, 4, 1,
    1, 4, 5,
    1, 5, 2,
    2, 5, 3,
    2, 3, 0,
  ]

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return geometry
}

const ARROW_HEAD_GEOMETRY = createArrowHeadGeometry()

function CubeletLayer({ cubie, activeMove }) {
  if (activeMove && isCubieInMove(cubie, activeMove)) return null

  return <Cubelet cubie={cubie} position={coordToPosition(cubie.coord)} />
}

function TurningLayer({ cubies, move, onComplete }) {
  const groupRef = useRef(null)
  const rotated = useRef(0)

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const remaining = TURN_RADIANS - rotated.current
    const step = Math.min(remaining, delta * TURN_SPEED)

    rotated.current += step
    groupRef.current.rotation[move.axis] = rotated.current * move.direction

    if (rotated.current >= TURN_RADIANS) {
      onComplete()
    }
  })

  return (
    <group ref={groupRef}>
      {cubies.map((cubie) => (
        <Cubelet
          key={cubie.id}
          cubie={cubie}
          position={coordToPosition(cubie.coord)}
        />
      ))}
    </group>
  )
}

function MoveArrow({
  control,
  disabled,
  active,
  opacity = 1,
  onArrowHoverChange,
  onTurn,
}) {
  const jumpRef = useRef(null)
  const [hovered, setHovered] = useState(false)
  const visibleOpacity = disabled ? opacity * 0.6 : opacity
  const interactive = active && !disabled

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
      onArrowHoverChange(false)
    }
  }, [hovered, onArrowHoverChange])

  useFrame((_, delta) => {
    if (!jumpRef.current) return
    if (!interactive && jumpRef.current.position.y < 0.001) return

    const targetY = interactive && hovered ? 0.2 : 0
    jumpRef.current.position.y = THREE.MathUtils.damp(
      jumpRef.current.position.y,
      targetY,
      12,
      delta
    )
  })

  return (
    <group position={baseArrowPosition(control.side, control.slot)}>
      <group
        rotation={arrowRotations[control.side]}
        scale={(hovered ? 1.06 : 1) * 0.84}
        onPointerOver={(event) => {
          if (!interactive) return
          event.stopPropagation()
          setHovered(true)
          onArrowHoverChange(true)
        }}
        onPointerOut={(event) => {
          if (interactive) event.stopPropagation()
          setHovered(false)
          onArrowHoverChange(false)
        }}
        onClick={(event) => {
          if (!interactive) return
          event.stopPropagation()
          onArrowHoverChange(false)
          onTurn(control.move)
        }}
      >
        <group ref={jumpRef}>
          <mesh geometry={ARROW_HEAD_GEOMETRY} position={[0, 0.18, 0]}>
            <meshStandardMaterial
              color={hovered ? ARROW_HOVER_COLOR : ARROW_IDLE_COLOR}
              metalness={0.18}
              roughness={0.58}
              envMapIntensity={0.25}
              transparent
              opacity={visibleOpacity}
            />
          </mesh>
          <RoundedBox
            args={[0.23, 0.46, 0.18]}
            radius={0.025}
            smoothness={3}
            position={[0, -0.19, 0]}
          >
            <meshStandardMaterial
              color={hovered ? ARROW_HOVER_COLOR : ARROW_IDLE_COLOR}
              metalness={0.18}
              roughness={0.58}
              envMapIntensity={0.25}
              transparent
              opacity={visibleOpacity}
            />
          </RoundedBox>
        </group>
      </group>
    </group>
  )
}

const setObjectOpacity = (object, opacity) => {
  object.traverse((child) => {
    if (!child.material) return

    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material]

    for (const material of materials) {
      material.transparent = true
      material.opacity = opacity
    }
  })
}

function FadingFaceControlGroup({
  faceName,
  active,
  visible,
  disabled,
  fadeFaces,
  onArrowHoverChange,
  onTurn,
}) {
  const groupRef = useRef(null)
  const controls = useMemo(() => visibleFaceControls(faceName), [faceName])
  const opacityRef = useRef(active && visible ? 1 : 0)

  useLayoutEffect(() => {
    if (!groupRef.current) return

    setObjectOpacity(groupRef.current, opacityRef.current)
    groupRef.current.visible = opacityRef.current > 0.01
  }, [])

  useEffect(() => {
    if (!groupRef.current || !visible || !active) return

    groupRef.current.visible = true
  }, [active, visible])

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const targetOpacity = visible && active ? 1 : 0
    const nextOpacity = fadeFaces
      ? THREE.MathUtils.damp(opacityRef.current, targetOpacity, 12, delta)
      : targetOpacity

    if (Math.abs(nextOpacity - opacityRef.current) > 0.001) {
      opacityRef.current = nextOpacity
      setObjectOpacity(groupRef.current, nextOpacity)
    }

    groupRef.current.visible = targetOpacity > 0 || opacityRef.current > 0.02
  })

  return (
    <group
      ref={groupRef}
      position={faceControlPosition(faceName)}
      rotation={faceControlRotation[faceName]}
    >
      {controls.map((control) => (
        <MoveArrow
          key={control.id}
          control={control}
          active={active}
          disabled={disabled || !active}
          opacity={1}
          onArrowHoverChange={onArrowHoverChange}
          onTurn={onTurn}
        />
      ))}
    </group>
  )
}

function FaceMoveControls({
  visibleFace,
  visible,
  disabled,
  fadeFaces,
  onArrowHoverChange,
  onTurn,
}) {
  return (
    <>
      {FACE_NAMES.map((faceName) => (
        <FadingFaceControlGroup
          key={faceName}
          faceName={faceName}
          active={faceName === visibleFace}
          visible={visible}
          disabled={disabled}
          fadeFaces={fadeFaces}
          onArrowHoverChange={onArrowHoverChange}
          onTurn={onTurn}
        />
      ))}
    </>
  )
}

function Pedestal({ visible }) {
  const pedestalRef = useRef(null)
  const materialRef = useRef(null)
  const { camera } = useThree()

  useFrame((_, delta) => {
    if (!pedestalRef.current) return

    const distance = camera.position.length()
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
    const verticalFov = THREE.MathUtils.degToRad(camera.fov)
    const viewHeight = 2 * Math.tan(verticalFov / 2) * distance
    const minZoomViewHeight =
      2 * Math.tan(verticalFov / 2) * MAX_CAMERA_DISTANCE
    const minZoomArrowExtentY =
      (MAX_BOTTOM_ARROW_EXTENT * 2) / minZoomViewHeight
    const currentArrowExtentY = (MAX_BOTTOM_ARROW_EXTENT * 2) / viewHeight
    const minZoomPedestalRadiusY = (PEDESTAL_SCALE.y * 2) / minZoomViewHeight
    const pedestalRadiusY = (PEDESTAL_SCALE.y * 2) / viewHeight
    const minZoomScreenY =
      -minZoomArrowExtentY - PEDESTAL_ARROW_GAP - minZoomPedestalRadiusY
    const screenY =
      minZoomScreenY -
      (currentArrowExtentY - minZoomArrowExtentY) -
      (pedestalRadiusY - minZoomPedestalRadiusY)

    pedestalRef.current.position
      .copy(camera.position)
      .addScaledVector(forward, distance)
      .addScaledVector(up, (screenY * viewHeight) / 2)
    pedestalRef.current.quaternion.copy(camera.quaternion)

    if (materialRef.current) {
      materialRef.current.opacity = THREE.MathUtils.damp(
        materialRef.current.opacity,
        visible ? 0.24 : 0,
        9,
        delta,
      )
    }
  })

  return (
    <mesh
      ref={pedestalRef}
      scale={[PEDESTAL_SCALE.x, PEDESTAL_SCALE.y, 1]}
      renderOrder={-1}
      frustumCulled={false}
      raycast={() => null}
    >
      <circleGeometry args={[1, 96]} />
      <meshBasicMaterial
        ref={materialRef}
        color="#eaf3f7"
        transparent
        opacity={0}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

function SceneReady({ onReady }) {
  const ready = useRef(false)
  const frame = useRef(null)

  useFrame(() => {
    if (ready.current) return

    ready.current = true
    frame.current = window.requestAnimationFrame(() => onReady?.())
  })

  useEffect(() => () => window.cancelAnimationFrame(frame.current), [])

  return null
}

function SnapToFaceControls({ enabled, controlsRef }) {
  const { camera } = useThree()
  const snapTarget = useRef(null)
  const snapTimeout = useRef(null)

  useFrame((_, delta) => {
    if (!snapTarget.current) return

    camera.position.lerp(snapTarget.current, 1 - Math.exp(-8 * delta))
    controlsRef.current?.update()

    if (camera.position.distanceTo(snapTarget.current) < 0.02) {
      camera.position.copy(snapTarget.current)
      controlsRef.current?.update()
      snapTarget.current = null
    }
  })

  const cancelSnap = useCallback(() => {
    snapTarget.current = null

    if (snapTimeout.current) {
      window.clearTimeout(snapTimeout.current)
      snapTimeout.current = null
    }
  }, [])

  const handleEnd = useCallback(() => {
    if (!enabled) return

    if (snapTimeout.current) {
      window.clearTimeout(snapTimeout.current)
    }

    snapTimeout.current = window.setTimeout(() => {
      const face = FACES[faceFromCameraPosition(camera.position)]
      const distance = camera.position.length()
      snapTarget.current = new THREE.Vector3(...face.normal).multiplyScalar(distance)
      snapTimeout.current = null
    }, 80)
  }, [camera, enabled])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return undefined

    controls.addEventListener('start', cancelSnap)
    controls.addEventListener('end', handleEnd)
    return () => {
      controls.removeEventListener('start', cancelSnap)
      controls.removeEventListener('end', handleEnd)
      cancelSnap()
    }
  }, [cancelSnap, controlsRef, handleEnd])

  return null
}

const faceExposure = (position, faceName) => {
  const face = FACES[faceName]
  return Math.max(0, position[face.axis] * face.sign)
}

function VisibleFaceTracker({ paused, onVisibleFaceChange }) {
  const { camera } = useThree()
  const lastFace = useRef(null)

  useFrame(() => {
    if (paused) return

    const nextFace = faceFromCameraPosition(camera.position)

    if (!lastFace.current) {
      lastFace.current = nextFace
      onVisibleFaceChange(nextFace)
      return
    }

    if (nextFace === lastFace.current) return

    const currentExposure = faceExposure(camera.position, lastFace.current)
    const nextExposure = faceExposure(camera.position, nextFace)
    const totalExposure = currentExposure + nextExposure
    const switchRatio = totalExposure === 0 ? 1 : nextExposure / totalExposure

    if (switchRatio >= FACE_SWITCH_RATIO) {
      lastFace.current = nextFace
      onVisibleFaceChange(nextFace)
    }
  })

  return null
}

const RubiksScene = forwardRef(function RubiksScene(
  {
    shuffling,
    snapToFace,
    fadeArrowFaces,
    controlsVisible,
    interactive,
    returnRequested,
    onReturnReady,
    onReady,
    onShuffleChange,
    onSolveStatsChange,
    onMoveCounterZeroUndo,
    onManualMoveStart,
    onSolved,
    solved,
    resetView,
  },
  ref
) {
  const { camera, invalidate } = useThree()
  const [cubies, setCubies] = useState(createSolvedCube)
  const [activeMove, setActiveMove] = useState(null)
  const [visibleFace, setVisibleFace] = useState('front')
  const controlsRef = useRef(null)
  const manualHistory = useRef([])
  const redoStack = useRef([])
  const queuedMoves = useRef([])
  const previousShuffleMove = useRef(null)
  const shuffleHasMoved = useRef(false)
  const returnReported = useRef(false)
  const resetViewApplied = useRef(false)
  const isTurning = Boolean(activeMove)

  const handleArrowHoverChange = useCallback((hovering) => {
    if (!controlsRef.current) return

    controlsRef.current.enableRotate = !hovering
  }, [])

  const activeCubies = useMemo(() => {
    if (!activeMove) return []
    return cubies.filter((cubie) => isCubieInMove(cubie, activeMove))
  }, [activeMove, cubies])

  const requestMove = useCallback((move, source = 'shuffle', originalMove = null) => {
    const requestedMove = { ...move, source, originalMove }

    setActiveMove((currentMove) => {
      if (currentMove) {
        if (source === 'manual') {
          queuedMoves.current = [...queuedMoves.current, requestedMove]
        }

        return currentMove
      }

      return requestedMove
    })
  }, [])

  const finishMove = useCallback(() => {
    const completedMove = activeMove
    const nextCubies = applyMove(cubies, completedMove)
    const solvedAfterMove =
      completedMove.source !== 'shuffle' &&
      isSolvedCube(nextCubies)

    setCubies(nextCubies)

    if (solvedAfterMove) {
      onSolved?.()
    }

    if (completedMove.source === 'manual') {
      manualHistory.current = [...manualHistory.current, {
        axis: completedMove.axis,
        layer: completedMove.layer,
        direction: completedMove.direction,
      }]
      redoStack.current = []
    }

    if (completedMove.source === 'undo') {
      const undoneMove = manualHistory.current.at(-1)
      manualHistory.current = manualHistory.current.slice(0, -1)
      redoStack.current = undoneMove ? [...redoStack.current, undoneMove] : redoStack.current

      if (manualHistory.current.length === 0) {
        onMoveCounterZeroUndo?.()
      }
    }

    if (completedMove.source === 'redo' && completedMove.originalMove) {
      redoStack.current = redoStack.current.slice(0, -1)
      manualHistory.current = [...manualHistory.current, completedMove.originalMove]
    }

    reportSolveStats(onSolveStatsChange, manualHistory.current, redoStack.current)

    const stopMoveQueue = returnRequested || solvedAfterMove
    const nextQueuedMove = stopMoveQueue ? null : queuedMoves.current[0] ?? null
    queuedMoves.current = stopMoveQueue
      ? []
      : nextQueuedMove
        ? queuedMoves.current.slice(1)
        : queuedMoves.current
    setActiveMove(nextQueuedMove)
  }, [
    activeMove,
    cubies,
    onMoveCounterZeroUndo,
    onSolved,
    onSolveStatsChange,
    returnRequested,
  ])

  useImperativeHandle(ref, () => ({
    undo() {
      if (activeMove || manualHistory.current.length === 0) return

      const moveToUndo = manualHistory.current.at(-1)
      requestMove(invertMove(moveToUndo), 'undo', moveToUndo)
    },
    redo() {
      if (activeMove || redoStack.current.length === 0) return

      const moveToRedo = redoStack.current.at(-1)
      requestMove(moveToRedo, 'redo', moveToRedo)
    },
    resetSolveHistory() {
      manualHistory.current = []
      redoStack.current = []
      queuedMoves.current = []
      reportSolveStats(onSolveStatsChange, manualHistory.current, redoStack.current)
    },
  }), [activeMove, onSolveStatsChange, requestMove])

  useEffect(() => {
    if (!shuffling) {
      shuffleHasMoved.current = false
      return undefined
    }

    if (isTurning) return undefined

    const timeout = window.setTimeout(() => {
      const nextMove = randomMove(previousShuffleMove.current)
      previousShuffleMove.current = nextMove
      shuffleHasMoved.current = true
      requestMove(nextMove, 'shuffle')
    }, shuffleHasMoved.current ? SHUFFLE_DELAY : INITIAL_SHUFFLE_DELAY)

    return () => window.clearTimeout(timeout)
  }, [isTurning, requestMove, shuffling])

  useEffect(() => {
    if (!shuffling) return

    manualHistory.current = []
    redoStack.current = []
    queuedMoves.current = []
    reportSolveStats(onSolveStatsChange, manualHistory.current, redoStack.current)
  }, [onSolveStatsChange, shuffling])

  useEffect(() => {
    if (!returnRequested) {
      returnReported.current = false
      return
    }

    if (isTurning || returnReported.current) return

    returnReported.current = true
    onReturnReady?.({
      cubies,
      viewQuaternion: camera.quaternion.toArray(),
    })
  }, [camera, cubies, isTurning, onReturnReady, returnRequested])

  useEffect(() => {
    if (resetView) invalidate()
  }, [invalidate, resetView])

  useFrame(({ camera: frameCamera }) => {
    if (!resetView) {
      resetViewApplied.current = false
      return
    }

    if (resetViewApplied.current) return
    resetViewApplied.current = true

    frameCamera.position.set(...CUBE_CAMERA.position)
    frameCamera.fov = CUBE_CAMERA.fov
    frameCamera.lookAt(0, 0, 0)
    frameCamera.updateProjectionMatrix()

    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0)
      controlsRef.current.update()
    }

    setVisibleFace(faceFromCameraPosition(frameCamera.position))
  })

  return (
    <>
      <ambientLight intensity={0.72} color="#dfe8ff" />
      <hemisphereLight intensity={0.64} color="#fff0d4" groundColor="#182033" />
      <spotLight
        position={[4, 8.2, 6.2]}
        color="#ffe5bc"
        intensity={82}
        angle={0.42}
        penumbra={0.62}
        distance={28}
        decay={1.65}
      />
      <directionalLight position={[4, 6, 5]} intensity={2.4} color="#fff2db" />
      <directionalLight position={[-4, -2, -3]} intensity={0.9} color="#99b8ff" />
      <OrbitControls
        ref={controlsRef}
        enabled={interactive}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        enableZoom
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: null,
        }}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
        minDistance={10.8}
        maxDistance={16}
        rotateSpeed={0.75}
        zoomSpeed={0.8}
      />
      <SnapToFaceControls enabled={interactive && snapToFace} controlsRef={controlsRef} />
      <VisibleFaceTracker
        paused={isTurning || !interactive}
        onVisibleFaceChange={setVisibleFace}
      />
      <SceneReady onReady={onReady} />

      <Pedestal visible={controlsVisible} />
      <group>
        {cubies.map((cubie) => (
          <CubeletLayer key={cubie.id} cubie={cubie} activeMove={activeMove} />
        ))}
        {activeMove && (
          <TurningLayer
            cubies={activeCubies}
            move={activeMove}
            onComplete={finishMove}
          />
        )}
        <FaceMoveControls
          visibleFace={visibleFace}
          visible={controlsVisible && !shuffling && !solved}
          disabled={!interactive || solved}
          fadeFaces={fadeArrowFaces}
          onArrowHoverChange={handleArrowHoverChange}
          onTurn={(move) => {
            onShuffleChange(false)
            handleArrowHoverChange(false)
            onManualMoveStart?.()
            requestMove(move, 'manual')
          }}
        />
      </group>
    </>
  )
})

const RubiksCube = memo(forwardRef(function RubiksCube(
  {
    shuffling,
    snapToFace,
    fadeArrowFaces,
    controlsVisible,
    interactive,
    rendering,
    returnRequested,
    onReturnReady,
    onReady,
    onShuffleChange,
    onSolveStatsChange,
    onMoveCounterZeroUndo,
    onManualMoveStart,
    onSolved,
    solved,
    resetView,
  },
  ref
) {
  return (
    <Canvas
      style={{ pointerEvents: interactive ? 'auto' : 'none' }}
      camera={CUBE_CAMERA}
      frameloop={rendering ? 'always' : 'demand'}
      dpr={[1.5, 2]}
      gl={{
        antialias: true,
        alpha: true,
        toneMappingExposure: 1.12,
      }}
    >
      <RubiksScene
        ref={ref}
        shuffling={shuffling}
        snapToFace={snapToFace}
        fadeArrowFaces={fadeArrowFaces}
        controlsVisible={controlsVisible}
        interactive={interactive}
        returnRequested={returnRequested}
        onReturnReady={onReturnReady}
        onReady={onReady}
        onShuffleChange={onShuffleChange}
        onSolveStatsChange={onSolveStatsChange}
        onMoveCounterZeroUndo={onMoveCounterZeroUndo}
        onManualMoveStart={onManualMoveStart}
        onSolved={onSolved}
        solved={solved}
        resetView={resetView}
      />
    </Canvas>
  )
}))

export default RubiksCube
