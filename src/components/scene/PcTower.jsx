import { useEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const TOWER_WIDTH = 0.84
const TOWER_HEIGHT = 1.72
const TOWER_DEPTH = 2.05
const FLOOR_Y = -1.13 - (1.34 * 1.75 * (10 / 9) - 1.34)
const FRONT_Z = TOWER_DEPTH / 2

function createLedHaloTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 128
  canvas.height = 128

  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(37, 99, 235, 0.86)')
  gradient.addColorStop(0.28, 'rgba(37, 99, 235, 0.34)')
  gradient.addColorStop(0.62, 'rgba(37, 99, 235, 0.08)')
  gradient.addColorStop(1, 'rgba(37, 99, 235, 0)')

  context.fillStyle = gradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter

  return texture
}

function VentSlot({ x, y, height = 0.14 }) {
  return (
    <RoundedBox
      args={[0.026, height, 0.01]}
      radius={0.008}
      smoothness={4}
      position={[x, y, FRONT_Z + 0.018]}
    >
      <meshStandardMaterial color="#0b0d10" roughness={0.9} />
    </RoundedBox>
  )
}

export default function PcTower() {
  const ledMaterial = useRef(null)
  const ledHaloMaterial = useRef(null)
  const ledLight = useRef(null)
  const ledHaloTexture = useMemo(() => createLedHaloTexture(), [])

  useEffect(() => () => ledHaloTexture.dispose(), [ledHaloTexture])

  useFrame(({ clock }) => {
    const pulse = (Math.sin(clock.elapsedTime * 2.35) + 1) / 2
    const easedPulse = pulse * pulse * (3 - 2 * pulse)
    const intensity = easedPulse * 0.9

    if (ledMaterial.current) {
      ledMaterial.current.emissiveIntensity = intensity
      ledMaterial.current.color.lerpColors(
        new THREE.Color('#05070a'),
        new THREE.Color('#1d4ed8'),
        easedPulse,
      )
    }

    if (ledHaloMaterial.current) {
      ledHaloMaterial.current.opacity = easedPulse * 0.26
    }

    if (ledLight.current) {
      ledLight.current.intensity = easedPulse * 0.12
    }
  })

  return (
    <group position={[5.13, FLOOR_Y + TOWER_HEIGHT / 2, -1.25]}>
      <RoundedBox
        args={[TOWER_WIDTH, TOWER_HEIGHT, TOWER_DEPTH]}
        radius={0.045}
        smoothness={10}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#1c2128"
          metalness={0.16}
          roughness={0.64}
          clearcoat={0.06}
          clearcoatRoughness={0.68}
        />
      </RoundedBox>

      <RoundedBox
        args={[TOWER_WIDTH - 0.08, TOWER_HEIGHT - 0.1, 0.035]}
        radius={0.028}
        smoothness={8}
        position={[0, 0.02, FRONT_Z + 0.021]}
      >
        <meshStandardMaterial color="#171c23" metalness={0.12} roughness={0.74} />
      </RoundedBox>

      <RoundedBox
        args={[0.48, 0.48, 0.012]}
        radius={0.24}
        smoothness={24}
        position={[0, -0.22, FRONT_Z + 0.044]}
      >
        <meshStandardMaterial color="#101419" roughness={0.84} />
      </RoundedBox>

      {[-0.18, -0.11, -0.04, 0.03, 0.1, 0.17].map((x) => (
        <VentSlot key={x} x={x} y={0.48} height={0.22} />
      ))}
      {[-0.18, -0.11, -0.04, 0.03, 0.1, 0.17].map((x) => (
        <VentSlot key={`lower-${x}`} x={x} y={-0.62} height={0.16} />
      ))}

      <mesh position={[0.23, 0.68, FRONT_Z + 0.049]}>
        <planeGeometry args={[0.22, 0.22]} />
        <meshBasicMaterial
          ref={ledHaloMaterial}
          map={ledHaloTexture}
          color="#2563eb"
          blending={THREE.AdditiveBlending}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.23, 0.68, FRONT_Z + 0.052]}>
        <circleGeometry args={[0.036, 28]} />
        <meshStandardMaterial
          ref={ledMaterial}
          color="#05070a"
          emissive="#2563eb"
          emissiveIntensity={0}
          roughness={0.38}
        />
      </mesh>
      <pointLight
        ref={ledLight}
        position={[0.23, 0.68, FRONT_Z + 0.08]}
        color="#2563eb"
        intensity={0}
        distance={0.38}
      />

      <RoundedBox
        args={[0.18, 0.028, 0.026]}
        radius={0.01}
        smoothness={5}
        position={[-0.18, 0.68, FRONT_Z + 0.05]}
      >
        <meshStandardMaterial color="#252b33" metalness={0.2} roughness={0.58} />
      </RoundedBox>
    </group>
  )
}
