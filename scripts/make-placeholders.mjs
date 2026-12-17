// 임시 삽화 생성기
// 실제 삽화가 준비되기 전까지 쓸 "연필 스케치풍" SVG를 public/assets/placeholder 에 만듭니다.
// 실행: npm run placeholders
// 실제 그림으로 교체하면 이 스크립트는 더 이상 필요 없습니다.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'placeholder')
mkdirSync(OUT, { recursive: true })

// ---------- 시드 난수 ----------
let seed = 7
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const jit = (a) => (rand() * 2 - 1) * a

// ---------- 스케치 선 ----------
function samplePoly(pts, closed, step = 14) {
  const out = []
  const list = closed ? [...pts, pts[0]] : pts
  for (let i = 0; i < list.length - 1; i++) {
    const [x1, y1] = list[i]
    const [x2, y2] = list[i + 1]
    const len = Math.hypot(x2 - x1, y2 - y1)
    const n = Math.max(1, Math.round(len / step))
    for (let k = 0; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n])
  }
  out.push(list[list.length - 1])
  return out
}

function smooth(pts) {
  if (pts.length < 3) return `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')}`
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

function stroke(pts, { w = 3, amp = 1.6, double = true, color = '#1d1b19', fill = 'none' } = {}) {
  const a = pts.map(([x, y]) => [x + jit(amp), y + jit(amp)])
  let s = `<path d="${smooth(a)}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`
  if (double) {
    const b = pts.map(([x, y]) => [x + jit(amp * 1.4), y + jit(amp * 1.4)])
    s += `<path d="${smooth(b)}" fill="none" stroke="${color}" stroke-width="${(w * 0.45).toFixed(2)}" stroke-linecap="round" opacity="0.45"/>`
  }
  return s
}

const line = (x1, y1, x2, y2, o) => stroke(samplePoly([[x1, y1], [x2, y2]], false), o)
const poly = (pts, closed = true, o) => stroke(samplePoly(pts, closed), o)
const curve = (pts, o) => stroke(samplePoly(pts, false, 10), o)
function ellipse(cx, cy, rx, ry, o = {}, a0 = 0, a1 = Math.PI * 2) {
  const n = Math.max(16, Math.round(((rx + ry) * Math.abs(a1 - a0)) / 22))
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry])
  }
  return stroke(pts, o)
}
function hatch(x, y, w, h, gap = 14, o = {}) {
  let s = ''
  for (let d = -h; d < w; d += gap) {
    const x1 = Math.max(x, x + d)
    const y1 = y + Math.max(0, -d)
    const x2 = Math.min(x + w, x + d + h)
    const y2 = y + Math.min(h, w - d)
    if (x2 > x1) s += line(x1, y1 + 0, x2, y2 - 0, { w: 1.4, amp: 0.8, double: false, color: '#3a3733', ...o })
  }
  return s
}
const dot = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d1b19"/>`

// ---------- 공통 모티프 ----------
function cat(x, y, s = 1, { awake = true, flip = false } = {}) {
  const T = (px, py) => [x + (flip ? -px : px) * s, y + py * s]
  const P = (arr) => arr.map(([a, b]) => T(a, b))
  let g = ''
  // 몸통
  g += curve(P([[-40, 0], [-78, 60], [-92, 150], [-70, 220], [0, 236], [70, 220], [92, 150], [78, 60], [40, 0]]), { w: 3.2 })
  // 꼬리
  g += curve(P([[70, 220], [130, 216], [160, 180], [150, 140], [128, 150]]), { w: 3 })
  // 앞발
  g += curve(P([[-26, 150], [-30, 236]]), { w: 2.4 })
  g += curve(P([[26, 150], [30, 236]]), { w: 2.4 })
  // 머리
  const [hx, hy] = T(0, -40)
  g += ellipse(hx, hy, 70 * s, 58 * s, { w: 3.2 })
  // 귀
  g += poly(P([[-58, -72], [-52, -128], [-18, -92]]), false, { w: 3 })
  g += poly(P([[58, -72], [52, -128], [18, -92]]), false, { w: 3 })
  // 얼굴
  if (awake) {
    g += dot(...T(-24, -46), 6 * s) + dot(...T(24, -46), 6 * s)
  } else {
    g += curve(P([[-36, -46], [-24, -40], [-12, -46]]), { w: 2.2 }) + curve(P([[12, -46], [24, -40], [36, -46]]), { w: 2.2 })
  }
  g += poly(P([[-6, -26], [6, -26], [0, -20]]), true, { w: 2 })
  g += curve(P([[0, -20], [-8, -12], [-16, -14]]), { w: 1.8 }) + curve(P([[0, -20], [8, -12], [16, -14]]), { w: 1.8 })
  for (const k of [-1, 1]) {
    g += line(...T(k * 30, -22), ...T(k * 96, -32), { w: 1.4, double: false })
    g += line(...T(k * 30, -16), ...T(k * 98, -12), { w: 1.4, double: false })
  }
  return g
}

