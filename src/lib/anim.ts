// 애니메이션 정의
// 손그림 감성을 해치지 않도록 모든 움직임은 느리고 작게 잡았습니다.
import type { Variants, Transition as FmTransition, TargetAndTransition } from 'framer-motion'
import type { Anim, Transition } from '../types.ts'

const ENTER = ['fade', 'slide', 'zoomIn', 'wipe', 'write', 'sequential', 'none']
const LOOP = ['floating', 'sway', 'zoom', 'nod', 'scribble', 'breathe', 'eager', 'react', 'blink', 'twitch', 'wag', 'tilt']
export const EASE = [0.22, 0.61, 0.36, 1] as const
const sec = (ms: number | undefined, d: number) => (ms ?? d) / 1000

export function splitAnimations(list: Anim[], step = 0) {
  const enter: Anim = list.find((a) => ENTER.includes(a.type)) || { type: step > 0 ? 'fade' : 'none' }
  const loops = list.filter((a) => LOOP.includes(a.type))
  return { enter, loops }
}

// 레이어 바깥 상자: 등장(shown) / 등장 전(hidden) / 퇴장(gone)
export function enterVariants(a: Anim, reduced: boolean, exit = 'fade', exitOrigin?: string): Variants {
  const delay = sec(a.delay, 0)
  const hideT = { duration: 0.25, ease: 'easeOut' } as const
  const gone: TargetAndTransition =
    exit === 'fold' && !reduced
      ? {
          scaleY: [1, 0.34, 0.34],
          scaleX: [1, 1, 0.55],
          opacity: [1, 1, 0],
          transformOrigin: exitOrigin || '50% 50%',
          transition: { duration: 1.3, times: [0, 0.5, 1], ease: 'easeInOut' },
        }
      : exit === 'none'
        ? { opacity: 0, transition: { duration: 0 } }
        : exit === 'slowFade' // 천천히 사라짐 (예: 눈을 감는 장면)
          ? { opacity: 0, transition: { duration: reduced ? 0.25 : 1.8, ease: [0.4, 0, 0.2, 1] } }
        : { opacity: 0, transition: { duration: reduced ? 0.25 : 0.7, ease: 'easeInOut' } }

  if (reduced && a.type !== 'none') {
    return {
      hidden: { opacity: 0, transition: hideT },
      shown: { opacity: 1, transition: { duration: 0.3, delay: Math.min(delay, 0.3) } },
      gone,
    }
  }
  const v = (hidden: TargetAndTransition, shown: TargetAndTransition): Variants => ({ hidden, shown, gone })
  switch (a.type) {
    case 'none':
      return v({ opacity: 0, transition: { duration: 0 } }, { opacity: 1, transition: { duration: 0, delay } })
    case 'sequential':
      return v(
        { opacity: 0, y: a.distance ?? 10, transition: hideT },
        { opacity: 1, y: 0, transition: { duration: sec(a.duration, 700), delay, ease: EASE } },
      )
    case 'slide': {
      const d = a.distance ?? 14 // 자기 크기의 %
      const from = String(a.from || 'right')
      const off =
        ({ left: { x: `-${d}%` }, right: { x: `${d}%` }, top: { y: `-${d}%` }, bottom: { y: `${d}%` } } as Record<string, object>)[from] ||
        { x: `${d}%` }
      return v(
        { opacity: 0, ...off, transition: hideT },
        { opacity: 1, x: 0, y: 0, transition: { duration: sec(a.duration, 900), delay, ease: EASE } },
      )
    }
    case 'zoomIn':
      return v(
        { opacity: 0, scale: typeof a.from === 'number' ? a.from : 0.94, transition: hideT },
        { opacity: 1, scale: 1, transition: { duration: sec(a.duration, 700), delay, ease: EASE } },
      )
    case 'wipe':
    case 'write': {
      const from = String(a.from || 'left')
      const start = (
        { left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)', top: 'inset(0% 0% 100% 0%)', bottom: 'inset(100% 0% 0% 0%)' } as Record<string, string>
      )[from]
      const write = a.type === 'write'
      return v(
        { opacity: 0, clipPath: start, transition: hideT },
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          transition: {
            duration: sec(a.duration, write ? 2800 : 1400),
            delay,
            ease: write ? 'linear' : 'easeInOut',
            opacity: { duration: 0.01, delay },
          },
        },
      )
    }
    case 'fade':
    default:
      return v(
        { opacity: 0, transition: hideT },
        { opacity: 1, transition: { duration: sec(a.duration, 800), delay, ease: 'easeOut' } },
      )
  }
}

