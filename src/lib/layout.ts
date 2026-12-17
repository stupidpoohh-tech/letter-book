import { sizeOf } from './assets.ts'
import type { Layer, Scene } from '../types.ts'

export interface LayoutItem extends Layer {
  height?: number | null
}

const ratioOf = (src?: string, fallback = 4 / 3) => {
  const s = sizeOf(src)
  return s ? s.w / s.h : fallback
}

// 장면 한 장의 "프레임"(그림이 놓이는 종이) 비율과,
// 프레임 안 각 요소의 위치(% 단위)를 계산합니다.
// 우선순위: scene.aspect → 바탕 이미지 원본 비율 → 컷(panels) 배치 결과 → 3:4
export function computeLayout(scene: Scene): { aspect: number; items: LayoutItem[] } {
  const items: LayoutItem[] = []
  let aspect = scene.aspect

  if (scene.image) {
    const s = sizeOf(scene.image)
    if (!aspect && s) aspect = s.w / s.h
    items.push({
      id: '__base',
      kind: 'image',
      src: scene.image,
      x: 0, y: 0, width: 100, height: 100,
      step: 0, z: 0, exit: 'fade',
      animation: scene.imageAnimation,
      sound: null,
      base: true,
    })
  }

  // 컷툰 배치: 줄마다 컷 높이를 맞춰 가로를 꽉 채우고(justified rows), 줄을 세로로 쌓습니다.
  // 모든 컷은 원본 비율을 유지합니다.
  if (scene.panels && scene.panels.items.length) {
    const { rows, gap, items: panels } = scene.panels
    const g = gap / 100 // 프레임 너비 기준
    const W = 1
    let idx = 0
    const rowBoxes: { y: number; h: number; cells: { x: number; w: number; item: Layer }[] }[] = []
    let yAcc = 0
    for (const count of rows) {
      const rowItems = panels.slice(idx, idx + count)
      idx += count
      if (!rowItems.length) break
      const ratios = rowItems.map((p) => ratioOf(p.src))
      const h = (W - g * (rowItems.length - 1)) / ratios.reduce((a, b) => a + b, 0)
      let xAcc = 0
      const cells = rowItems.map((item, k) => {
        const w = ratios[k] * h
        const c = { x: xAcc, w, item }
        xAcc += w + g
        return c
      })
      rowBoxes.push({ y: yAcc, h, cells })
      yAcc += h + g
    }
    const H = yAcc - g
    const panelAspect = W / H
    if (!aspect) aspect = panelAspect
    // 프레임 비율이 따로 정해져 있으면 그 안에 가운데 정렬로 맞춥니다.
    const scale = Math.min(1, panelAspect / aspect)
    const Hframe = W / aspect
    const offX = (W - W * scale) / 2
    const offY = (Hframe - H * scale) / 2
    for (const row of rowBoxes) {
      for (const c of row.cells) {
        items.push({
          ...c.item,
          x: ((offX + c.x * scale) / W) * 100,
          y: ((offY + row.y * scale) / Hframe) * 100,
          width: c.w * scale * 100,
          height: ((row.h * scale) / Hframe) * 100,
          z: c.item.z ?? 1,
        })
      }
    }
  }

  if (!aspect) aspect = 3 / 4

  for (const l of scene.layers) {
    let height = l.height ?? null
    if (height == null) {
      const src = l.kind === 'envelope' ? l.envelope?.back : l.kind === 'frames' ? l.frames?.[0] : l.src
      const s = sizeOf(src)
      if (s) height = (l.width / 100) * aspect * (s.h / s.w) * 100
    }
    items.push({ ...l, height })
  }

  return { aspect, items }
}

// 사용 가능한 영역(w×h) 안에 비율을 유지하며 들어가는 최대 크기
export function fitRect(aspect: number, w: number, h: number, maxW = Infinity) {
  const fw = Math.min(w, h * aspect, maxW)
  const fh = fw / aspect
  return { w: Math.max(0, Math.floor(fw)), h: Math.max(0, Math.floor(fh)) }
}
