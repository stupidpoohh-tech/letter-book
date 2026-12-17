// story.json → 화면 로직이 쓰기 좋은 형태로 정리합니다.
// 작가가 적지 않은 값은 여기서 기본값으로 채웁니다.

export const DEFAULT_META = {
  title: '',
  lang: 'ko',
  background: '#ffffff',
  ink: '#1d1b19',
  transition: { type: 'fade', duration: 700 },
  preloadAhead: 3,
  padding: 20,
  maxFrameWidth: 1100,
  progress: true,
  startHint: '화면을 눌러 넘겨보세요',
  restartLabel: '처음부터 다시 읽기',
}

const SCENE_TYPES = ['cover', 'illustration', 'animated', 'interactive', 'letter', 'ending']
const TRANSITIONS = ['fade', 'pageTurn', 'slide', 'zoom', 'none']

export function parseAspect(a) {
  if (a == null) return null
  if (typeof a === 'number') return a > 0 ? a : null
  const m = String(a).match(/^\s*([\d.]+)\s*[:/x×]\s*([\d.]+)\s*$/)
  if (m) return parseFloat(m[1]) / parseFloat(m[2])
  const n = parseFloat(a)
  return n > 0 ? n : null
}

// "fade" | {type:"fade", duration} | ["fade", {type:"floating"}] → [{type, ...}]
export function normAnimation(a) {
  if (!a) return []
  const list = Array.isArray(a) ? a : [a]
  return list
    .map((x) => (typeof x === 'string' ? { type: x } : x))
    .filter((x) => x && x.type)
    .map((x) => ({ ...x, type: canonicalAnim(x.type) }))
}

function canonicalAnim(t) {
  const k = String(t).replace(/[\s_-]/g, '').toLowerCase()
  const map = {
    fade: 'fade', fadein: 'fade',
    pageturn: 'pageTurn',
    slide: 'slide', slidein: 'slide',
    zoom: 'zoom', kenburns: 'zoom',
    zoomin: 'zoomIn', pop: 'zoomIn',
    floating: 'floating', float: 'floating',
    sway: 'sway',
    wipe: 'wipe', draw: 'wipe',
    sequential: 'sequential', sequentialreveal: 'sequential', reveal: 'sequential',
    none: 'none',
  }
  return map[k] || k
}

export function normTransition(t, fallback) {
  if (!t) return { ...fallback }
  const o = typeof t === 'string' ? { type: t } : { ...t }
  o.type = canonicalAnim(o.type || fallback.type)
  if (!TRANSITIONS.includes(o.type)) o.type = 'fade'
  if (o.duration == null) o.duration = o.type === 'none' ? 0 : fallback.duration
  return o
}

function normSound(s) {
  if (!s) return null
  return typeof s === 'string' ? { src: s } : s
}

function normCaptions(t) {
  if (t == null) return []
  const list = Array.isArray(t) ? t : [t]
  return list
    .map((c) => (typeof c === 'string' ? { content: c } : c))
    .filter((c) => c && c.content != null)
    .map((c) => ({
      position: 'below',
      style: 'caption',
      step: 0,
      ...c,
      animation: normAnimation(c.animation ?? 'fade'),
    }))
}

function normAdvance(a, type) {
  if (!a) {
    if (type === 'ending') return { type: 'none' }
    return { type: 'tap' }
  }
  const o = typeof a === 'string' ? { type: a } : { ...a }
  o.type = o.type || 'tap'
  return o
}

let autoId = 0
function normLayer(l, i) {
  const o = { ...l }
  o.id = o.id || `layer-${++autoId}`
  o.x = o.x ?? 0
  o.y = o.y ?? 0
  o.width = o.width ?? (o.text ? 80 : 100)
  o.step = o.step ?? 0
  o.z = o.z ?? i + 1
  o.animation = normAnimation(o.animation)
  o.sound = normSound(o.sound)
  if (o.tap) o.tap = { effect: 'wiggle', ...o.tap, sound: normSound(o.tap.sound) }
  return o
}

export function normalizeStory(raw) {
  const meta = { ...DEFAULT_META, ...(raw.meta || {}) }
  meta.transition = normTransition(meta.transition, DEFAULT_META.transition)
  const sound = raw.sound || {}
  const sounds = {
    bgm: normSound(sound.bgm),
    pageTurn: normSound(sound.pageTurn),
    envelopeOpen: normSound(sound.envelopeOpen),
    letterSlide: normSound(sound.letterSlide),
    pageTurnOn: sound.pageTurnOn || 'all',
    startMuted: !!sound.startMuted,
  }

  const scenes = (raw.scenes || []).map((s, i) => {
    const type = SCENE_TYPES.includes(s.type) ? s.type : 'illustration'
    const layers = (s.layers || []).map(normLayer)

    let panels = null
    if (s.panels) {
      const p = Array.isArray(s.panels) ? { items: s.panels } : s.panels
      const reveal = p.reveal || 'tap'
      const stagger = p.stagger ?? 450
      panels = {
        direction: p.direction === 'row' ? 'row' : 'column',
        gap: p.gap ?? 2,
        reveal,
        items: (p.items || []).map((it, k) => {
          const item = typeof it === 'string' ? { src: it } : { ...it }
          item.id = item.id || `panel-${k}`
          item.animation = normAnimation(item.animation ?? 'sequential')
          item.sound = normSound(item.sound)
          if (item.step == null) item.step = reveal === 'tap' ? k : 0
          if (reveal === 'auto') {
            item.animation = item.animation.map((a) => ({ ...a, delay: (a.delay ?? 0) + k * stagger }))
          }
          return item
        }),
      }
    }

    const captions = normCaptions(s.text)
    const advance = normAdvance(s.advance, type)

    const steps = [
      ...layers.map((l) => l.step),
      ...(panels ? panels.items.map((p) => p.step) : []),
      ...captions.map((c) => c.step),
    ]
    const maxStep = Math.max(0, ...steps)

    return {
      ...s,
      id: s.id || `scene-${i + 1}`,
      index: i,
      type,
      background: s.background || meta.background,
      transition: normTransition(s.transition, meta.transition),
      image: s.image || null,
      imageAnimation: normAnimation(s.animation),
      aspect: parseAspect(s.aspect),
      layers,
      panels,
      captions,
      sound: normSound(s.sound),
      advance,
      maxStep,
      envelope: s.envelope || null,
      letter: s.letter || null,
    }
  })

  return { meta, sounds, scenes }
}

// 한 장면에 필요한 모든 이미지 경로
export function sceneImages(scene) {
  const out = []
  if (scene.image) out.push(scene.image)
  for (const l of scene.layers) {
    if (l.src) out.push(l.src)
    if (l.tap?.swap) out.push(l.tap.swap)
  }
  if (scene.panels) for (const p of scene.panels.items) if (p.src) out.push(p.src)
  if (scene.envelope) for (const k of ['back', 'front', 'flap']) if (scene.envelope[k]) out.push(scene.envelope[k])
  if (scene.letter?.image) out.push(scene.letter.image)
  return out
}

export function sceneSounds(scene) {
  const out = []
  if (scene.sound?.src) out.push(scene.sound.src)
  for (const l of scene.layers) {
    if (l.sound?.src) out.push(l.sound.src)
    if (l.tap?.sound?.src) out.push(l.tap.sound.src)
  }
  if (scene.panels) for (const p of scene.panels.items) if (p.sound?.src) out.push(p.sound.src)
  return out
}
