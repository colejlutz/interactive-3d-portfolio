import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'

export default function DeskPhotoFrame() {
  const texture = useTexture('/assets/gallery_images/desk-photo.jpg', (loadedTexture) => {
    loadedTexture.colorSpace = THREE.SRGBColorSpace
  })

  return (
    <group position={[3.58, 1.32, -1.12]} rotation={[0, -0.2, 0]}>
      <RoundedBox args={[0.72, 0.06, 0.7]} radius={0.025} smoothness={9} position={[0, -0.53, -0.2]} rotation={[0.42, 0, 0]} castShadow>
        <meshStandardMaterial color="#1d1715" roughness={0.56} />
      </RoundedBox>
      <RoundedBox args={[1.1, 1.5, 0.1]} radius={0.045} smoothness={14} castShadow>
        <meshPhysicalMaterial color="#493329" roughness={0.34} clearcoat={0.37} clearcoatRoughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[0.93, 1.31]} />
        <meshStandardMaterial map={texture} roughness={0.74} />
      </mesh>
    </group>
  )
}
