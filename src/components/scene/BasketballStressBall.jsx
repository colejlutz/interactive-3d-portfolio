import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useExperienceStore } from '../../state/useExperienceStore'
import { requestCursor } from '../../utils/cursorManager'

const RADIUS = 0.2
const DESK_SURFACE_Y = 0.575
const BALL_POSITION = [3.95, 0.52]
const REST_Y = DESK_SURFACE_Y + RADIUS
const HOVER_LIFT = 0.38
const HOLD_LIFT = 0.92
const HOVER_EXIT_DELAY = 0.25
const REST_HIT_RADIUS = RADIUS * 1.32
const EXPANDED_HIT_HEIGHT = HOLD_LIFT + RADIUS * 2.75
const EXPANDED_HIT_WIDTH = RADIUS * 1.45
const TEXTURE_SIZE = 512
const STRAIGHT_CHANNEL_WIDTH = 0.039
const OVAL_CHANNEL_WIDTH = 0.033
const CHANNEL_FEATHER = 0.016
const OVAL_HALF_HEIGHT = 1.28
const OVAL_SIDE_REACH = 0.87
const OVAL_SAMPLE_STEPS = 24
const FRAME_X_AXIS = [1, 0, 0]
const FRAME_Y_AXIS = [0, 1, 0]
const FRAME_Z_AXIS = [0, 0, 1]

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function hashNoise(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return value - Math.floor(value)
}

function getLineStrength(distance, width) {
  return 1 - smoothstep(width, width + CHANNEL_FEATHER, distance)
}

function dot(point, normal) {
  return point[0] * normal[0] + point[1] * normal[1] + point[2] * normal[2]
}

function getSeamFramePoint(point) {
  return [
    dot(point, FRAME_X_AXIS),
    dot(point, FRAME_Y_AXIS),
    dot(point, FRAME_Z_AXIS),
  ]
}

function distanceToSegment(x, y, ax, ay, bx, by) {
  const segmentX = bx - ax
  const segmentY = by - ay
  const pointX = x - ax
  const pointY = y - ay
  const segmentLengthSq = segmentX * segmentX + segmentY * segmentY
  const t = segmentLengthSq === 0
    ? 0
    : clamp((pointX * segmentX + pointY * segmentY) / segmentLengthSq, 0, 1)
  const closestX = ax + segmentX * t
  const closestY = ay + segmentY * t

  return Math.hypot(x - closestX, y - closestY)
}

function getOvalSideDistance(latitude, longitude, centerLongitude, side) {
  const signedLongitude = Math.atan2(
    Math.sin(longitude - centerLongitude),
    Math.cos(longitude - centerLongitude),
  )
  const x = signedLongitude * Math.max(0.3, Math.cos(latitude))
  const y = latitude
  let minDistance = Infinity
  let previousX = 0
  let previousY = OVAL_HALF_HEIGHT

  for (let step = 1; step <= OVAL_SAMPLE_STEPS; step += 1) {
    const t = step / OVAL_SAMPLE_STEPS
    const currentY = OVAL_HALF_HEIGHT * (1 - 2 * t)
    const normalizedY = currentY / OVAL_HALF_HEIGHT
    const currentX = side * OVAL_SIDE_REACH * (1 - normalizedY * normalizedY)
    minDistance = Math.min(
      minDistance,
      distanceToSegment(x, y, previousX, previousY, currentX, currentY),
    )
    previousX = currentX
    previousY = currentY
  }

  return minDistance
}

function getOvalBoundaryDistance(latitude, longitude, centerLongitude) {
  return Math.min(
    getOvalSideDistance(latitude, longitude, centerLongitude, -1),
    getOvalSideDistance(latitude, longitude, centerLongitude, 1),
  )
}

function getOvalStrength(latitude, longitude) {
  let strength = 0

  for (const centerLongitude of [0, Math.PI]) {
    strength = Math.max(
      strength,
      getLineStrength(
        getOvalBoundaryDistance(latitude, longitude, centerLongitude),
        OVAL_CHANNEL_WIDTH,
      ),
    )
  }

  return strength
}

