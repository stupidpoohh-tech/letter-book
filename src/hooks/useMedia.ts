import { createContext, useContext, useEffect, useState } from 'react'

function useMatch(q: string) {
  const [m, setM] = useState(() => window.matchMedia?.(q).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(q)
    if (!mq) return
    const fn = () => setM(mq.matches)
    fn()
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [q])
  return m
}

export const useReducedMotion = () => useMatch('(prefers-reduced-motion: reduce)')

// 가로가 더 긴 화면(PC, 가로로 든 휴대폰) → 좌우 분할, 세로 화면 → 상하 분할
export const useLandscape = () => useMatch('(min-aspect-ratio: 1/1)')

export const LandscapeContext = createContext(false)
export const useIsLandscape = () => useContext(LandscapeContext)
