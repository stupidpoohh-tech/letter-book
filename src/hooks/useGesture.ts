import { useRef } from 'react'
import type { PointerEvent as RPointerEvent } from 'react'
import { sound } from '../lib/sound.ts'

const SWIPE_MIN = 42 // px
const TAP_SLOP = 12 // px

interface Handlers {
  onTap: () => void
  onSwipe: (dir: 1 | -1) => void // 1 = 다음(왼쪽으로 밀기), -1 = 이전
  onAction?: (action: string, arg?: string) => void
}

// 터치·마우스 공통 입력 처리
// - 짧게 누르면 탭, 가로로 밀면 스와이프
// - 두 손가락(확대 등)은 무시
// - data-action 요소는 "누른 곳"과 "뗀 곳"이 같을 때만 동작
//   (장면이 바뀐 직후 같은 자리에 생긴 요소가 눌리는 '유령 클릭' 방지)
export function useGesture({ onTap, onSwipe, onAction }: Handlers) {
  const g = useRef<{ id: number; x: number; y: number; multi: boolean; target: Element } | null>(null)

  // 안쪽 영역(분할 화면의 각 영역 등)이 처리한 입력이 바깥으로 다시 전달되지 않게 합니다.
  const onPointerDown = (e: RPointerEvent) => {
    e.stopPropagation()
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const cur = g.current
    if (cur && cur.id !== e.pointerId) {
      cur.multi = true
      return
    }
    g.current = { id: e.pointerId, x: e.clientX, y: e.clientY, multi: false, target: e.target as Element }
  }

  const onPointerUp = (e: RPointerEvent) => {
    e.stopPropagation()
    const cur = g.current
    if (!cur || cur.id !== e.pointerId) return
    g.current = null
    if (cur.multi) return
    sound.unlock()
    const dx = e.clientX - cur.x
    const dy = e.clientY - cur.y
    if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.2) return onSwipe(dx < 0 ? 1 : -1)
    if (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP) return
    const el = cur.target.closest?.('[data-action]') as HTMLElement | null
    if (el) {
      const upEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-action]')
      if (upEl === el && el.isConnected) onAction?.(el.dataset.action!, el.dataset.arg)
      return
    }
    if (cur.target.closest?.('[data-no-nav]')) return
    onTap()
  }

  const onPointerCancel = () => {
    g.current = null
  }

  return { onPointerDown, onPointerUp, onPointerCancel, onContextMenu: (e: { preventDefault(): void }) => e.preventDefault() }
}
