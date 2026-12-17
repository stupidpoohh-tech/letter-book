import { useLayoutEffect, useState } from 'react'

// 요소의 실제 크기(px)를 추적합니다. 회전/주소창 변화에도 반응합니다.
export function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // getBoundingClientRect 는 회전·확대 같은 transform 이 반영된 크기를 돌려주므로
    // 장면 전환 도중에 재면 작게 잡힙니다. transform 과 무관한 레이아웃 크기를 씁니다.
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
