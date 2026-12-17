// Web Audio 기반 사운드 매니저
// - 사용자의 첫 터치 전에는 아무 소리도 내지 않습니다 (unlock 이후에만 재생).
// - iOS Safari 는 HTMLAudio 의 volume 을 무시하므로 GainNode 로 음량을 조절합니다.
// - 음소거 상태는 localStorage 에 기억합니다.

import type { SoundRef } from '../types.ts'

const STORE_KEY = 'letter-book:muted'

type Listener = (muted: boolean) => void

class SoundManager {
  ctx: AudioContext | null = null
  master: GainNode | null = null
  buffers = new Map<string, Promise<AudioBuffer | null>>()
  bgmNode: AudioBufferSourceNode | null = null
  bgmGain: GainNode | null = null
  bgm: SoundRef | null = null
  unlocked = false
  listeners = new Set<Listener>()
  muted: boolean | null

  constructor() {
    let stored: string | null = null
    try { stored = localStorage.getItem(STORE_KEY) } catch { /* private mode */ }
    this.muted = stored == null ? null : stored === '1'
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return
      if (document.hidden) this.ctx.suspend?.()
      else if (this.unlocked && !this.muted) this.ctx.resume?.()
    })
  }

  configure({ bgm, startMuted }: { bgm: SoundRef | null; startMuted: boolean }) {
    this.bgm = bgm
    if (this.muted == null) this.muted = !!startMuted
    this.emit()
  }

  get available() {
    return !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext)
  }

  // 반드시 사용자 제스처(터치/클릭/키) 안에서 호출됩니다.
  unlock() {
    if (this.unlocked || !this.available) return
    const AC: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    this.ctx = new AC()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 1
    this.master.connect(this.ctx.destination)
    // iOS 의 잠금 해제용 무음 버퍼
    const b = this.ctx.createBuffer(1, 1, 22050)
    const s = this.ctx.createBufferSource()
    s.buffer = b
    s.connect(this.master)
    s.start(0)
    this.ctx.resume?.()
    this.unlocked = true
    this.startBgm()
  }

  load(src: string): Promise<AudioBuffer | null> {
    const ctx = this.ctx
    if (!src || !ctx) return Promise.resolve(null)
    const hit = this.buffers.get(src)
    if (hit) return hit
    const p = fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.arrayBuffer()
      })
      .then((ab) => new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .catch((e) => {
        console.warn('[letter-book] 사운드를 불러오지 못했습니다:', src, e)
        return null
      })
    this.buffers.set(src, p)
    return p
  }

  preload(srcs: string[]) {
    if (!this.ctx) return
    srcs.forEach((s) => this.load(s))
  }

  async play(sound?: SoundRef | null) {
    if (!sound?.src || !this.unlocked || this.muted) return
    const buf = await this.load(sound.src)
    if (!buf || this.muted || !this.ctx || !this.master) return
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const g = this.ctx.createGain()
    g.gain.value = sound.volume ?? 0.7
    src.connect(g).connect(this.master)
    src.start(0)
  }

  async startBgm() {
    if (!this.bgm?.src || !this.unlocked || this.bgmNode) return
    const buf = await this.load(this.bgm.src)
    if (!buf || this.bgmNode || !this.ctx || !this.master) return
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    this.bgmGain = this.ctx.createGain()
    const vol = this.bgm.volume ?? 0.35
    const now = this.ctx.currentTime
    this.bgmGain.gain.setValueAtTime(0, now)
    this.bgmGain.gain.linearRampToValueAtTime(vol, now + 2.5)
    src.connect(this.bgmGain).connect(this.master)
    src.start(0)
    this.bgmNode = src
  }

  setMuted(m: boolean) {
    this.muted = m
    try { localStorage.setItem(STORE_KEY, m ? '1' : '0') } catch { /* ignore */ }
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.setValueAtTime(this.master.gain.value, now)
      this.master.gain.linearRampToValueAtTime(m ? 0 : 1, now + 0.3)
      if (!m) this.ctx.resume?.()
    }
    this.emit()
  }

  toggle() {
    this.setMuted(!this.muted)
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  emit() {
    this.listeners.forEach((fn) => fn(!!this.muted))
  }
}

export const sound = new SoundManager()