function getChannelStrength(point) {
  const seamPoint = getSeamFramePoint(point)
  const latitude = Math.asin(clamp(seamPoint[1], -1, 1))
  const longitude = Math.atan2(seamPoint[2], seamPoint[0])
  const outsideWrapRing = getLineStrength(
    Math.abs(Math.asin(clamp(seamPoint[0], -1, 1))),
    STRAIGHT_CHANNEL_WIDTH,
  )
  const longwaysDivider = getLineStrength(
    Math.abs(Math.asin(clamp(seamPoint[2], -1, 1))),
    STRAIGHT_CHANNEL_WIDTH,
  )
  const oval = getOvalStrength(latitude, longitude)

  return Math.max(outsideWrapRing, longwaysDivider, oval)
}

function makeTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 1)
  texture.anisotropy = 8
  return texture
}

function createBasketballTextures() {
  const colorCanvas = document.createElement('canvas')
  const heightCanvas = document.createElement('canvas')
  colorCanvas.width = TEXTURE_SIZE
  colorCanvas.height = TEXTURE_SIZE
  heightCanvas.width = TEXTURE_SIZE
  heightCanvas.height = TEXTURE_SIZE

  const colorContext = colorCanvas.getContext('2d', { alpha: false })
  const heightContext = heightCanvas.getContext('2d', { alpha: false })
  const colorImage = colorContext.createImageData(TEXTURE_SIZE, TEXTURE_SIZE)
  const heightImage = heightContext.createImageData(TEXTURE_SIZE, TEXTURE_SIZE)

  for (let y = 0; y < TEXTURE_SIZE; y += 1) {
    const v = (y + 0.5) / TEXTURE_SIZE
    const latitude = (0.5 - v) * Math.PI
    const cosLatitude = Math.cos(latitude)
    const sinLatitude = Math.sin(latitude)

    for (let x = 0; x < TEXTURE_SIZE; x += 1) {
      const u = (x + 0.5) / TEXTURE_SIZE
      const longitude = (u - 0.5) * Math.PI * 2
      const point = [
        cosLatitude * Math.cos(longitude),
        sinLatitude,
        cosLatitude * Math.sin(longitude),
      ]
      const index = (y * TEXTURE_SIZE + x) * 4
      const seam = getChannelStrength(point)
      const grain = Math.abs(hashNoise(x, y))
      const dimple = Math.abs(hashNoise(Math.floor(x / 6), Math.floor(y / 6)))
      const edgeShade = 0.86 + 0.14 * Math.max(0, point[2] * 0.55 + point[1] * 0.25 + 0.45)
      const foamFleck = (grain - 0.5) * 13
      const poreShade = dimple > 0.82 ? -17 : 0
      const seamRoughness = (hashNoise(x * 0.7, y * 0.7) - 0.5) * 0.16
      const seamStrength = clamp(seam + seamRoughness * seam, 0, 1)

      const orange = [
        239 * edgeShade + foamFleck + poreShade,
        103 * edgeShade + foamFleck * 0.28 + poreShade * 0.35,
        24 * edgeShade + foamFleck * 0.12 + poreShade * 0.14,
      ]
      const channelColor = [20, 14, 9]
      const blend = seamStrength * 0.94

      colorImage.data[index] = clamp(orange[0] * (1 - blend) + channelColor[0] * blend, 0, 255)
      colorImage.data[index + 1] = clamp(orange[1] * (1 - blend) + channelColor[1] * blend, 0, 255)
      colorImage.data[index + 2] = clamp(orange[2] * (1 - blend) + channelColor[2] * blend, 0, 255)
      colorImage.data[index + 3] = 255

      const baseHeight = 178 + grain * 18 + (dimple > 0.82 ? -34 : 0)
      const height = clamp(baseHeight - seamStrength * 126, 0, 255)
      heightImage.data[index] = height
      heightImage.data[index + 1] = height
      heightImage.data[index + 2] = height
      heightImage.data[index + 3] = 255
    }
  }

  colorContext.putImageData(colorImage, 0, 0)
  heightContext.putImageData(heightImage, 0, 0)

  const colorTexture = makeTexture(colorCanvas)
  const heightTexture = makeTexture(heightCanvas)
  heightTexture.colorSpace = THREE.NoColorSpace

  return { colorTexture, heightTexture }
}

