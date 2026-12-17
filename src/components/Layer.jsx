import { motion, useAnimationControls } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { enterVariants, hasZoom, loopMotion, splitAnimations } from '../lib/anim.js'

const TAP_EFFECTS = {
  wiggle: { rotate: [0, -3, 3, -1.5, 0], transition: { duration: 0.6, ease: 'easeInOut' } },
  pop: { scale: [1, 1.06, 1], transition: { duration: 0.45, ease: 'easeOut' } },
  bounce: { y: ['0%', '-6%', '0%'], transition: { duration: 0.5, ease: 'easeOut' } },
  none: {},
}
const HINT = { rotate: [0, -1.5, 1.5, 0], transition: { duration: 0.7, ease: 'easeInOut' } }

export function textStyle(item, fw) {
  const size = item.size ?? 4
  return {
    fontSize: `${Math.max(11, (fw * size) / 100)}px`,
    textAlign: item.align || 'left',
    color: item.color || undefined,
    fontFamily: item.font === 'hand' ? 'var(--font-hand)' : item.font === 'sans' ? 'var(--font-sans)' : undefined,
  }
}

export function Layer({ item, visible, fw, reduced, activated, onTap, hintTick }) {
  const { enter, loops } = useMemo(() => splitAnimations(item.animation || [], item), [item])
  const variants = useMemo(() => enterVariants(enter, reduced), [enter, reduced])
  const loop = useMemo(() => loopMotion(loops, fw || 400, reduced), [loops, fw, reduced])
  const controls = useAnimationControls()
  const [swapped, setSwapped] = useState(false)

  useEffect(() => {
    if (!activated) {
      setSwapped(false)
      return
    }
    if (item.tap?.swap) setSwapped(true)
    if (!reduced) controls.start(TAP_EFFECTS[item.tap?.effect] || TAP_EFFECTS.wiggle)
  }, [activated, item, controls, reduced])

  useEffect(() => {
    if (hintTick && !activated && !reduced) controls.start(HINT)
  }, [hintTick, activated, controls, reduced])

  const style = {
    left: `${item.x}%`,
    top: `${item.y}%`,
    width: `${item.width}%`,
    height: item.height != null ? `${item.height}%` : undefined,
    zIndex: item.z,
    overflow: hasZoom(loops) ? 'hidden' : undefined,
  }

  const interactive = !!item.tap

  return (
    <motion.div
      className={`layer${interactive ? ' is-hotspot' : ''}${item.base ? ' is-base' : ''}`}
      style={style}
      variants={variants}
      initial="hidden"
      animate={visible ? 'shown' : 'hidden'}
      data-no-nav={interactive ? '' : undefined}
      data-action={interactive ? 'hotspot' : undefined}
      data-arg={interactive ? item.id : undefined}
      role={interactive ? 'button' : undefined}
      aria-label={interactive ? item.alt || '그림을 눌러보세요' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.stopPropagation(), e.preventDefault(), onTap?.(item)) : undefined}
    >
      <motion.div
        className="layer-loop"
        initial={loop.initial}
        animate={visible ? loop.animate : undefined}
        style={loop.style}
      >
        <motion.div className="layer-fx" animate={controls}>
          {item.kind === 'text' ? (
            <div className="layer-text" style={textStyle(item, fw)}>
              {item.text}
            </div>
          ) : (
            <>
              <img
                src={item.src}
                alt={item.alt || ''}
                draggable={false}
                decoding="async"
                className="layer-img"
                style={{ opacity: swapped ? 0 : 1 }}
              />
              {item.tap?.swap && (
                <img
                  src={item.tap.swap}
                  alt=""
                  draggable={false}
                  className="layer-img layer-img-swap"
                  style={{ opacity: swapped ? 1 : 0 }}
                />
              )}
            </>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
