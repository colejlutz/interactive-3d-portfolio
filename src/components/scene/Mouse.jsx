import { useMemo } from 'react'
import * as THREE from 'three'
import { MOUSE_PLACEMENT } from './deskInputPlacement'

const MOUSE_PAD_WIDTH = 1.09
const MOUSE_PAD_DEPTH = 1.279
const MOUSE_PAD_RADIUS = 0.122
const MOUSE_PAD_OFFSET = [0.018, 0.002, 0.168]

function createRoundedPadShape(width, depth, radius) {
  const left = -width / 2
  const right = width / 2
  const bottom = -depth / 2
  const top = depth / 2
  const shape = new THREE.Shape()

  shape.moveTo(left + radius, bottom)
  shape.lineTo(right - radius, bottom)
  shape.quadraticCurveTo(right, bottom, right, bottom + radius)
  shape.lineTo(right, top - radius)
  shape.quadraticCurveTo(right, top, right - radius, top)
  shape.lineTo(left + radius, top)
  shape.quadraticCurveTo(left, top, left, top - radius)
  shape.lineTo(left, bottom + radius)
  shape.quadraticCurveTo(left, bottom, left + radius, bottom)

  return shape
}

function sampleProfile(stops, value) {
  for (let index = 0; index < stops.length - 1; index += 1) {
    const [startAt, startValue] = stops[index]
    const [endAt, endValue] = stops[index + 1]

    if (value <= endAt) {
      const progress = (value - startAt) / (endAt - startAt)
      const smoothed = progress * progress * (3 - 2 * progress)
      return THREE.MathUtils.lerp(startValue, endValue, smoothed)
    }
  }

  return stops.at(-1)[1]
}

function createMouseBodyGeometry() {
  const length = 0.82
  const longitudinalSegments = 96
  const crossSegments = 24
  const edgeHeight = 0.032
  const widthScale = 0.9
  const widthProfile = [
    [0, 0.255],
    [0.2, 0.26],
    [0.36, 0.265],
    [0.48, 0.2665],
    [0.68, 0.247],
    [0.84, 0.238],
    [1, 0.238],
  ]
  const heightProfile = [
    [0, 0.17],
    [0.2, 0.185],
    [0.42, 0.195],
    [0.66, 0.205],
    [0.86, 0.17],
    [1, 0.105],
  ]
  const positions = []
  const indices = []
  const rowSize = crossSegments + 1
  const vertexIndex = (row, column) => row * rowSize + column

  for (let row = 0; row <= longitudinalSegments; row += 1) {
    const progress = row / longitudinalSegments
    const rearRoundProgress = Math.min(progress / 0.24, 1)
    const rearRound = Math.sqrt(
      Math.max(0, 1 - Math.pow(1 - rearRoundProgress, 2)),
    )
    const frontRoundProgress = Math.max(
      0,
      Math.min((progress - 0.84) / 0.16, 1),
    )
    const frontRound = Math.sqrt(
      Math.max(0, 1 - frontRoundProgress ** 2),
    )
    const rearRollDown = Math.sin(
      Math.min(progress / 0.3, 1) * Math.PI * 0.5,
    )
    const frontRollDown = Math.sin(
      Math.min((1 - progress) / 0.16, 1) * Math.PI * 0.5,
    )
    const sideGripInset =
      1 - (0.16 * 2) / 3 * Math.exp(-Math.pow((progress - 0.45) / 0.2, 2))
    const halfWidth =
      sampleProfile(widthProfile, progress) *
      rearRound *
      frontRound *
      widthScale *
      sideGripInset
    const profiledHeight = sampleProfile(heightProfile, progress)
    const centerHeight =
      edgeHeight +
      (profiledHeight - edgeHeight) * rearRollDown * frontRollDown
    const z = (progress - 0.5) * length

    for (let column = 0; column <= crossSegments; column += 1) {
      const across = (column / crossSegments) * 2 - 1
      const dome = Math.pow(
        Math.max(0, 1 - Math.pow(Math.abs(across), 2.35)),
        0.58,
      )
      positions.push(
        across * halfWidth,
        edgeHeight + (centerHeight - edgeHeight) * dome,
        z,
      )
    }
  }

  for (let row = 0; row < longitudinalSegments; row += 1) {
    for (let column = 0; column < crossSegments; column += 1) {
      const nearLeft = vertexIndex(row, column)
      const farLeft = vertexIndex(row + 1, column)
      const farRight = vertexIndex(row + 1, column + 1)
      const nearRight = vertexIndex(row, column + 1)
      indices.push(nearLeft, farLeft, nearRight, farLeft, farRight, nearRight)
    }
  }

  const addSideStrip = (column, isLeft) => {
    let upperIndices = Array.from(
      { length: longitudinalSegments + 1 },
      (_, row) => vertexIndex(row, column),
    )
    const sideLevels = [
      { height: 0.016, inset: 0.96 },
      { height: 0.002, inset: 0.86 },
    ]

    sideLevels.forEach(({ height, inset }) => {
      const lowerStart = positions.length / 3
      const lowerIndices = []

      for (let row = 0; row <= longitudinalSegments; row += 1) {
        const topOffset = vertexIndex(row, column) * 3
        positions.push(
          positions[topOffset] * inset,
          height,
          positions[topOffset + 2],
        )
        lowerIndices.push(lowerStart + row)
      }

      for (let row = 0; row < longitudinalSegments; row += 1) {
        const topNear = upperIndices[row]
        const topFar = upperIndices[row + 1]
        const bottomNear = lowerIndices[row]
        const bottomFar = lowerIndices[row + 1]

        if (isLeft) {
          indices.push(topNear, bottomNear, topFar, bottomNear, bottomFar, topFar)
        } else {
          indices.push(topNear, topFar, bottomNear, bottomNear, topFar, bottomFar)
        }
      }

      upperIndices = lowerIndices
    })
  }

  const addEndCap = (row, facesBack) => {
    const bottomStart = positions.length / 3

    for (let column = 0; column <= crossSegments; column += 1) {
      const topOffset = vertexIndex(row, column) * 3
      positions.push(
        positions[topOffset] * 0.86,
        0.002,
        positions[topOffset + 2],
      )
    }

    for (let column = 0; column < crossSegments; column += 1) {
      const topLeft = vertexIndex(row, column)
      const topRight = vertexIndex(row, column + 1)
      const bottomLeft = bottomStart + column
      const bottomRight = bottomStart + column + 1

      if (facesBack) {
        indices.push(topLeft, bottomLeft, topRight, bottomLeft, bottomRight, topRight)
      } else {
        indices.push(topLeft, topRight, bottomLeft, bottomLeft, topRight, bottomRight)
      }
    }
  }

  addSideStrip(0, true)
  addSideStrip(crossSegments, false)
  addEndCap(0, false)
  addEndCap(longitudinalSegments, true)

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  return geometry
}