function sleepingCat(x, y, s = 1) {
  const T = (px, py) => [x + px * s, y + py * s]
  const P = (arr) => arr.map(([a, b]) => T(a, b))
  let g = ''
  g += curve(P([[-150, 40], [-160, -20], [-110, -70], [-10, -86], [90, -70], [150, -20], [150, 40], [60, 52], [-60, 52], [-150, 40]]), { w: 3.2 })
  g += curve(P([[150, 30], [190, 40], [200, 70], [150, 78], [40, 70]]), { w: 3 })
  const [hx, hy] = T(-110, 0)
  g += ellipse(hx, hy, 62 * s, 50 * s, { w: 3.2 })
  g += poly(P([[-160, -30], [-170, -80], [-132, -48]]), false, { w: 3 })
  g += poly(P([[-88, -46], [-70, -88], [-62, -36]]), false, { w: 3 })
  g += curve(P([[-142, 2], [-132, 8], [-122, 2]]), { w: 2.2 }) + curve(P([[-102, 2], [-92, 8], [-82, 2]]), { w: 2.2 })
  g += poly(P([[-116, 20], [-104, 20], [-110, 26]]), true, { w: 2 })
  g += `<text x="${x + 10 * s}" y="${y - 120 * s}" font-family="Georgia, serif" font-size="${34 * s}" fill="#1d1b19" opacity="0.75">z z z</text>`
  return g
}

function envelopeShape(x, y, w, h) {
  return poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, { w: 3 }) +
    poly([[x, y], [x + w / 2, y + h * 0.58], [x + w, y]], false, { w: 2.6 }) +
    line(x, y + h, x + w * 0.4, y + h * 0.48, { w: 2 }) +
    line(x + w, y + h, x + w * 0.6, y + h * 0.48, { w: 2 })
}

function star(x, y, r = 10) {
  return line(x - r, y, x + r, y, { w: 1.8, double: false }) + line(x, y - r, x, y + r, { w: 1.8, double: false })
}

function label(w, h, name) {
  return `<text x="${w - 18}" y="${h - 16}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="${Math.max(14, w / 70)}" fill="#9a958e">임시 · ${name} · ${w}×${h}</text>`
}

