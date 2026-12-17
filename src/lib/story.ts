// story.json → 화면 로직이 쓰기 좋은 형태로 정리합니다.
// 작가가 적지 않은 값은 여기서 기본값으로 채웁니다.
import type {
  Advance, Anim, Caption, EnvelopeParts, Layer, Meta, Scene, SceneType, SoundRef, Sounds, Story, Track, Transition,
} from '../types.ts'

// story.json 은 사람이 손으로 쓰는 파일이라 형태가 느슨합니다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any

export const DEFAULT_META: Meta = {
  title: '',
  lang: 'ko',
  background: '#ffffff',
  transition: { type: 'fade', duration: 700 },
  preloadAhead: 3,
  padding: 20,
  splitPadding: 14,
  maxFrameWidth: 1100,
  progress: true,
  startHint: '',
  fullShotFill: 0.74,
  closeShotPadding: 12,
  restartLabel: '처음부터 다시 읽기',
}

const TRANSITIONS = ['fade', 'pageTurn', 'slide', 'zoom', 'none']

export function parseAspect(a: unknown): number | null {
  if (a == null) return null
  if (typeof a === 'number') return a > 0 ? a : null
  const m = String(a).match(/^\s*([\d.]+)\s*[:/x×]\s*([\d.]+)\s*$/)
  if (m) return parseFloat(m[1]) / parseFloat(m[2])
  const n = parseFloat(String(a))
  return n > 0 ? n : null
}

const ANIM_ALIASES: Record<string, string> = {
  fade: 'fade', fadein: 'fade',
  pageturn: 'pageTurn',
  slide: 'slide', slidein: 'slide',
  zoom: 'zoom', kenburns: 'zoom',
  zoomin: 'zoomIn', pop: 'zoomIn', appear: 'zoomIn',
  floating: 'floating', float: 'floating',
  sway: 'sway',
  wipe: 'wipe', draw: 'wipe',
  write: 'write', type: 'write', typewriter: 'write',
  nod: 'nod', bow: 'nod',
  scribble: 'scribble',
  blink: 'blink', twitch: 'twitch', wag: 'wag', tilt: 'tilt', breathe: 'breathe', breath: 'breathe',
  sequential: 'sequential', sequentialreveal: 'sequential', reveal: 'sequential',
  none: 'none',
}
const canonical = (t: unknown) => {
  const k = String(t).replace(/[\s_-]/g, '').toLowerCase()
  return ANIM_ALIASES[k] || String(t)
}

// "fade" | {type:"fade"} | ["fade", {...}] → Anim[]
export function normAnimation(a: Raw): Anim[] {
  if (!a) return []
  const list: Raw[] = Array.isArray(a) ? a : [a]
  return list
    .map((x) => (typeof x === 'string' ? { type: x } : x))
    .filter((x) => x && x.type)
    .map((x) => ({ ...x, type: canonical(x.type) }))
}

export function normTransition(t: Raw, fallback: Transition): Transition {
  if (!t) return { ...fallback }
  const o = typeof t === 'string' ? { type: t } : { ...t }
  o.type = canonical(o.type || fallback.type)
  if (!TRANSITIONS.includes(o.type)) o.type = 'fade'
  if (o.duration == null) o.duration = o.type === 'none' ? 0 : fallback.duration
  return o as Transition
}

function normSound(s: Raw): SoundRef | null {
  if (!s) return null
  return typeof s === 'string' ? { src: s } : s
}

function normCaptions(t: Raw): Caption[] {
  if (t == null) return []
  const list: Raw[] = Array.isArray(t) ? t : [t]
  return list
    .map((c) => (typeof c === 'string' ? { content: c } : c && c.content == null && c.text != null ? { ...c, content: c.text } : c))
    .filter((c) => c && c.content != null)
    .map((c) => ({
      // x / y 를 적으면 그림 위 그 자리에 놓입니다 (% 단위, 그림 기준)
      position: c.x != null || c.y != null ? 'over' : 'below',
      style: 'caption',
      step: 0,
      ...c,
      animation: normAnimation(c.animation ?? 'fade'),
    }))
}

function normAdvance(a: Raw, type: SceneType): Advance {
  if (!a) return { type: type === 'ending' ? 'none' : 'tap' }
  const o = typeof a === 'string' ? { type: a } : { ...a }
  o.type = o.type || 'tap'
  return o
}

