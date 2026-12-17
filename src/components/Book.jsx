import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { loadAll, isLoaded } from '../lib/assets.js'
import { sceneImages, sceneSounds } from '../lib/story.js'
import { sceneVariants } from '../lib/anim.js'
import { sound } from '../lib/sound.js'
import { useReducedMotion } from '../hooks/useReducedMotion.js'
import { Scene } from './Scene.jsx'
import { LetterScene } from './LetterScene.jsx'
import { Progress, MuteButton } from './Chrome.jsx'

const SWIPE_MIN = 42 // px
const TAP_SLOP = 12 // px

function indexFromHash(scenes) {
  const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  const i = scenes.findIndex((s) => s.id === id)
  return i >= 0 ? i : 0
}

export function Book({ story }) {
  const { meta, scenes, sounds } = story
  const reduced = useReducedMotion()
  const [view, setView] = useState(() => ({ index: indexFromHash(scenes), dir: 1, step: 0, visit: 0 }))
  const [ready, setReady] = useState(() => isLoaded(sceneImages(scenes[view.index])))
  const [letterPhase, setLetterPhase] = useState('closed')
  const [hotspot, setHotspot] = useState({ activated: null, hintTick: 0 })
  const [showHint, setShowHint] = useState(false)
  const lockUntil = useRef(0)
  const pending = useRef(null)
  const viewRef = useRef(view)
  viewRef.current = view

  const scene = scenes[view.index]
  const hasSound = !!(sounds.bgm || sounds.pageTurn || sounds.envelopeOpen || sounds.letterSlide || scenes.some((s) => sceneSounds(s).length))

  useEffect(() => {
    sound.configure({ bgm: sounds.bgm, startMuted: sounds.startMuted })
  }, [sounds])

  // 첫 장면 로딩
  useEffect(() => {
    if (ready) return
    loadAll(sceneImages(scenes[view.index])).then(() => setReady(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 다음 장면들 미리 불러오기 (이미지 + 효과음)
  useEffect(() => {
    const ahead = meta.preloadAhead
    const targets = []
    for (let k = 1; k <= ahead; k++) if (scenes[view.index + k]) targets.push(scenes[view.index + k])
    if (scenes[view.index - 1]) targets.push(scenes[view.index - 1])
    targets.reduce((p, s) => p.then(() => loadAll(sceneImages(s))), Promise.resolve())
    if (sound.unlocked) targets.concat(scene).forEach((s) => sound.preload(sceneSounds(s)))
  }, [view.index, scenes, scene, meta.preloadAhead])

  // 주소(#장면ID) 갱신 · 배경색
  useEffect(() => {
    history.replaceState(null, '', `#${encodeURIComponent(scene.id)}`)
    document.documentElement.style.setProperty('--page-bg', scene.background)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scene.background)
  }, [scene])

  // 장면이 바뀔 때 상태 초기화
  useEffect(() => {
    setHotspot({ activated: null, hintTick: 0 })
    setShowHint(false)
    setLetterPhase(scene.type === 'letter' && viewRef.current.dir < 0 ? 'reading' : 'closed')
    if (scene.sound) sound.play(scene.sound)
    if (scene.type === 'cover' || scene.type === 'interactive') {
      const t = setTimeout(() => setShowHint(true), scene.type === 'cover' ? 1600 : 2600)
      return () => clearTimeout(t)
    }
  }, [view.index, view.visit, scene])

  // interactive: 기다리는 동안 대상이 가끔 살짝 움직여 힌트를 줍니다.
  useEffect(() => {
    if (scene.type !== 'interactive' || hotspot.activated) return
    const t = setInterval(() => setHotspot((h) => ({ ...h, hintTick: h.hintTick + 1 })), 4200)
    return () => clearInterval(t)
  }, [scene, hotspot.activated])

  // auto 진행 조건
  useEffect(() => {
    if (scene.advance.type !== 'auto') return
    const t = setTimeout(() => next(), scene.advance.delay ?? 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.index, view.step, view.visit])

  const goTo = useCallback(
    (to, dir) => {
      if (to < 0 || to >= scenes.length) return
      const target = scenes[to]
      const leaving = scenes[viewRef.current.index]
      const t = dir > 0 ? target.transition : leaving.transition
      lockUntil.current = performance.now() + Math.min(420, t.duration * 0.6)
      if (sounds.pageTurn && (sounds.pageTurnOn === 'all' || t.type === 'pageTurn') && t.type !== 'none') sound.play(sounds.pageTurn)
      const apply = () =>
        setView((v) => ({ index: to, dir, step: dir > 0 ? 0 : target.maxStep, visit: v.visit + 1, transition: t }))
      const srcs = sceneImages(target)
      if (isLoaded(srcs)) apply()
      else {
        pending.current = to
        loadAll(srcs).then(() => pending.current === to && apply())
      }
    },
    [scenes, sounds],
  )

  const revealSounds = useCallback(
    (sc, step) => {
      const items = [...sc.layers, ...(sc.panels?.items || [])]
      items.filter((i) => i.step === step && i.sound).forEach((i) => sound.play(i.sound))
    },
    [],
  )

  const next = useCallback(() => {
    if (performance.now() < lockUntil.current) return
    const v = viewRef.current
    const sc = scenes[v.index]
    if (sc.advance.type === 'none') return
    if (sc.type === 'letter') {
      if (letterPhase === 'closed') return setLetterPhase('opening')
      if (letterPhase !== 'reading') return
    }
    if (sc.advance.type === 'hotspot' && hotspot.activated !== sc.advance.target) {
      setHotspot((h) => ({ ...h, hintTick: h.hintTick + 1 }))
      setShowHint(true)
      return
    }
    if (v.step < sc.maxStep) {
      lockUntil.current = performance.now() + 220
      setView((s) => ({ ...s, step: s.step + 1 }))
      revealSounds(sc, v.step + 1)
      return
    }
    goTo(v.index + 1, 1)
  }, [scenes, letterPhase, hotspot, goTo, revealSounds])

  const prev = useCallback(() => {
    if (performance.now() < lockUntil.current) return
    const v = viewRef.current
    if (v.step > 0) {
      setView((s) => ({ ...s, step: s.step - 1 }))
      return
    }
    goTo(v.index - 1, -1)
  }, [goTo])

  const restart = useCallback(() => {
    lockUntil.current = 0
    goTo(0, -1)
  }, [goTo])

  const onHotspot = useCallback(
    (item) => {
      sound.unlock()
      const sc = scenes[viewRef.current.index]
      if (hotspot.activated === item.id) return next()
      setHotspot((h) => ({ ...h, activated: item.id }))
      setShowHint(false)
      if (item.tap?.sound) sound.play(item.tap.sound)
      if (sc.advance.type === 'hotspot' && sc.advance.target === item.id && sc.advance.autoNext != null) {
        const at = viewRef.current.visit
        setTimeout(() => viewRef.current.visit === at && goTo(viewRef.current.index + 1, 1), sc.advance.autoNext)
      }
    },
    [scenes, hotspot, next, goTo],
  )

  const runAction = (action, arg) => {
    if (action === 'mute') sound.toggle()
    else if (action === 'restart') restart()
    else if (action === 'hotspot') {
      const item = scene.layers.find((l) => l.id === arg)
      if (item) onHotspot(item)
    }
  }

  // ---- 입력: 터치 · 스와이프 · 클릭 ----
  const gesture = useRef(null)
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const g = gesture.current
    if (g && g.id !== e.pointerId) {
      g.multi = true // 두 손가락(확대 등)은 넘김으로 보지 않습니다
      return
    }
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), multi: false, target: e.target }
  }
  const onPointerUp = (e) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    if (g.multi) return
    sound.unlock()
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.2) {
      return dx < 0 ? next() : prev()
    }
    if (Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP) {
      // 버튼·터치 대상은 "누른 곳"과 "뗀 곳"이 같을 때만 동작합니다.
      // (장면이 바뀐 직후 같은 자리에 생긴 요소가 눌리는 '유령 클릭' 방지)
      const el = g.target.closest?.('[data-action]')
      if (el) {
        const upEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-action]')
        if (upEl === el && el.isConnected) runAction(el.dataset.action, el.dataset.arg)
        return
      }
      if (g.target.closest?.('[data-no-nav]')) return
      next()
    }
  }
  const onPointerCancel = () => (gesture.current = null)

  // 주소창에서 #장면ID 를 바꾸면 그 장면으로 이동 (작업 중 특정 장면 확인용)
  useEffect(() => {
    const onHash = () => {
      const i = indexFromHash(scenes)
      const cur = viewRef.current.index
      if (i !== cur) {
        lockUntil.current = 0
        goTo(i, i > cur ? 1 : -1)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [scenes, goTo])

  // ---- 키보드 ----
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) {
        if (k === 'Enter' && e.target.closest?.('button,[role="button"]')) return
        if (k === 'ArrowDown' && e.target.closest?.('.letter-scroll')) return
        e.preventDefault()
        sound.unlock()
        next()
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
        if (k === 'ArrowUp' && e.target.closest?.('.letter-scroll')) return
        e.preventDefault()
        prev()
      } else if (k === 'Home') {
        restart()
      } else if (k === 'm' || k === 'M') {
        sound.unlock()
        sound.toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, restart])

  const custom = { dir: view.dir, t: view.transition || scene.transition, reduced }

  return (
    <div
      className="book"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="stage">
        <AnimatePresence initial={false} custom={custom}>
          {ready && (
            <motion.section
              key={`${scene.id}:${view.visit}`}
              className={`scene scene-${scene.type}`}
              style={{ background: scene.background, originX: 0, transformPerspective: 2200 }}
              custom={custom}
              variants={sceneVariants}
              initial={view.visit === 0 ? { opacity: 0 } : 'enter'}
              animate="center"
              exit="exit"
              aria-label={scene.alt || scene.id}
            >
              {scene.type === 'letter' ? (
                <LetterScene
                  scene={scene}
                  meta={meta}
                  phase={letterPhase}
                  onPhase={setLetterPhase}
                  reduced={reduced}
                  arrivedBackward={view.dir < 0}
                  play={(s) => sound.play(s)}
                  sounds={sounds}
                />
              ) : (
                <Scene
                  scene={scene}
                  meta={meta}
                  step={view.step}
                  reduced={reduced}
                  hotspot={hotspot}
                  onHotspot={onHotspot}
                  onRestart={restart}
                  showHint={showHint}
                />
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {meta.progress && scene.type !== 'cover' && <Progress index={view.index} total={scenes.length} />}
      {hasSound && <MuteButton />}
    </div>
  )
}
