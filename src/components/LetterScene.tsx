import { motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { sizeOf } from '../lib/assets.ts'
import { useSize } from '../hooks/useSize.ts'
import { Captions } from './Captions.tsx'
import { EnvelopeArt } from './EnvelopeArt.tsx'
import { Scene } from './Scene.tsx'
import type { LetterConfig, LetterPhase, Meta, Scene as SceneT, SoundRef, Sounds } from '../types.ts'

// 편지 장면
// intro(그림 속 봉투가 가운데로, 주변 그림은 사라짐) → closed(봉투 대기)
// → opening(덮개 열림) → rising(편지지 올라옴) → unfolding(가운데에서 펼쳐짐) → reading
const AFTER = new Set<LetterPhase>(['unfolding', 'reading'])

// framer-motion 의 animate 값으로 바로 쓰기 위해 type 으로 둡니다.
type Rect = {
  left: number
  top: number
  width: number
  height: number
}

function paragraphs(body?: string | string[]) {
  if (!body) return []
  if (Array.isArray(body)) return body
  return String(body).split(/\n\s*\n/)
}

export function LetterContent({ letter, width }: { letter: LetterConfig; width: number }) {
  if (letter.image) {
    const s = sizeOf(letter.image)
    const h = s && width ? (width * s.h) / s.w : undefined
    return <img className="letter-image" src={letter.image} alt={letter.alt || '편지'} draggable={false} style={{ height: h }} />
  }
  const font = letter.font || 'hand'
  const hand = font === 'hand'
  const fs = letter.fontSize ?? (hand ? 25 : font === 'sans' ? 18 : 16.5)
  const lh = Math.round(fs * (hand ? 1.55 : font === 'sans' ? 1.8 : 1.95))
  const style: CSSProperties & Record<string, string | number | undefined> = {
    fontFamily: hand ? 'var(--font-hand)' : font === 'sans' ? 'var(--font-letter)' : 'var(--font-serif)',
    fontSize: fs,
    lineHeight: `${lh}px`,
    color: letter.color || undefined,
    textAlign: (letter.align as 'left') || 'left',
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

interface Props {
  scene: SceneT
  meta: Meta
  phase: LetterPhase
  onPhase: (p: LetterPhase) => void
  reduced: boolean
  introScene: SceneT | null // 봉투가 원래 놓여 있던 장면 (writingScene)
  sounds: Sounds
  play: (s: SoundRef | null) => void
}

export function LetterScene({ scene, meta, phase, onPhase, reduced, introScene, sounds, play }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(false)
  useEffect(() => {
    if (phase !== 'reading') return setAtEnd(false)
    const t = setTimeout(() => {
      const el = scrollRef.current
      if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setAtEnd(true)
    }, 300)
    return () => clearTimeout(t)
  }, [phase])
  const checkEnd = () => {
    const el = scrollRef.current
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setAtEnd(true)
  }
  const paperRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const size = useSize(rootRef)
  const env = scene.envelope!
  const letter = scene.letter || {}
  const backSize = sizeOf(env?.back)
  const envA = backSize ? backSize.w / backSize.h : 1000 / 640
  const k = reduced ? 0.35 : 1

  // 가운데 봉투 자리
  const envW = Math.max(0, Math.min(size.w * 0.84, 520, size.h * 0.42 * envA))
  const envH = envW / envA
  const center: Rect = { left: (size.w - envW) / 2, top: size.h * 0.54 - envH / 2, width: envW, height: envH }

  // 펼친 편지지 자리. 아래쪽은 바깥 터치와 '다음' 표시를 위해 여백을 더 둡니다.
  const marginTop = Math.max(24, Math.min(40, size.h * 0.05))
  const marginBottom = 64
  const targetW = Math.max(0, Math.min(size.w - 32, letter.maxWidth ?? 560))
  const [measured, setMeasured] = useState(0)
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const update = () => setMeasured(el.offsetHeight)
    update()
    const ro = new ResizeObserver(update) // 웹폰트가 늦게 도착하면 높이가 바뀝니다
    ro.observe(el)
    return () => ro.disconnect()
  }, [targetW, letter])
  const avail = size.h - marginTop - marginBottom
  const targetH = Math.min(measured || avail, avail)
  const target: Rect = { left: (size.w - targetW) / 2, top: marginTop + (avail - targetH) / 2, width: targetW, height: targetH }

  // intro: 그림 속 봉투 위치 측정
  const [from, setFrom] = useState<Rect | null>(null)
  useLayoutEffect(() => {
    if (phase !== 'intro' || !introScene || from) return
    let raf = 0
    let tries = 0
    const find = () => {
      const root = rootRef.current?.getBoundingClientRect()
      const el = rootRef.current?.querySelector(`[data-layer-id="${scene.intro!.layerId}"]`)
      const r = el?.getBoundingClientRect()
      if (root && r && r.width > 0) setFrom({ left: r.left - root.left, top: r.top - root.top, width: r.width, height: r.height })
      else if (++tries < 30) raf = requestAnimationFrame(find)
      else onPhase('closed')
    }
    raf = requestAnimationFrame(find)
    return () => cancelAnimationFrame(raf)
  }, [phase, introScene, from, scene.intro, onPhase])

  const [start, setStart] = useState<Rect | null>(null)
  const [stage, setStage] = useState<'fold' | 'open'>('fold')
  const [flapBehind, setFlapBehind] = useState(AFTER.has(phase) || phase === 'rising')

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    if (phase === 'intro' || phase === 'closed') {
      setFlapBehind(false)
      setStage('fold')
      setStart(null)
    } else if (phase === 'opening') {
      play(sounds.envelopeOpen)
      const half = setTimeout(() => setFlapBehind(true), 380 * k)
      t = setTimeout(() => onPhase('rising'), 820 * k)
      return () => {
        clearTimeout(t)
        clearTimeout(half)
      }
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

  const opened = phase !== 'closed' && phase !== 'intro'
  const risen = phase === 'rising' || AFTER.has(phase)
  const showSheet = AFTER.has(phase) && size.w > 0
  const foldH = Math.max(60, targetH / 3)
  const foldRect: Rect = { left: target.left, width: target.width, top: target.top + targetH / 2 - foldH / 2, height: foldH }
  const sheetAnimate = phase === 'unfolding' && stage === 'fold' ? foldRect : target
  const sheetTransition =
    phase === 'unfolding'
      ? stage === 'fold'
        ? { duration: 0.75 * k, ease: [0.45, 0, 0.2, 1] as const }
        : { duration: 0.95 * k, ease: [0.3, 0, 0.2, 1] as const }
      : { duration: 0.3 }

  // 봉투 위치/크기: intro 동안 그림 속 자리 → 가운데
  const envReady = envW > 0 && (phase !== 'intro' || !introScene || from)
  const envInitial = phase === 'intro' && from ? from : false

  return (
    <div className="scene-body letter-scene" ref={rootRef} style={{ '--pad': `${meta.padding}px` } as CSSProperties}>
      {/* intro: 봉투가 놓여 있던 그림. 봉투만 빼고 서서히 사라집니다 */}
      {introScene && (phase === 'intro' || phase === 'closed') && (
        <motion.div
          className="letter-backdrop"
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === 'intro' && !from ? 1 : 0 }}
          transition={{ duration: ((scene.intro?.duration ?? 1400) / 1000) * k, ease: 'easeInOut' }}
        >
          <Scene
            scene={introScene}
            step={introScene.maxStep}
            padding={introScene.padding ?? meta.padding}
            maxFrameWidth={meta.maxFrameWidth}
            reduced={reduced}
            instant
            hideLayers={[scene.intro!.layerId]}
          />
        </motion.div>
      )}

      <div className="letter-captions">
        <Captions captions={scene.captions} step={opened ? 1 : 0} reduced={reduced} position="above" />
      </div>

      {envReady && (
        <motion.div
          className="envelope"
          initial={envInitial || { ...center, opacity: 0, y: 14 }}
          animate={{
            ...center,
            opacity: AFTER.has(phase) ? 0 : 1,
            y: AFTER.has(phase) ? envH * 0.25 : 0,
          }}
          transition={
            AFTER.has(phase)
              ? { duration: 0.8 * k, ease: 'easeIn' }
              : phase === 'intro'
                ? { duration: ((scene.intro?.duration ?? 1400) / 1000) * k, ease: [0.45, 0, 0.2, 1] }
                : { duration: 1.1 * k, ease: [0.22, 0.61, 0.36, 1], delay: 0.15 }
          }
          onAnimationComplete={() => phase === 'intro' && onPhase('closed')}
        >
          <motion.div
            className="envelope-wiggle"
            animate={phase === 'closed' && !reduced ? { rotate: [0, -1.4, 1.2, -0.6, 0] } : { rotate: 0 }}
            transition={phase === 'closed' ? { duration: 0.9, repeat: Infinity, repeatDelay: 3.2, delay: 2.2 } : { duration: 0.2 }}
          >
            <EnvelopeArt
              parts={env}
              height={envH}
              opened={opened}
              risen={risen}
              flapBehind={flapBehind}
              hidePaper={AFTER.has(phase)}
              paperImage={letter.image}
              paperColor={letter.paper}
              speed={k}
              paperRef={paperRef}
            />
          </motion.div>
        </motion.div>
      )}

      {phase === 'closed' && (
        <motion.p className="letter-hint" initial={{ opacity: 0 }} animate={{ opacity: 0.42 }} transition={{ delay: 1.6, duration: 1.2 }}>
          {scene.hint ?? '봉투를 눌러 열어보세요'}
        </motion.p>
      )}

      {/* 펼쳐진 편지 */}
      {showSheet && (
        <motion.div
          className={`letter-sheet${phase === 'reading' ? ' is-reading' : ''}`}
          data-no-nav=""
          style={{ background: letter.paper || undefined }}
          initial={phase === 'unfolding' && start ? start : false}
          animate={sheetAnimate}
          transition={sheetTransition}
          onAnimationComplete={() => {
            if (phase !== 'unfolding') return
            if (stage === 'fold') setStage('open')
            else onPhase('reading')
          }}
        >
          <div className="letter-scroll" ref={scrollRef} onScroll={checkEnd}>
            <LetterContent letter={letter} width={targetW} />
          </div>
          <motion.div className="letter-creases" initial={false} animate={{ opacity: phase === 'reading' || stage === 'open' ? 0 : 1 }} transition={{ duration: 1.1 * k, ease: 'easeIn' }}>
            <i style={{ top: targetH / 3 }} />
            <i style={{ top: (targetH * 2) / 3 }} />
          </motion.div>
        </motion.div>
      )}

      {phase === 'reading' &&
        (scene.advance.type !== 'none' ? (
          // 편지 끝까지 읽으면 "편지 접기" 가 나타납니다. 이 버튼으로만 다음 장면으로 갑니다.
          <motion.button
            type="button"
            className="restart letter-restart letter-fold"
            data-action="next"
            initial={{ opacity: 0 }}
            animate={{ opacity: atEnd ? 0.6 : 0 }}
            transition={{ delay: atEnd ? 0.6 : 0, duration: 1 }}
            style={{ pointerEvents: atEnd ? 'auto' : 'none' }}
            tabIndex={atEnd ? 0 : -1}
          >
            {letter.foldLabel ?? '편지 접기'}
          </motion.button>
        ) : (
          scene.restart && (
            <motion.button
              className="restart letter-restart"
              data-no-nav=""
              data-action="restart"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: 1.6, duration: 1 }}
            >
              {scene.restart}
            </motion.button>
          )
        ))}

      {/* 높이 측정용 (보이지 않음) */}
      <div className="letter-measure" aria-hidden style={{ width: targetW }}>
        <div ref={measureRef} className="letter-sheet-measure" style={{ background: letter.paper || undefined }}>
          <div className="letter-scroll">
            <LetterContent letter={letter} width={targetW} />
          </div>
        </div>
      </div>
    </div>
  )
}
