const DESK_SURFACE_Y = 0.575
const BODY_LENGTH = 0.68
const RADIUS = 0.028
const WOOD_LENGTH = 0.105
const GRAPHITE_LENGTH = 0.035
const FERRULE_LENGTH = 0.065
const ERASER_LENGTH = 0.066
const AXIS_ROTATION = [0, 0, Math.PI / 2]
const POINT_LOCAL_X = -BODY_LENGTH / 2 - WOOD_LENGTH - GRAPHITE_LENGTH
const ORIGINAL_CENTER = [-2.24, DESK_SURFACE_Y + RADIUS + 0.012, 1.2]
const ORIGINAL_YAW = 0.5
const PENCIL_YAW = ORIGINAL_YAW + Math.PI / 6
const POINT_POSITION = [
  ORIGINAL_CENTER[0] + POINT_LOCAL_X * Math.cos(ORIGINAL_YAW),
  ORIGINAL_CENTER[1],
  ORIGINAL_CENTER[2] - POINT_LOCAL_X * Math.sin(ORIGINAL_YAW),
]
const CENTER_POSITION = [
  POINT_POSITION[0] - POINT_LOCAL_X * Math.cos(PENCIL_YAW),
  POINT_POSITION[1],
  POINT_POSITION[2] + POINT_LOCAL_X * Math.sin(PENCIL_YAW),
]

export default function Pencil() {
  return (
    <group position={CENTER_POSITION} rotation={[0, PENCIL_YAW, 0]}>
      <mesh rotation={AXIS_ROTATION} castShadow receiveShadow>
        <cylinderGeometry args={[RADIUS, RADIUS, BODY_LENGTH, 6]} />
        <meshPhysicalMaterial
          color="#e0a71f"
          roughness={0.3}
          metalness={0.04}
          clearcoat={0.38}
          clearcoatRoughness={0.24}
          flatShading
        />
      </mesh>

      <mesh
        position={[-BODY_LENGTH / 2 - WOOD_LENGTH / 2, 0, 0]}
        rotation={AXIS_ROTATION}
        castShadow
      >
        <cylinderGeometry args={[RADIUS * 0.24, RADIUS, WOOD_LENGTH, 6]} />
        <meshStandardMaterial color="#d8b079" roughness={0.62} flatShading />
      </mesh>

      <mesh
        position={[-BODY_LENGTH / 2 - WOOD_LENGTH - GRAPHITE_LENGTH / 2, 0, 0]}
        rotation={AXIS_ROTATION}
        castShadow
      >
        <coneGeometry args={[RADIUS * 0.24, GRAPHITE_LENGTH, 6]} />
        <meshStandardMaterial color="#2b2b2a" roughness={0.72} flatShading />
      </mesh>

      <mesh
        position={[BODY_LENGTH / 2 + FERRULE_LENGTH / 2, 0, 0]}
        rotation={AXIS_ROTATION}
        castShadow
      >
        <cylinderGeometry args={[RADIUS * 1.05, RADIUS * 1.05, FERRULE_LENGTH, 16]} />
        <meshPhysicalMaterial
          color="#c9c0aa"
          roughness={0.26}
          metalness={0.38}
          clearcoat={0.26}
          clearcoatRoughness={0.24}
        />
      </mesh>

      <mesh
        position={[BODY_LENGTH / 2 + FERRULE_LENGTH + ERASER_LENGTH / 2, 0, 0]}
        rotation={AXIS_ROTATION}
        castShadow
      >
        <cylinderGeometry args={[RADIUS * 1.08, RADIUS * 1.08, ERASER_LENGTH, 16]} />
        <meshStandardMaterial color="#f2a0b3" roughness={0.78} />
      </mesh>
    </group>
  )
}
