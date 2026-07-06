import { useRef } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'

export default function DegreeFrame() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const imageMaterial = useRef(null)
  const texture = useTexture('/assets/other_images/degree-placeholder.jpg', (loadedTexture) => {
    loadedTexture.colorSpace = THREE.SRGBColorSpace
    loadedTexture.generateMipmaps = false
    loadedTexture.minFilter = THREE.LinearFilter
    loadedTexture.magFilter = THREE.LinearFilter
    loadedTexture.needsUpdate = true
  })

  useFrame((_, delta) => {
    if (!imageMaterial.current) return
    const targetOpacity = interactionMode === INTERACTION_MODES.HOME ? 1 : 0.22
    imageMaterial.current.opacity = THREE.MathUtils.damp(
      imageMaterial.current.opacity,
      targetOpacity,
      6,
      delta,
    )
  })

  return (
    <group position={[0, 4.56, -2.34]} scale={[0.925, 0.925, 1]}>
      <RoundedBox args={[3.82, 2.3, 0.12]} radius={0.042} smoothness={14} castShadow>
        <meshPhysicalMaterial color="#493329" roughness={0.3} clearcoat={0.42} clearcoatRoughness={0.28} />
      </RoundedBox>
      <mesh position={[0, 0, 0.066]}>
        <planeGeometry args={[3.55, 2.03]} />
        <meshStandardMaterial
          ref={imageMaterial}
          map={texture}
          roughness={0.69}
          transparent
          opacity={1}
        />
      </mesh>
    </group>
  )
}