function svg(name, w, h, body, { paper = true, tag = true } = {}) {
  const bg = paper ? `<rect width="${w}" height="${h}" fill="#ffffff"/>` : ''
  const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg}${body}${tag ? label(w, h, name) : ''}</svg>\n`
  writeFileSync(join(OUT, `${name}.svg`), out)
  return name
}

function frame(w, h, m = 24) {
  return poly([[m, m], [w - m, m], [w - m, h - m], [m, h - m]], true, { w: 3.4, amp: 2.2 })
}

// ---------- 개 (나) ----------
function dog(x, y, s = 1, { mood = 'happy', flip = false, tongue = false } = {}) {
  const T = (px, py) => [x + (flip ? -px : px) * s, y + py * s]
  const P = (arr) => arr.map(([a, b]) => T(a, b))
  let g = ''
  // 몸통 (앉은 자세)
  g += curve(P([[-46, 10], [-86, 80], [-96, 170], [-74, 236], [0, 246], [74, 236], [96, 170], [86, 80], [46, 10]]), { w: 3.2 })
  // 꼬리
  g += curve(P([[80, 220], [130, 200], [150, 150], [140, 120]]), { w: 3 })
  // 앞다리
  g += curve(P([[-28, 140], [-32, 246]]), { w: 2.4 }) + curve(P([[28, 140], [32, 246]]), { w: 2.4 })
  // 목걸이
  g += curve(P([[-44, 20], [0, 34], [44, 20]]), { w: 2.6 })
  // 머리
  const [hx, hy] = T(0, -46)
  g += ellipse(hx, hy, 74 * s, 64 * s, { w: 3.2 })
  // 늘어진 귀
  g += curve(P([[-56, -90], [-100, -80], [-112, -20], [-86, 10], [-66, -30]]), { w: 3 })
  g += curve(P([[56, -90], [100, -80], [112, -20], [86, 10], [66, -30]]), { w: 3 })
  // 주둥이
  const [mx, my] = T(0, -16)
  g += ellipse(mx, my, 34 * s, 24 * s, { w: 2.4 })
  g += `<ellipse cx="${T(0, -30)[0]}" cy="${T(0, -30)[1]}" rx="${11 * s}" ry="${8 * s}" fill="#1d1b19"/>`
  g += curve(P([[0, -22], [0, -8]]), { w: 2 })
  // 눈
  if (mood === 'sad') {
    g += curve(P([[-38, -66], [-26, -58], [-14, -60]]), { w: 2.2 }) + curve(P([[14, -60], [26, -58], [38, -66]]), { w: 2.2 })
    g += dot(...T(-26, -50), 6 * s) + dot(...T(26, -50), 6 * s)
  } else if (mood === 'calm') {
    g += curve(P([[-36, -54], [-26, -48], [-16, -54]]), { w: 2.2 }) + curve(P([[16, -54], [26, -48], [36, -54]]), { w: 2.2 })
  } else {
    g += dot(...T(-26, -54), 7 * s) + dot(...T(26, -54), 7 * s)
  }
  g += curve(P([[-14, -6], [-6, 0], [0, -8], [6, 0], [14, -6]]), { w: 2 })
  if (tongue) g += curve(P([[-6, -2], [-8, 16], [0, 22], [8, 16], [6, -2]]), { w: 2 })
  return g
}

function heart(cx, cy, r, o = {}) {
  const pts = []
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2
    const hx = 16 * Math.sin(t) ** 3
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    pts.push([cx + (hx * r) / 16, cy + (hy * r) / 16])
  }
  return stroke(pts, { w: 2.8, ...o })
}

const say = (x, y, t, size = 54, o = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia, 'Apple SD Gothic Neo', serif" font-style="italic" font-size="${size}" fill="#1d1b19" ${o}>${t}</text>`
const floor = (w, h, y) => line(24, y, w - 24, y, { w: 2.6 }) + hatch(30, y + 10, w - 60, h - y - 40, 24)
const sun = (x, y, r = 50) => {
  let g = ellipse(x, y, r, r, { w: 2.6 })
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    g += line(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.7, { w: 2, double: false })
  }
  return g
}
const moon = (x, y, r = 46) => ellipse(x, y, r, r, { w: 2.6 }) + hatch(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, 10)
const bowl = (x, y, w = 160) => poly([[x - w / 2, y], [x + w / 2, y], [x + w * 0.38, y + 50], [x - w * 0.38, y + 50]], true, { w: 2.8 })
const clock = (x, y, r = 60, hh = -90, mm = 0) =>
  ellipse(x, y, r, r, { w: 2.8 }) +
  line(x, y, x + Math.cos((hh * Math.PI) / 180) * r * 0.5, y + Math.sin((hh * Math.PI) / 180) * r * 0.5, { w: 3 }) +
  line(x, y, x + Math.cos((mm * Math.PI) / 180 - Math.PI / 2) * r * 0.78, y + Math.sin((mm * Math.PI) / 180 - Math.PI / 2) * r * 0.78, { w: 2.2 })
const windowBox = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, { w: 3 }) + line(x + w / 2, y, x + w / 2, y + h, { w: 2 }) + line(x, y + h / 2, x + w, y + h / 2, { w: 2 })
const door = (x, y, w, h) => poly([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], false, { w: 3 }) + ellipse(x + w * 0.82, y + h * 0.55, 9, 9, { w: 2 })
const bed = (x, y, w) => poly([[x, y], [x + w, y], [x + w, y + 90], [x, y + 90]], true, { w: 3 }) + line(x + 20, y + 90, x + 20, y + 130, { w: 3 }) + line(x + w - 20, y + 90, x + w - 20, y + 130, { w: 3 })
const building = (x, y, w, h) => {
  let g = poly([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], false, { w: 2.6 })
  for (let yy = y + 30; yy < y + h - 40; yy += 60) for (let xx = x + 20; xx < x + w - 40; xx += 50) g += poly([[xx, yy], [xx + 24, yy], [xx + 24, yy + 30], [xx, yy + 30]], true, { w: 1.6, double: false })
  return g
}

// ---------- 장면들 ----------
const files = []
const W = 1200, H = 900

