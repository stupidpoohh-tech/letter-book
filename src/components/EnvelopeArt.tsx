import { motion } from 'framer-motion'
import type { Ref } from 'react'
import type { EnvelopeParts } from '../types.ts'

// 편지봉투 = 뒷면(back) + 편지지 + 앞 주머니(front) + 덮개(flap), 네 겹의 독립 레이어
interface Props {
  parts: EnvelopeParts
  height?: number // 편지지가 올라올 거리 계산용(px)
  opened?: boolean
  risen?: boolean
  flapBehind?: boolean
  hidePaper?: boolean
  paperImage?: string | null
  paperColor?: string
  speed?: number
  paperRef?: Ref<HTMLDivElement>
}

export function EnvelopeArt({ parts, height = 0, opened = false, risen = false, flapBehind = false, hidePaper = false, paperImage, paperColor, speed = 1, paperRef }: Props) {
  return (
    <div className="envelope-inner">
      <img className="env-part" src={parts.back} alt="" draggable={false} style={{ zIndex: 1 }} />
      <motion.div
        ref={paperRef}
        className="env-paper"
        style={{ zIndex: 2, background: paperColor }}
        initial={false}
        animate={{ y: risen ? -height * 0.62 : 0, opacity: hidePaper ? 0 : 1 }}
        transition={{ y: { duration: 0.9 * speed, ease: [0.3, 0, 0.2, 1] }, opacity: { duration: 0.01 } }}
      >
        {paperImage ? <img src={paperImage} alt="" draggable={false} className="env-paper-img" /> : <div className="env-paper-lines" />}
      </motion.div>
      <img className="env-part" src={parts.front} alt="" draggable={false} style={{ zIndex: 3 }} />
      <motion.img
        className="env-part env-flap"
        src={parts.flap}
        alt=""
        draggable={false}
        style={{ zIndex: flapBehind ? 0 : 4, originY: 0, transformPerspective: 900 }}
        initial={false}
        animate={{ rotateX: opened ? 180 : 0 }}
        transition={{ duration: 0.8 * speed, ease: [0.45, 0, 0.25, 1] }}
      />
    </div>
  )
}
