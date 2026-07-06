import { useEffect, useState } from 'react'

const getNow = () => new Date()

export default function useClock(enabled = true) {
  const [now, setNow] = useState(getNow)

  useEffect(() => {
    if (!enabled) return undefined
    const refresh = window.setTimeout(() => setNow(getNow()), 0)
    const interval = window.setInterval(() => setNow(getNow()), 1000)
    return () => {
      window.clearTimeout(refresh)
      window.clearInterval(interval)
    }
  }, [enabled])

  return now
}
