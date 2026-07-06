export const CUBE_SIZE = 3
export const CUBE_RADIUS = 1
export const CUBIE_SPACING = 1.06

export const FACES = {
  front: {
    name: 'front',
    axis: 'z',
    sign: 1,
    normal: [0, 0, 1],
    color: '#ff1f1f',
  },
  back: {
    name: 'back',
    axis: 'z',
    sign: -1,
    normal: [0, 0, -1],
    color: '#ff8a00',
  },
  top: {
    name: 'top',
    axis: 'y',
    sign: 1,
    normal: [0, 1, 0],
    color: '#f7f7f2',
  },
  bottom: {
    name: 'bottom',
    axis: 'y',
    sign: -1,
    normal: [0, -1, 0],
    color: '#ffd400',
  },
  right: {
    name: 'right',
    axis: 'x',
    sign: 1,
    normal: [1, 0, 0],
    color: '#00d9ff',
  },
  left: {
    name: 'left',
    axis: 'x',
    sign: -1,
    normal: [-1, 0, 0],
    color: '#ff2eea',
  },
}

export const FACE_NAMES = Object.keys(FACES)

const FACE_BY_NORMAL = new Map(
  FACE_NAMES.map((faceName) => [FACES[faceName].normal.join(','), faceName])
)

export const coordToPosition = ({ x, y, z }) => [
  x * CUBIE_SPACING,
  y * CUBIE_SPACING,
  z * CUBIE_SPACING,
]

export const createSolvedCube = () => {
  const cubies = []

  for (let x = -CUBE_RADIUS; x <= CUBE_RADIUS; x += 1) {
    for (let y = -CUBE_RADIUS; y <= CUBE_RADIUS; y += 1) {
      for (let z = -CUBE_RADIUS; z <= CUBE_RADIUS; z += 1) {
        const stickers = {}

        for (const faceName of FACE_NAMES) {
          const face = FACES[faceName]
          const exposedOnFace =
            (face.axis === 'x' && x === face.sign * CUBE_RADIUS) ||
            (face.axis === 'y' && y === face.sign * CUBE_RADIUS) ||
            (face.axis === 'z' && z === face.sign * CUBE_RADIUS)

          if (exposedOnFace) {
            stickers[faceName] = face.color
          }
        }

        cubies.push({
          id: `${x},${y},${z}`,
          coord: { x, y, z },
          stickers,
        })
      }
    }
  }

  return cubies
}

export const isCubieInMove = (cubie, move) => cubie.coord[move.axis] === move.layer

export const rotateVector = ([x, y, z], axis, direction) => {
  if (axis === 'x') return direction > 0 ? [x, -z, y] : [x, z, -y]
  if (axis === 'y') return direction > 0 ? [z, y, -x] : [-z, y, x]
  return direction > 0 ? [-y, x, z] : [y, -x, z]
}

export const rotateCoord = (coord, axis, direction) => {
  const [x, y, z] = rotateVector([coord.x, coord.y, coord.z], axis, direction)
  return { x, y, z }
}

export const rotateStickers = (stickers, axis, direction) => {
  const next = {}

  for (const [faceName, color] of Object.entries(stickers)) {
    const rotatedNormal = rotateVector(FACES[faceName].normal, axis, direction)
    const rotatedFace = FACE_BY_NORMAL.get(rotatedNormal.join(','))
    next[rotatedFace] = color
  }

  return next
}

export const applyMove = (cubies, move) =>
  cubies.map((cubie) => {
    if (!isCubieInMove(cubie, move)) return cubie

    return {
      ...cubie,
      coord: rotateCoord(cubie.coord, move.axis, move.direction),
      stickers: rotateStickers(cubie.stickers, move.axis, move.direction),
    }
  })

export const isSolvedCube = (cubies) =>
  FACE_NAMES.every((faceName) => {
    const face = FACES[faceName]
    const colors = cubies
      .filter((cubie) => cubie.coord[face.axis] === face.sign * CUBE_RADIUS)
      .map((cubie) => cubie.stickers[faceName])
      .filter(Boolean)

    return (
      colors.length === CUBE_SIZE * CUBE_SIZE &&
      colors.every((color) => color === colors[0])
    )
  })

export const movesUndoEachOther = (firstMove, secondMove) =>
  Boolean(firstMove) &&
  Boolean(secondMove) &&
  firstMove.axis === secondMove.axis &&
  firstMove.layer === secondMove.layer &&
  firstMove.direction === -secondMove.direction

export const invertMove = (move) => ({
  ...move,
  direction: -move.direction,
})

export const randomMove = (previousMove = null) => {
  const axis = ['x', 'y', 'z'][Math.floor(Math.random() * 3)]
  const move = {
    axis,
    layer: Math.floor(Math.random() * CUBE_SIZE) - CUBE_RADIUS,
    direction: Math.random() < 0.5 ? 1 : -1,
  }

  return movesUndoEachOther(previousMove, move)
    ? { ...move, direction: previousMove.direction }
    : move
}

export const faceFromCameraPosition = (position) => {
  const axes = [
    { face: position.x >= 0 ? 'right' : 'left', amount: Math.abs(position.x) },
    { face: position.y >= 0 ? 'top' : 'bottom', amount: Math.abs(position.y) },
    { face: position.z >= 0 ? 'front' : 'back', amount: Math.abs(position.z) },
  ]

  return axes.sort((a, b) => b.amount - a.amount)[0].face
}

const FACE_CONTROL_BASIS = {
  front: { normal: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] },
  back: { normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
  right: { normal: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] },
  left: { normal: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0] },
  top: { normal: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1] },
  bottom: { normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1] },
}

const AXIS_VECTORS = {
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

const scale = (vector, amount) => vector.map((value) => value * amount)

const axisFromVector = (vector) => {
  const index = vector.findIndex((value) => value !== 0)
  const axis = ['x', 'y', 'z'][index]

  return {
    axis,
    sign: vector[index],
  }
}

const moveForScreenDirection = (faceName, layerVector, slot, desiredVector) => {
  const face = FACE_CONTROL_BASIS[faceName]
  const { axis, sign } = axisFromVector(layerVector)
  const positiveAxisVector = AXIS_VECTORS[axis]
  const positiveTurnMovement = cross(positiveAxisVector, face.normal)

  return {
    axis,
    layer: slot * sign,
    direction: dot(positiveTurnMovement, desiredVector) >= 0 ? 1 : -1,
  }
}

export const visibleFaceControls = (faceName) => {
  const face = FACE_CONTROL_BASIS[faceName]

  return [
    ...[-1, 0, 1].map((layer) => ({
      id: `${faceName}-row-left-${layer}`,
      side: 'left',
      slot: layer,
      move: moveForScreenDirection(faceName, face.up, layer, scale(face.right, -1)),
    })),
    ...[-1, 0, 1].map((layer) => ({
      id: `${faceName}-row-right-${layer}`,
      side: 'right',
      slot: layer,
      move: moveForScreenDirection(faceName, face.up, layer, face.right),
    })),
    ...[-1, 0, 1].map((layer) => ({
      id: `${faceName}-column-up-${layer}`,
      side: 'top',
      slot: layer,
      move: moveForScreenDirection(faceName, face.right, layer, face.up),
    })),
    ...[-1, 0, 1].map((layer) => ({
      id: `${faceName}-column-down-${layer}`,
      side: 'bottom',
      slot: layer,
      move: moveForScreenDirection(faceName, face.right, layer, scale(face.up, -1)),
    })),
  ]
}