// 레이어 안쪽 상자: 반복되는 미세한 움직임 / 천천히 확대
// fw = 프레임 너비(px). 흔들림 폭을 화면 크기에 비례시키기 위해 씁니다.
export function loopMotion(loops: Anim[], fw: number, reduced: boolean) {
  const empty = { initial: false as const, animate: {} as TargetAndTransition, style: {} as Record<string, string> }
  if (!loops.length || reduced) return empty
  const animate: Record<string, unknown> = {}
  const transition: Record<string, FmTransition> = {}
  const style: Record<string, string> = {}
  const initial: Record<string, number> = {}
  for (const a of loops) {
    const delay = sec(a.delay, 0)
    const px = (pct: number) => (pct / 100) * fw
    if (a.type === 'breathe') {
      const amount = Math.min(0.012, Math.max(0, (a.amplitude ?? 0.65) / 100));
      animate.scaleY = [1, 1 + amount, 1, 1];
      transition.scaleY = { duration: sec(a.duration, 5200), times: [0, 0.42, 0.86, 1], repeat: a.repeat ?? Infinity, repeatDelay: sec(a.repeatDelay, 600), ease: 'easeInOut', delay };
      style.transformOrigin = a.origin || '50% 95%';
    } else if (a.type === 'eager') {
      const amp = Math.min(5, px(a.amplitude ?? 0.7));
      animate.y = [0, -amp, 0, -amp * 0.65, 0];
      transition.y = { duration: sec(a.duration, 1200), times: [0, 0.24, 0.5, 0.72, 1], repeat: a.repeat ?? 0, repeatDelay: sec(a.repeatDelay, 3000), ease: 'easeInOut', delay };
    } else if (a.type === 'react') {
      const angle = a.angle ?? 1.1;
      animate.rotate = [0, -angle, angle * 0.35, 0];
      transition.rotate = { duration: sec(a.duration, 1300), times: [0, 0.3, 0.65, 1], repeat: a.repeat ?? 0, repeatDelay: sec(a.repeatDelay, 3500), ease: 'easeInOut', delay };
      style.transformOrigin = a.origin || '50% 85%';
    } else if (a.type === 'floating') {
      const amp = px(a.amplitude ?? 0.6)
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
    } else if (a.type === 'nod') {
      // 고개를 천천히 숙였다가 드는 움직임. origin 은 목 위치.
      const r = a.angle ?? 7
      animate.rotate = [0, r, r, 0]
      transition.rotate = {
        duration: sec(a.duration, 2600),
        times: [0, 0.35, 0.75, 1],
        repeat: Infinity,
        repeatDelay: sec(a.repeatDelay, 1400),
        ease: 'easeInOut',
        delay,
      }
      style.transformOrigin = a.origin || '50% 60%'
    } else if (a.type === 'scribble') {
      // 연필 끝의 작은 움직임. angle 을 주면 origin(손목)을 축으로 살짝 흔듭니다.
      // repeat 로 횟수를 정하면 그만큼 움직이고 멈춥니다.
      const repeat = a.repeat ?? Infinity
      const rd = sec(a.repeatDelay, 0)
      // burst: 한 번 움직일 때 끄적이는 횟수
      const burst = Math.max(1, a.burst ?? 1)
      if (a.angle) {
        const r = a.angle
        const one = [-r, r * 0.5, -r * 0.8, r * 0.3]
        animate.rotate = [0, ...Array.from({ length: burst }, () => one).flat(), 0]
        transition.rotate = { duration: sec(a.duration, 900), repeat, repeatDelay: rd, ease: 'easeInOut', delay }
        style.transformOrigin = a.origin || '10% 50%'
      } else {
        const amp = px(a.amplitude ?? 0.5)
        animate.x = [0, amp, -amp * 0.4, amp * 0.8, 0]
        animate.y = [0, -amp * 0.3, amp * 0.2, -amp * 0.2, 0]
        transition.x = { duration: sec(a.duration, 900), repeat, repeatDelay: rd, ease: 'easeInOut', delay }
        transition.y = { duration: sec(a.duration, 900), repeat, repeatDelay: rd, ease: 'easeInOut', delay }
      }
    } else if (a.type === 'blink') {
      // 눈 감은 조각 그림을 아주 잠깐 보였다 숨겨 깜빡임을 만듭니다. double 이면 두 번 연달아.
      const once = [0, 1, 1, 0]
      animate.opacity = a.double ? [...once, 0, 1, 1, 0] : once
      initial.opacity = 0
      transition.opacity = {
        duration: sec(a.duration, a.double ? 520 : 240),
        times: a.double ? [0, 0.1, 0.32, 0.42, 0.58, 0.68, 0.9, 1] : [0, 0.22, 0.62, 1],
        repeat: a.repeat ?? Infinity,
        repeatDelay: sec(a.repeatDelay, 4200),
        ease: 'linear',
        delay,
      }
    } else if (a.type === 'twitch') {
      // 귀를 한 번 톡 움직임
      const r = a.angle ?? 8
      animate.rotate = [0, r, -r * 0.35, r * 0.5, 0]
      transition.rotate = { duration: sec(a.duration, 520), times: [0, 0.2, 0.5, 0.75, 1], repeat: a.repeat ?? 0, repeatDelay: sec(a.repeatDelay, 3000), ease: 'easeInOut', delay }
      style.transformOrigin = a.origin || '50% 100%'
    } else if (a.type === 'wag') {
      // 꼬리 흔들기: 몇 번 살랑이고 잠깐 쉼
      const r = a.angle ?? 9
      const n = Math.max(1, a.burst ?? 3)
      animate.rotate = [0, ...Array.from({ length: n }, () => [r, -r * 0.55]).flat(), 0]
      transition.rotate = { duration: sec(a.duration, 300 * n + 150), repeat: a.repeat ?? Infinity, repeatDelay: sec(a.repeatDelay, 900), ease: 'easeInOut', delay }
      style.transformOrigin = a.origin || '0% 100%'
    } else if (a.type === 'tilt') {
      // 고개를 살짝 갸웃했다가 돌아옴
      const r = a.angle ?? 4
      animate.rotate = [0, r, r, 0]
      transition.rotate = { duration: sec(a.duration, 2600), times: [0, 0.22, 0.78, 1], repeat: a.repeat ?? 0, repeatDelay: sec(a.repeatDelay, 3000), ease: 'easeInOut', delay }
      style.transformOrigin = a.origin || '50% 100%'
    } else if (a.type === 'zoom') {
      initial.scale = typeof a.from === 'number' ? a.from : 1
      animate.scale = a.to ?? 1.12
      transition.scale = { duration: sec(a.duration, 9000), ease: [0.25, 0.1, 0.25, 1], delay }
      style.transformOrigin = a.origin || '50% 50%'
    }
  }
  // Explicit starting values allow keyframe loops to run on first mount.
  for (const [key, frames] of Object.entries(animate)) {
    if (!(key in initial) && Array.isArray(frames)) initial[key] = frames[0] as number
  }
  return {
    initial: Object.keys(initial).length ? initial : (false as const),
    animate: { ...animate, transition } as TargetAndTransition,
    style,
  }
}

export const hasZoom = (loops: Anim[]) => loops.some((a) => a.type === 'zoom')

// 장면 전환
export interface SceneCustom {
  dir: number
  t: Transition
  reduced: boolean
}

export const sceneVariants: Variants = {
  enter: ({ dir, t, reduced }: SceneCustom) => {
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
  center: ({ dir, t, reduced }: SceneCustom) => {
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
  exit: ({ dir, t, reduced }: SceneCustom) => {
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
