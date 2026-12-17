import { useLayoutEffect, useState, type RefObject } from 'react'

// 요소의 레이아웃 크기(px). 회전·확대 같은 transform 의 영향을 받지 않도록
// getBoundingClientRect 대신 offsetWidth/Height 를 씁니다 (장면 전환 도중에도 정확).
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}
