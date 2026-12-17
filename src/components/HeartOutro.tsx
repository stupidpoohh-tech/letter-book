import { motion } from 'framer-motion'
import { useMemo } from 'react'
import type { Scene } from '../types.ts'

// 엔딩 하트 아웃트로
// 손으로 그린 듯한 하트들이 아래에서 천천히 떠오르고,
// 가운데 큰 하트가 한 획으로 그려진 뒤 옅은 회색으로 채워집니다.
const HEART = 'M50 86 C 34 74, 10 58, 9 36 C 8 20, 20 10, 32 11 C 41 12, 47 18, 50 27 C 53 18, 59 12, 68 11 C 80 10, 92 20, 91 36 C 90 58, 66 74, 50 86 Z'
// 같은 하트를 살짝 어긋나게 한 번 더 그어 연필 느낌을 냅니다
const HEART2 = 'M50 85 C 35 73, 11 57, 10 37 C 9 21, 21 11, 33 12 C 42 13, 48 20, 50 28 C 52 19, 58 12, 67 12 C 79 11, 91 21, 90 37 C 89 57, 65 73, 50 85 Z'
const GRAY = '#cfcfcf'

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function HeartSvg({ filled, stroke = 1.6 }: { filled?: boolean; stroke?: number }) {
  return (
    <svg viewBox="0 0 100 96" aria-hidden>
      <path d={HEART} fill={filled ? GRAY : 'none'} stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d={HEART2} fill="none" stroke="currentColor" strokeWidth={stroke * 0.6} opacity={0.45} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function HeartOutro({ scene, reduced }: { scene: Scene; reduced: boolean }) {
  const cfg = scene.outro ?? { hearts: 16, bigHeartDelay: 1800, text: null }
  const hearts = useMemo(
    () =>
      Array.from({ length: cfg.hearts }, (_, i) => ({
        x: 4 + rand(i + 1) * 88,
        size: 22 + rand(i + 11) * 42,
        delay: (i / cfg.hearts) * 3.2 + rand(i + 21) * 0.6,
        dur: 6.5 + rand(i + 31) * 4,
        sway: (rand(i + 41) - 0.5) * 60,
        rot: (rand(i + 51) - 0.5) * 30,
        filled: rand(i + 61) > 0.55,
      })),
    [cfg.hearts],
  )
  const d0 = cfg.bigHeartDelay / 1000
  return (
    <div className="outro" style={{ background: scene.background }}>
      {!reduced &&
        hearts.map((h, i) => (
          <motion.div
            key={i}
            className="outro-heart"
            style={{ left: `${h.x}%`, width: h.size, marginLeft: -h.size / 2 }}
            initial={{ y: '20vh', x: 0, opacity: 0, rotate: h.rot }}
            animate={{ y: '-115vh', x: [0, h.sway, -h.sway * 0.6, h.sway * 0.3], opacity: [0, 0.9, 0.9, 0], rotate: -h.rot }}
            transition={{ delay: h.delay, duration: h.dur, ease: 'linear', repeat: Infinity, repeatDelay: 1.5 + rand(i + 71) * 2, opacity: { times: [0, 0.12, 0.8, 1], duration: h.dur, delay: h.delay, repeat: Infinity, repeatDelay: 1.5 + rand(i + 71) * 2 } }}
          >
            <HeartSvg filled={h.filled} stroke={1.3} />
          </motion.div>
        ))}

      <div className="outro-center">
        <div className="outro-big">
          <svg viewBox="0 0 100 96" aria-hidden>
            <motion.path
              d={HEART}
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={reduced ? false : { pathLength: 0, opacity: 0, fill: 'rgba(207,207,207,0)' }}
              animate={{ pathLength: 1, opacity: 1, fill: 'rgba(207,207,207,1)' }}
              transition={{ pathLength: { delay: d0, duration: 2.2, ease: [0.45, 0, 0.3, 1] }, opacity: { delay: d0, duration: 0.2 }, fill: { delay: d0 + 2.1, duration: 1.4 } }}
            />
            <motion.path
              d={HEART2}
              fill="none"
              stroke="currentColor"
              strokeWidth={1}
              initial={reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.4 }}
              transition={{ delay: d0 + 0.5, duration: 2.2, ease: [0.45, 0, 0.3, 1], opacity: { delay: d0 + 0.5, duration: 0.2 } }}
            />
          </svg>
        </div>
        {cfg.text && (
          <motion.p className="outro-message" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: d0 + 3, duration: 1.2 }}>
            {cfg.text}
          </motion.p>
        )}
        {scene.restart && (
          <motion.button
            type="button"
            className="restart outro-restart"
            data-action="restart"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 0.55 }}
            transition={{ delay: d0 + 4, duration: 1.2 }}
          >
            {scene.restart}
          </motion.button>
        )}
      </div>
    </div>
  )
}