// 민호의 하루 (고양이) — 5컷
const catCuts = [
  ['cat-01', () => bed(250, 560, 700) + sleepingCat(560, 520, 1.1) + sun(1000, 170) + say(600, 170, '아침', 60)],
  ['cat-02', () => cat(600, 400, 1.25) + say(330, 240, '으-쓱', 64) + curve([[440, 300], [470, 270]], { w: 2.4 }) + curve([[760, 300], [730, 270]], { w: 2.4 })],
  ['cat-03', () => floor(W, H, 700) + cat(480, 420, 1.05) + bowl(760, 650) + say(760, 600, '...', 50)],
  ['cat-04', () => windowBox(380, 130, 440, 360) + moon(720, 230, 40) + floor(W, H, 720) + cat(600, 470, 1, { flip: true }) + say(600, 820, '창밖을 오래 보았다', 40)],
  ['cat-05', () => clock(300, 230, 80, -30, 300) + door(820, 220, 220, 480) + floor(W, H, 700) + cat(560, 430, 1.05) + say(300, 380, '언제 오지?', 44)],
]
catCuts.forEach(([n, f], i) => {
  seed = 200 + i * 7
  files.push(svg(n, W, H, frame(W, H) + f()))
})

// 나의 하루 (개) — 7컷 (고양이와 컷 수가 다릅니다)
const dogCuts = [
  ['dog-01', () => bed(220, 560, 760) + dog(600, 380, 0.9, { mood: 'calm' }) + clock(980, 220, 70, -60, 0) + say(980, 360, '따르릉', 46)],
  ['dog-02', () => poly([[760, 160], [1020, 160], [1020, 520], [760, 520]], true, { w: 3 }) + dog(420, 380, 1.05) + dog(890, 330, 0.55, { flip: true }) + say(420, 160, '세수 완료', 48)],
  ['dog-03', () => building(80, 200, 260, 500) + building(880, 140, 260, 560) + line(24, 700, 1176, 700, { w: 2.6 }) + dog(600, 420, 0.95) + say(600, 180, '출근길', 54)],
  ['dog-04', () => poly([[200, 560], [1000, 560]], false, { w: 3 }) + poly([[640, 420], [900, 420], [940, 560], [600, 560]], true, { w: 2.6 }) + dog(400, 300, 0.95, { mood: 'sad' }) + say(780, 300, '일, 일, 일', 46)],
  ['dog-05', () => floor(W, H, 700) + dog(470, 420, 0.95, { tongue: true }) + bowl(800, 650) + say(800, 580, '냠', 54)],
  ['dog-06', () => line(24, 700, 1176, 700, { w: 2.6 }) + moon(960, 200) + building(80, 260, 220, 440) + dog(620, 420, 0.95, { mood: 'calm' }) + say(620, 170, '퇴근길', 54)],
  ['dog-07', () => door(700, 180, 280, 520) + floor(W, H, 700) + dog(420, 420, 1, { tongue: true }) + say(840, 140, '다녀왔어!', 48)],
]
dogCuts.forEach(([n, f], i) => {
  seed = 400 + i * 7
  files.push(svg(n, W, H, frame(W, H) + f()))
})

// 합류 장면: 배경 + 고양이 + 개 (같은 캔버스 크기의 투명 레이어) + 하트
{
  const w = 1400, h = 1200
  seed = 601
  let bg = frame(w, h) + windowBox(520, 140, 360, 300) + moon(780, 230, 40) + floor(w, h, 880)
  bg += poly([[160, 880], [160, 660], [420, 660], [420, 880]], false, { w: 2.6 }) + line(160, 740, 420, 740, { w: 2 })
  files.push(svg('merge-bg', w, h, bg))
  seed = 607
  files.push(svg('merge-cat', w, h, cat(500, 610, 1.15, { flip: false }), { paper: false, tag: false }))
  seed = 611
  files.push(svg('merge-dog', w, h, dog(920, 600, 1.15, { tongue: true }), { paper: false, tag: false }))
  seed = 613
  files.push(svg('heart', 120, 110, heart(60, 58, 44), { paper: false, tag: false }))
}