export default function Mouse() {
  const padShape = useMemo(
    () => createRoundedPadShape(
      MOUSE_PAD_WIDTH,
      MOUSE_PAD_DEPTH,
      MOUSE_PAD_RADIUS,
    ),
    [],
  )
  const bodyGeometry = useMemo(() => createMouseBodyGeometry(), [])
  const wheelRadius = 0.043
  const wheelWidth = 0.032
  const wheelY = 0.191
  const wheelZ = 0.18
  const wheelTreadOffsets = [-0.032, -0.016, 0, 0.016, 0.032]

  return (
    // Placement follows the green mouse circle; PI rotation points the mouse toward the monitor.
    <group position={MOUSE_PLACEMENT.position} rotation={MOUSE_PLACEMENT.rotation}>
      <mesh
        position={MOUSE_PAD_OFFSET}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <shapeGeometry args={[padShape, 8]} />
        <meshStandardMaterial color="#162239" roughness={0.87} metalness={0.04} />
      </mesh>
      <group scale={0.9}>
        <mesh
          geometry={bodyGeometry}
          position={[0, 0.012, 0.035]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#111417"
            metalness={0.32}
            roughness={0.34}
            clearcoat={0.55}
            clearcoatRoughness={0.3}
          />
        </mesh>

        <mesh position={[0, 0.187, wheelZ]}>
          <boxGeometry args={[0.058, 0.012, 0.126]} />
          <meshStandardMaterial color="#101418" metalness={0.16} roughness={0.48} />
        </mesh>
        <mesh
          position={[0, wheelY, wheelZ]}
          rotation={[0, 0, Math.PI / 2]}
          scale={[1, 1, 1.5]}
        >
          <cylinderGeometry args={[wheelRadius, wheelRadius, wheelWidth, 32]} />
          <meshStandardMaterial color="#737a81" metalness={0.42} roughness={0.47} />
        </mesh>
        {wheelTreadOffsets.map((offset) => (
          <mesh
            key={offset}
            position={[
              0,
              wheelY + Math.sqrt(wheelRadius ** 2 - offset ** 2) + 0.001,
              wheelZ + offset * 1.5,
            ]}
          >
            <boxGeometry args={[wheelWidth * 0.94, 0.004, 0.005]} />
            <meshStandardMaterial color="#343b42" roughness={0.52} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
