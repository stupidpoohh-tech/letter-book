import { motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sizeOf } from '../lib/assets.js'
import { useSize } from '../hooks/useSize.js'
import { Captions } from './Captions.jsx'

// 편지 장면
// 단계: closed → opening(덮개 열림) → rising(편지지 올라옴) → unfolding(가운데로 와서 펼쳐짐) → reading
const AFTER = new Set(['unfolding', 'reading'])

function paragraphs(body) {
  if (!body) return []
  if (Array.isArray(body)) return body
  return String(body).split(/\n\s*\n/)
}

export function LetterContent({ letter, width }) {
  if (letter.image) {
    const s = sizeOf(letter.image)
    const h = s && width ? (width * s.h) / s.w : undefined
    return <img className="letter-image" src={letter.image} alt={letter.alt || '편지'} draggable={false} style={{ height: h }} />
  }
  const hand = (letter.font || 'hand') === 'hand'
  const fs = letter.fontSize ?? (hand ? 25 : 16.5)
  const lh = Math.round(fs * (hand ? 1.55 : 1.95))
  const style = {
    fontFamily: hand ? 'var(--font-hand)' : 'var(--font-serif)',
    fontSize: fs,
    lineHeight: `${lh}px`,
    color: letter.color || undefined,
    textAlign: letter.align || 'left',
    '--lh': `${lh}px`,
  }
  if (letter.lined !== false) {
    style.backgroundImage = `repeating-linear-gradient(to bottom, transparent 0, transparent ${lh - 1}px, var(--rule) ${lh - 1}px, var(--rule) ${lh}px)`
  }
  return (
    <div className="letter-text" style={style}>
      {letter.greeting && <p className="letter-greeting">{letter.greeting}</p>}
      {paragraphs(letter.body).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {letter.closing && <p className="letter-closing">{letter.closing}</p>}
      {letter.signature && <p className="letter-signature">{letter.signature}</p>}
      {letter.date && <p className="letter-date">{letter.date}</p>}
    </div>
  )
}

export function LetterScene({ scene, meta, phase, onPhase, reduced, arrivedBackward, play, sounds }) {
  const rootRef = useRef(null)
  const paperRef = useRef(null)
  const measureRef = useRef(null)
  const size = useSize(rootRef)
  const env = scene.envelope || {}
  const letter = scene.letter || {}
  const backSize = sizeOf(env.back)
  const envA = backSize ? backSize.w / backSize.h : 1000 / 640

  const envW = Math.max(0, Math.min(size.w * 0.84, 520, size.h * 0.42 * envA))
  const envH = envW / envA
  const envTop = size.h * 0.56 - envH / 2
  const envLeft = (size.w - envW) / 2

  // 편지지 위·아래 여백. 아래쪽은 '다음 ›' 표시와 바깥 터치를 위해 조금 더 둡니다.
  const marginTop = Math.max(24, Math.min(40, size.h * 0.05))
  const marginBottom = 64
  const targetW = Math.max(0, Math.min(size.w - 32, letter.maxWidth ?? 560))
  const [measured, setMeasured] = useState(0)
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const update = () => setMeasured(el.offsetHeight)
    update()
    // 웹폰트가 늦게 도착하면 높이가 바뀌므로 계속 지켜봅니다.
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [targetW, letter])
  const avail = size.h - marginTop - marginBottom
  const targetH = Math.min(measured || avail, avail)
  const target = { left: (size.w - targetW) / 2, top: marginTop + (avail - targetH) / 2, width: targetW, height: targetH }

  const [start, setStart] = useState(null)
  const [stage, setStage] = useState('fold')
  const [flapBehind, setFlapBehind] = useState(AFTER.has(phase) || phase === 'rising')
  const k = reduced ? 0.35 : 1

  useEffect(() => {
    let t
    if (phase === 'closed') {
      setFlapBehind(false)
      setStage('fold')
      setStart(null)
    } else if (phase === 'opening') {
      play(sounds.envelopeOpen)
      const half = setTimeout(() => setFlapBehind(true), 380 * k)
      t = setTimeout(() => onPhase('rising'), 820 * k)
      return () => (clearTimeout(t), clearTimeout(half))
    } else if (phase === 'rising') {
      play(sounds.letterSlide)
      t = setTimeout(() => {
        const root = rootRef.current?.getBoundingClientRect()
        const p = paperRef.current?.getBoundingClientRect()
        if (root && p) setStart({ left: p.left - root.left, top: p.top - root.top, width: p.width, height: p.height })
        setStage('fold')
        onPhase('unfolding')
      }, 900 * k)
      return () => clearTimeout(t)
    } else if (phase === 'reading') {
      setFlapBehind(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const opened = phase !== 'closed'
  const risen = phase === 'rising' || AFTER.has(phase)
  const showOverlay = AFTER.has(phase) && size.w > 0
  const foldH = Math.max(60, targetH / 3)
  const foldRect = { left: target.left, width: target.width, top: target.top + targetH / 2 - foldH / 2, height: foldH }

  let overlayAnimate = target
  if (phase === 'unfolding') overlayAnimate = stage === 'fold' ? foldRect : target
  const overlayTransition =
    phase === 'unfolding'
      ? stage === 'fold'
        ? { duration: 0.75 * k, ease: [0.45, 0, 0.2, 1] }
        : { duration: 0.95 * k, ease: [0.3, 0, 0.2, 1] }
      : { duration: 0.3 }

  return (
    <div className="scene-body letter-scene" ref={rootRef}>
      <div className="letter-captions" style={{ '--pad': `${meta.padding}px` }}>
        <Captions captions={scene.captions} step={opened ? 1 : 0} reduced={reduced} position="above" />
      </div>

      {/* 편지봉투 */}
      {envW > 0 && (
        <motion.div
          className="envelope"
          style={{ left: envLeft, top: envTop, width: envW, height: envH }}
          initial={arrivedBackward ? false : { opacity: 0, y: 18 }}
          animate={{
            opacity: AFTER.has(phase) ? 0 : 1,
            y: AFTER.has(phase) ? envH * 0.25 : 0,
            transition: AFTER.has(phase) ? { duration: 0.8 * k, ease: 'easeIn' } : { duration: 1.1 * k, ease: [0.22, 0.61, 0.36, 1], delay: 0.15 },
          }}
        >
          <motion.div
            className="envelope-inner"
            animate={phase === 'closed' && !reduced ? { rotate: [0, -1.4, 1.2, -0.6, 0] } : { rotate: 0 }}
            transition={phase === 'closed' ? { duration: 0.9, repeat: Infinity, repeatDelay: 3.2, delay: 2.2 } : { duration: 0.2 }}
          >
            {env.back && <img className="env-part" src={env.back} alt="" draggable={false} style={{ zIndex: 1 }} />}
            <motion.div
              ref={paperRef}
              className="env-paper"
              style={{ zIndex: 2 }}
              initial={false}
              animate={{ y: risen ? -envH * 0.62 : 0, opacity: AFTER.has(phase) ? 0 : 1 }}
              transition={{ y: { duration: 0.9 * k, ease: [0.3, 0, 0.2, 1] }, opacity: { duration: 0.01 } }}
            >
              {letter.image ? (
                <img src={letter.image} alt="" draggable={false} className="env-paper-img" />
              ) : (
                <div className="env-paper-lines" />
              )}
            </motion.div>
            {env.front && <img className="env-part" src={env.front} alt="" draggable={false} style={{ zIndex: 3 }} />}
            {env.flap && (
              <motion.img
                className="env-part env-flap"
                src={env.flap}
                alt=""
                draggable={false}
                style={{ zIndex: flapBehind ? 0 : 4, originY: 0, transformPerspective: 900 }}
                initial={false}
                animate={{ rotateX: opened ? 180 : 0 }}
                transition={{ duration: 0.8 * k, ease: [0.45, 0, 0.25, 1] }}
              />
            )}
          </motion.div>
        </motion.div>
      )}

      {/* 펼쳐진 편지 */}
      {showOverlay && (
        <motion.div
          className={`letter-sheet${phase === 'reading' ? ' is-reading' : ''}`}
          data-no-nav=""
          style={{ background: letter.paper || undefined }}
          initial={phase === 'unfolding' && start ? start : false}
          animate={overlayAnimate}
          transition={overlayTransition}
          onAnimationComplete={() => {
            if (phase !== 'unfolding') return
            if (stage === 'fold') setStage('open')
            else onPhase('reading')
          }}
        >
          <div className="letter-scroll">
            <LetterContent letter={letter} width={targetW} />
          </div>
          <motion.div
            className="letter-creases"
            initial={false}
            animate={{ opacity: phase === 'reading' || stage === 'open' ? 0 : 1 }}
            transition={{ duration: 1.1 * k, ease: 'easeIn' }}
          >
            <i style={{ top: targetH / 3 }} />
            <i style={{ top: (targetH * 2) / 3 }} />
          </motion.div>
        </motion.div>
      )}

      {phase === 'reading' && scene.advance.type !== 'none' && (
        <motion.div className="letter-next" initial={{ opacity: 0 }} animate={{ opacity: 0.35 }} transition={{ delay: 1.2, duration: 1 }} aria-hidden>
          ›
        </motion.div>
      )}

      {/* 높이 측정용 (보이지 않음) */}
      <div className="letter-measure" aria-hidden style={{ width: targetW }}>
        <div ref={measureRef} className="letter-sheet-measure" style={{ background: letter.paper || undefined }}>
          <div className="letter-scroll">
            <LetterContent letter={letter} width={targetW} />
          </div>
        </div>
      </div>

      <div className="letter-captions letter-captions-below" style={{ '--pad': `${meta.padding}px` }}>
        <Captions captions={scene.captions} step={opened ? 1 : 0} reduced={reduced} position="below" />
      </div>
    </div>
  )
}
