import { motion, useAnimationControls, type TargetAndTransition } from 'framer-motion'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { enterVariants, hasZoom, loopMotion, splitAnimations } from '../lib/anim.ts'
import { useIsLandscape } from '../hooks/useMedia.ts'
import type { LayoutItem } from '../lib/layout.ts'
import type { Anim } from '../types.ts'
import { EnvelopeArt } from './EnvelopeArt.tsx'

const TAP_EFFECTS: Record<string, TargetAndTransition> = {
  wiggle: { rotate: [0, -3, 3, -1.5, 0], transition: { duration: 0.6, ease: 'easeInOut' } },
  pop: { scale: [1, 1.06, 1], transition: { duration: 0.45, ease: 'easeOut' } },
  bounce: { y: ['0%', '-6%', '0%'], transition: { duration: 0.5, ease: 'easeOut' } },
  none: {},
}
const HINT: TargetAndTransition = { rotate: [0, -1.5, 1.5, 0], transition: { duration: 0.7, ease: 'easeInOut' } }

export function textStyle(item: { size?: number; align?: string; color?: string; font?: string }, fw: number): CSSProperties {
  // 대사(line)·상황설명(note): 그림 크기에 비례하되 너무 작거나 크지 않게
  if (item.font === 'line' || item.font === 'note') {
    const line = item.font === 'line'
    const px = (fw * (item.size ?? (line ? 6.2 : 3.8))) / 100
    return {
      fontSize: `${Math.min(line ? 34 : 17, Math.max(line ? 19 : 12.5, px))}px`,
      lineHeight: line ? 1.3 : 1.6,
      letterSpacing: line ? 0 : '0.04em',
      textAlign: (item.align as CSSProperties['textAlign']) || 'center',
      color: item.color || (line ? undefined : 'var(--ink-soft)'),
      fontFamily: line ? 'var(--font-line)' : 'var(--font-note)',
      // 그림 선 위에 겹쳐도 읽히도록 바탕색으로 살짝 번지는 테두리
      textShadow: '0 0 2px var(--page-bg), 0 0 5px var(--page-bg), 0 0 9px var(--page-bg)',
    }
  }
  const size = item.size ?? 4
  return {
    fontSize: `${Math.max(11, (fw * size) / 100)}px`,
    textAlign: (item.align as CSSProperties['textAlign']) || 'left',
    color: item.color || undefined,
    fontFamily: item.font === 'hand' ? 'var(--font-hand)' : item.font === 'sans' ? 'var(--font-sans)' : undefined,
  }
}

// 여러 장의 그림을 번갈아 보여주는 프레임 애니메이션 (예: 앞발이 연필을 움직이는 3장)
function Frames({ frames, fps = 6, loop = true, playing, reduced }: { frames: string[]; fps?: number; loop?: boolean; playing: boolean; reduced: boolean }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!playing || reduced || frames.length < 2) return
    const t = setInterval(() => setI((k) => (k + 1 >= frames.length ? (loop ? 0 : k) : k + 1)), 1000 / fps)
    return () => clearInterval(t)
  }, [playing, reduced, frames.length, fps, loop])
  return (
    <>
      {/* 같은 그림이 순서에 여러 번 나와도(예: A A B A B) 한 장만 그리고 보이기만 바꿉니다 */}
      {[...new Set(frames)].map((src) => (
        <img key={src} src={src} alt="" draggable={false} className="layer-img layer-frame" style={{ visibility: frames[i] === src ? 'visible' : 'hidden' }} />
      ))}
    </>
  )
}

