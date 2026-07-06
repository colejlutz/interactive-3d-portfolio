import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'

const FRAME_DEPTH = 0.1
const FRAME_Z = -2.36
const FRAME_COLOR = '#493329'
const FRAME_BEZEL_SIZE = 0.17
const BOTTOM_RIGHT_IMAGE_SIZE = [0.882, 0.882]
// Keeps #3's right bezel on its original anchor: a 28.194px monitor gap at 1920x1080.
const BOTTOM_RIGHT_ANCHOR_X = -3.1462
const BOTTOM_RIGHT_POSITION = [
  BOTTOM_RIGHT_ANCHOR_X - (BOTTOM_RIGHT_IMAGE_SIZE[0] + FRAME_BEZEL_SIZE) / 2,
  2.1064,
]

function WallPhotoFrame({ imageSize, position, src }) {
  const texture = useTexture(src, (loadedTexture) => {
    loadedTexture.colorSpace = THREE.SRGBColorSpace
  })
  const frameSize = [
    imageSize[0] + FRAME_BEZEL_SIZE,
    imageSize[1] + FRAME_BEZEL_SIZE,
  ]

  return (
    <group position={[position[0], position[1], FRAME_Z]}>
      <RoundedBox
        args={[frameSize[0], frameSize[1], FRAME_DEPTH]}
        radius={0.038}
        smoothness={14}
        castShadow
      >
        <meshPhysicalMaterial
          color={FRAME_COLOR}
          roughness={0.34}
          clearcoat={0.37}
          clearcoatRoughness={0.3}
        />
      </RoundedBox>
      <mesh position={[0, 0, FRAME_DEPTH / 2 + 0.006]}>
        <planeGeometry args={imageSize} />
        <meshStandardMaterial map={texture} roughness={0.74} />
      </mesh>
    </group>
  )
}

export default function WallPhotoFrames() {
  return (
    <group>
      <WallPhotoFrame
        src="/assets/gallery_images/wall1.jpg"
        position={[-5.4708, 2.8032]}
        imageSize={[1.69, 1.434]}
      />
      <WallPhotoFrame
        src="/assets/gallery_images/wall3.jpg"
        position={[-3.6587, 3.5872]}
        imageSize={[0.9, 1.236]}
      />
      <WallPhotoFrame
        src="/assets/gallery_images/wall2.jpg"
        position={BOTTOM_RIGHT_POSITION}
        imageSize={BOTTOM_RIGHT_IMAGE_SIZE}
      />
    </group>
  )
}
