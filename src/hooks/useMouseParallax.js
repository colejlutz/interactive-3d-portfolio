import { useEffect, useRef } from 'react'

export default function useMouseParallax(enabled = true) {
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!enabled) {
      pointer.current.x = 0
      pointer.current.y = 0
      return undefined
    }

    const updatePointer = (event) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }

    const resetPointer = () => {
      pointer.current.x = 0
      pointer.current.y = 0
    }

    window.addEventListener('pointermove', updatePointer, { passive: true })
    window.addEventListener('pointerleave', resetPointer)

    return () => {
      window.removeEventListener('pointermove', updatePointer)
      window.removeEventListener('pointerleave', resetPointer)
    }
  }, [enabled])

  return pointer
}
