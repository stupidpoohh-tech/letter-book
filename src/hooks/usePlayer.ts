import { useCallback, useEffect, useRef, useState } from 'react'
import { isLoaded, loadAll } from '../lib/assets.ts'
import { sceneImages, sceneSounds } from '../lib/story.ts'
import { sound } from '../lib/sound.ts'
import type { Scene, Sounds, Transition } from '../types.ts'

export interface View {
  index: number
  step: number
  dir: 1 | -1
  visit: number
  transition?: Transition
}

export type StepResult = 'step' | 'scene' | 'end' | 'locked'

// 그림책 플레이어 하나의 진행 상태.
// 고양이 이야기, 개 이야기, 합류 이후 이야기가 각자 하나씩 가집니다 → 서로 독립적으로 진행됩니다.
export function usePlayer(scenes: Scene[], opts: { preloadAhead: number; sounds: Sounds; active?: boolean; initialIndex?: number }) {
  const { preloadAhead, sounds, active = true, initialIndex = 0 } = opts
  const [view, setView] = useState<View>({ index: initialIndex, step: 0, dir: 1, visit: 0 })
  const [ready, setReady] = useState(() => !scenes.length || isLoaded(sceneImages(scenes[initialIndex])))
  const viewRef = useRef(view)
  viewRef.current = view
  const lockUntil = useRef(0)
  // 마지막 컷에서 한 번 더 눌러야 '다 읽음'이 됩니다 (마지막 컷을 읽을 시간을 보장)
  const [finished, setFinished] = useState(false)
  const finishedRef = useRef(false)
  finishedRef.current = finished
  const pending = useRef<number | null>(null)
  const scene = scenes[view.index]
  const last = scenes.length - 1

  // 첫 장면 로딩
  useEffect(() => {
    if (ready || !scenes.length) return
    loadAll(sceneImages(scenes[view.index])).then(() => setReady(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, scenes])

  // 앞으로 나올 장면 미리 불러오기 (이미지 + 효과음)
  useEffect(() => {
    if (!active) return
    const targets: Scene[] = []
    for (let k = 1; k <= preloadAhead; k++) if (scenes[view.index + k]) targets.push(scenes[view.index + k])
    if (scenes[view.index - 1]) targets.push(scenes[view.index - 1])
    targets.reduce((p, s) => p.then(() => loadAll(sceneImages(s))), Promise.resolve() as Promise<unknown>)
    if (sound.unlocked) [scene, ...targets].forEach((s) => s && sound.preload(sceneSounds(s)))
  }, [view.index, scenes, scene, preloadAhead, active])

  // 장면에 들어올 때: 입력 잠금(lock), 효과음
  useEffect(() => {
    if (!active || !scene) return
    if (view.dir > 0 && scene.lock) lockUntil.current = Math.max(lockUntil.current, performance.now() + scene.lock)
    if (scene.sound) sound.play(scene.sound)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.index, view.visit, active])

  const goTo = useCallback(
    (to: number, dir: 1 | -1) => {
      if (to < 0 || to >= scenes.length) return
      const target = scenes[to]
      const leaving = scenes[viewRef.current.index]
      const t = dir > 0 ? target.transition : leaving.transition
      lockUntil.current = performance.now() + Math.min(420, t.duration * 0.6)
      if (sounds.pageTurn && t.type !== 'none' && (sounds.pageTurnOn === 'all' || t.type === 'pageTurn')) sound.play(sounds.pageTurn)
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

  const isLocked = () => performance.now() < lockUntil.current
  const lock = (ms: number) => {
    lockUntil.current = Math.max(lockUntil.current, performance.now() + ms)
  }

  // 다음: 장면 안의 다음 단계 → 없으면 다음 장면. 마지막이면 'end' (아무것도 하지 않음)
  const next = useCallback((): StepResult => {
    if (performance.now() < lockUntil.current) return 'locked'
    const v = viewRef.current
    const sc = scenes[v.index]
    if (v.step < sc.maxStep) {
      lockUntil.current = performance.now() + 220
      const step = v.step + 1
      setView((s) => ({ ...s, step }))
      const items = [...sc.layers, ...(sc.panels?.items || [])]
      items.filter((i) => i.step === step && i.sound).forEach((i) => sound.play(i.sound))
      return 'step'
    }
    if (v.index >= last) {
      setFinished(true)
      return 'end'
    }
    goTo(v.index + 1, 1)
    return 'scene'
  }, [scenes, last, goTo])

  const prev = useCallback((): StepResult => {
    if (performance.now() < lockUntil.current) return 'locked'
    if (finishedRef.current) return 'end' // 다 읽은 쪽은 마지막 컷에 머뭅니다
    const v = viewRef.current
    if (v.step > 0) {
      setView((s) => ({ ...s, step: s.step - 1 }))
      return 'step'
    }
    if (v.index <= 0) return 'end'
    goTo(v.index - 1, -1)
    return 'scene'
  }, [goTo])

  // auto 진행 조건: 단계마다 delay 뒤 자동으로 다음
  useEffect(() => {
    if (!active || !scene || scene.advance.type !== 'auto') return
    const t = setTimeout(() => next(), scene.advance.delay ?? 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.index, view.step, view.visit, active])

  // 처음 상태로 (다시 읽기)
  const reset = useCallback(() => {
    lockUntil.current = 0
    pending.current = null
    setFinished(false)
    setView((v) => ({ index: 0, step: 0, dir: 1, visit: v.visit + 1, transition: { type: 'none', duration: 0 } }))
  }, [])

  const atLast = !!scene && view.index === last && view.step >= scene.maxStep
  const done = atLast && finished

  return { view, scene, ready, next, prev, goTo, reset, done, isLocked, lock, viewRef, total: scenes.length }
}

export type Player = ReturnType<typeof usePlayer>
