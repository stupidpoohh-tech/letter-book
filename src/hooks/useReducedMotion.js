import { useEffect, useState } from 'react'

export function useReducedMotion() {
  const q = '(prefers-reduced-motion: reduce)'
  const [r, setR] = useState(() => window.matchMedia?.(q).matches ?? false)
  useEffect(() => {
    const m = window.matchMedia?.(q)
    if (!m) return
    const fn = () => setR(m.matches)
    m.addEventListener?.('change', fn)
    return () => m.removeEventListener?.('change', fn)
  }, [])
  return r
}
