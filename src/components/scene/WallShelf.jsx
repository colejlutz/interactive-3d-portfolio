import { useEffect, useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

const PREVIOUS_SHELF_WIDTH = 3.25
const SHELF_SHORTENING = 0.34
const SHELF_WIDTH = PREVIOUS_SHELF_WIDTH - SHELF_SHORTENING
const SHELF_WALL_COMPOSITION_SHIFT = -0.2515
const SHELF_RIGHT_X =
  4.72 + PREVIOUS_SHELF_WIDTH / 2 + SHELF_WALL_COMPOSITION_SHIFT
const SHELF_CENTER_X = SHELF_RIGHT_X - SHELF_WIDTH / 2
const CONTENT_LOCAL_SHIFT = SHELF_SHORTENING / 2
const SHELF_THICKNESS = 0.18
const SHELF_DEPTH = 0.62
const SHELF_TOP_Y = SHELF_THICKNESS / 2
const SUPPORT_HEIGHT = 0.39 * (4 / 5)
const SUPPORT_POSITIONS = [-SHELF_WIDTH * 0.28, SHELF_WIDTH * 0.28]

const BOOKS = [
  {
    width: 1.38,
    height: 0.22,
    depth: 0.5,
    x: 0.7 - CONTENT_LOCAL_SHIFT,
    y: SHELF_TOP_Y + 0.11,
    color: '#31584a',
    pageColor: '#f0e9dc',
    ridgeColor: '#3d6959',
    ridgePositions: [0.328, 0.752],
  },
  {
    width: 1.17,
    height: 0.32,
    depth: 0.46,
    x: 0.79 - CONTENT_LOCAL_SHIFT,
    y: SHELF_TOP_Y + 0.38,
    color: '#7195a7',
    pageColor: '#f5efe4',
    ridgeColor: '#82a6b7',
    ridgePositions: [0.19, 0.25, 0.69, 0.75],
  },
  {
    width: 0.82,
    height: 0.14,
    depth: 0.42,
    x: 0.88 - CONTENT_LOCAL_SHIFT,
    y: SHELF_TOP_Y + 0.61,
    color: '#8d3f52',
    pageColor: '#eee4d2',
  },
]

const SUCCULENT_LEAVES = [
  {
    id: 'outer-left',
    rotationY: -Math.PI / 2,
    tilt: THREE.MathUtils.degToRad(52),
    scale: [0.9, 0.34, 0.86],
    color: '#3f7548',
  },
  {
    id: 'outer-right',
    rotationY: Math.PI / 2,
    tilt: THREE.MathUtils.degToRad(52),
    scale: [0.9, 0.34, 0.86],
    color: '#3f7548',
  },
  {
    id: 'center',
    rotationY: 0,
    tilt: THREE.MathUtils.degToRad(20),
    scale: [0.7, 0.41, 0.78],
    color: '#62a05f',
  },
  {
    id: 'middle-left',
    rotationY: -0.66,
    tilt: THREE.MathUtils.degToRad(34),
    scale: [0.76, 0.39, 0.8],
    color: '#528f55',
  },
  {
    id: 'middle-right',
    rotationY: 0.66,
    tilt: THREE.MathUtils.degToRad(34),
    scale: [0.76, 0.39, 0.8],
    color: '#528f55',
  },
]

const POT_RIM_PROFILE = [
  new THREE.Vector2(0.295, 0.455),
  new THREE.Vector2(0.32, 0.462),
  new THREE.Vector2(0.34, 0.482),
  new THREE.Vector2(0.345, 0.535),
  new THREE.Vector2(0.337, 0.558),
  new THREE.Vector2(0.315, 0.572),
  new THREE.Vector2(0.28, 0.572),
  new THREE.Vector2(0.287, 0.555),
  new THREE.Vector2(0.292, 0.532),
  new THREE.Vector2(0.29, 0.487),
  new THREE.Vector2(0.278, 0.464),
  new THREE.Vector2(0.267, 0.455),
  new THREE.Vector2(0.295, 0.455),
]

function createShelfTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 768
  canvas.height = 192

  const base = context.createLinearGradient(0, 0, 0, canvas.height)
  base.addColorStop(0, '#d3bea0')
  base.addColorStop(0.48, '#bda27f')
  base.addColorStop(1, '#9f7f5d')
  context.fillStyle = base
  context.fillRect(0, 0, canvas.width, canvas.height)

  for (let line = 0; line < 34; line += 1) {
    const baseline = 4 + line * 5.8
    context.beginPath()

    for (let x = 0; x <= canvas.width; x += 9) {
      const ripple = Math.sin(x * 0.022 + line * 0.61) * (0.7 + (line % 4) * 0.22)
      const y = baseline + ripple + Math.sin(x * 0.006 - line) * 0.7
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    context.strokeStyle = line % 5 === 0
      ? 'rgba(69, 41, 24, 0.28)'
      : 'rgba(244, 211, 170, 0.1)'
    context.lineWidth = line % 5 === 0 ? 1.25 : 0.7
    context.stroke()
  }

  for (const [x, y] of [[186, 72], [518, 132]]) {
    for (let ring = 1; ring <= 4; ring += 1) {
      context.beginPath()
      context.ellipse(x, y, ring * 13, ring * 3.2, -0.08, 0, Math.PI * 2)
      context.strokeStyle = `rgba(68, 38, 22, ${0.2 - ring * 0.03})`
      context.lineWidth = 1
      context.stroke()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1.2, 1)
  texture.anisotropy = 8
  return texture
}

function createCeramicTextures() {
  const colorCanvas = document.createElement('canvas')
  const bumpCanvas = document.createElement('canvas')
  const colorContext = colorCanvas.getContext('2d')
  const bumpContext = bumpCanvas.getContext('2d')
  colorCanvas.width = 256
  colorCanvas.height = 256
  bumpCanvas.width = 256
  bumpCanvas.height = 256

  const ceramicGradient = colorContext.createLinearGradient(0, 0, 0, 256)
  ceramicGradient.addColorStop(0, '#a66c54')
  ceramicGradient.addColorStop(0.42, '#8e5845')
  ceramicGradient.addColorStop(1, '#744334')
  colorContext.fillStyle = ceramicGradient
  colorContext.fillRect(0, 0, 256, 256)
  bumpContext.fillStyle = '#808080'
  bumpContext.fillRect(0, 0, 256, 256)

  for (let band = 0; band < 22; band += 1) {
    const y = 8 + band * 11.5 + Math.sin(band * 1.7) * 1.4
    colorContext.fillStyle = band % 3 === 0
      ? 'rgba(255, 218, 190, 0.025)'
      : 'rgba(58, 27, 20, 0.026)'
    colorContext.fillRect(0, y, 256, 1)
    bumpContext.fillStyle = band % 3 === 0 ? '#858585' : '#7b7b7b'
    bumpContext.fillRect(0, y, 256, 1)
  }

  for (let fleck = 0; fleck < 520; fleck += 1) {
    const x = (fleck * 73 + Math.sin(fleck * 2.1) * 41 + 256) % 256
    const y = (fleck * 131 + Math.cos(fleck * 1.37) * 37 + 256) % 256
    const radius = 0.35 + (fleck % 5) * 0.16
    const light = fleck % 4 === 0

    colorContext.beginPath()
    colorContext.arc(x, y, radius, 0, Math.PI * 2)
    colorContext.fillStyle = light
      ? 'rgba(238, 190, 159, 0.18)'
      : 'rgba(65, 31, 23, 0.13)'
    colorContext.fill()

    bumpContext.beginPath()
    bumpContext.arc(x, y, radius, 0, Math.PI * 2)
    bumpContext.fillStyle = light ? '#8b8b8b' : '#727272'
    bumpContext.fill()
  }

  const colorTexture = new THREE.CanvasTexture(colorCanvas)
  colorTexture.colorSpace = THREE.SRGBColorSpace
  colorTexture.wrapS = THREE.RepeatWrapping
  colorTexture.wrapT = THREE.RepeatWrapping
  colorTexture.repeat.set(1.6, 1.1)
  colorTexture.anisotropy = 4

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas)
  bumpTexture.colorSpace = THREE.NoColorSpace
  bumpTexture.wrapS = THREE.RepeatWrapping
  bumpTexture.wrapT = THREE.RepeatWrapping
  bumpTexture.repeat.copy(colorTexture.repeat)
  bumpTexture.anisotropy = 4

  return { colorTexture, bumpTexture }
}

function createLeafSpotTexture() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 256
  canvas.height = 256
  context.fillStyle = '#000000'
  context.fillRect(0, 0, 256, 256)

  for (let row = 0; row < 9; row += 1) {
    const y = 38 + row * 21
    const widthFactor = 1 - Math.max(0, row - 4) * 0.12

    for (let column = 0; column < 3; column += 1) {
      const x = 128 + (column - 1) * 42 * widthFactor +
        Math.sin(row * 3.7 + column * 2.3) * 7
      const radius = 3.1 + ((row + column) % 3) * 0.55

      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fillStyle = '#b8e6a0'
      context.fill()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 4
  return texture
}

function createBookCoverTextures() {
  const colorCanvas = document.createElement('canvas')
  const bumpCanvas = document.createElement('canvas')
  const colorContext = colorCanvas.getContext('2d')
  const bumpContext = bumpCanvas.getContext('2d')
  colorCanvas.width = 256
  colorCanvas.height = 256
  bumpCanvas.width = 256
  bumpCanvas.height = 256

  colorContext.fillStyle = '#f1f1ee'
  colorContext.fillRect(0, 0, 256, 256)
  bumpContext.fillStyle = '#808080'
  bumpContext.fillRect(0, 0, 256, 256)

  for (let fiber = 0; fiber < 92; fiber += 1) {
    const x = fiber * 2.8 + Math.sin(fiber * 1.41) * 1.3
    const alpha = 0.025 + (fiber % 4) * 0.009
    colorContext.fillStyle = `rgba(45, 45, 42, ${alpha})`
    colorContext.fillRect(x, 0, fiber % 5 === 0 ? 0.8 : 0.45, 256)
    bumpContext.fillStyle = fiber % 3 === 0 ? '#858585' : '#7c7c7c'
    bumpContext.fillRect(x, 0, fiber % 5 === 0 ? 1 : 0.5, 256)
  }

  for (let fiber = 0; fiber < 78; fiber += 1) {
    const y = fiber * 3.3 + Math.cos(fiber * 1.19) * 1.1
    const alpha = 0.016 + (fiber % 3) * 0.007
    colorContext.fillStyle = `rgba(255, 255, 252, ${alpha})`
    colorContext.fillRect(0, y, 256, fiber % 6 === 0 ? 0.75 : 0.4)
    bumpContext.fillStyle = fiber % 4 === 0 ? '#838383' : '#7e7e7e'
    bumpContext.fillRect(0, y, 256, 0.5)
  }

  for (let fleck = 0; fleck < 190; fleck += 1) {
    const x = (fleck * 89 + Math.sin(fleck * 0.73) * 31 + 256) % 256
    const y = (fleck * 47 + Math.cos(fleck * 1.11) * 29 + 256) % 256
    const radius = 0.25 + (fleck % 3) * 0.17

    colorContext.beginPath()
    colorContext.arc(x, y, radius, 0, Math.PI * 2)
    colorContext.fillStyle = fleck % 2 === 0
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(20, 20, 18, 0.055)'
    colorContext.fill()
  }

  const colorTexture = new THREE.CanvasTexture(colorCanvas)
  colorTexture.colorSpace = THREE.SRGBColorSpace
  colorTexture.wrapS = THREE.RepeatWrapping
  colorTexture.wrapT = THREE.RepeatWrapping
  colorTexture.repeat.set(1.35, 1)
  colorTexture.anisotropy = 4

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas)
  bumpTexture.colorSpace = THREE.NoColorSpace
  bumpTexture.wrapS = THREE.RepeatWrapping
  bumpTexture.wrapT = THREE.RepeatWrapping
  bumpTexture.repeat.copy(colorTexture.repeat)
  bumpTexture.anisotropy = 4

  return { colorTexture, bumpTexture }
}

function createPageTexture(pageColor, variation) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 256
  canvas.height = 128
  context.fillStyle = pageColor
  context.fillRect(0, 0, canvas.width, canvas.height)

  const lineLengths = [0.94, 0.67, 0.86, 0.53, 0.96, 0.74]
  const lineWidths = [0.75, 1.25, 0.6, 1.45, 0.8, 1.05]

  lineLengths.forEach((baseLength, index) => {
    const startX = 7 + ((variation + index) % 3) * 2
    const endX = startX + (canvas.width - 18) *
      Math.max(0.42, baseLength - variation * 0.035)
    const y = 14 + index * 19 + Math.sin(index * 1.8 + variation) * 1.4

    context.beginPath()
    context.moveTo(startX, y)
    context.quadraticCurveTo(
      startX + (endX - startX) * 0.5,
      y + Math.sin(index + variation) * 0.8,
      endX,
      y + Math.cos(index * 1.3) * 0.45,
    )
    context.strokeStyle = index % 2 === 0
      ? 'rgba(108, 96, 78, 0.34)'
      : 'rgba(125, 112, 91, 0.25)'
    context.lineWidth = lineWidths[index] + variation * 0.08
    context.stroke()
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 4
  return texture
}

function createLeafGeometry() {
  const sections = [
    { y: 0, halfWidth: 0.105, halfDepth: 0.018 },
    { y: 0.18, halfWidth: 0.145, halfDepth: 0.019 },
    { y: 0.45, halfWidth: 0.16, halfDepth: 0.015 },
    { y: 0.72, halfWidth: 0.105, halfDepth: 0.009 },
    { y: 0.9, halfWidth: 0.05, halfDepth: 0.004 },
    { y: 1, halfWidth: 0.006, halfDepth: 0.001 },
  ]
  const positions = []
  const indices = []
  const uvs = []

  for (const section of sections) {
    positions.push(
      -section.halfWidth, section.y, section.halfDepth,
      section.halfWidth, section.y, section.halfDepth,
      -section.halfWidth, section.y, -section.halfDepth,
      section.halfWidth, section.y, -section.halfDepth,
    )
    uvs.push(
      0, section.y,
      1, section.y,
      0, section.y,
      1, section.y,
    )
  }

  for (let sectionIndex = 0; sectionIndex < sections.length - 1; sectionIndex += 1) {
    const current = sectionIndex * 4
    const next = (sectionIndex + 1) * 4

    indices.push(
      current, current + 1, next + 1,
      current, next + 1, next,
      current + 3, current + 2, next + 2,
      current + 3, next + 2, next + 3,
      current + 2, current, next,
      current + 2, next, next + 2,
      current + 1, current + 3, next + 3,
      current + 1, next + 3, next + 1,
    )
  }

  indices.push(2, 3, 1, 2, 1, 0)

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function ShelfSupport({ x, woodTexture }) {
  return (
    <group position={[x, -0.25, -0.2]}>
      <RoundedBox
        args={[0.29, SUPPORT_HEIGHT, 0.28]}
        radius={0.035}
        smoothness={8}
        castShadow
      >
        <meshPhysicalMaterial
          map={woodTexture}
          color="#60432f"
          roughness={0.5}
          clearcoat={0.1}
          clearcoatRoughness={0.58}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.29, 0.1, 0.43]}
        radius={0.026}
        smoothness={8}
        position={[0, 0.17, 0.08]}
        castShadow
      >
        <meshStandardMaterial
          map={woodTexture}
          color="#684a34"
          roughness={0.52}
        />
      </RoundedBox>
    </group>
  )
}

function Book({ book, coverTextures, pageTexture, y }) {
  return (
    <group position={[book.x, y, 0.02]}>
      <RoundedBox
        args={[book.width, book.height, book.depth]}
        radius={0.035}
        smoothness={8}
        castShadow
      >
        <meshPhysicalMaterial
          map={coverTextures.colorTexture}
          bumpMap={coverTextures.bumpTexture}
          bumpScale={0.006}
          color={book.color}
          roughness={0.6}
          clearcoat={0.08}
          clearcoatRoughness={0.62}
        />
      </RoundedBox>

      <RoundedBox
        args={[0.014, book.height - 0.07, book.depth - 0.09]}
        radius={0.006}
        smoothness={4}
        position={[-book.width / 2 - 0.006, 0, -0.005]}
      >
        <meshStandardMaterial color={book.pageColor} roughness={0.86} />
      </RoundedBox>
      <mesh
        position={[-book.width / 2 - 0.014, 0, -0.005]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[book.depth - 0.09, book.height - 0.07]} />
        <meshStandardMaterial
          map={pageTexture}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      {book.ridgePositions?.map((position) => (
        <RoundedBox
          key={position}
          args={[0.02, book.height * 0.78, 0.024]}
          radius={0.006}
          smoothness={5}
          position={[
            -book.width / 2 + book.width * position,
            0,
            book.depth / 2 + 0.008,
          ]}
          castShadow
        >
          <meshPhysicalMaterial
            map={coverTextures.colorTexture}
            bumpMap={coverTextures.bumpTexture}
            bumpScale={0.004}
            color={book.ridgeColor}
            roughness={0.54}
            clearcoat={0.08}
            clearcoatRoughness={0.62}
          />
        </RoundedBox>
      ))}
    </group>
  )
}

function Succulent({ ceramicTextures, leafGeometry, leafSpotTexture }) {
  return (
    <group position={[-1.03 + CONTENT_LOCAL_SHIFT, SHELF_TOP_Y, 0.015]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.235, 0.5, 36]} />
        <meshPhysicalMaterial
          map={ceramicTextures.colorTexture}
          bumpMap={ceramicTextures.bumpTexture}
          bumpScale={0.018}
          color="#ffffff"
          roughness={0.72}
          clearcoat={0.08}
          clearcoatRoughness={0.7}
        />
      </mesh>
      <mesh castShadow>
        <latheGeometry args={[POT_RIM_PROFILE, 48]} />
        <meshPhysicalMaterial
          map={ceramicTextures.colorTexture}
          bumpMap={ceramicTextures.bumpTexture}
          bumpScale={0.014}
          color="#ffffff"
          roughness={0.7}
          clearcoat={0.1}
          clearcoatRoughness={0.68}
        />
      </mesh>
      <mesh position={[0, 0.565, 0]}>
        <cylinderGeometry args={[0.276, 0.276, 0.022, 36]} />
        <meshStandardMaterial color="#30251c" roughness={1} />
      </mesh>

      <group position={[0, 0.56, 0]}>
        {SUCCULENT_LEAVES.map((leaf, index) => (
          <group
            key={leaf.id}
            rotation={[0, leaf.rotationY, 0]}
          >
            <mesh
              geometry={leafGeometry}
              position={[0, 0, leaf.id.startsWith('outer') ? 0.045 : 0.018]}
              rotation={[leaf.tilt, 0, (index % 2 === 0 ? 1 : -1) * 0.025]}
              scale={leaf.scale}
              castShadow
            >
              <meshPhysicalMaterial
                color={leaf.color}
                emissive="#a9dc91"
                emissiveMap={leafSpotTexture}
                emissiveIntensity={0.48}
                roughness={0.42}
                clearcoat={0.12}
                clearcoatRoughness={0.5}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

export default function WallShelf() {
  const woodTexture = useMemo(() => createShelfTexture(), [])
  const ceramicTextures = useMemo(() => createCeramicTextures(), [])
  const leafGeometry = useMemo(() => createLeafGeometry(), [])
  const leafSpotTexture = useMemo(() => createLeafSpotTexture(), [])
  const bookCoverTextures = useMemo(() => createBookCoverTextures(), [])
  const pageTextures = useMemo(
    () => BOOKS.map((book, index) => createPageTexture(book.pageColor, index)),
    [],
  )

  useEffect(() => () => {
    woodTexture.dispose()
    ceramicTextures.colorTexture.dispose()
    ceramicTextures.bumpTexture.dispose()
    leafGeometry.dispose()
    leafSpotTexture.dispose()
    bookCoverTextures.colorTexture.dispose()
    bookCoverTextures.bumpTexture.dispose()
    pageTextures.forEach((texture) => texture.dispose())
  }, [
    bookCoverTextures,
    ceramicTextures,
    leafGeometry,
    leafSpotTexture,
    pageTextures,
    woodTexture,
  ])

  return (
    <group position={[SHELF_CENTER_X, 2.83, -2.14]}>
      {SUPPORT_POSITIONS.map((x) => (
        <ShelfSupport key={x} x={x} woodTexture={woodTexture} />
      ))}

      <RoundedBox
        args={[SHELF_WIDTH, SHELF_THICKNESS, SHELF_DEPTH]}
        radius={0.045}
        smoothness={10}
        castShadow
      >
        <meshPhysicalMaterial
          map={woodTexture}
          color="#ffffff"
          roughness={0.42}
          clearcoat={0.18}
          clearcoatRoughness={0.46}
        />
      </RoundedBox>

      <Succulent
        ceramicTextures={ceramicTextures}
        leafGeometry={leafGeometry}
        leafSpotTexture={leafSpotTexture}
      />

      {BOOKS.map((book, index) => (
        <Book
          key={book.color}
          book={book}
          coverTextures={bookCoverTextures}
          pageTexture={pageTextures[index]}
          y={book.y}
        />
      ))}
    </group>
  )
}
