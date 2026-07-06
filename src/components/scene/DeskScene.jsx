import { useEffect, useMemo, useRef } from 'react'
import { ContactShadows } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useMouseParallax from '../../hooks/useMouseParallax'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'
import BasketballStressBall from './BasketballStressBall'
import DegreeFrame from './DegreeFrame'
import Desk from './Desk'
import DeskPhotoFrame from './DeskPhotoFrame'
import Keyboard from './Keyboard'
import Monitor from './Monitor'
import Mouse from './Mouse'
import PcTower from './PcTower'
import Pencil from './Pencil'
import Phone from './Phone'
import RubiksCubePreview from './RubiksCubePreview'
import TrashCan from './TrashCan'
import WallPhotoFrames from './WallPhotoFrames'
import WallShelf from './WallShelf'

const FLOOR_Y = -1.13 - (1.34 * 1.75 * (10 / 9) - 1.34)
const FLOOR_DROP = -1.13 - FLOOR_Y
const BACK_WALL_Z = -2.53
const SIDE_WALL_X = 7.25
const WALL_FLOOR_OVERLAP = 0.035
const WALL_BOTTOM_Y = FLOOR_Y - WALL_FLOOR_OVERLAP
const BACK_WALL_TOP_Y = 2.62 + 10.5 / 2
const BACK_WALL_HEIGHT = BACK_WALL_TOP_Y - WALL_BOTTOM_Y
const BACK_WALL_CENTER_Y = WALL_BOTTOM_Y + BACK_WALL_HEIGHT / 2
const SIDE_WALL_TOP_Y = 2.35 + 9.2 / 2
const SIDE_WALL_HEIGHT = SIDE_WALL_TOP_Y - WALL_BOTTOM_Y
const SIDE_WALL_CENTER_Y = WALL_BOTTOM_Y + SIDE_WALL_HEIGHT / 2

function createFloorTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 512

  const depthGradient = context.createLinearGradient(0, 0, 0, canvas.height)
  depthGradient.addColorStop(0, '#8f7c69')
  depthGradient.addColorStop(0.48, '#82705f')
  depthGradient.addColorStop(1, '#6c5c50')
  context.fillStyle = depthGradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  const centerGlow = context.createRadialGradient(250, 230, 20, 250, 230, 330)
  centerGlow.addColorStop(0, 'rgba(224, 192, 156, 0.1)')
  centerGlow.addColorStop(0.7, 'rgba(224, 192, 156, 0.025)')
  centerGlow.addColorStop(1, 'rgba(32, 25, 23, 0.08)')
  context.fillStyle = centerGlow
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let line = 0; line < 18; line += 1) {
    const y = line * 29 + Math.sin(line * 1.7) * 3
    context.fillStyle = line % 3 === 0
      ? 'rgba(43, 35, 31, 0.032)'
      : 'rgba(238, 207, 172, 0.02)'
    context.fillRect(0, y, canvas.width, 1)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.4, 1.3)
  texture.anisotropy = 4
  return texture
}

const CAMERA_POSES = {
  [INTERACTION_MODES.HOME]: {
    position: [0, 3.05, 8.75],
    lookAt: [0, 1.86, -0.3],
    fov: 43,
  },
  [INTERACTION_MODES.MONITOR]: {
    position: [0, 2.35, 4.42],
    lookAt: [0, 2.15, -0.28],
    fov: 38,
  },
  [INTERACTION_MODES.MONITOR_RETURN]: {
    position: [0, 2.35, 4.42],
    lookAt: [0, 2.15, -0.28],
    fov: 38,
  },
  [INTERACTION_MODES.PHONE]: {
    position: [2.74, 2.92, 3.74],
    lookAt: [3.12, 0.62, 0.64],
    fov: 39,
  },
  [INTERACTION_MODES.PHONE_CLOSING]: {
    position: [2.74, 2.92, 3.74],
    lookAt: [3.12, 0.62, 0.64],
    fov: 39,
  },
  [INTERACTION_MODES.PHONE_RETURN]: {
    position: [2.74, 2.92, 3.74],
    lookAt: [3.12, 0.62, 0.64],
    fov: 39,
  },
  [INTERACTION_MODES.RUBIKS_TRANSITION]: {
    position: [0, 3.05, 8.75],
    lookAt: [0, 1.86, -0.3],
    fov: 43,
  },
  [INTERACTION_MODES.RUBIKS]: {
    position: [0, 3.05, 8.75],
    lookAt: [0, 1.86, -0.3],
    fov: 43,
  },
}

