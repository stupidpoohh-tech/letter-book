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

// ---------- 장면들 ----------
const files = []

// 표지 (3:4)
{
  const w = 1200, h = 1600
  seed = 11
  let b = frame(w, h, 40)
  b += ellipse(860, 330, 110, 110, { w: 3 })
  b += hatch(800, 270, 70, 70, 12)
  for (const [sx, sy] of [[260, 220], [420, 360], [1000, 560], [180, 520], [640, 200]]) b += star(sx, sy, 12)
  b += curve([[40, 1180], [300, 1120], [600, 1150], [900, 1100], [1160, 1140]], { w: 3 })
  b += cat(600, 900, 1.4)
  b += envelopeShape(380, 1240, 220, 140)
  b += hatch(60, 1200, 1080, 340, 22)
  files.push(svg('cover', w, h, b))
}

// 언덕 위 집 (16:9)
{
  const w = 1600, h = 900
  seed = 23
  let b = frame(w, h)
  b += curve([[24, 640], [400, 560], [800, 600], [1200, 520], [1576, 580]], { w: 3.2 })
  b += poly([[640, 580], [640, 380], [760, 290], [880, 380], [880, 580]], false, { w: 3.2 })
  b += poly([[720, 440], [800, 440], [800, 510], [720, 510]], true, { w: 2.6 })
  b += line(760, 440, 760, 510, { w: 1.8 }) + line(720, 475, 800, 475, { w: 1.8 })
  b += line(820, 320, 820, 250, { w: 2.6 }) + line(850, 340, 850, 250, { w: 2.6 }) + line(820, 250, 850, 250, { w: 2.6 })
  b += curve([[1220, 540], [1230, 400]], { w: 3 })
  b += ellipse(1230, 340, 90, 80, { w: 3 })
  b += hatch(1170, 300, 120, 80, 12)
  b += ellipse(300, 200, 60, 60, { w: 2.6 })
  for (const [sx, sy] of [[520, 140], [1000, 120], [1400, 200], [160, 380], [1080, 260]]) b += star(sx, sy, 10)
  b += hatch(30, 650, 1540, 220, 20)
  files.push(svg('s01-hill', w, h, b))
}

// 방 배경 (1:1) + 고양이 레이어 + 구름 레이어
{
  const w = 1200, h = 1200
  seed = 31
  let b = frame(w, h)
  b += poly([[340, 180], [860, 180], [860, 640], [340, 640]], true, { w: 3.4 })
  b += line(600, 180, 600, 640, { w: 2.4 }) + line(340, 410, 860, 410, { w: 2.4 })
  b += ellipse(730, 300, 54, 54, { w: 2.6 })
  b += line(24, 900, 1176, 900, { w: 3 })
  b += hatch(30, 910, 1140, 260, 24)
  b += poly([[120, 900], [120, 760], [300, 760], [300, 900]], false, { w: 2.6 })
  files.push(svg('s02-room', w, h, b))

  seed = 37
  files.push(svg('s02-cat', 380, 420, cat(170, 170, 1), { paper: false, tag: false }))
  seed = 41
  let c = curve([[20, 70], [30, 40], [70, 34], [90, 14], [140, 16], [160, 40], [200, 40], [214, 70], [20, 70]], { w: 2.6 })
  files.push(svg('s02-cloud', 236, 90, c, { paper: false, tag: false }))
}

// 세 컷 (각 12:5) — 세로로 쌓여 순서대로 등장
{
  const w = 1200, h = 500
  seed = 51
  let a = frame(w, h, 16)
  a += poly([[860, 60], [1040, 60], [1040, 470], [860, 470]], true, { w: 3.2 })
  a += ellipse(1010, 270, 10, 10, { w: 2.4 })
  a += cat(420, 200, 0.95)
  a += line(16, 450, 1184, 450, { w: 2.4 })
  files.push(svg('s03-cut-a', w, h, a))
  seed = 53
  let bb = frame(w, h, 16)
  bb += `<text x="600" y="290" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="120" fill="#1d1b19">똑 · 똑</text>`
  bb += curve([[200, 160], [230, 130]], { w: 2.4 }) + curve([[1000, 160], [970, 130]], { w: 2.4 })
  bb += curve([[180, 220], [220, 210]], { w: 2.4 }) + curve([[1020, 220], [980, 210]], { w: 2.4 })
  files.push(svg('s03-cut-b', w, h, bb))
  seed = 57
  let cc = frame(w, h, 16)
  cc += line(16, 380, 1184, 380, { w: 3 })
  cc += poly([[16, 60], [16, 380]], false, { w: 2 })
  cc += hatch(16, 30, 220, 350, 14)
  cc += envelopeShape(420, 280, 260, 100)
  cc += hatch(240, 390, 940, 90, 18)
  files.push(svg('s03-cut-c', w, h, cc))
}

// 천천히 확대할 세로 그림 (4:5)
{
  const w = 1200, h = 1500
  seed = 61
  let b = frame(w, h)
  b += envelopeShape(300, 560, 600, 380)
  b += ellipse(600, 780, 46, 46, { w: 3 })
  b += hatch(570, 750, 60, 60, 10)
  b += `<text x="600" y="420" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="54" fill="#1d1b19">To. 작은 고양이에게</text>`
  b += hatch(30, 1100, 1140, 370, 22)
  files.push(svg('s04-envelope-close', w, h, b))
}

