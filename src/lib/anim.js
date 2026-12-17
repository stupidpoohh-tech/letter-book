// 애니메이션 정의
// 손그림 감성을 해치지 않도록 모든 움직임은 느리고 작게 잡았습니다.

const ENTER = ['fade', 'slide', 'zoomIn', 'wipe', 'sequential', 'none']
const LOOP = ['floating', 'sway', 'zoom']
const EASE = [0.22, 0.61, 0.36, 1] // 부드럽게 멈추는 곡선
const sec = (ms, d) => (ms ?? d) / 1000

export function splitAnimations(list, { step = 0 } = {}) {
  const enter = list.find((a) => ENTER.includes(a.type)) || { type: step > 0 ? 'fade' : 'none' }
  const loops = list.filter((a) => LOOP.includes(a.type))
  return { enter, loops }
}

// 레이어 바깥 상자: 등장/퇴장
export function enterVariants(a, reduced) {
  const delay = sec(a.delay, 0)
  const hideT = { duration: 0.25, ease: 'easeOut' }
  if (reduced && a.type !== 'none') {
    return {
      hidden: { opacity: 0, transition: hideT },
      shown: { opacity: 1, transition: { duration: 0.3, delay: Math.min(delay, 0.3) } },
    }
  }
  switch (a.type) {
    case 'none':
      return { hidden: { opacity: 0, transition: { duration: 0 } }, shown: { opacity: 1, transition: { duration: 0, delay } } }
    case 'sequential':
      return {
        hidden: { opacity: 0, y: a.distance ?? 10, transition: hideT },
        shown: { opacity: 1, y: 0, transition: { duration: sec(a.duration, 700), delay, ease: EASE } },
      }
    case 'slide': {
      const d = a.distance ?? 14 // 자기 크기의 %
      const from = a.from || 'right'
      const off = { left: { x: `-${d}%` }, right: { x: `${d}%` }, top: { y: `-${d}%` }, bottom: { y: `${d}%` } }[from] || { x: `${d}%` }
      return {
        hidden: { opacity: 0, ...off, transition: hideT },
        shown: { opacity: 1, x: 0, y: 0, transition: { duration: sec(a.duration, 900), delay, ease: EASE } },
      }
    }
    case 'zoomIn':
      return {
        hidden: { opacity: 0, scale: a.from ?? 0.94, transition: hideT },
        shown: { opacity: 1, scale: 1, transition: { duration: sec(a.duration, 700), delay, ease: EASE } },
      }
    case 'wipe': {
      const from = a.from || 'left'
      const start = { left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)', top: 'inset(0% 0% 100% 0%)', bottom: 'inset(100% 0% 0% 0%)' }[from]
      return {
        hidden: { opacity: 0, clipPath: start, transition: hideT },
        shown: {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          transition: { duration: sec(a.duration, 1400), delay, ease: 'easeInOut', opacity: { duration: 0.01, delay } },
        },
      }
    }
    case 'fade':
    default:
      return {
        hidden: { opacity: 0, transition: hideT },
        shown: { opacity: 1, transition: { duration: sec(a.duration, 800), delay, ease: 'easeOut' } },
      }
  }
}

// 레이어 안쪽 상자: 반복되는 미세한 움직임 / 천천히 확대
// fw = 프레임 너비(px). 흔들림 폭을 화면 크기에 비례시키기 위해 씁니다.
export function loopMotion(loops, fw, reduced) {
  if (!loops.length || reduced) return { initial: false, animate: {}, style: {} }
  const animate = {}
  const transition = {}
  const style = {}
  let initial = {}
  for (const a of loops) {
    const delay = sec(a.delay, 0)
    if (a.type === 'floating') {
      const amp = ((a.amplitude ?? 0.6) / 100) * fw
      animate.y = [0, -amp, 0]
      transition.y = { duration: sec(a.duration, 4200), repeat: Infinity, ease: 'easeInOut', delay }
      if (a.rotate !== 0) {
        const r = a.rotate ?? 0.6
        animate.rotate = [0, r, 0, -r, 0]
        transition.rotate = { duration: sec(a.duration, 4200) * 2, repeat: Infinity, ease: 'easeInOut', delay }
      }
    } else if (a.type === 'sway') {
      const r = a.angle ?? 1.5
      animate.rotate = [-r, r, -r]
      transition.rotate = { duration: sec(a.duration, 3600), repeat: Infinity, ease: 'easeInOut', delay }
      style.transformOrigin = a.origin || '50% 100%'
    } else if (a.type === 'zoom') {
      initial.scale = a.from ?? 1
      animate.scale = a.to ?? 1.12
      transition.scale = { duration: sec(a.duration, 9000), ease: [0.25, 0.1, 0.25, 1], delay }
      style.transformOrigin = a.origin || '50% 50%'
    }
  }
  if (!Object.keys(initial).length) initial = false
  return { initial, animate: { ...animate, transition }, style }
}

export const hasZoom = (loops) => loops.some((a) => a.type === 'zoom')

// 장면 전환
export const sceneVariants = {
  enter: ({ dir, t, reduced }) => {
    if (reduced) return { opacity: 0 }
    switch (t.type) {
      case 'none':
        return { opacity: 1 }
      case 'slide':
        return { opacity: 0, x: `${dir * 42}%` }
      case 'zoom':
        return { opacity: 0, scale: 1.05 }
      case 'pageTurn':
        return dir > 0 ? { opacity: 1, rotateY: 0, zIndex: 0 } : { opacity: 1, rotateY: -105, zIndex: 2 }
      default:
        return { opacity: 0 }
    }
  },
  center: ({ dir, t, reduced }) => {
    const d = reduced ? 0.25 : t.duration / 1000
    switch (reduced ? 'fade' : t.type) {
      case 'none':
        return { opacity: 1, x: 0, scale: 1, transition: { duration: 0 } }
      case 'slide':
        return { opacity: 1, x: 0, transition: { duration: d, ease: EASE } }
      case 'zoom':
        return { opacity: 1, scale: 1, transition: { duration: d, ease: EASE } }
      case 'pageTurn':
        return dir > 0
          ? { opacity: 1, rotateY: 0, zIndex: 0, transition: { duration: 0 } }
          : { opacity: 1, rotateY: 0, zIndex: 2, transition: { duration: d, ease: [0.4, 0, 0.2, 1] } }
      default:
        return { opacity: 1, transition: { duration: d, ease: 'easeInOut' } }
    }
  },
  exit: ({ dir, t, reduced }) => {
    const d = reduced ? 0.25 : t.duration / 1000
    switch (reduced ? 'fade' : t.type) {
      case 'none':
        return { opacity: 0, transition: { duration: 0 } }
      case 'slide':
        return { opacity: 0, x: `${-dir * 22}%`, transition: { duration: d * 0.8, ease: EASE } }
      case 'zoom':
        return { opacity: 0, scale: 0.985, transition: { duration: d * 0.7, ease: 'easeIn' } }
      case 'pageTurn':
        return dir > 0
          ? { rotateY: -105, zIndex: 2, transition: { duration: d, ease: [0.4, 0, 0.2, 1] } }
          : { opacity: 0.999, zIndex: 0, transition: { duration: d } }
      default:
        return { opacity: 0, transition: { duration: d, ease: 'easeInOut' } }
    }
  },
}