let autoId = 0
function normLayer(l: Raw, i: number, envelope: EnvelopeParts | null): Layer {
  const o: Raw = { ...l }
  o.id = o.id || `layer-${++autoId}`
  if (o.envelope === true) {
    o.kind = 'envelope'
    o.envelope = envelope
  } else if (Array.isArray(o.frames)) {
    o.kind = 'frames'
  } else if (o.text != null) {
    o.kind = 'text'
  } else {
    o.kind = 'image'
  }
  o.x = o.x ?? 0
  o.y = o.y ?? 0
  o.width = o.width ?? (o.kind === 'text' ? 80 : 100)
  o.step = o.step ?? 0
  o.z = o.z ?? i + 1
  o.exit = o.exit || 'fade'
  o.animation = normAnimation(o.animation)
  o.sound = normSound(o.sound)
  if (o.tap) o.tap = { effect: 'wiggle', ...o.tap, sound: normSound(o.tap.sound) }
  return o as Layer
}

function computeMaxStep(s: Scene) {
  const steps = [
    ...s.layers.flatMap((l) => [l.step, l.hideAt ?? 0]),
    ...(s.panels ? s.panels.items.map((p) => p.step) : []),
    ...s.captions.flatMap((c) => [c.step, c.hideAt ?? 0]),
  ]
  return Math.max(0, ...steps)
}

function normPanels(p: Raw, layout: Raw) {
  const raw: Raw = Array.isArray(p) ? { items: p } : p
  const items: Raw[] = raw.items || []
  const reveal = raw.reveal || 'tap'
  const stagger = raw.stagger ?? 450
  const n = items.length
  // 줄 구성: rows:[2,1] 처럼 직접 지정하거나, direction/columns 로 정합니다.
  let rows: number[] = raw.rows || layout?.rows
  const direction = raw.direction || layout?.direction
  const columns = raw.columns ?? layout?.columns
  if (!rows) {
    if (direction === 'row') rows = [n]
    else if (columns) rows = Array.from({ length: Math.ceil(n / columns) }, (_, k) => Math.min(columns, n - k * columns))
    else rows = Array(n).fill(1)
  }
  return {
    rows,
    gap: raw.gap ?? 2,
    items: items.map((it, k) => {
      const item: Raw = typeof it === 'string' ? { src: it } : { ...it }
      item.id = item.id || `panel-${k}`
      item.kind = 'image'
      item.exit = item.exit || 'fade'
      item.animation = normAnimation(item.animation ?? 'sequential')
      item.sound = normSound(item.sound)
      if (item.step == null) item.step = reveal === 'tap' ? k : 0
      if (reveal === 'auto') item.animation = item.animation.map((a: Anim) => ({ ...a, delay: (a.delay ?? 0) + k * stagger }))
      return item as Layer
    }),
  }
}

function normScene(s: Raw, i: number, meta: Meta, ctx: { envelope: EnvelopeParts | null; prefix: string; defaultType?: SceneType }): Scene {
  if (typeof s === 'string') s = { image: s }
  const type: SceneType = s.type || ctx.defaultType || 'illustration'
  const layers = (s.layers || []).map((l: Raw, k: number) => normLayer(l, k, ctx.envelope))
  const panels = s.panels || s.cuts ? normPanels(s.panels || s.cuts, s.layout) : null
  const scene: Scene = {
    ...s,
    id: s.id || `${ctx.prefix}-${i + 1}`,
    type,
    background: s.background || meta.background,
    transition: normTransition(s.transition, meta.transition),
    image: s.image || null,
    imageAnimation: normAnimation(s.animation),
    aspect: parseAspect(s.aspect),
    layers,
    panels,
    captions: [
      ...normCaptions(s.text),
      // 짧은 표기: "note" = 상황설명, "line" = 대사
      ...normCaptions(s.note).map((c) => ({ ...c, style: 'note' })),
      ...normCaptions(s.line).map((c) => ({ ...c, style: 'line' })),
    ],
    sound: normSound(s.sound),
    advance: normAdvance(s.advance, type),
    maxStep: 0,
    lock: s.lock ?? 0,
  }
  // shot: "full"(전신, 작게) | "close"(클로즈업, 화면에 차게)
  if (scene.fill == null) scene.fill = s.shot === 'full' ? meta.fullShotFill : 1
  if (s.shot === 'close' && s.padding == null) scene.padding = meta.closeShotPadding
  scene.maxStep = computeMaxStep(scene)
  return scene
}

function normTrack(raw: Raw, key: 'cat' | 'dog', meta: Meta): Track {
  const t: Raw = Array.isArray(raw) ? { scenes: raw } : raw || {}
  const background = t.background || meta.background
  const scenes = (t.scenes || t.images || []).map((s: Raw, i: number) => {
    const sc = normScene(s, i, { ...meta, background }, { envelope: null, prefix: key })
    sc.padding = sc.padding ?? meta.splitPadding
    return sc
  })
  return {
    key,
    title: t.title || (key === 'cat' ? '고양이의 하루' : '개의 하루'),
    background,
    doneText: t.doneText ?? '',
    waitText: t.waitText ?? '기다리는 중…',
    scenes,
  }
}