// 두 컷 나란히 (각 3:4) + 말풍선
{
  const w = 600, h = 800
  seed = 71
  let l = frame(w, h, 14) + cat(300, 400, 1.05)
  files.push(svg('s05-left', w, h, l))
  seed = 73
  let r = frame(w, h, 14) + cat(300, 400, 1.05, { flip: true })
  r += curve([[120, 700], [480, 700]], { w: 2 })
  files.push(svg('s05-right', w, h, r))
  seed = 75
  const bubble = (txt, tail = 'left') => {
    let s = ellipse(170, 90, 150, 70, { w: 2.8, fill: '#ffffff' })
    s = s.replace('fill="none"', 'fill="#ffffff"')
    s += tail === 'left' ? poly([[90, 150], [60, 200], [130, 156]], false, { w: 2.6 }) : poly([[250, 150], [280, 200], [210, 156]], false, { w: 2.6 })
    s += `<text x="170" y="104" text-anchor="middle" font-family="'Apple SD Gothic Neo','Noto Sans KR',sans-serif" font-size="40" fill="#1d1b19">${txt}</text>`
    return s
  }
  files.push(svg('s05-bubble-1', 340, 210, bubble('누구지?', 'left'), { paper: false, tag: false }))
  seed = 77
  files.push(svg('s05-bubble-2', 340, 210, bubble('편지다!', 'right'), { paper: false, tag: false }))
}

// 터치 장면: 잠든 고양이 / 깬 고양이
{
  const w = 1200, h = 900
  seed = 81
  let b = frame(w, h) + line(24, 700, 1176, 700, { w: 3 }) + hatch(30, 710, 1140, 160, 22)
  b += curve([[300, 700], [320, 640], [600, 620], [880, 640], [900, 700]], { w: 2.6 })
  files.push(svg('s06-floor', w, h, b))
  seed = 83
  files.push(svg('s06-cat-sleep', 420, 300, sleepingCat(220, 170, 1), { paper: false, tag: false }))
  seed = 85
  files.push(svg('s06-cat-awake', 420, 300, `<g transform="translate(0,-10)">${cat(210, 120, 0.62)}</g>`, { paper: false, tag: false }))
}

// 세로로 긴 그림 (3:4)
{
  const w = 900, h = 1200
  seed = 91
  let b = frame(w, h)
  b += poly([[180, 140], [720, 140], [720, 560], [180, 560]], true, { w: 3 })
  b += ellipse(450, 330, 80, 80, { w: 2.6 })
  b += hatch(186, 146, 528, 408, 26)
  b += cat(450, 760, 1.1)
  b += envelopeShape(560, 930, 150, 96)
  files.push(svg('s07-window', w, h, b))
}

// 편지봉투 (각 레이어 1000×640, 같은 크기로 겹쳐 씁니다)
{
  const w = 1000, h = 640
  seed = 101
  // 뒷면(안쪽)
  let back = `<rect x="40" y="40" width="920" height="560" fill="#fbfaf7"/>` + poly([[40, 40], [960, 40], [960, 600], [40, 600]], true, { w: 3.2 })
  back += hatch(50, 50, 900, 200, 16, { color: '#8d8780' })
  files.push(svg('envelope-back', w, h, back, { paper: false, tag: false }))
  seed = 103
  // 앞면 포켓 (아래쪽 V)
  let front = `<path d="M40 600 L40 240 L500 430 L960 240 L960 600 Z" fill="#ffffff"/>`
  front += poly([[40, 240], [500, 430], [960, 240]], false, { w: 2.8 })
  front += poly([[40, 240], [40, 600], [960, 600], [960, 240]], false, { w: 3.2 })
  front += `<text x="500" y="540" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#1d1b19" opacity="0.8">눌러서 열어보세요</text>`
  files.push(svg('envelope-front', w, h, front, { paper: false, tag: false }))
  seed = 107
  // 덮개 (위쪽 삼각형, 닫힌 상태 기준)
  let flap = `<path d="M40 40 L500 380 L960 40 Z" fill="#ffffff"/>` + poly([[40, 40], [500, 380], [960, 40]], false, { w: 3 })
  flap += ellipse(500, 330, 34, 34, { w: 2.6 })
  flap += hatch(476, 306, 48, 48, 9)
  files.push(svg('envelope-flap', w, h, flap, { paper: false, tag: false }))
}

// 손편지 이미지 예시 (이미지 모드용, 세로로 긴 편지)
{
  const w = 900, h = 1700
  seed = 121
  let b = ''
  for (let y = 180; y < h - 120; y += 64) b += line(80, y, 820, y, { w: 1, double: false, color: '#c9c3b8', amp: 0.6 })
  const lines = ['작은 고양이에게,', '', '이건 손편지 "이미지"로 넣은', '편지의 예시입니다.', '', '세로로 길면', '화면 안에서 스크롤 됩니다.', '', '...', '', '', '', '', '', '', '', '', '', '', '', 'from. 달']
  lines.forEach((t, i) => {
    if (t) b += `<text x="90" y="${170 + i * 64}" font-family="'Nanum Pen Script', 'Comic Sans MS', cursive" font-size="44" fill="#26231f">${t}</text>`
  })
  files.push(svg('letter-handwritten', w, h, b, { paper: true }))
}

// 엔딩
{
  const w = 1200, h = 900
  seed = 131
  let b = frame(w, h)
  b += sleepingCat(560, 560, 1.4)
  b += envelopeShape(820, 580, 180, 110)
  b += line(24, 680, 1176, 680, { w: 2.4 })
  b += ellipse(960, 190, 70, 70, { w: 2.6 })
  files.push(svg('ending', w, h, b))
}

console.log(`임시 이미지 ${files.length}개 생성 → public/assets/placeholder/`)
