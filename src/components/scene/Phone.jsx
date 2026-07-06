import { useEffect, useMemo, useRef, useState } from 'react'
import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useClock from '../../hooks/useClock'
import useScreenWake from '../../hooks/useScreenWake'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'

const PHONE_WIDTH = 0.86
const PHONE_HEIGHT = 1.78
const PHONE_DEPTH = 0.075
const BODY_CORNER_RADIUS = 0.145
const BODY_EDGE_BEVEL = 0.012
const SCREEN_WIDTH = 0.775
const SCREEN_HEIGHT = 1.678
const SCREEN_CORNER_RADIUS = 0.105
const SCREEN_LOCAL_Y = 0
const SCREEN_PLANE_Z = 0.0405
const SCREEN_FRAME_UPDATE_EPSILON = 0.015
const REST_POSITION = [3.12, 0.611, 0.64]
const REST_ROTATION = [-Math.PI / 2, 0, -0.16]
const REST_SCALE = 0.8
const FOCUS_SCALE = 1
const REST_SCALE_ANCHOR = [-PHONE_WIDTH / 2, -PHONE_HEIGHT / 2, -PHONE_DEPTH / 2]
const FOCUS_CAMERA_POSITION = [2.74, 2.92, 3.74]
const FOCUS_CAMERA_LOOK_AT = [3.12, 0.62, 0.64]
const FOCUS_CAMERA_FOV = 39
const FOCUS_NDC_POSITION = [0, -0.025]
const FOCUS_CAMERA_DISTANCE = 2.92
const FOCUS_POSITION_EPSILON = 0.01
const FOCUS_ROTATION_EPSILON = 0.006
const FOCUS_SCALE_EPSILON = 0.006
const LOCKSCREEN_TEXTURE_WIDTH = 709
const LOCKSCREEN_TEXTURE_HEIGHT = 1536

const restScaleOffset = new THREE.Vector3(...REST_SCALE_ANCHOR)
  .applyEuler(new THREE.Euler(...REST_ROTATION))
  .multiplyScalar(1 - REST_SCALE)
const SCALED_REST_POSITION = [
  REST_POSITION[0] + restScaleOffset.x,
  REST_POSITION[1] + restScaleOffset.y,
  REST_POSITION[2] + restScaleOffset.z,
]

function createRoundedRectangleShape(width, height, radius) {
  const left = -width / 2
  const right = width / 2
  const bottom = -height / 2
  const top = height / 2
  const shape = new THREE.Shape()

  shape.moveTo(left + radius, bottom)
  shape.lineTo(right - radius, bottom)
  shape.quadraticCurveTo(right, bottom, right, bottom + radius)
  shape.lineTo(right, top - radius)
  shape.quadraticCurveTo(right, top, right - radius, top)
  shape.lineTo(left + radius, top)
  shape.quadraticCurveTo(left, top, left, top - radius)
  shape.lineTo(left, bottom + radius)
  shape.quadraticCurveTo(left, bottom, left + radius, bottom)

  return shape
}

function createPhoneBodyGeometry() {
  const geometry = new THREE.ExtrudeGeometry(
    createRoundedRectangleShape(PHONE_WIDTH, PHONE_HEIGHT, BODY_CORNER_RADIUS),
    {
      depth: PHONE_DEPTH - BODY_EDGE_BEVEL * 2,
      bevelEnabled: true,
      bevelThickness: BODY_EDGE_BEVEL,
      bevelSize: BODY_EDGE_BEVEL,
      bevelSegments: 6,
      curveSegments: 16,
      steps: 1,
    },
  )

  geometry.center()
  geometry.computeVertexNormals()
  return geometry
}

function createDisplayGeometry() {
  const geometry = new THREE.ShapeGeometry(
    createRoundedRectangleShape(SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CORNER_RADIUS),
    32,
  )
  const positions = geometry.attributes.position
  const uv = geometry.attributes.uv

  for (let index = 0; index < positions.count; index += 1) {
    uv.setXY(
      index,
      (positions.getX(index) + SCREEN_WIDTH / 2) / SCREEN_WIDTH,
      (positions.getY(index) + SCREEN_HEIGHT / 2) / SCREEN_HEIGHT,
    )
  }

  uv.needsUpdate = true
  return geometry
}

function drawImageCover(context, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height)
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  const sourceX = (image.width - sourceWidth) / 2
  const sourceY = (image.height - sourceHeight) / 2

  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height)
}

