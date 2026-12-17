// story.json 을 정리한 뒤 화면 로직이 쓰는 타입들

export interface Anim {
  type: string
  duration?: number
  delay?: number
  from?: string | number
  to?: number
  distance?: number
  amplitude?: number
  rotate?: number
  angle?: number
  origin?: string
  repeatDelay?: number
  repeat?: number
  burst?: number
  double?: boolean
}

export interface SoundRef {
  src: string
  volume?: number
}

export interface TapConfig {
  effect: string
  swap?: string
  sound: SoundRef | null
}

export interface EnvelopeParts {
  back: string
  flap: string
  front: string
}

export type LayerKind = 'image' | 'text' | 'frames' | 'envelope'

export interface Layer {
  id: string
  kind: LayerKind
  src?: string
  text?: string
  frames?: string[]
  fps?: number
  loop?: boolean
  envelope?: EnvelopeParts | null
  x: number
  y: number
  width: number
  height?: number | null
  z: number
  step: number
  hideAt?: number
  exit: string
  exitOrigin?: string
  animation: Anim[]
  sound: SoundRef | null
  tap?: TapConfig
  alt?: string
  role?: 'cat' | 'dog'
  size?: number
  align?: string
  font?: string
  color?: string
  base?: boolean
}

export interface Caption {
  content: string
  position: 'below' | 'above' | 'over'
  style: string
  step: number
  hideAt?: number
  slot?: string
  animation: Anim[]
  x?: number
  y?: number
  width?: number
  size?: number
  align?: string
  font?: string
  color?: string
  z?: number
}

export type TransitionType = 'fade' | 'pageTurn' | 'slide' | 'zoom' | 'none'
export interface Transition {
  type: TransitionType
  duration: number
}

export interface Advance {
  type: 'tap' | 'hotspot' | 'auto' | 'none'
  target?: string
  hint?: string
  autoNext?: number | null
  delay?: number
}

export interface Panels {
  rows: number[] // 줄마다 몇 컷씩 놓을지
  gap: number
  items: Layer[]
}

export interface LetterConfig {
  foldLabel?: string
  image?: string | null
  alt?: string
  font?: 'hand' | 'serif' | 'sans'
  fontSize?: number
  paper?: string
  lined?: boolean
  maxWidth?: number
  color?: string
  align?: string
  greeting?: string
  body?: string | string[]
  closing?: string
  signature?: string
  date?: string
}

export interface LetterIntro {
  sceneId: string // 봉투가 놓여 있던 장면 (보통 writingScene)
  layerId: string // 그 장면 속 봉투 레이어
  duration: number
}

export interface MergeTiming {
  hold: number
  dividerFade: number
  fadeOut: number
}

export type SceneType = 'illustration' | 'animated' | 'interactive' | 'merge' | 'writing' | 'letter' | 'ending' | 'outro'

export interface OutroConfig {
  hearts: number
  text?: string | null
  bigHeartDelay: number
}

export interface Scene {
  id: string
  type: SceneType
  background: string
  transition: Transition
  image: string | null
  imageAnimation: Anim[]
  aspect: number | null
  layers: Layer[]
  panels: Panels | null
  captions: Caption[]
  sound: SoundRef | null
  advance: Advance
  maxStep: number
  lock: number // 장면에 들어온 뒤 입력을 잠그는 시간(ms)
  padding?: number
  merge?: MergeTiming
  envelope?: EnvelopeParts | null
  letter?: LetterConfig | null
  intro?: LetterIntro | null
  restart?: string | null
  restartDelay?: number
  fill?: number // 화면에서 그림이 차지하는 비율(0~1). 전신샷은 작게, 클로즈업은 1
  outro?: OutroConfig | null
  hint?: string
  alt?: string
}

export interface Track {
  key: 'cat' | 'dog'
  title: string
  background: string
  doneText: string
  waitText: string
  scenes: Scene[]
}

export interface Meta {
  title: string
  lang: string
  background: string
  transition: Transition
  preloadAhead: number
  padding: number
  splitPadding: number
  maxFrameWidth: number
  progress: boolean
  startHint: string
  fullShotFill: number
  closeShotPadding: number
  restartLabel: string
}

export interface Sounds {
  bgm: SoundRef | null
  pageTurn: SoundRef | null
  envelopeOpen: SoundRef | null
  letterSlide: SoundRef | null
  merge: SoundRef | null
  pageTurnOn: 'all' | 'pageTurn'
  startMuted: boolean
}

export interface Story {
  meta: Meta
  sounds: Sounds
  cat: Track
  dog: Track
  main: Scene[] // 합류 이후 하나의 화면에서 이어지는 장면들
  allScenes: Scene[]
}

export type LetterPhase = 'intro' | 'closed' | 'opening' | 'rising' | 'unfolding' | 'reading'
