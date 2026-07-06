import { useEffect, useMemo, useRef, useState } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useClock from '../../hooks/useClock'
import useScreenWake from '../../hooks/useScreenWake'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'

const SCREEN_SIZE = [4.6, 2.56]
const SCREEN_HITBOX_SIZE = [4.64, 2.6]
const SCREEN_PLANE_Z = 0.067
const SCREEN_FRAME_UPDATE_EPSILON = 0.015
const disableRaycast = () => null

export default function Monitor() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const basketballDragActive = useExperienceStore((state) => state.basketballDragActive)
  const setInteractionMode = useExperienceStore((state) => state.setInteractionMode)
  const setMonitorScreenFrame = useExperienceStore((state) => state.setMonitorScreenFrame)
  const canTrackHover = interactionMode === INTERACTION_MODES.HOME
  const canInteract = canTrackHover && !basketballDragActive
  const active =
    interactionMode === INTERACTION_MODES.MONITOR ||
    interactionMode === INTERACTION_MODES.MONITOR_RETURN
  const { awake, interactionProps } = useScreenWake(active, canInteract, canTrackHover)
  const screenMaterial = useRef(null)
  const glowLight = useRef(null)
  const group = useRef(null)
  const lastScreenFrame = useRef(null)
  const now = useClock(awake)
  const screenCorners = useMemo(() => [
    new THREE.Vector3(-SCREEN_SIZE[0] / 2, SCREEN_SIZE[1] / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(SCREEN_SIZE[0] / 2, SCREEN_SIZE[1] / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(SCREEN_SIZE[0] / 2, -SCREEN_SIZE[1] / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(-SCREEN_SIZE[0] / 2, -SCREEN_SIZE[1] / 2, SCREEN_PLANE_Z),
  ], [])
  const projectedCorner = useMemo(() => new THREE.Vector3(), [])
  const lockscreen = useTexture('/assets/wallpaper_images/monitor-lockscreen.jpg')
  const [lockscreenDisplay] = useState(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 800

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter

    return { canvas, texture }
  })
  const lockscreenDisplayRef = useRef(lockscreenDisplay)

  useFrame(({ camera, size }, delta) => {
    const screenPower =
      awake && interactionMode !== INTERACTION_MODES.MONITOR_RETURN ? 1 : 0
    const glowPower = awake && !active ? 1 : 0
    if (screenMaterial.current) {
      screenMaterial.current.emissiveIntensity = THREE.MathUtils.damp(
        screenMaterial.current.emissiveIntensity,
        screenPower * 0.6,
        6,
        delta,
      )
      screenMaterial.current.opacity = THREE.MathUtils.damp(
        screenMaterial.current.opacity,
        screenPower,
        8,
        delta,
      )
    }
    if (glowLight.current) {
      glowLight.current.intensity = THREE.MathUtils.damp(
        glowLight.current.intensity,
        glowPower * 1.3,
        7,
        delta,
      )
    }

    if (active && group.current) {
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      const projectedPoints = []

      for (const corner of screenCorners) {
        projectedCorner.copy(corner).applyMatrix4(group.current.matrixWorld).project(camera)
        const x = (projectedCorner.x * 0.5 + 0.5) * size.width
        const y = (-projectedCorner.y * 0.5 + 0.5) * size.height

        projectedPoints.push({ x, y })
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }

      const nextFrame = {
        left: minX,
        top: minY,
        width: maxX - minX,
        height: maxY - minY,
        corners: projectedPoints.map((point) => ({
          x: point.x - minX,
          y: point.y - minY,
        })),
      }
      const previousFrame = lastScreenFrame.current
      const cornersChanged =
        !previousFrame ||
        previousFrame.corners?.length !== nextFrame.corners.length ||
        nextFrame.corners.some((corner, index) => {
          const previousCorner = previousFrame.corners?.[index]
          return (
            !previousCorner ||
            Math.abs(previousCorner.x - corner.x) > SCREEN_FRAME_UPDATE_EPSILON ||
            Math.abs(previousCorner.y - corner.y) > SCREEN_FRAME_UPDATE_EPSILON
          )
        })
      const frameChanged =
        !previousFrame ||
        Math.abs(previousFrame.left - nextFrame.left) > SCREEN_FRAME_UPDATE_EPSILON ||
        Math.abs(previousFrame.top - nextFrame.top) > SCREEN_FRAME_UPDATE_EPSILON ||
        Math.abs(previousFrame.width - nextFrame.width) > SCREEN_FRAME_UPDATE_EPSILON ||
        Math.abs(previousFrame.height - nextFrame.height) > SCREEN_FRAME_UPDATE_EPSILON ||
        cornersChanged

      if (frameChanged && nextFrame.width > 0 && nextFrame.height > 0) {
        lastScreenFrame.current = nextFrame
        setMonitorScreenFrame(nextFrame)
      }
    }
  })

  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const date = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  useEffect(() => {
    const { canvas, texture } = lockscreenDisplayRef.current
    const context = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    context.drawImage(lockscreen.image, 0, 0, width, height)

    const tint = context.createLinearGradient(0, 0, 0, height)
    tint.addColorStop(0, 'rgba(5, 5, 14, 0.03)')
    tint.addColorStop(0.66, 'rgba(8, 7, 25, 0.06)')
    tint.addColorStop(1, 'rgba(8, 7, 25, 0.3)')
    context.fillStyle = tint
    context.fillRect(0, 0, width, height)

    context.save()
    context.fillStyle = '#ffffff'
    context.textAlign = 'center'
    context.shadowColor = 'rgba(0, 0, 0, 0.48)'
    context.shadowBlur = 16
    context.font = '300 104px Inter, "Segoe UI", Arial, sans-serif'
    context.fillText(time, width / 2, 308)
    context.font = '400 31px Inter, "Segoe UI", Arial, sans-serif'
    context.fillText(date, width / 2, 362)

    context.textAlign = 'left'
    context.font = '400 21px Inter, "Segoe UI", Arial, sans-serif'
    context.fillText("Cole's Workstation", 45, height - 45)
    context.textAlign = 'right'
    context.fillText('Click to unlock', width - 45, height - 45)
    context.restore()

    texture.needsUpdate = true
  }, [date, lockscreen.image, time])

  useEffect(() => () => {
    lockscreenDisplayRef.current.texture.dispose()
  }, [])

  const openMonitor = (event) => {
    if (!canInteract) return
    event.stopPropagation()
    setInteractionMode(INTERACTION_MODES.MONITOR)
  }

  return (
    <group
      ref={group}
      position={[0, 2.16, -0.32]}
    >
      <RoundedBox args={[4.74, 2.7, 0.12]} radius={0.055} smoothness={12} castShadow>
        <meshStandardMaterial color="#14181e" metalness={0.7} roughness={0.23} />
      </RoundedBox>
      <mesh position={[0, 0, 0.064]} raycast={disableRaycast}>
        <planeGeometry args={SCREEN_SIZE} />
        <meshStandardMaterial color="#06080d" roughness={0.38} />
      </mesh>
      <mesh position={[0, 0, 0.067]} raycast={disableRaycast}>
        <planeGeometry args={SCREEN_SIZE} />
        <meshStandardMaterial
          ref={screenMaterial}
          map={lockscreenDisplay.texture}
          emissiveMap={lockscreenDisplay.texture}
          emissive="#ffffff"
          emissiveIntensity={0}
          transparent
          opacity={0}
          toneMapped={false}
        />
      </mesh>
      <mesh
        name="monitor-screen-hitbox"
        position={[0, 0, 0.115]}
        renderOrder={20}
        {...interactionProps}
        onClick={openMonitor}
      >
        <planeGeometry args={SCREEN_HITBOX_SIZE} />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthTest={false}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>
      <pointLight
        ref={glowLight}
        position={[0, -0.15, 1.5]}
        color="#6366f1"
        intensity={0}
        distance={4.8}
      />
      <RoundedBox args={[0.14, 0.78, 0.13]} radius={0.02} smoothness={8} position={[0, -1.72, -0.03]} castShadow>
        <meshStandardMaterial color="#262931" metalness={0.68} roughness={0.28} />
      </RoundedBox>
      <mesh position={[0, -2.11, 0.04]} castShadow>
        <cylinderGeometry args={[0.72, 0.83, 0.05, 64]} />
        <meshStandardMaterial color="#20232a" metalness={0.6} roughness={0.29} />
      </mesh>
    </group>
  )
}