function drawRoundedRect(context, x, y, width, height, radius) {
  context.beginPath()
  context.moveTo(x + radius, y)
  context.lineTo(x + width - radius, y)
  context.quadraticCurveTo(x + width, y, x + width, y + radius)
  context.lineTo(x + width, y + height - radius)
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  context.lineTo(x + radius, y + height)
  context.quadraticCurveTo(x, y + height, x, y + height - radius)
  context.lineTo(x, y + radius)
  context.quadraticCurveTo(x, y, x + radius, y)
  context.closePath()
}

function drawCanvasStatusBar(context, width, time) {
  context.save()
  context.fillStyle = '#ffffff'
  context.strokeStyle = '#ffffff'
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.shadowBlur = 0

  context.textAlign = 'left'
  context.font = '800 34px Inter, "Segoe UI", Arial, sans-serif'
  context.fillText(time, 58, 78)

  const batteryX = width - 83
  const wifiX = batteryX - 31
  const barX = wifiX - 60
  const barBase = 78
  const barWidth = 5
  const barGap = 5
  const barHeights = [9, 14, 20, 25]

  barHeights.forEach((barHeight, index) => {
    drawRoundedRect(
      context,
      barX + index * (barWidth + barGap),
      barBase - barHeight,
      barWidth,
      barHeight,
      2.5,
    )
    context.fill()
  })

  context.lineWidth = 5
  context.beginPath()
  context.moveTo(wifiX - 17, 61)
  context.quadraticCurveTo(wifiX, 48, wifiX + 17, 61)
  context.stroke()
  context.beginPath()
  context.moveTo(wifiX - 9, 70)
  context.quadraticCurveTo(wifiX, 63, wifiX + 9, 70)
  context.stroke()
  context.beginPath()
  context.arc(wifiX, 78, 3.5, 0, Math.PI * 2)
  context.fill()

  const batteryY = 56
  drawRoundedRect(context, batteryX, batteryY, 44, 22, 6)
  context.lineWidth = 3.5
  context.stroke()
  drawRoundedRect(context, batteryX + 6, batteryY + 5, 32, 12, 3)
  context.fill()
  drawRoundedRect(context, batteryX + 47, batteryY + 7, 4, 8, 2)
  context.fill()

  context.restore()
}

const formatLockscreenTime = (date) =>
  date
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s?[AP]M$/i, '')

const formatLockscreenDate = (date) => {
  const day = date.toLocaleDateString([], { day: 'numeric' })
  const weekday = date.toLocaleDateString([], { weekday: 'short' })

  return `${day} ${weekday}`
}