// mergeScene: 두 화면이 하나로 합쳐지는 장면
function normMerge(m: Raw, meta: Meta): Scene {
  const hold = m.hold ?? 900
  const dividerFade = m.dividerFade ?? 700
  const fadeOut = m.fadeOut ?? 1000
  const meet = m.meetDuration ?? 1300
  const bgStart = hold + dividerFade
  const meetStart = bgStart + fadeOut * 0.7
  const layers: Raw[] = []
  for (const role of ['cat', 'dog'] as const) {
    const c = m[role]
    if (!c) continue
    layers.push({
      id: `merge-${role}`,
      x: 0, y: 0, width: 100,
      ...c,
      role,
      animation: [
        { type: 'slide', from: `role`, distance: c.distance ?? 30, duration: meet, delay: meetStart },
        ...normAnimation(c.loop ?? { type: 'floating', amplitude: 0.25, rotate: 0, duration: 3600 }),
      ],
    })
  }
  // 합류 그림 위에 얹는 조각(깜빡임 등)
  for (const l of m.layers || []) layers.push(l)
  const hearts = m.hearts || {}
  const interval = hearts.interval ?? 380
  const heartStart = meetStart + meet + (hearts.delay ?? 200)
  ;(hearts.items || []).forEach((h: Raw, k: number) => {
    layers.push({
      id: `heart-${k}`,
      src: hearts.src,
      width: 6,
      ...h,
      z: 20 + k,
      animation: [
        { type: 'zoomIn', from: 0.6, duration: 600, delay: heartStart + k * interval },
        { type: 'floating', amplitude: 0.5, rotate: 2, duration: 3200 + k * 300, delay: heartStart + k * interval },
      ],
    })
  })
  const heartsEnd = heartStart + Math.max(0, (hearts.items || []).length - 1) * interval + 600
  // 처음부터 보이는 글(step 0)만 합류 연출이 끝난 뒤로 미룹니다. 탭해서 나오는 글은 그대로.
  const text = normCaptions(m.text).map((c) =>
    (c.step ?? 0) > 0 ? c : { ...c, animation: c.animation.map((a) => ({ ...a, delay: (a.delay ?? 0) + heartsEnd })) },
  )
  const scene = normScene(
    {
      ...m,
      id: m.id || 'merge',
      type: 'merge',
      layers,
      text: undefined,
      transition: 'none',
      animation: [{ type: 'fade', delay: bgStart, duration: fadeOut }],
    },
    0,
    meta,
    { envelope: null, prefix: 'merge' },
  )
  scene.captions = text
  scene.maxStep = computeMaxStep(scene)
  scene.merge = { hold, dividerFade, fadeOut }
  scene.lock = m.lock ?? heartsEnd + 400
  return scene
}

// sharedStory: single(한 장씩 교체) / comic(누를 때마다 컷 추가) 모드
function normShared(raw: Raw, meta: Meta, envelope: EnvelopeParts | null): Scene[] {
  const list: Raw[] = Array.isArray(raw) ? raw : raw?.scenes || []
  const out: Scene[] = []
  list.forEach((s, i) => {
    if (typeof s === 'string') s = { image: s }
    const id = s.id || `shared-${i + 1}`
    if (s.mode === 'single' && Array.isArray(s.cuts)) {
      const t = normTransition(s.cutTransition ?? { type: 'fade', duration: 500 }, meta.transition)
      s.cuts.forEach((c: Raw, k: number) => {
        const cut = typeof c === 'string' ? { image: c } : c
        out.push(
          normScene(
            {
              ...cut,
              id: cut.id || `${id}-${k + 1}`,
              transition: k === 0 ? s.transition : cut.transition ?? t,
              background: cut.background ?? s.background,
              text: cut.text,
            },
            out.length,
            meta,
            { envelope, prefix: 'shared' },
          ),
        )
      })
    } else if (s.mode === 'comic') {
      out.push(normScene({ ...s, id, panels: { reveal: 'tap', ...(s.layout || {}), items: s.cuts || [] } }, out.length, meta, { envelope, prefix: 'shared' }))
    } else {
      out.push(normScene({ ...s, id }, out.length, meta, { envelope, prefix: 'shared' }))
    }
  })
  return out
}

