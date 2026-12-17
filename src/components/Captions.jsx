import { motion } from 'framer-motion'
import { enterVariants, splitAnimations } from '../lib/anim.js'

// 그림 위/아래에 놓이는 글. style: title | caption | small | hint
export function Captions({ captions, step, reduced, position }) {
  const list = captions.filter((c) => c.position === position)
  if (!list.length) return null
  return (
    <div className={`captions captions-${position}`}>
      {list.map((c, i) => {
        const { enter } = splitAnimations(c.animation, c)
        const v = enterVariants({ ...enter, delay: enter.delay ?? 250 }, reduced)
        return (
          <motion.p
            key={i}
            className={`caption caption-${c.style}`}
            style={{ textAlign: c.align || 'center', fontFamily: c.font === 'hand' ? 'var(--font-hand)' : undefined }}
            variants={v}
            initial="hidden"
            animate={step >= c.step ? 'shown' : 'hidden'}
          >
            {c.content}
          </motion.p>
        )
      })}
    </div>
  )
}
