import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

const FLOOR_Y = -1.13 - (1.34 * 1.75 * (10 / 9) - 1.34)
const LEFT_WALL_X = -7.25
const BACK_WALL_Z = -2.53
const HEIGHT = 1.52
const TOP_RADIUS = 0.52
const BOTTOM_RADIUS = 0.44
const OVAL_SCALE_X = 0.96
const OVAL_SCALE_Z = 1.12
const LEFT_WALL_CLEARANCE = 0.128
const BACK_WALL_CLEARANCE = 0.068
const BASE_LIFT = 0.03
const CAN_TILT_ROTATION = [0.012, 0.015, -0.026]

const glossyPlasticProps = {
  roughness: 0.34,
  metalness: 0.08,
  clearcoat: 0.58,
  clearcoatRoughness: 0.25,
}

function createTrashCanTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 768

  const bodyGradient = context.createLinearGradient(0, 0, canvas.width, 0)
  bodyGradient.addColorStop(0, '#505559')
  bodyGradient.addColorStop(0.22, '#696f74')
  bodyGradient.addColorStop(0.52, '#5a6064')
  bodyGradient.addColorStop(0.78, '#747a7f')
  bodyGradient.addColorStop(1, '#4e5357')
  context.fillStyle = bodyGradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  const broadGloss = context.createLinearGradient(70, 0, 230, 0)
  broadGloss.addColorStop(0, 'rgba(255, 255, 255, 0)')
  broadGloss.addColorStop(0.36, 'rgba(255, 255, 255, 0.075)')
  broadGloss.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)')
  broadGloss.addColorStop(0.66, 'rgba(255, 255, 255, 0.055)')
  broadGloss.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = broadGloss
  context.fillRect(0, 0, canvas.width, canvas.height)

  const topInset = 8
  const bottomInset = 34
  const cellCount = 16
  const cellWidth = canvas.width / cellCount

  for (let cell = 0; cell < cellCount; cell += 1) {
    const x = cell * cellWidth + 5
    const panelWidth = cellWidth - 10
    const panelGradient = context.createLinearGradient(x, 0, x + panelWidth, 0)
    panelGradient.addColorStop(0, 'rgba(18, 20, 22, 0.12)')
    panelGradient.addColorStop(0.24, 'rgba(255, 255, 255, 0.055)')
    panelGradient.addColorStop(0.72, 'rgba(255, 255, 255, 0.035)')
    panelGradient.addColorStop(1, 'rgba(18, 20, 22, 0.14)')
    context.fillStyle = panelGradient
    context.fillRect(x, topInset, panelWidth, canvas.height - topInset - bottomInset - 16)
  }

  for (let line = 0; line <= cellCount; line += 1) {
    const x = line * cellWidth
    context.fillStyle = 'rgba(32, 35, 37, 0.36)'
    context.fillRect(x - 1.4, topInset, 1.8, canvas.height - topInset - bottomInset)
    context.fillStyle = 'rgba(205, 211, 214, 0.34)'
    context.fillRect(x + 1.8, topInset, 1.2, canvas.height - topInset - bottomInset)
  }

  for (const y of [topInset, 278, 518, canvas.height - bottomInset - 26]) {
    context.fillStyle = 'rgba(31, 34, 36, 0.38)'
    context.fillRect(0, y, canvas.width, 3)
    context.fillStyle = 'rgba(184, 190, 194, 0.26)'
    context.fillRect(0, y + 3, canvas.width, 2)
  }

  for (let fleck = 0; fleck < 1100; fleck += 1) {
    const x = (fleck * 79) % canvas.width
    const y = (fleck * 149) % canvas.height
    const light = fleck % 3 === 0
    context.fillStyle = light ? 'rgba(255, 255, 255, 0.035)' : 'rgba(12, 14, 16, 0.035)'
    context.fillRect(x, y, 1, 1)
  }

  const lowerShade = context.createLinearGradient(0, canvas.height * 0.62, 0, canvas.height)
  lowerShade.addColorStop(0, 'rgba(0, 0, 0, 0)')
  lowerShade.addColorStop(1, 'rgba(0, 0, 0, 0.18)')
  context.fillStyle = lowerShade
  context.fillRect(0, 0, canvas.width, canvas.height)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.anisotropy = 8
  return texture
}

export default function TrashCan() {
  const bodyTexture = useMemo(() => createTrashCanTexture(), [])
  const basePosition = useMemo(() => [
    LEFT_WALL_X + TOP_RADIUS * OVAL_SCALE_X + LEFT_WALL_CLEARANCE,
    FLOOR_Y + BASE_LIFT,
    BACK_WALL_Z + TOP_RADIUS * OVAL_SCALE_Z + BACK_WALL_CLEARANCE,
  ], [])

  useEffect(() => () => bodyTexture.dispose(), [bodyTexture])

  return (
    <group position={basePosition}>
      <group rotation={CAN_TILT_ROTATION} scale={[OVAL_SCALE_X, 1, OVAL_SCALE_Z]}>
        <group position={[0, HEIGHT / 2, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[TOP_RADIUS, BOTTOM_RADIUS, HEIGHT, 64, 1, true]} />
            <meshPhysicalMaterial
              color="#ffffff"
              map={bodyTexture}
              bumpMap={bodyTexture}
              bumpScale={0.014}
              side={THREE.DoubleSide}
              {...glossyPlasticProps}
            />
          </mesh>

          <mesh position={[0, HEIGHT / 2 - 0.2, 0]} receiveShadow>
            <cylinderGeometry args={[TOP_RADIUS - 0.08, TOP_RADIUS - 0.13, 0.34, 56, 1, true]} />
            <meshStandardMaterial color="#4b4f52" roughness={0.88} side={THREE.DoubleSide} />
          </mesh>

          <mesh position={[0, HEIGHT / 2 - 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[TOP_RADIUS - 0.15, 56]} />
            <meshStandardMaterial color="#36393b" roughness={0.98} side={THREE.DoubleSide} />
          </mesh>

          <mesh position={[0, HEIGHT / 2 + 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[TOP_RADIUS, 0.036, 12, 64]} />
            <meshPhysicalMaterial color="#858a8d" {...glossyPlasticProps} />
          </mesh>

          <mesh position={[0, -HEIGHT / 2 + 0.025, 0]} receiveShadow>
            <cylinderGeometry args={[BOTTOM_RADIUS, BOTTOM_RADIUS, 0.05, 40]} />
            <meshPhysicalMaterial color="#494e52" {...glossyPlasticProps} />
          </mesh>

          <mesh position={[0, -HEIGHT / 2 + 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[BOTTOM_RADIUS, 0.018, 8, 44]} />
            <meshPhysicalMaterial color="#595e62" {...glossyPlasticProps} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
