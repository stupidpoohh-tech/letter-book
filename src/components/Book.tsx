import { motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { sceneSounds } from '../lib/story.ts'
import { sound } from '../lib/sound.ts'
import { LandscapeContext, useLandscape, useReducedMotion } from '../hooks/useMedia.ts'
import { usePlayer } from '../hooks/usePlayer.ts'
import { useGesture } from '../hooks/useGesture.ts'
import type { LetterPhase, Scene as SceneT, Story, Track } from '../types.ts'
import { Split } from './Split.tsx'
import { Stage } from './Stage.tsx'
import { Scene, type HotspotState } from './Scene.tsx'
import { LetterScene } from './LetterScene.tsx'
import { HeartOutro } from './HeartOutro.tsx'
import { MuteButton, Progress } from './Chrome.tsx'

// 전체 진행 단계. 고양이/개 각각의 진행 상태(catPlayer, dogPlayer)와는 따로 관리합니다.
//  split : Phase 1 — 두 이야기를 각자 넘기는 중
//  main  : Phase 2~6 — 합류 이후 하나의 화면 (merge → shared → writing → letter)
type BookPhase = 'split' | 'main'

function initialFromHash(story: Story) {
  const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  const i = story.main.findIndex((s) => s.id === id)
  return i
}

export function Book({ story }: { story: Story }) {
  const { meta, sounds, cat, dog, main } = story
  const reduced = useReducedMotion()
  const landscape = useLandscape()
  const hashIndex = useRef(initialFromHash(story)).current

  const [phase, setPhase] = useState<BookPhase>(hashIndex >= 0 || !cat.scenes.length || !dog.scenes.length ? 'main' : 'split')
  const [splitMounted, setSplitMounted] = useState(phase === 'split')
  const [merging, setMerging] = useState(false)

  const catPlayer = usePlayer(cat.scenes, { preloadAhead: meta.preloadAhead, sounds, active: phase === 'split' })
  const dogPlayer = usePlayer(dog.scenes, { preloadAhead: meta.preloadAhead, sounds, active: phase === 'split' })
  const mainPlayer = usePlayer(main, { preloadAhead: meta.preloadAhead, sounds, active: phase === 'main', initialIndex: Math.max(0, hashIndex) })
  const lastTouched = useRef<Track['key']>('cat')

  const [letterPhase, setLetterPhase] = useState<LetterPhase>('closed')
  const [hotspot, setHotspot] = useState<HotspotState>({ activated: null, hintTick: 0 })
  const [showHint, setShowHint] = useState(false)

  const scene = mainPlayer.scene
  const mergeScene = main.find((s) => s.type === 'merge')
  const hasSound = !!(sounds.bgm || sounds.pageTurn || sounds.envelopeOpen || sounds.letterSlide || sounds.merge || story.allScenes.some((s) => sceneSounds(s).length))

  useEffect(() => {
    sound.configure({ bgm: sounds.bgm, startMuted: sounds.startMuted })
  }, [sounds])

  // ---- Phase 1 → 2: 두 이야기가 모두 끝나는 순간 합류 ----
  const [mergeId, setMergeId] = useState(0)
  useEffect(() => {
    if (phase !== 'split' || !catPlayer.done || !dogPlayer.done) return
    setMerging(true)
    setPhase('main')
    setMergeId((n) => n + 1)
  }, [catPlayer.done, dogPlayer.done, phase])

  // 합류 연출 타이밍: 차임 소리, 분할 화면 제거, 입력 잠금 해제
  useEffect(() => {
    if (!mergeId) return
    const m = mergeScene?.merge ?? { hold: 900, dividerFade: 700, fadeOut: 1000 }
    const k = reduced ? 0.4 : 1
    const t1 = setTimeout(() => sound.play(sounds.merge), (m.hold + m.dividerFade) * k)
    const t2 = setTimeout(() => setSplitMounted(false), (m.hold + m.dividerFade + m.fadeOut) * k + 200)
    const t3 = setTimeout(() => setMerging(false), (mergeScene?.lock ?? 3000) + 100)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergeId])

  // 장면이 바뀔 때 상태 초기화
  useEffect(() => {
    setHotspot({ activated: null, hintTick: 0 })
    setShowHint(false)
    const back = mainPlayer.viewRef.current.dir < 0
    setLetterPhase(scene?.type === 'letter' ? (back ? 'reading' : scene.intro ? 'intro' : 'closed') : 'closed')
    if (scene?.type === 'interactive') {
      const t = setTimeout(() => setShowHint(true), 2600)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainPlayer.view.index, mainPlayer.view.visit])

  // 주소(#장면ID), 배경색
  useEffect(() => {
    const bg = phase === 'main' && scene ? scene.background : meta.background
    document.documentElement.style.setProperty('--page-bg', bg)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
    if (phase === 'main' && scene && !merging) history.replaceState(null, '', `#${encodeURIComponent(scene.id)}`)
    else if (phase === 'split') history.replaceState(null, '', location.pathname + location.search)
  }, [phase, scene, merging, meta.background])

  // interactive: 기다리는 동안 대상이 가끔 살짝 움직여 힌트를 줍니다.
  useEffect(() => {
    if (phase !== 'main' || scene?.advance.type !== 'hotspot' || hotspot.activated) return
    const t = setInterval(() => setHotspot((h) => ({ ...h, hintTick: h.hintTick + 1 })), 4200)
    return () => clearInterval(t)
  }, [phase, scene, hotspot.activated])

  // ---- Phase 2~6 진행 ----
  const mainNext = useCallback(() => {
    if (phase !== 'main' || mainPlayer.isLocked()) return
    const v = mainPlayer.viewRef.current
    const sc = main[v.index]
    if (sc.type === 'letter') {
      if (letterPhase === 'closed') return setLetterPhase('opening')
      // 읽는 중에는 화면을 눌러도 넘어가지 않습니다. "편지 접기" 버튼으로만 다음으로.
      return
    }
    if (sc.advance.type === 'hotspot' && hotspot.activated !== sc.advance.target && v.step >= sc.maxStep) {
      setHotspot((h) => ({ ...h, hintTick: h.hintTick + 1 }))
      setShowHint(true)
      return
    }
    if (sc.advance.type === 'none' && v.step >= sc.maxStep) return
    mainPlayer.next()
  }, [phase, mainPlayer, main, letterPhase, hotspot])

  const mainPrev = useCallback(() => {
    if (phase !== 'main' || mainPlayer.isLocked()) return
    const v = mainPlayer.viewRef.current
    // 합류 장면에서 분할 화면으로는 돌아가지 않습니다.
    if (v.index === 0 && v.step === 0) return
    mainPlayer.prev()
  }, [phase, mainPlayer])

  const activateHotspot = useCallback(
    (id: string) => {
      // Ignore early taps without consuming the hotspot's first activation.
      if (phase !== 'main' || mainPlayer.isLocked()) return
      const sc = main[mainPlayer.viewRef.current.index]
      const item = sc.layers.find((l) => l.id === id)
      if (!item || mainPlayer.viewRef.current.step < item.step ||
        (item.hideAt != null && mainPlayer.viewRef.current.step >= item.hideAt)) return
      if (hotspot.activated === id) return mainNext()
      setHotspot((h) => ({ ...h, activated: id }))
      setShowHint(false)
      if (item.tap?.sound) sound.play(item.tap.sound)
      if (sc.advance.type === 'hotspot' && sc.advance.target === id && sc.advance.autoNext != null) {
        const at = mainPlayer.viewRef.current.visit
        setTimeout(() => mainPlayer.viewRef.current.visit === at && mainPlayer.next(), sc.advance.autoNext)
      }
    },
    [phase, main, mainPlayer, hotspot, mainNext],
  )

  const restart = useCallback(() => {
    catPlayer.reset()
    dogPlayer.reset()
    mainPlayer.reset()
    setMerging(false)
    if (cat.scenes.length && dog.scenes.length) {
      setSplitMounted(true)
      setPhase('split')
    }
  }, [catPlayer, dogPlayer, mainPlayer, cat.scenes.length, dog.scenes.length])

  const onAction = (action: string, arg?: string) => {
    if (action === 'mute') sound.toggle()
    else if (action === 'restart') restart()
    else if (action === 'next') {
      const sc = main[mainPlayer.viewRef.current.index]
      if (sc?.type === 'letter' && letterPhase === 'reading') mainPlayer.next()
      else mainNext()
    }
    else if (action === 'hotspot' && arg) activateHotspot(arg)
  }

  const mainGesture = useGesture({ onTap: mainNext, onSwipe: (d) => (d > 0 ? mainNext() : mainPrev()), onAction })
  // 분할 화면의 바깥(음소거 버튼 등)용
  const chromeGesture = useGesture({ onTap: () => {}, onSwipe: () => {}, onAction })

  // ---- 키보드 ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      const target = e.target as Element
      if (k === 'm' || k === 'M') {
        sound.unlock()
        return sound.toggle()
      }
      if (phase === 'split') {
        if (merging) return
        sound.unlock()
        const progress = (p: typeof catPlayer) => (p.done ? 2 : (p.view.index + p.view.step / (p.scene.maxStep + 1)) / Math.max(1, p.total))
        if (k === 'a' || k === 'A') {
          lastTouched.current = 'cat'
          catPlayer.next()
        } else if (k === 'l' || k === 'L') {
          lastTouched.current = 'dog'
          dogPlayer.next()
        } else if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) {
          e.preventDefault()
          // 덜 읽은 쪽 이야기를 넘깁니다.
          const p = progress(catPlayer) <= progress(dogPlayer) ? catPlayer : dogPlayer
          lastTouched.current = p === catPlayer ? 'cat' : 'dog'
          p.next()
        } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
          e.preventDefault()
          ;(lastTouched.current === 'cat' ? catPlayer : dogPlayer).prev()
        }
        return
      }
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) {
        if (k === 'Enter' && target.closest?.('button')) return
        if (k === 'ArrowDown' && target.closest?.('.letter-scroll')) return
        e.preventDefault()
        sound.unlock()
        // 키보드로도 터치 장면을 진행할 수 있게: 대상 레이어를 대신 눌러 줍니다.
        const sc = main[mainPlayer.viewRef.current.index]
        if (sc.advance.type === 'hotspot' && sc.advance.target && hotspot.activated !== sc.advance.target && (k === 'Enter' || k === ' ')) {
          return activateHotspot(sc.advance.target)
        }
        mainNext()
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
        if (k === 'ArrowUp' && target.closest?.('.letter-scroll')) return
        e.preventDefault()
        mainPrev()
      } else if (k === 'Home') {
        restart()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, merging, catPlayer, dogPlayer, mainPlayer, main, hotspot, mainNext, mainPrev, activateHotspot, restart])

  const introScene: SceneT | null = scene?.intro ? main.find((s) => s.id === scene.intro!.sceneId) ?? null : null

  return (
    <LandscapeContext.Provider value={landscape}>
      <div className="book" data-phase={phase} data-merging={merging ? '1' : '0'} {...chromeGesture}>
        {phase === 'main' && (
          <div className="main" {...mainGesture} data-index={mainPlayer.view.index} data-step={mainPlayer.view.step} data-letter={letterPhase}>
            <Stage
              player={mainPlayer}
              reduced={reduced}
              firstFade={!merging}
              render={(sc) =>
                sc.type === 'outro' ? (
                  <HeartOutro scene={sc} reduced={reduced} />
                ) : sc.type === 'letter' ? (
                  <LetterScene
                    scene={sc}
                    meta={meta}
                    phase={letterPhase}
                    onPhase={setLetterPhase}
                    reduced={reduced}
                    introScene={introScene}
                    sounds={sounds}
                    play={(s) => sound.play(s)}
                  />
                ) : (
                  <Scene
                    scene={sc}
                    step={mainPlayer.view.step}
                    padding={sc.padding ?? meta.padding}
                    maxFrameWidth={meta.maxFrameWidth}
                    reduced={reduced}
                    hotspot={hotspot}
                    foot={
                      sc.advance.type === 'hotspot' && sc.advance.hint ? (
                        <div className="scene-foot">
                          <p className={`scene-hint${showHint ? ' is-on' : ''}`}>{sc.advance.hint}</p>
                        </div>
                      ) : sc.restart ? (
                        <div className="scene-foot">
                          <motion.button
                            type="button"
                            className="restart"
                            data-action="restart"
                            initial={reduced ? false : { opacity: 0 }}
                            animate={{ opacity: 0.5 }}
                            transition={{ delay: (sc.restartDelay ?? 6000) / 1000, duration: 1.6 }}
                          >
                            {sc.restart}
                          </motion.button>
                        </div>
                      ) : null
                    }
                  />
                )
              }
            />
            {meta.progress && scene && scene.type !== 'merge' && scene.type !== 'outro' && <Progress index={mainPlayer.view.index} total={main.length} />}
          </div>
        )}

        {splitMounted && (
          <Split
            cat={cat}
            dog={dog}
            catPlayer={catPlayer}
            dogPlayer={dogPlayer}
            meta={meta}
            reduced={reduced}
            landscape={landscape}
            merging={phase === 'main' ? (mergeScene?.merge ?? { hold: 900, dividerFade: 700, fadeOut: 1000 }) : null}
            onTouch={(key) => {
              lastTouched.current = key
            }}
          />
        )}

        {hasSound && <MuteButton />}
      </div>
    </LandscapeContext.Provider>
  )
}