// 글씨가 한 글자씩 써지는 효과
function TypeText({ text, anim, playing, reduced }: { text: string; anim: Anim; playing: boolean; reduced: boolean }) {
  const chars = useMemo(() => Array.from(text), [text])
  const [n, setN] = useState(reduced ? chars.length : 0)
  useEffect(() => {
    if (!playing) return setN(0)
    if (reduced) return setN(chars.length)
    const dur = anim.duration ?? Math.max(1200, chars.length * 90)
    const start = performance.now() + (anim.delay ?? 0)
    let raf = 0
    const tick = () => {
      const p = Math.max(0, Math.min(1, (performance.now() - start) / dur))
      setN(Math.round(p * chars.length))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, reduced, chars.length, anim.duration, anim.delay])
  return (
    <>
      <span>{chars.slice(0, n).join('')}</span>
      <span className="type-rest">{chars.slice(n).join('')}</span>
    </>
  )
}

interface Props {
  item: LayoutItem
  step: number
  fw: number
  reduced: boolean
  instant?: boolean // 등장 애니메이션 없이 바로 보이기 (편지 장면 배경 등)
  hidden?: boolean // 자리는 지키되 보이지 않기
  activated?: boolean
  hintTick?: number
}

export function Layer({ item, step, fw, reduced, instant, hidden, activated, hintTick }: Props) {
  const landscape = useIsLandscape()
  const { enter: rawEnter, loops } = useMemo(() => splitAnimations(item.animation || [], item.step), [item])
  // role: 합류 장면의 고양이/개는 원래 있던 화면 쪽에서 들어옵니다 (PC: 좌/우, 모바일: 위/아래)
  const enter = useMemo(() => {
    if (!item.role || rawEnter.type !== 'slide' || (rawEnter.from && rawEnter.from !== 'role')) return rawEnter
    const from = item.role === 'cat' ? (landscape ? 'left' : 'top') : landscape ? 'right' : 'bottom'
    return { ...rawEnter, from }
  }, [rawEnter, item.role, landscape])
  const variants = useMemo(() => enterVariants(enter, reduced, item.exit, item.exitOrigin), [enter, reduced, item.exit, item.exitOrigin])
  const loop = useMemo(() => loopMotion(loops, fw || 400, reduced || !!instant), [loops, fw, reduced, instant])
  const controls = useAnimationControls()
  const [swapped, setSwapped] = useState(false)

  const shown = step >= item.step && (item.hideAt == null || step < item.hideAt)
  const state = shown ? 'shown' : item.hideAt != null && step >= item.hideAt ? 'gone' : 'hidden'

  useEffect(() => {
    if (!activated) return setSwapped(false)
    if (item.tap?.swap) setSwapped(true)
    if (!reduced) controls.start(TAP_EFFECTS[item.tap?.effect || 'wiggle'] || TAP_EFFECTS.wiggle)
  }, [activated, item, controls, reduced])

  useEffect(() => {
    if (hintTick && !activated && !reduced) controls.start(HINT)
  }, [hintTick, activated, controls, reduced])

  const style: CSSProperties = {
    left: `${item.x}%`,
    top: `${item.y}%`,
    width: `${item.width}%`,
    height: item.height != null ? `${item.height}%` : undefined,
    zIndex: item.z,
    overflow: hasZoom(loops) ? 'hidden' : undefined,
    visibility: hidden ? 'hidden' : undefined,
  }
  const interactive = !!item.tap

  let content
  if (item.kind === 'text') {
    content = (
      <div className="layer-text" style={textStyle(item, fw)}>
        {enter.type === 'write' ? <TypeText text={item.text || ''} anim={enter} playing={shown} reduced={reduced || !!instant} /> : item.text}
      </div>
    )
  } else if (item.kind === 'frames') {
    content = <Frames frames={item.frames || []} fps={item.fps} loop={item.loop} playing={shown} reduced={reduced} />
  } else if (item.kind === 'envelope' && item.envelope) {
    content = <EnvelopeArt parts={item.envelope} />
  } else {
    content = (
      <>
        <img src={item.src} alt={item.alt || ''} draggable={false} decoding="async" className="layer-img" style={{ opacity: swapped ? 0 : 1 }} />
        {item.tap?.swap && <img src={item.tap.swap} alt="" draggable={false} className="layer-img layer-img-swap" style={{ opacity: swapped ? 1 : 0 }} />}
      </>
    )
  }

  // 글씨 쓰기(write)를 글 레이어에 쓰면 한 글자씩, 그림 레이어에 쓰면 왼쪽부터 드러납니다.
  const outerVariants = item.kind === 'text' && enter.type === 'write' ? enterVariants({ type: 'none' }, reduced, item.exit, item.exitOrigin) : variants

  return (
    <motion.div
      className={`layer layer-${item.kind}${interactive ? ' is-hotspot' : ''}${item.base ? ' is-base' : ''}`}
      style={style}
      variants={outerVariants}
      initial={instant ? state : 'hidden'}
      animate={state}
      data-layer-id={item.id}
      data-no-nav={interactive ? '' : undefined}
      data-action={interactive ? 'hotspot' : undefined}
      data-arg={interactive ? item.id : undefined}
      role={interactive ? 'button' : undefined}
      aria-label={interactive ? item.alt || '그림을 눌러보세요' : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      <motion.div className="layer-loop" initial={loop.initial} animate={shown ? loop.animate : undefined} style={loop.style}>
        <motion.div className="layer-fx" animate={controls}>
          {content}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
