import { motion } from 'framer-motion'
import { enterVariants, splitAnimations } from '../lib/anim.ts'
import type { Caption } from '../types.ts'

// 그림 위/아래에 놓이는 글. style: title | caption | small | hint
// slot 이 같은 글은 같은 자리에 겹쳐 놓여, 단계에 따라 서로 바뀌어 나타납니다.
export function Captions({ captions, step, reduced, position, instant }: { captions: Caption[]; step: number; reduced: boolean; position: 'above' | 'below'; instant?: boolean }) {
  const list = captions.filter((c) => c.position === position)
  if (!list.length) return null
  const slots = new Map<string, Caption[]>()
  list.forEach((c, i) => {
    const key = c.slot ?? `__${i}`
    slots.set(key, [...(slots.get(key) || []), c])
  })
  return (
    <div className={`captions captions-${position}`}>
      {[...slots.entries()].map(([key, group]) => (
        <div className="caption-slot" key={key}>
          {group.map((c, i) => {
            const { enter } = splitAnimations(c.animation, c.step)
            const v = enterVariants({ ...enter, delay: enter.delay ?? 250 }, reduced)
            const shown = step >= c.step && (c.hideAt == null || step < c.hideAt)
            const state = shown ? 'shown' : c.hideAt != null && step >= c.hideAt ? 'gone' : 'hidden'
            return (
              <motion.p
                key={i}
                className={`caption caption-${c.style}`}
                style={{ textAlign: (c.align as 'left') || 'center', fontFamily: c.font === 'hand' ? 'var(--font-hand)' : undefined }}
                variants={v}
                initial={instant ? state : 'hidden'}
                animate={state}
              >
                {c.content}
              </motion.p>
            )
          })}
        </div>
      ))}
    </div>
  )
}