export function FocusTransitionManager() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const allowParallax = interactionMode === INTERACTION_MODES.HOME
  const pointer = useMouseParallax(allowParallax)
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_POSES.home.lookAt))
  const targetPosition = useMemo(() => new THREE.Vector3(), [])
  const targetLookAt = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera }, delta) => {
    const pose = CAMERA_POSES[interactionMode]
    const parallaxX = allowParallax ? pointer.current.x * 0.2 : 0
    const parallaxY = allowParallax ? -pointer.current.y * 0.1 : 0
    const speed = interactionMode === INTERACTION_MODES.RUBIKS ||
      interactionMode === INTERACTION_MODES.RUBIKS_TRANSITION
      ? 3.7
      : interactionMode === INTERACTION_MODES.HOME
        ? 3.4
        : 5.2

    targetPosition.set(
      pose.position[0] + parallaxX,
      pose.position[1] + parallaxY,
      pose.position[2],
    )
    targetLookAt.set(
      pose.lookAt[0] + parallaxX * 0.32,
      pose.lookAt[1] + parallaxY * 0.35,
      pose.lookAt[2],
    )

    const easing = 1 - Math.exp(-speed * delta)
    camera.position.lerp(targetPosition, easing)
    currentLookAt.current.lerp(targetLookAt, easing)
    camera.lookAt(currentLookAt.current)
    const targetFov = THREE.MathUtils.damp(camera.fov, pose.fov, speed, delta)
    if (Math.abs(targetFov - camera.fov) > 0.0001) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
  })

  return null
}

function RoomShell() {
  const floorTexture = useMemo(() => createFloorTexture(), [])

  useEffect(() => () => floorTexture.dispose(), [floorTexture])

  return (
    <>
      <mesh position={[0, BACK_WALL_CENTER_Y, BACK_WALL_Z]} receiveShadow>
        <planeGeometry args={[16, BACK_WALL_HEIGHT]} />
        <meshStandardMaterial color="#dfd2bd" roughness={0.92} />
      </mesh>
      <mesh position={[0, FLOOR_Y, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 15]} />
        <meshStandardMaterial map={floorTexture} roughness={0.91} metalness={0.01} />
      </mesh>
      <mesh position={[-SIDE_WALL_X, SIDE_WALL_CENTER_Y, 2.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, SIDE_WALL_HEIGHT]} />
        <meshStandardMaterial color="#cfbea8" roughness={0.94} />
      </mesh>
      <mesh position={[SIDE_WALL_X, SIDE_WALL_CENTER_Y, 2.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, SIDE_WALL_HEIGHT]} />
        <meshStandardMaterial color="#cfbea8" roughness={0.94} />
      </mesh>
    </>
  )
}

function CubeSpotlight() {
  const target = useMemo(() => {
    const spotlightTarget = new THREE.Object3D()
    spotlightTarget.position.set(-3.08, 1.02, 0.05)
    return spotlightTarget
  }, [])

  return (
    <>
      <primitive object={target} />
      <spotLight
        position={[-3.12, 4.65, 2.1]}
        target={target}
        color="#ffd9ad"
        intensity={18}
        angle={0.28}
        penumbra={0.56}
        decay={1.7}
        distance={8}
        castShadow
      />
    </>
  )
}

export default function DeskScene({ onPrepareRubiks }) {
  return (
    <>
      <color attach="background" args={['#c9bba9']} />
      <fog attach="fog" args={['#c9bba9', 12, 24]} />
      <FocusTransitionManager />
      <RoomShell />

      <ambientLight intensity={0.5} color="#fff2de" />
      <hemisphereLight intensity={0.65} color="#fff2dc" groundColor="#544133" />
      <spotLight
        position={[2.8, 6.8, 4.8]}
        color="#ffd8ad"
        intensity={70}
        angle={0.55}
        penumbra={0.82}
        distance={15}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[-4.3, 2.6, 1]} intensity={9} color="#f59c62" distance={7} />
      <pointLight position={[3.9, 2.9, 0.7]} intensity={4} color="#cddcff" distance={6} />
      <CubeSpotlight />
      <ContactShadows
        position={[0, -1.076 - FLOOR_DROP, 0.42]}
        opacity={0.3}
        scale={11}
        blur={2.5}
        far={4.5}
        resolution={256}
        color="#332824"
        frames={1}
      />

      <Desk />
      <DegreeFrame />
      <WallPhotoFrames />
      <WallShelf />
      <DeskPhotoFrame />
      <Monitor />
      <Phone />
      <Keyboard />
      <Mouse />
      <PcTower />
      <Pencil />
      <BasketballStressBall />
      <TrashCan />
      <RubiksCubePreview onPrepareRubiks={onPrepareRubiks} />
    </>
  )
}
