import { sizeOf } from './assets.js'

// 장면 한 장의 "프레임"(그림이 놓이는 종이)의 비율과,
// 프레임 안 각 요소의 위치(% 단위)를 계산합니다.
//
// 우선순위: scene.aspect → 바탕 이미지(image)의 원본 비율 → panels 배치 결과 → 3:4
export function computeLayout(scene) {
  const items = []
  let aspect = scene.aspect

  if (scene.image) {
    const s = sizeOf(scene.image)
    if (!aspect && s) aspect = s.w / s.h
    items.push({
      id: '__base',
      kind: 'image',
      src: scene.image,
      x: 0, y: 0, width: 100, height: 100,
      step: 0, z: 0,
      animation: scene.imageAnimation,
      base: true,
    })
  }

  if (scene.panels && scene.panels.items.length) {
    const { direction, gap, items: panels } = scene.panels
    const ratios = panels.map((p) => {
      const s = sizeOf(p.src)
      return s ? s.w / s.h : 4 / 3
    })
    // gap 은 프레임 너비(column) 또는 높이(row)에 대한 % 입니다.
    if (direction === 'column') {
      const W = 1
      const g = gap / 100
      const heights = ratios.map((r) => W / r)
      const H = heights.reduce((a, b) => a + b, 0) + g * (panels.length - 1)
      const panelAspect = W / H
      if (!aspect) aspect = panelAspect
      // 프레임 비율이 따로 정해져 있다면 그 안에 가운데 정렬로 맞춥니다.
      const scale = Math.min(1, panelAspect / aspect)
      const totalWpct = 100 * scale
      const offX = (100 - totalWpct) / 2
      const Hframe = W / aspect
      let yAcc = (Hframe - H * scale) / 2
      panels.forEach((p, k) => {
        const h = heights[k] * scale
        items.push({
          ...p,
          kind: 'image',
          x: offX,
          y: (yAcc / Hframe) * 100,
          width: totalWpct,
          height: (h / Hframe) * 100,
          z: p.z ?? 1,
          panel: true,
        })
        yAcc += h + g * scale
      })
    } else {
      const H = 1
      const g = gap / 100
      const widths = ratios.map((r) => H * r)
      const W = widths.reduce((a, b) => a + b, 0) + g * (panels.length - 1)
      const panelAspect = W / H
      if (!aspect) aspect = panelAspect
      const scale = Math.min(1, aspect / panelAspect)
      const Hpct = 100 * scale
      const offY = (100 - Hpct) / 2
      const Wframe = aspect * H
      let xAcc = (Wframe - W * scale) / 2
      panels.forEach((p, k) => {
        const w = widths[k] * scale
        items.push({
          ...p,
          kind: 'image',
          x: (xAcc / Wframe) * 100,
          y: offY,
          width: (w / Wframe) * 100,
          height: Hpct,
          z: p.z ?? 1,
          panel: true,
        })
        xAcc += w + g * scale
      })
    }
  }

  if (!aspect) aspect = 3 / 4

  for (const l of scene.layers) {
    let height = l.height ?? null
    if (height == null && l.src) {
      const s = sizeOf(l.src)
      if (s) height = ((l.width / 100) * aspect * (s.h / s.w)) * 100
    }
    items.push({ ...l, kind: l.text != null ? 'text' : 'image', height })
  }

  return { aspect, items }
}

// 사용 가능한 영역(w×h) 안에 비율을 유지하며 들어가는 최대 크기
export function fitRect(aspect, w, h, maxW = Infinity) {
  let fw = Math.min(w, h * aspect, maxW)
  let fh = fw / aspect
  return { w: Math.max(0, Math.floor(fw)), h: Math.max(0, Math.floor(fh)) }
}
