import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { sound } from '../lib/sound.ts'

// 작고 흐릿한 진행 표시 (가는 선)
export function Progress({ index, total, className = '' }: { index: number; total: number; className?: string }) {
  const p = total > 1 ? index / (total - 1) : 1
  return (
    <div className={`progress ${className}`} role="progressbar" aria-label={`${index + 1} / ${total}`} aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={total}>
      <motion.div className="progress-fill" initial={false} animate={{ scaleX: p }} transition={{ duration: 0.6, ease: 'easeOut' }} />
    </div>
  )
}

// 음소거 버튼: 얇은 선 아이콘
export function MuteButton() {
  const [muted, setMuted] = useState(!!sound.muted)
  useEffect(() => sound.subscribe(setMuted), [])
  return (
    <button
      className="mute"
      data-no-nav=""
      data-action="mute"
      aria-label={muted ? '소리 켜기' : '소리 끄기'}
      aria-pressed={muted}
      onClick={(e) => {
        // 마우스·터치는 포인터 처리(useGesture)에서, 여기서는 키보드(Enter/Space)만 처리합니다.
        if (e.detail !== 0) return
        sound.unlock()
        sound.toggle()
      }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" />
        {muted ? (
          <path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" />
        ) : (
          <>
            <path d="M15.6 9.2c1.1 1.5 1.1 4.1 0 5.6" />
            <path d="M18.2 7c2.2 2.8 2.2 7.2 0 10" />
          </>
        )}
      </svg>
    </button>
  )
}

// 손으로 그은 듯한 분할선
export function Divider({ landscape }: { landscape: boolean }) {
  const d = landscape
    ? 'M1 0 C 2.2 120, 0.2 260, 1.4 400 S 0.4 700, 1.2 1000'
    : 'M0 1 C 120 2.2, 260 0.2, 400 1.4 S 700 0.4, 1000 1.2'
  return (
    <svg className="divider-line" viewBox={landscape ? '0 0 2.4 1000' : '0 0 1000 2.4'} preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  )
}
