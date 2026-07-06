import { useEffect, useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

const LEG_HEIGHT = 1.34 * 1.75 * (10 / 9)
const LEG_TOP_Y = 0.27
const LEG_CENTER_Y = LEG_TOP_Y - LEG_HEIGHT / 2
const FLOOR_DROP = LEG_HEIGHT - 1.34
const RUG_CENTER_Y = -1.097 - FLOOR_DROP
const DESK_EDGE_COLOR = '#523729'
const DESK_FRONT_TRIM_COLOR = '#bb825b'
const DESK_SUPPORT_COLOR = '#24282a'
const DESK_LEG_COLOR = '#291707'
const RUG_WIDTH = 8.72
const RUG_DEPTH = 5.105
const RUG_CENTER_Z = 0.0925
const CARPET_SECTION_COUNT = 9
const CARPET_DARK_COLOR = '#00074D'
const CARPET_LIGHT_COLOR = '#192959'

function createWoodTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 1024
  canvas.height = 384

  context.fillStyle = '#855b42'
  context.fillRect(0, 0, canvas.width, canvas.height)

  const glow = context.createLinearGradient(0, 0, 0, canvas.height)
  glow.addColorStop(0, 'rgba(245, 191, 132, 0.2)')
  glow.addColorStop(0.38, 'rgba(196, 130, 84, 0.11)')
  glow.addColorStop(1, 'rgba(46, 24, 18, 0.2)')
  context.fillStyle = glow
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let line = 0; line < 62; line += 1) {
    const baseline = 6 + line * 6.15
    context.beginPath()
    for (let x = 0; x <= canvas.width; x += 12) {
      const ripple = Math.sin(x * 0.019 + line * 0.72) * (1.1 + (line % 4) * 0.37)
      const knot = Math.sin(x * 0.006 - line * 1.14) * 1.1
      const y = baseline + ripple + knot
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.strokeStyle = line % 4 === 0
      ? 'rgba(49, 26, 19, 0.27)'
      : 'rgba(246, 198, 144, 0.095)'
    context.lineWidth = line % 4 === 0 ? 1.45 : 0.72
    context.stroke()
  }

  for (const knot of [[238, 172], [711, 93], [861, 292]]) {
    for (let ring = 1; ring <= 5; ring += 1) {
      context.beginPath()
      context.ellipse(knot[0], knot[1], ring * 17, ring * 4.2, -0.09, 0, Math.PI * 2)
      context.strokeStyle = `rgba(52, 27, 18, ${0.18 - ring * 0.022})`
      context.lineWidth = 1.1
      context.stroke()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.35, 1.05)
  texture.anisotropy = 8
  return texture
}

function createCarpetTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 512

  const sectionWidth = canvas.width / CARPET_SECTION_COUNT

  for (let section = 0; section < CARPET_SECTION_COUNT; section += 1) {
    const x = section * sectionWidth
    const baseColor = section % 2 === 0 ? CARPET_DARK_COLOR : CARPET_LIGHT_COLOR
    const sectionGradient = context.createLinearGradient(x, 0, x + sectionWidth, 0)

    sectionGradient.addColorStop(0, baseColor)
    sectionGradient.addColorStop(0.5, section % 2 === 0 ? '#07105b' : '#213164')
    sectionGradient.addColorStop(1, baseColor)
    context.fillStyle = sectionGradient
    context.fillRect(x, 0, sectionWidth + 1, canvas.height)
  }

  const napGradient = context.createLinearGradient(0, 0, canvas.width, canvas.height)
  napGradient.addColorStop(0, 'rgba(115, 137, 255, 0.1)')
  napGradient.addColorStop(0.45, 'rgba(2, 8, 52, 0.08)')
  napGradient.addColorStop(1, 'rgba(0, 3, 28, 0.18)')
  context.fillStyle = napGradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let fiber = 0; fiber < 1800; fiber += 1) {
    const x = (Math.sin(fiber * 91.7) * 0.5 + 0.5) * canvas.width
    const y = (Math.sin(fiber * 37.3 + 1.9) * 0.5 + 0.5) * canvas.height
    const length = 2.5 + ((fiber * 17) % 6)
    const angle = Math.sin(fiber * 0.67) * 0.55
    const alpha = 0.055 + ((fiber % 5) * 0.012)

    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    context.strokeStyle = fiber % 3 === 0
      ? `rgba(129, 150, 255, ${alpha})`
      : `rgba(0, 2, 31, ${alpha})`
    context.lineWidth = fiber % 7 === 0 ? 1.2 : 0.75
    context.stroke()
  }

  for (let row = 0; row < 28; row += 1) {
    const y = row * 18.5 + Math.sin(row * 1.4) * 2
    context.fillStyle = row % 2 === 0
      ? 'rgba(134, 151, 255, 0.022)'
      : 'rgba(0, 2, 30, 0.03)'
    context.fillRect(0, y, canvas.width, 1)
  }

  for (let section = 1; section < CARPET_SECTION_COUNT; section += 1) {
    const x = section * sectionWidth
    context.fillStyle = 'rgba(0, 0, 18, 0.18)'
    context.fillRect(x - 1, 0, 2, canvas.height)
    context.fillStyle = 'rgba(108, 129, 255, 0.045)'
    context.fillRect(x + 1, 0, 1, canvas.height)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1, 1)
  texture.anisotropy = 8
  return texture
}

