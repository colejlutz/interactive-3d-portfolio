import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Cubelet from '../rubiks/src/components/Cubelet'
import { coordToPosition, createSolvedCube } from '../rubiks/src/rubiks/cubeMath'
import { RUBIKS_PRESENTATION } from '../rubiks/rubiksPresentation'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'
import { requestCursor } from '../../utils/cursorManager'

const solvedCube = createSolvedCube()
const DESK_SIZE_RATIO = 0.87
const PREVIOUS_DESK_SCALE = 0.22125 * DESK_SIZE_RATIO
const DESK_RESIZE_RATIO = 0.9
const DESK_SCALE = PREVIOUS_DESK_SCALE * DESK_RESIZE_RATIO
// Slightly over-rotate the front toward the user's right to reveal a narrow left face.
const REST_ROTATION = [0, 0.52, 0]
const PREVIOUS_REST_POSITION = new THREE.Vector3(-3.42, 0.88, 0.72)
const CUBE_HALF_EXTENT = RUBIKS_PRESENTATION.cubeExtent / 2
// Keep the bottom/back/left tabletop corner fixed while scaling toward the cube's center.
const DESK_ANCHOR_CORRECTION = new THREE.Vector3(
  -CUBE_HALF_EXTENT,
  -CUBE_HALF_EXTENT,
  -CUBE_HALF_EXTENT,
)
  .multiplyScalar(PREVIOUS_DESK_SCALE - DESK_SCALE)
  .applyEuler(new THREE.Euler(...REST_ROTATION))
const REST_POSITION = PREVIOUS_REST_POSITION
  .clone()
  .add(DESK_ANCHOR_CORRECTION)
  .toArray()
const DESK_HITBOX_SIZE = 0.79 * DESK_RESIZE_RATIO
const HOVER_LIFT = 0.17
const HOVER_BOB_AMPLITUDE = 0.025
const HOVER_BOB_SPEED = 2.6
const SOLVER_CAMERA_DISTANCE = new THREE.Vector3(
  ...RUBIKS_PRESENTATION.solverCamera.position,
).length()
const SOLVER_VIEW_HEIGHT = 2 * Math.tan(
  THREE.MathUtils.degToRad(RUBIKS_PRESENTATION.solverCamera.fov) / 2,
) * SOLVER_CAMERA_DISTANCE
const SOLVER_CUBE_SCREEN_RATIO = RUBIKS_PRESENTATION.cubeExtent / SOLVER_VIEW_HEIGHT

const setOpacity = (object, opacity) => {
  object.traverse((child) => {
    if (!child.material) return

    const materials = Array.isArray(child.material) ? child.material : [child.material]

    for (const material of materials) {
      material.transparent = opacity < 0.999
      material.opacity = opacity
      material.depthWrite = opacity > 0.98
    }
  })
}

