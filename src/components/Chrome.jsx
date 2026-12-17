import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { sound } from '../lib/sound.js'

// 하단의 작고 흐릿한 진행 표시
export function Progress({ index, total }) {
  const p = total > 1 ? index / (total - 1) : 1
  return (
    <div className="progress" aria-label={`${index + 1} / ${total}`} role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={total}>
      <motion.div className="progress-fill" initial={false} animate={{ scaleX: p }} transition={{ duration: 0.6, ease: 'easeOut' }} />
    </div>
  )
}

// 음소거 버튼: 손으로 그린 듯한 얇은 선
export function MuteButton() {
  const [muted, setMuted] = useState(sound.muted)
  useEffect(() => sound.subscribe(setMuted), [])
  return (
    <button
      className="mute"
      data-no-nav=""
      aria-label={muted ? '소리 켜기' : '소리 끄기'}
      aria-pressed={!!muted}
      data-action="mute"
      onClick={(e) => {
        // 마우스/터치는 Book 의 포인터 처리에서, 여기서는 키보드(Enter/Space)만 처리합니다.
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
