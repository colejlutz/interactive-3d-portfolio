import { RoundedBox } from '@react-three/drei'
import { KEYBOARD_PLACEMENT } from './deskInputPlacement'

const KEY_UNIT = 0.187
const KEY_GAP = 0.018
const KEY_HEIGHT = 0.056
const KEY_DEPTH = 0.105

const createCenteredRow = (id, z, units, depth = KEY_DEPTH) => {
  const totalWidth = units.reduce((sum, width) => sum + width * KEY_UNIT, 0) +
    (units.length - 1) * KEY_GAP
  let cursor = -totalWidth / 2

  return units.map((unitsWide, index) => {
    const width = unitsWide * KEY_UNIT
    const key = {
      id: `${id}-${index}`,
      position: [cursor + width / 2, 0.096, z],
      width,
      depth,
    }

    cursor += width + KEY_GAP
    return key
  })
}

const keycaps = [
  ...createCenteredRow('number', -0.278, [...Array(13).fill(1), 1.8]),
  ...createCenteredRow('qwerty', -0.139, [1.45, ...Array(12).fill(1), 1.45]),
  ...createCenteredRow('home', 0, [1.7, ...Array(11).fill(1), 2.2]),
  ...createCenteredRow('shift', 0.139, [2.2, ...Array(10).fill(1), 2.7]),
  ...createCenteredRow('bottom', 0.278, [1.15, 1.15, 1.15, 5.35, 1.05, 1.05, 1.05, 1.05]),
]

function Keycap({ data }) {
  return (
    <RoundedBox
      args={[data.width, KEY_HEIGHT, data.depth]}
      radius={0.014}
      smoothness={7}
      position={data.position}
      castShadow
    >
      <meshPhysicalMaterial
        color="#969b9e"
        metalness={0.12}
        roughness={0.39}
        clearcoat={0.18}
        clearcoatRoughness={0.42}
      />
    </RoundedBox>
  )
}

export default function Keyboard() {
  return (
    // Placement follows the red keyboard rectangle in the supplied desk mockup.
    <group position={KEYBOARD_PLACEMENT.position} rotation={KEYBOARD_PLACEMENT.rotation}>
      <RoundedBox
        args={[3.18, 0.056, 0.82]}
        radius={0.022}
        smoothness={10}
        position={[0, 0.028, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#31363b"
          metalness={0.38}
          roughness={0.43}
          clearcoat={0.16}
          clearcoatRoughness={0.48}
        />
      </RoundedBox>
      <RoundedBox
        args={[3.07, 0.012, 0.738]}
        radius={0.006}
        smoothness={8}
        position={[0, 0.06, 0]}
      >
        <meshStandardMaterial color="#383e44" metalness={0.18} roughness={0.51} />
      </RoundedBox>

      {keycaps.map((key) => <Keycap key={key.id} data={key} />)}
    </group>
  )
}
