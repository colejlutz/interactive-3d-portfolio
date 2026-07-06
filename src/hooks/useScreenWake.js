import { useCallback, useEffect, useRef, useState } from 'react'
import { requestCursor } from '../utils/cursorManager'

export default function useScreenWake(forceAwake = false, canInteract = true, canTrackHover = canInteract) {
  const [hovered, setHovered] = useState(false)
  const leaveTimeout = useRef(null)
  const interactiveHover = canInteract && hovered

  useEffect(() => {
    if (!interactiveHover) return undefined

    return requestCursor('pointer')
  }, [interactiveHover])

  useEffect(() => () => {
    window.clearTimeout(leaveTimeout.current)
  }, [])

  const handlePointerEnter = useCallback((event) => {
    if (!canTrackHover) return
    event.stopPropagation()
    window.clearTimeout(leaveTimeout.current)
    setHovered(true)
  }, [canTrackHover])

  const handlePointerLeave = useCallback((event) => {
    event.stopPropagation()
    window.clearTimeout(leaveTimeout.current)
    leaveTimeout.current = window.setTimeout(() => setHovered(false), 90)
  }, [])

  return {
    awake: interactiveHover || forceAwake,
    hovered: interactiveHover,
    interactionProps: {
      onPointerEnter: handlePointerEnter,
      onPointerMove: handlePointerEnter,
      onPointerLeave: handlePointerLeave,
    },
  }
}