export default function Desk() {
  const woodTexture = useMemo(() => createWoodTexture(), [])
  const carpetTexture = useMemo(() => createCarpetTexture(), [])
  const legPositions = [
    [-3.72, LEG_CENTER_Y, -1.3],
    [3.72, LEG_CENTER_Y, -1.3],
    [-3.72, LEG_CENTER_Y, 1.22],
    [3.72, LEG_CENTER_Y, 1.22],
  ]

  useEffect(() => () => {
    woodTexture.dispose()
    carpetTexture.dispose()
  }, [carpetTexture, woodTexture])

  return (
    <group>
      <RoundedBox
        args={[9.1, 0.3, 3.4]}
        radius={0.08}
        smoothness={14}
        position={[0, 0.42, -0.04]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color={DESK_EDGE_COLOR}
          roughness={0.38}
          metalness={0.05}
          clearcoat={0.21}
          clearcoatRoughness={0.42}
        />
      </RoundedBox>
      <mesh position={[0, 0.575, -0.04]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.96, 3.26]} />
        <meshPhysicalMaterial
          map={woodTexture}
          roughness={0.36}
          metalness={0.03}
          clearcoat={0.31}
          clearcoatRoughness={0.34}
        />
      </mesh>
      <RoundedBox args={[8.84, 0.018, 0.022]} radius={0.008} smoothness={6} position={[0, 0.56, 1.642]}>
        <meshStandardMaterial color={DESK_FRONT_TRIM_COLOR} roughness={0.33} metalness={0.05} />
      </RoundedBox>

      <mesh
        position={[0, RUG_CENTER_Y + 0.018, RUG_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[RUG_WIDTH, RUG_DEPTH]} />
        <meshStandardMaterial map={carpetTexture} roughness={0.99} metalness={0} />
      </mesh>

      {legPositions.map((position) => (
        <RoundedBox
          key={position.join(',')}
          args={[0.15, LEG_HEIGHT, 0.15]}
          radius={0.028}
          smoothness={8}
          position={position}
          castShadow
          receiveShadow={false}
        >
          <meshStandardMaterial
            color={DESK_LEG_COLOR}
            emissive={DESK_LEG_COLOR}
            emissiveIntensity={0.22}
            metalness={0}
            roughness={0.82}
          />
        </RoundedBox>
      ))}
      <RoundedBox args={[7.5, 0.095, 0.105]} radius={0.025} smoothness={5} position={[0, 0.2, -1.36]} castShadow>
        <meshStandardMaterial color={DESK_SUPPORT_COLOR} metalness={0.68} roughness={0.35} />
      </RoundedBox>
    </group>
  )
}