export default function RubiksCubePreview({ onPrepareRubiks }) {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const basketballDragActive = useExperienceStore((state) => state.basketballDragActive)
  const rubiksStageVisible = useExperienceStore((state) => state.rubiksStageVisible)
  const rubiksDeskCubies = useExperienceStore((state) => state.rubiksDeskCubies)
  const rubiksDeskViewQuaternion = useExperienceStore(
    (state) => state.rubiksDeskViewQuaternion,
  )
  const startRubiksTransition = useExperienceStore((state) => state.startRubiksTransition)
  const setRubiksPreviewArrived = useExperienceStore((state) => state.setRubiksPreviewArrived)
  const [hovered, setHovered] = useState(false)
  const group = useRef(null)
  const visualGroup = useRef(null)
  const leaveTimeout = useRef(null)
  const arrivalReported = useRef(false)
  const visualOpacity = useRef(1)
  const appliedDeskViewQuaternion = useRef(null)
  const wasOpening = useRef(false)
  const targetPosition = useMemo(() => new THREE.Vector3(...REST_POSITION), [])
  const targetRay = useMemo(() => new THREE.Vector3(), [])
  const restingQuaternion = useRef(
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...REST_ROTATION)),
  )
  const targetQuaternion = useMemo(() => new THREE.Quaternion(), [])
  const solverViewQuaternion = useMemo(() => new THREE.Quaternion(), [])
  const returnHandoffQuaternion = useMemo(() => new THREE.Quaternion(), [])
  const presentationPitch = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(
      Math.atan2(
        RUBIKS_PRESENTATION.solverCamera.position[1],
        RUBIKS_PRESENTATION.solverCamera.position[2],
      ),
      0,
      0,
    )),
    [],
  )
  const canTrackHover = interactionMode === INTERACTION_MODES.HOME
  const canInteract = canTrackHover && !basketballDragActive
  const highlighted = hovered && canInteract
  const opening =
    interactionMode === INTERACTION_MODES.RUBIKS_TRANSITION ||
    interactionMode === INTERACTION_MODES.RUBIKS

  useEffect(() => {
    if (!highlighted) return undefined
    onPrepareRubiks?.()
    return requestCursor('pointer')
  }, [highlighted, onPrepareRubiks])

  useEffect(() => () => {
    window.clearTimeout(leaveTimeout.current)
  }, [])

  const trackHover = (event) => {
    if (!canTrackHover) return
    event.stopPropagation()
    window.clearTimeout(leaveTimeout.current)
    setHovered(true)
  }

  useFrame(({ camera, clock, size }, delta) => {
    if (!group.current) return

    const returningFromSolver = !opening && wasOpening.current
    if (
      !opening &&
      rubiksDeskViewQuaternion &&
      appliedDeskViewQuaternion.current !== rubiksDeskViewQuaternion
    ) {
      solverViewQuaternion.fromArray(rubiksDeskViewQuaternion).invert()
      returnHandoffQuaternion
        .copy(camera.quaternion)
        .multiply(solverViewQuaternion)
      appliedDeskViewQuaternion.current = rubiksDeskViewQuaternion

      if (returningFromSolver) {
        group.current.quaternion.copy(returnHandoffQuaternion)
      }
    }

    if (opening) {
      targetRay
        .set(...RUBIKS_PRESENTATION.ndcPosition, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize()
      targetPosition
        .copy(camera.position)
        .addScaledVector(targetRay, RUBIKS_PRESENTATION.mainSceneDistance)
      targetQuaternion.copy(camera.quaternion).multiply(presentationPitch)
    } else {
      arrivalReported.current = false
      targetPosition.set(
        REST_POSITION[0],
        highlighted
          ? REST_POSITION[1] + HOVER_LIFT +
            Math.sin(clock.elapsedTime * HOVER_BOB_SPEED) * HOVER_BOB_AMPLITUDE
          : REST_POSITION[1],
        REST_POSITION[2],
      )
      targetQuaternion.copy(restingQuaternion.current)
    }

    group.current.position.lerp(
      targetPosition,
      1 - Math.exp(-(opening ? 6.4 : 5.2) * delta),
    )
    group.current.quaternion.slerp(
      targetQuaternion,
      1 - Math.exp(-(opening ? 6.4 : 5.2) * delta),
    )

    const presentationFrameSize = Math.min(
      Math.min(size.width, size.height) * RUBIKS_PRESENTATION.frameViewportRatio,
      RUBIKS_PRESENTATION.frameMaxPixels,
    )
    const targetPixelHeight = presentationFrameSize * SOLVER_CUBE_SCREEN_RATIO
    const mainViewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) *
      RUBIKS_PRESENTATION.mainSceneDistance
    const targetWorldHeight = mainViewHeight * (targetPixelHeight / size.height)
    const presentationScale = targetWorldHeight / (RUBIKS_PRESENTATION.cubeExtent * DESK_SCALE)
    const scale = THREE.MathUtils.damp(
      group.current.scale.x,
      opening ? presentationScale : highlighted ? 1.018 : 1,
      opening ? 6.4 : 4.8,
      delta,
    )
    group.current.scale.setScalar(scale)
    wasOpening.current = opening

    if (
      opening &&
      !arrivalReported.current &&
      group.current.position.distanceTo(targetPosition) < 0.035 &&
      group.current.quaternion.angleTo(targetQuaternion) < 0.025 &&
      Math.abs(scale - presentationScale) < 0.025
    ) {
      arrivalReported.current = true
      setRubiksPreviewArrived(true)
    }

    if (!visualGroup.current) return

    const targetOpacity = rubiksStageVisible ? 0 : 1
    const nextOpacity = THREE.MathUtils.damp(
      visualOpacity.current,
      targetOpacity,
      11,
      delta,
    )
    visualGroup.current.visible = targetOpacity > 0 || nextOpacity > 0.015

    if (Math.abs(nextOpacity - visualOpacity.current) > 0.0001) {
      visualOpacity.current = nextOpacity
      setOpacity(visualGroup.current, nextOpacity)
    }
  })

  return (
    <group
      ref={group}
      position={REST_POSITION}
      rotation={REST_ROTATION}
    >
      <mesh
        onPointerOver={trackHover}
        onPointerMove={trackHover}
        onPointerOut={(event) => {
          event.stopPropagation()
          window.clearTimeout(leaveTimeout.current)
          leaveTimeout.current = window.setTimeout(() => setHovered(false), 90)
        }}
        onClick={(event) => {
          if (!canInteract) return
          event.stopPropagation()
          onPrepareRubiks?.()
          startRubiksTransition()
        }}
      >
        <boxGeometry args={[DESK_HITBOX_SIZE, DESK_HITBOX_SIZE, DESK_HITBOX_SIZE]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <group ref={visualGroup} scale={DESK_SCALE}>
        {(rubiksDeskCubies ?? solvedCube).map((cubie) => (
          <Cubelet
            key={cubie.id}
            cubie={cubie}
            position={coordToPosition(cubie.coord)}
            stickerEmissiveIntensity={0}
            materialVariant="preview"
            castShadow
          />
        ))}
      </group>
    </group>
  )
}
