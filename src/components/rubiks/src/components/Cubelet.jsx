import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const FACE_RENDERING = {
  right: { position: [0.535, 0, 0], rotation: [0, Math.PI / 2, 0] },
  left: { position: [-0.535, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  top: { position: [0, 0.535, 0], rotation: [-Math.PI / 2, 0, 0] },
  bottom: { position: [0, -0.535, 0], rotation: [Math.PI / 2, 0, 0] },
  front: { position: [0, 0, 0.535], rotation: [0, 0, 0] },
  back: { position: [0, 0, -0.535], rotation: [0, Math.PI, 0] },
}

const EPSILON = 0.00001

const createRoundedGeometry = ([width, height, depth], radius, smoothness) => {
  const shape = new THREE.Shape()
  const roundedRadius = radius - EPSILON

  shape.absarc(EPSILON, EPSILON, EPSILON, -Math.PI / 2, -Math.PI, true)
  shape.absarc(EPSILON, height - roundedRadius * 2, EPSILON, Math.PI, Math.PI / 2, true)
  shape.absarc(
    width - roundedRadius * 2,
    height - roundedRadius * 2,
    EPSILON,
    Math.PI / 2,
    0,
    true,
  )
  shape.absarc(width - roundedRadius * 2, EPSILON, EPSILON, 0, -Math.PI / 2, true)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: radius - EPSILON,
    bevelThickness: radius,
    curveSegments: smoothness,
  })

  geometry.center()
  return toCreasedNormals(geometry, 0.4)
}

// Cubelets enter and leave the turning group every move; keep their expensive
// beveled geometry and materials stable across those React mounts.
const BODY_GEOMETRY = createRoundedGeometry([1, 1, 1], 0.055, 9)
const STICKER_GEOMETRY = createRoundedGeometry([0.88, 0.88, 0.08], 0.055, 9)
const bodyMaterials = new Map()
const stickerMaterials = new Map()

const getBodyMaterial = (materialVariant) => {
  if (!bodyMaterials.has(materialVariant)) {
    bodyMaterials.set(materialVariant, new THREE.MeshStandardMaterial({
      color: '#151a22',
      metalness: 0.18,
      roughness: 0.4,
    }))
  }

  return bodyMaterials.get(materialVariant)
}

const getStickerMaterial = (materialVariant, color, emissiveIntensity) => {
  const key = `${materialVariant}-${color}-${emissiveIntensity}`

  if (!stickerMaterials.has(key)) {
    stickerMaterials.set(key, new THREE.MeshPhysicalMaterial({
      color,
      emissive: color,
      emissiveIntensity,
      metalness: 0.16,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.11,
      side: THREE.DoubleSide,
    }))
  }

  return stickerMaterials.get(key)
}

export default function Cubelet({
  cubie,
  position,
  stickerEmissiveIntensity = 0.065,
  materialVariant = 'solver',
  castShadow = false,
}) {
  return (
    <group position={position} dispose={null}>
      <mesh
        geometry={BODY_GEOMETRY}
        material={getBodyMaterial(materialVariant)}
        castShadow={castShadow}
        dispose={null}
      />

      {Object.entries(cubie.stickers).map(([faceName, color]) => {
        const face = FACE_RENDERING[faceName]

        return (
          <group key={faceName} position={face.position} rotation={face.rotation}>
            <mesh
              geometry={STICKER_GEOMETRY}
              material={getStickerMaterial(materialVariant, color, stickerEmissiveIntensity)}
              castShadow={castShadow}
              dispose={null}
            />
          </group>
        )
      })}
    </group>
  )
}