// 함께하는 일상: 컷툰 페이지 A (4컷, 2×2)
{
  const w = 1000, h = 750
  const cuts = [
    () => cat(330, 330, 0.9) + dog(680, 320, 0.9, { flip: true }) + say(500, 120, '안녕', 52),
    () => cat(420, 330, 0.9) + dog(600, 320, 0.9, { flip: true }) + heart(510, 150, 40),
    () => floor(w, h, 600) + sleepingCat(400, 520, 0.8) + dog(700, 330, 0.85, { mood: 'calm' }),
    () => cat(330, 330, 0.9) + dog(680, 320, 0.9, { flip: true, tongue: true }) + heart(240, 140, 30) + heart(500, 110, 40) + heart(770, 150, 30),
  ]
  cuts.forEach((f, i) => {
    seed = 700 + i * 5
    files.push(svg(`shared-a${i + 1}`, w, h, frame(w, h, 16) + f()))
  })
}

// 산책: Single 모드 (한 장씩 교체)
{
  const cuts = [
    () => dog(520, 380, 1.1, { tongue: true }) + poly([[700, 520], [820, 420], [900, 460], [860, 560]], false, { w: 2.6 }) + say(900, 250, '산책 가자!', 60),
    () => cat(600, 380, 1.15) + say(600, 170, '...산책?', 56) + curve([[730, 280], [745, 310], [735, 330]], { w: 2 }),
    () => dog(600, 380, 1.15, { mood: 'sad' }) + say(600, 160, '가자아...', 56),
    () => cat(600, 380, 1.15) + say(600, 170, '(난처)', 52) + curve([[700, 280], [715, 310], [705, 330]], { w: 2 }) + curve([[480, 290], [470, 320]], { w: 2 }),
  ]
  cuts.forEach((f, i) => {
    seed = 800 + i * 5
    files.push(svg(`walk-${i + 1}`, W, H, frame(W, H) + f()))
  })
}

// 컷툰 페이지 B (넓은 컷 1 + 작은 컷 2)
{
  seed = 901
  files.push(svg('shared-b1', 1600, 700, frame(1600, 700, 16) + dog(500, 300, 0.9, { tongue: true }) + dog(800, 260, 0.9, { tongue: true }) + dog(1100, 300, 0.9, { tongue: true }) + say(800, 110, '산책! 산책! 산책!', 54)))
  seed = 907
  files.push(svg('shared-b2', 1000, 900, frame(1000, 900, 16) + cat(500, 380, 1) + curve([[640, 250], [655, 285], [645, 305]], { w: 2 }) + say(500, 820, '땀', 44)))
  seed = 911
  files.push(svg('shared-b3', 1000, 900, frame(1000, 900, 16) + cat(500, 380, 1) + say(500, 150, '...알았어', 56)))
}

