// 임시 효과음 생성기 (WAV, 모노 22.05kHz)
// 실제 효과음/배경음악이 준비되면 public/assets/sound 의 파일을 교체하거나
// story.json 의 경로만 바꾸면 됩니다.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'sound')
mkdirSync(OUT, { recursive: true })
const SR = 22050

let s = 3
const rnd = () => {
  s = (s * 16807) % 2147483647
  return (s - 1) / 2147483646 * 2 - 1
}

function wav(name, samples) {
  const data = Buffer.alloc(samples.length * 2)
  samples.forEach((v, i) => data.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767 | 0, i * 2))
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8)
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34)
  h.write('data', 36); h.writeUInt32LE(data.length, 40)
  writeFileSync(join(OUT, name), Buffer.concat([h, data]))
}

// 종이 바스락: 대역 제한 노이즈 + 엔벨로프
function rustle(dur, { lp = 0.25, hp = 0.02, gain = 0.5, env }) {
  const n = Math.floor(dur * SR)
  const out = new Array(n)
  let l = 0, hpl = 0
  for (let i = 0; i < n; i++) {
    const t = i / n
    l += lp * (rnd() - l)
    hpl += hp * (l - hpl)
    out[i] = (l - hpl) * gain * env(t, i)
  }
  return out
}

wav('page-turn.wav', rustle(0.42, {
  lp: 0.35, gain: 1.6,
  env: (t) => Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 1.5 * (0.7 + 0.3 * Math.sin(t * 40)),
}))

wav('envelope-open.wav', rustle(0.9, {
  lp: 0.22, gain: 1.4,
  env: (t) => Math.sin(Math.PI * t) * (0.55 + 0.45 * Math.abs(Math.sin(t * 22))),
}))

wav('letter-slide.wav', rustle(0.6, {
  lp: 0.12, hp: 0.01, gain: 1.8,
  env: (t) => Math.sin(Math.PI * t) ** 2,
}))

// 짧은 톡 소리 (터치 장면)
{
  const n = Math.floor(0.18 * SR)
  const out = []
  for (let i = 0; i < n; i++) {
    const t = i / SR
    out.push(Math.sin(2 * Math.PI * (660 - 900 * t) * t) * Math.exp(-t * 28) * 0.35)
  }
  wav('pop.wav', out)
}

// 오르골풍 배경음 (8초 루프)
{
  const dur = 8
  const n = dur * SR
  const out = new Float32Array(n)
  const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33]
  const step = dur / notes.length
  notes.forEach((f, k) => {
    const start = Math.floor(k * step * SR)
    for (let i = 0; i < SR * 1.6 && start + i < n; i++) {
      const t = i / SR
      const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * 3.2) * 0.12
      out[start + i] += v
    }
  })
  wav('bgm.wav', Array.from(out))
}

// 합류 순간의 작은 차임
{
  const n = Math.floor(2.2 * SR)
  const out = new Float32Array(n)
  ;[659.25, 783.99, 987.77, 1318.5].forEach((f, k) => {
    const st = Math.floor(k * 0.18 * SR)
    for (let i = 0; st + i < n; i++) {
      const t = i / SR
      out[st + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.4) * 0.12
    }
  })
  wav('merge.wav', Array.from(out))
}

console.log('임시 효과음 생성 → public/assets/sound/')