export default function Phone() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const basketballDragActive = useExperienceStore((state) => state.basketballDragActive)
  const setInteractionMode = useExperienceStore((state) => state.setInteractionMode)
  const setPhoneScreenFrame = useExperienceStore((state) => state.setPhoneScreenFrame)
  const setPhoneFocusSettled = useExperienceStore((state) => state.setPhoneFocusSettled)
  const canTrackHover = interactionMode === INTERACTION_MODES.HOME
  const canInteract = canTrackHover && !basketballDragActive
  const active =
    interactionMode === INTERACTION_MODES.PHONE ||
    interactionMode === INTERACTION_MODES.PHONE_CLOSING ||
    interactionMode === INTERACTION_MODES.PHONE_RETURN
  const { awake, interactionProps } = useScreenWake(active, canInteract, canTrackHover)
  const screenMaterial = useRef(null)
  const screenLight = useRef(null)
  const group = useRef(null)
  const lastScreenFrame = useRef(null)
  const focusSettled = useRef(false)
  const now = useClock(awake || active)
  const targetPosition = useMemo(() => new THREE.Vector3(...REST_POSITION), [])
  const targetQuaternion = useMemo(() => new THREE.Quaternion(), [])
  const restingQuaternion = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(...REST_ROTATION)),
    [],
  )
  const focusCameraPosition = useMemo(() => new THREE.Vector3(...FOCUS_CAMERA_POSITION), [])
  const focusCameraQuaternion = useMemo(() => {
    const matrix = new THREE.Matrix4().lookAt(
      new THREE.Vector3(...FOCUS_CAMERA_POSITION),
      new THREE.Vector3(...FOCUS_CAMERA_LOOK_AT),
      new THREE.Vector3(0, 1, 0),
    )

    return new THREE.Quaternion().setFromRotationMatrix(matrix)
  }, [])
  const focusRay = useMemo(() => new THREE.Vector3(), [])
  const bodyGeometry = useMemo(() => createPhoneBodyGeometry(), [])
  const screenGeometry = useMemo(() => createDisplayGeometry(), [])
  const screenCorners = useMemo(() => [
    new THREE.Vector3(-SCREEN_WIDTH / 2, SCREEN_LOCAL_Y + SCREEN_HEIGHT / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(SCREEN_WIDTH / 2, SCREEN_LOCAL_Y + SCREEN_HEIGHT / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(SCREEN_WIDTH / 2, SCREEN_LOCAL_Y - SCREEN_HEIGHT / 2, SCREEN_PLANE_Z),
    new THREE.Vector3(-SCREEN_WIDTH / 2, SCREEN_LOCAL_Y - SCREEN_HEIGHT / 2, SCREEN_PLANE_Z),
  ], [])
  const projectedCorner = useMemo(() => new THREE.Vector3(), [])
  const islandGeometry = useMemo(
    () => new THREE.ShapeGeometry(createRoundedRectangleShape(0.245, 0.064, 0.032), 24),
    [],
  )
  const wallpaper = useTexture('/assets/wallpaper_images/phone-lockscreen-real.jpg', (loadedTexture) => {
    loadedTexture.colorSpace = THREE.SRGBColorSpace
  })
  const [lockscreenDisplay] = useState(() => {
    const canvas = document.createElement('canvas')
    canvas.width = LOCKSCREEN_TEXTURE_WIDTH
    canvas.height = LOCKSCREEN_TEXTURE_HEIGHT

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.anisotropy = 4

    return { canvas, texture }
  })
  const lockscreenDisplayRef = useRef(lockscreenDisplay)

  useEffect(() => () => {
    bodyGeometry.dispose()
    screenGeometry.dispose()
    islandGeometry.dispose()
  }, [bodyGeometry, islandGeometry, screenGeometry])

  useEffect(() => {
    const { canvas, texture } = lockscreenDisplayRef.current
    const context = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height
    const time = formatLockscreenTime(now)
    const date = formatLockscreenDate(now)

    drawImageCover(context, wallpaper.image, width, height)

    const topShade = context.createLinearGradient(0, 0, 0, height * 0.36)
    topShade.addColorStop(0, 'rgba(0, 0, 0, 0.18)')
    topShade.addColorStop(0.48, 'rgba(0, 0, 0, 0.06)')
    topShade.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.fillStyle = topShade
    context.fillRect(0, 0, width, height * 0.36)

    drawCanvasStatusBar(context, width, time)

    context.save()
    context.fillStyle = '#ffffff'
    context.textAlign = 'center'
    context.shadowColor = 'rgba(0, 0, 0, 0.22)'
    context.shadowBlur = 10
    context.font = '800 36px Inter, "Segoe UI", Arial, sans-serif'
    context.fillText(date, width / 2, 132)
    context.font = '600 156px Inter, "Segoe UI", Arial, sans-serif'
    context.fillText(time, width / 2, 292)

    drawRoundedRect(context, width / 2 - 84, 38, 168, 54, 27)
    context.fillStyle = '#020305'
    context.shadowBlur = 0
    context.fill()
    context.beginPath()
    context.arc(width / 2 + 52, 65, 10, 0, Math.PI * 2)
    context.fillStyle = '#07101a'
    context.fill()
    context.restore()

    texture.needsUpdate = true
  }, [now, wallpaper.image])

  useEffect(() => () => {
    lockscreenDisplayRef.current.texture.dispose()
  }, [])

  useFrame(({ camera, size }, delta) => {
    const focused =
      interactionMode === INTERACTION_MODES.PHONE ||
      interactionMode === INTERACTION_MODES.PHONE_CLOSING
    const returning = interactionMode === INTERACTION_MODES.PHONE_RETURN
    const physicalLockscreenVisible = awake && !returning && (!focused || !focusSettled.current)

    if (group.current) {
      if (focused) {
        const aspect = size.height > 0 ? size.width / size.height : 1
        const halfFovHeight = Math.tan(THREE.MathUtils.degToRad(FOCUS_CAMERA_FOV) / 2)

        focusRay
          .set(
            FOCUS_NDC_POSITION[0] * aspect * halfFovHeight,
            FOCUS_NDC_POSITION[1] * halfFovHeight,
            -1,
          )
          .normalize()
          .applyQuaternion(focusCameraQuaternion)
        targetPosition.copy(focusCameraPosition).addScaledVector(focusRay, FOCUS_CAMERA_DISTANCE)
        targetQuaternion.copy(focusCameraQuaternion)
      } else {
        targetPosition.set(...SCALED_REST_POSITION)
        targetQuaternion.copy(restingQuaternion)
      }

      const transformSpeed = focused ? 5.2 : returning ? 5.8 : 4.5
      const transformEasing = 1 - Math.exp(-transformSpeed * delta)
      const targetScale = focused ? FOCUS_SCALE : REST_SCALE
      group.current.position.lerp(targetPosition, transformEasing)
      group.current.quaternion.slerp(targetQuaternion, transformEasing)
      const nextScale = THREE.MathUtils.damp(
        group.current.scale.x,
        targetScale,
        transformSpeed,
        delta,
      )
      group.current.scale.setScalar(nextScale)

      const positionDistance = group.current.position.distanceTo(targetPosition)
      const rotationDistance = group.current.quaternion.angleTo(targetQuaternion)
      const scaleDistance = Math.abs(group.current.scale.x - targetScale)
      if (focused && positionDistance < FOCUS_POSITION_EPSILON) {
        group.current.position.copy(targetPosition)
      }
      if (focused && rotationDistance < FOCUS_ROTATION_EPSILON) {
        group.current.quaternion.copy(targetQuaternion)
      }
      if (focused && scaleDistance < FOCUS_SCALE_EPSILON) {
        group.current.scale.setScalar(targetScale)
      }

      const arrived =
        focused &&
        group.current.position.distanceTo(targetPosition) <= FOCUS_POSITION_EPSILON &&
        group.current.quaternion.angleTo(targetQuaternion) <= FOCUS_ROTATION_EPSILON &&
        Math.abs(group.current.scale.x - targetScale) <= FOCUS_SCALE_EPSILON

      if (arrived !== focusSettled.current) {
        focusSettled.current = arrived
        setPhoneFocusSettled(arrived)
      }
    }

    if (screenMaterial.current) {
      screenMaterial.current.opacity = THREE.MathUtils.damp(
        screenMaterial.current.opacity,
        physicalLockscreenVisible ? 1 : 0,
        8,
        delta,
      )
    }
    if (screenLight.current) {
      screenLight.current.intensity = THREE.MathUtils.damp(
        screenLight.current.intensity,
        physicalLockscreenVisible ? 0.62 : 0,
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
        setPhoneScreenFrame(nextFrame)
      }
    }
  })

  return (
    <group
      ref={group}
      position={SCALED_REST_POSITION}
      rotation={REST_ROTATION}
      scale={REST_SCALE}
      {...interactionProps}
    >
      <mesh geometry={bodyGeometry} castShadow receiveShadow dispose={null}>
        <meshPhysicalMaterial
          color="#050607"
          metalness={0.02}
          roughness={0.86}
          clearcoat={0}
          specularIntensity={0.08}
        />
      </mesh>

      <mesh geometry={screenGeometry} position={[0, SCREEN_LOCAL_Y, 0.0365]} dispose={null}>
        <meshPhysicalMaterial
          color="#020305"
          metalness={0.08}
          roughness={0.11}
          clearcoat={0.92}
          clearcoatRoughness={0.045}
        />
      </mesh>
      <mesh geometry={screenGeometry} position={[0, SCREEN_LOCAL_Y, 0.0405]} dispose={null}>
        <meshBasicMaterial
          ref={screenMaterial}
          map={lockscreenDisplay.texture}
          transparent
          opacity={0}
          depthTest
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh position={[-0.436, 0.28, 0.003]} castShadow>
        <boxGeometry args={[0.014, 0.22, 0.032]} />
        <meshPhysicalMaterial color="#0b0d0f" metalness={0.62} roughness={0.23} />
      </mesh>
      <mesh position={[-0.436, 0.01, 0.003]} castShadow>
        <boxGeometry args={[0.014, 0.17, 0.032]} />
        <meshPhysicalMaterial color="#0b0d0f" metalness={0.62} roughness={0.23} />
      </mesh>
      <mesh position={[0.436, 0.2, 0.003]} castShadow>
        <boxGeometry args={[0.014, 0.27, 0.032]} />
        <meshPhysicalMaterial color="#0b0d0f" metalness={0.62} roughness={0.23} />
      </mesh>

      <mesh
        position={[0, 0, 0.05]}
        renderOrder={30}
        {...interactionProps}
        onClick={(event) => {
          if (!canInteract) return
          event.stopPropagation()
          setInteractionMode(INTERACTION_MODES.PHONE)
        }}
      >
        <planeGeometry args={[PHONE_WIDTH, PHONE_HEIGHT]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <mesh geometry={islandGeometry} position={[0, 0.737, 0.039]} dispose={null}>
        <meshStandardMaterial color="#010203" metalness={0.18} roughness={0.3} />
      </mesh>
      <mesh position={[0.083, 0.737, 0.0395]}>
        <circleGeometry args={[0.012, 24]} />
        <meshStandardMaterial color="#07101a" metalness={0.2} roughness={0.25} />
      </mesh>

      <pointLight
        ref={screenLight}
        position={[0, 0, 0.28]}
        intensity={0}
        distance={2}
        color="#d7ebff"
      />
    </group>
  )
}