// 편지를 쓰는 개 (모든 레이어가 같은 1200×1200 캔버스)
{
  const w = 1200, h = 1200
  seed = 1001
  let bg = frame(w, h) + windowBox(140, 140, 300, 260) + moon(360, 210, 36)
  bg += line(80, 820, 1120, 820, { w: 3.2 }) + line(160, 820, 160, 1120, { w: 3 }) + line(1040, 820, 1040, 1120, { w: 3 })
  bg += poly([[880, 820], [920, 640], [1000, 640], [960, 820]], false, { w: 2.4 }) + ellipse(960, 610, 70, 34, { w: 2.4 })
  files.push(svg('writing-bg', w, h, bg))
  seed = 1003
  // 몸통 (머리 없이)
  let body = curve([[540, 520], [470, 600], [450, 720], [470, 820]], { w: 3.2 }) + curve([[700, 520], [770, 600], [790, 720], [770, 820]], { w: 3.2 })
  body += curve([[560, 540], [620, 556], [680, 540]], { w: 2.6 })
  files.push(svg('writing-dog-body', w, h, body, { paper: false, tag: false }))
  seed = 1005
  // 머리 (고개 숙이기 레이어). 목 위치 ≈ (620, 520)
  let head = ''
  {
    const s = 1, x = 620, y = 420
    head += ellipse(x, y, 84 * s, 72 * s, { w: 3.2 })
    head += curve([[x - 62, y - 50], [x - 110, y - 40], [x - 124, y + 20], [x - 96, y + 56], [x - 74, y + 12]], { w: 3 })
    head += curve([[x + 62, y - 50], [x + 110, y - 40], [x + 124, y + 20], [x + 96, y + 56], [x + 74, y + 12]], { w: 3 })
    head += ellipse(x, y + 34, 38, 26, { w: 2.4 }) + `<ellipse cx="${x}" cy="${y + 20}" rx="12" ry="9" fill="#1d1b19"/>`
    head += curve([[x - 40, y - 4], [x - 28, y + 4], [x - 16, y - 4]], { w: 2.2 }) + curve([[x + 16, y - 4], [x + 28, y + 4], [x + 40, y - 4]], { w: 2.2 })
  }
  files.push(svg('writing-dog-head', w, h, head, { paper: false, tag: false }))
  // 앞발 + 연필 (프레임 3장)
  ;[0, 1, 2].forEach((k) => {
    seed = 1010 + k
    const dx = [0, 26, 52][k], dy = [0, -6, 2][k]
    let g = curve([[700, 600], [720, 700], [700 + dx, 790 + dy]], { w: 3 }) + ellipse(700 + dx, 798 + dy, 30, 18, { w: 2.6 })
    g += line(720 + dx, 800 + dy, 790 + dx, 720 + dy, { w: 3 }) + line(790 + dx, 720 + dy, 800 + dx, 710 + dy, { w: 4 })
    files.push(svg(`writing-paw-${k + 1}`, w, h, g, { paper: false, tag: false }))
  })
  seed = 1020
  files.push(svg('writing-paper', w, h, `<path d="M420 760 L800 760 L830 818 L400 818 Z" fill="#ffffff"/>` + poly([[420, 760], [800, 760], [830, 818], [400, 818]], true, { w: 2.4 }), { paper: false, tag: false }))
  seed = 1022
  let txt = ''
  for (let r = 0; r < 3; r++) {
    const y = 774 + r * 14
    const pts = []
    for (let x = 440; x < 770 - r * 40; x += 12) pts.push([x, y + Math.sin(x / 7) * 3])
    txt += stroke(pts, { w: 1.6, double: false, amp: 0.8 })
  }
  files.push(svg('writing-text', w, h, txt, { paper: false, tag: false }))
  seed = 1024
  files.push(svg('writing-folded', w, h, `<path d="M520 780 L700 780 L712 818 L508 818 Z" fill="#ffffff"/>` + poly([[520, 780], [700, 780], [712, 818], [508, 818]], true, { w: 2.4 }) + line(514, 799, 706, 799, { w: 1.4, double: false }), { paper: false, tag: false }))
}

// 편지봉투 (각 레이어 1000×640, 같은 크기로 겹쳐 씁니다)
{
  const w = 1000, h = 640
  seed = 101
  let back = `<rect x="40" y="40" width="920" height="560" fill="#ffffff"/>` + poly([[40, 40], [960, 40], [960, 600], [40, 600]], true, { w: 3.2 })
  back += hatch(50, 50, 900, 200, 16, { color: '#8d8780' })
  files.push(svg('envelope-back', w, h, back, { paper: false, tag: false }))
  seed = 103
  let front = `<path d="M40 600 L40 240 L500 430 L960 240 L960 600 Z" fill="#ffffff"/>`
  front += poly([[40, 240], [500, 430], [960, 240]], false, { w: 2.8 })
  front += poly([[40, 240], [40, 600], [960, 600], [960, 240]], false, { w: 3.2 })
  front += `<text x="500" y="540" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#1d1b19" opacity="0.8">To. 민호</text>`
  files.push(svg('envelope-front', w, h, front, { paper: false, tag: false }))
  seed = 107
  let flap = `<path d="M40 40 L500 380 L960 40 Z" fill="#ffffff"/>` + poly([[40, 40], [500, 380], [960, 40]], false, { w: 3 })
  flap += heart(500, 320, 30)
  files.push(svg('envelope-flap', w, h, flap, { paper: false, tag: false }))
}

// 손편지 이미지 예시
{
  const w = 900, h = 1700
  seed = 121
  let b = ''
  for (let y = 180; y < h - 120; y += 64) b += line(80, y, 820, y, { w: 1, double: false, color: '#c9c3b8', amp: 0.6 })
  const lines = ['민호에게,', '', '이건 손편지 "이미지"로 넣은', '편지의 예시입니다.', '', '세로로 길면', '화면 안에서 스크롤 됩니다.', '', '', '', '', '', '', '', '', '', '', '', '', '', 'from. 나']
  lines.forEach((t, i) => {
    if (t) b += `<text x="90" y="${170 + i * 64}" font-family="'Nanum Pen Script', 'Comic Sans MS', cursive" font-size="44" fill="#26231f">${t}</text>`
  })
  files.push(svg('letter-handwritten', w, h, b, { paper: true }))
}

console.log(`임시 이미지 ${files.length}개 생성 → public/assets/placeholder/`)