export function normalizeStory(raw: Raw): Story {
  const meta: Meta = { ...DEFAULT_META, ...(raw.meta || {}) }
  meta.transition = normTransition(raw.meta?.transition, DEFAULT_META.transition)
  const sound = raw.sound || {}
  const sounds: Sounds = {
    bgm: normSound(sound.bgm),
    pageTurn: normSound(sound.pageTurn),
    envelopeOpen: normSound(sound.envelopeOpen),
    letterSlide: normSound(sound.letterSlide),
    merge: normSound(sound.merge),
    pageTurnOn: sound.pageTurnOn || 'all',
    startMuted: !!sound.startMuted,
  }

  const envelope: EnvelopeParts | null = raw.letterScene?.envelope || null
  const cat = normTrack(raw.catStory, 'cat', meta)
  const dog = normTrack(raw.dogStory, 'dog', meta)

  const main: Scene[] = []
  if (raw.mergeScene) main.push(normMerge(raw.mergeScene, meta))
  main.push(...normShared(raw.sharedStory, meta, envelope))

  let writing: Scene | null = null
  if (raw.writingScene) {
    writing = normScene({ id: 'writing', ...raw.writingScene, type: 'writing' }, 0, meta, { envelope, prefix: 'writing' })
    main.push(writing)
  }

  if (raw.letterScene) {
    const l = raw.letterScene
    const envLayer = writing?.layers.find((x) => x.kind === 'envelope')
    const introRaw = l.intro ?? {}
    const useIntro = introRaw !== false && writing && (introRaw.layer || envLayer)
    const letter = normScene(
      { id: 'letter', transition: useIntro ? 'none' : undefined, ...l, type: 'letter' },
      0,
      meta,
      { envelope, prefix: 'letter' },
    )
    letter.envelope = envelope
    letter.letter = l.letter || {}
    const hasEnding = !!(raw.ending && ((raw.ending.scenes || []).length || raw.ending.outro))
    letter.restart = hasEnding ? null : l.restart === undefined ? meta.restartLabel : l.restart
    letter.advance = l.advance ? letter.advance : { type: hasEnding ? 'tap' : 'none' }
    letter.intro = useIntro
      ? { sceneId: writing!.id, layerId: introRaw.layer || envLayer!.id, duration: introRaw.duration ?? 1400 }
      : null
    main.push(letter)
  }

  // 편지를 다 읽은 뒤의 엔딩 장면들과 하트 아웃트로
  if (raw.ending) {
    const e = raw.ending
    ;(e.scenes || []).forEach((s: Raw, i: number) => main.push(normScene(s, i, meta, { envelope, prefix: 'ending' })))
    // 아웃트로를 끄면(outro: false) 마지막 엔딩 장면에 '처음부터 다시 읽기' 를 조용히 띄웁니다.
    const endings = main.filter((s) => s.id.startsWith('ending') || (e.scenes || []).some((r: Raw) => r.id === s.id))
    const lastEnding = endings[endings.length - 1]
    if (e.outro === false && lastEnding) {
      lastEnding.restart = e.restart === undefined ? meta.restartLabel : e.restart
      lastEnding.restartDelay = e.restartDelay ?? 7000
      if (lastEnding.advance.type === 'tap') lastEnding.advance = { type: 'none' }
    }
    if (e.outro !== false) {
      const o = e.outro || {}
      const outro = normScene({ id: 'outro', transition: { type: 'fade', duration: 1200 }, ...o, type: 'outro' }, 0, meta, { envelope, prefix: 'outro' })
      outro.advance = { type: 'none' }
      outro.outro = { hearts: o.hearts ?? 16, text: o.message ?? null, bigHeartDelay: o.bigHeartDelay ?? 1800 }
      outro.restart = o.restart === undefined ? meta.restartLabel : o.restart
      main.push(outro)
    }
  }

  return { meta, sounds, cat, dog, main, allScenes: [...cat.scenes, ...dog.scenes, ...main] }
}

// 한 장면에 필요한 모든 이미지 경로
export function sceneImages(scene: Scene): string[] {
  const out: string[] = []
  const add = (s?: string | null) => s && out.push(s)
  const addEnv = (e?: EnvelopeParts | null) => e && [e.back, e.front, e.flap].forEach(add)
  add(scene.image)
  for (const l of scene.layers) {
    add(l.src)
    add(l.tap?.swap)
    l.frames?.forEach(add)
    addEnv(l.envelope)
  }
  scene.panels?.items.forEach((p) => add(p.src))
  addEnv(scene.envelope)
  add(scene.letter?.image)
  return out
}

export function sceneSounds(scene: Scene): string[] {
  const out: string[] = []
  if (scene.sound?.src) out.push(scene.sound.src)
  for (const l of scene.layers) {
    if (l.sound?.src) out.push(l.sound.src)
    if (l.tap?.sound?.src) out.push(l.tap.sound.src)
  }
  scene.panels?.items.forEach((p) => p.sound?.src && out.push(p.sound.src))
  return out
}