export default function BasketballStressBall() {
  const setBasketballDragActive = useExperienceStore((state) => state.setBasketballDragActive)
  const groupRef = useRef(null)
  const ballRef = useRef(null)
  const hoveredRef = useRef(false)
  const pressedRef = useRef(false)
  const hoverExitElapsedRef = useRef(null)
  const yRef = useRef(REST_Y)
  const bounceRef = useRef(null)
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const hitTestRef = useRef({
    center: new THREE.Vector3(BALL_POSITION[0], REST_Y + HOLD_LIFT / 2, BALL_POSITION[1]),
    origin: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    raycaster: new THREE.Raycaster(),
  })
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const { colorTexture, heightTexture } = useMemo(() => createBasketballTextures(), [])
  const hitMaterial = useMemo(() => (
    <meshBasicMaterial
      transparent
      opacity={0}
      depthWrite={false}
      colorWrite={false}
      side={THREE.DoubleSide}
    />
  ), [])

  useEffect(() => () => {
    colorTexture.dispose()
    heightTexture.dispose()
  }, [colorTexture, heightTexture])

  useEffect(() => {
    if (pressed) {
      return requestCursor('grabbing')
    } else if (hovered) {
      return requestCursor('grab')
    }
  }, [hovered, pressed])

  const startBounce = useCallback((bounceCount, fallbackHeight) => {
    const currentHeight = Math.max(0, yRef.current - REST_Y)
    const amplitude = Math.max(currentHeight, fallbackHeight)

    if (amplitude < 0.025) {
      yRef.current = REST_Y
      if (groupRef.current) groupRef.current.position.y = REST_Y
      return
    }

    bounceRef.current = {
      elapsed: 0,
      amplitude,
      bounceCount,
      duration: bounceCount === 5 ? 1.42 : 0.92,
      fallDuration: bounceCount === 5 ? 0.34 : 0.24,
    }
  }, [])

  const endHover = useCallback(() => {
    if (!hoveredRef.current || pressedRef.current) return

    hoverExitElapsedRef.current = null
    hoveredRef.current = false
    setHovered(false)
    startBounce(3, HOVER_LIFT * 0.82)
  }, [startBounce])

  const handlePointerMove = useCallback((event) => {
    if (!dragRef.current.active || !ballRef.current) return

    const dx = event.clientX - dragRef.current.lastX
    const dy = event.clientY - dragRef.current.lastY
    dragRef.current.lastX = event.clientX
    dragRef.current.lastY = event.clientY

    ballRef.current.rotation.y += dx * 0.012
    ballRef.current.rotation.x += dy * 0.012
    ballRef.current.rotation.z += dx * 0.002
  }, [])

  const releaseBall = useCallback(() => {
    if (!dragRef.current.active) return

    dragRef.current.active = false
    setBasketballDragActive(false)
    pressedRef.current = false
    hoveredRef.current = false
    hoverExitElapsedRef.current = null
    setPressed(false)
    setHovered(false)
    startBounce(5, HOLD_LIFT)
  }, [setBasketballDragActive, startBounce])

  const enterHover = useCallback((event) => {
    event.stopPropagation()
    if (dragRef.current.active) return
    bounceRef.current = null
    hoverExitElapsedRef.current = null
    hoveredRef.current = true
    setHovered(true)
  }, [])

  const leaveHover = useCallback((event) => {
    event.stopPropagation()
    if (dragRef.current.active) return
    hoverExitElapsedRef.current = 0
  }, [])

  const beginInspection = useCallback((event) => {
    event.stopPropagation()
    event.target?.setPointerCapture?.(event.pointerId)
    bounceRef.current = null
    hoverExitElapsedRef.current = null
    dragRef.current.active = true
    setBasketballDragActive(true)
    dragRef.current.lastX = event.clientX
    dragRef.current.lastY = event.clientY
    hoveredRef.current = true
    pressedRef.current = true
    setHovered(true)
    setPressed(true)
  }, [setBasketballDragActive])

  const finishInspection = useCallback((event) => {
    event.stopPropagation()
    event.target?.releasePointerCapture?.(event.pointerId)
    releaseBall()
  }, [releaseBall])

  useEffect(() => {
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', releaseBall)
    window.addEventListener('pointercancel', releaseBall)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', releaseBall)
      window.removeEventListener('pointercancel', releaseBall)
      setBasketballDragActive(false)
    }
  }, [handlePointerMove, releaseBall, setBasketballDragActive])

  useFrame(({ camera, pointer }, delta) => {
    if (!groupRef.current) return

    if (hoveredRef.current && !pressedRef.current) {
      const hitTest = hitTestRef.current
      hitTest.raycaster.setFromCamera(pointer, camera)
      hitTest.origin.copy(hitTest.raycaster.ray.origin).sub(hitTest.center)
      hitTest.direction.copy(hitTest.raycaster.ray.direction)

      hitTest.origin.set(
        hitTest.origin.x / EXPANDED_HIT_WIDTH,
        hitTest.origin.y / (EXPANDED_HIT_HEIGHT / 2),
        hitTest.origin.z / EXPANDED_HIT_WIDTH,
      )
      hitTest.direction.set(
        hitTest.direction.x / EXPANDED_HIT_WIDTH,
        hitTest.direction.y / (EXPANDED_HIT_HEIGHT / 2),
        hitTest.direction.z / EXPANDED_HIT_WIDTH,
      )

      const a = hitTest.direction.dot(hitTest.direction)
      const b = hitTest.origin.dot(hitTest.direction)
      const c = hitTest.origin.dot(hitTest.origin) - 1
      const discriminant = b * b - a * c
      const intersectsExpandedHit = discriminant >= 0 && (-b + Math.sqrt(discriminant)) / a >= 0

      if (intersectsExpandedHit) {
        hoverExitElapsedRef.current = null
      } else {
        hoverExitElapsedRef.current = (hoverExitElapsedRef.current ?? 0) + delta
      }

      if (hoverExitElapsedRef.current >= HOVER_EXIT_DELAY) {
        endHover()
      }
    }

    if (bounceRef.current) {
      const bounce = bounceRef.current
      bounce.elapsed += delta

      if (bounce.elapsed >= bounce.duration) {
        bounceRef.current = null
        yRef.current = REST_Y
      } else if (bounce.elapsed < bounce.fallDuration) {
        const progress = bounce.elapsed / bounce.fallDuration
        yRef.current = REST_Y + bounce.amplitude * (1 - progress) ** 2.25
      } else {
        const progress = (bounce.elapsed - bounce.fallDuration) /
          (bounce.duration - bounce.fallDuration)
        const decay = (1 - progress) ** 1.45
        const arc = Math.abs(Math.sin(progress * Math.PI * bounce.bounceCount))
        yRef.current = REST_Y + bounce.amplitude * 0.42 * arc * decay
      }

      groupRef.current.position.y = yRef.current
      return
    }

    const targetY = pressed
      ? REST_Y + HOLD_LIFT
      : hovered
        ? REST_Y + HOVER_LIFT
        : REST_Y
    const speed = pressed ? 8.4 : 9.5
    yRef.current = THREE.MathUtils.damp(yRef.current, targetY, speed, delta)
    groupRef.current.position.y = yRef.current
  })

  return (
    <group
      position={[BALL_POSITION[0], 0, BALL_POSITION[1]]}
    >
      {!hovered && !pressed && (
        <mesh
          position={[0, REST_Y + RADIUS * 0.06, 0]}
          scale={[1.18, 1.08, 1.18]}
          onPointerOver={enterHover}
          onPointerMove={enterHover}
          onPointerDown={beginInspection}
        >
          <sphereGeometry args={[REST_HIT_RADIUS, 32, 20]} />
          {hitMaterial}
        </mesh>
      )}

      {(hovered || pressed) && (
        <mesh
          position={[0, REST_Y + HOLD_LIFT / 2, 0]}
          scale={[EXPANDED_HIT_WIDTH, EXPANDED_HIT_HEIGHT / 2, EXPANDED_HIT_WIDTH]}
          onPointerOut={leaveHover}
          onPointerDown={beginInspection}
          onPointerUp={finishInspection}
        >
          <sphereGeometry args={[1, 32, 24]} />
          {hitMaterial}
        </mesh>
      )}

      <group
        ref={groupRef}
        position={[0, REST_Y, 0]}
        rotation={[0.1, -0.38, 0.18]}
      >
      <mesh
        ref={ballRef}
        castShadow
        receiveShadow
        onPointerOver={enterHover}
        onPointerMove={enterHover}
        onPointerDown={beginInspection}
      >
        <sphereGeometry args={[RADIUS, 96, 64]} />
        <meshStandardMaterial
          color="#ffffff"
          map={colorTexture}
          bumpMap={heightTexture}
          bumpScale={0.018}
          displacementMap={heightTexture}
          displacementScale={0.006}
          displacementBias={-0.0025}
          roughness={0.96}
          metalness={0}
          opacity={1}
          transparent={false}
        />
      </mesh>
      </group>
    </group>
  )
}
