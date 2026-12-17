import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { computeLayout, fitRect, type LayoutItem } from '../lib/layout.ts'
import { useSize } from '../hooks/useSize.ts'
import { Layer } from './Layer.tsx'
import { Captions } from './Captions.tsx'
import type { Scene as SceneT } from '../types.ts'

export interface HotspotState {
  activated: string | null
  hintTick: number
}

interface Props {
  scene: SceneT
  step: number
  padding: number
  maxFrameWidth: number
  reduced: boolean
  hotspot?: HotspotState
  instant?: boolean
  hideLayers?: string[]
  foot?: ReactNode
}

// 그림 장면: 프레임(원본 비율 유지) + 레이어 + 위/아래 글
export function Scene({ scene, step, padding, maxFrameWidth, reduced, hotspot, instant, hideLayers, foot }: Props) {
  const areaRef = useRef<HTMLDivElement>(null)
  const area = useSize(areaRef)
  const layout = useMemo(() => computeLayout(scene), [scene])
  const fill = scene.fill ?? 1
  const frame = fitRect(layout.aspect, area.w * fill, area.h * fill, maxFrameWidth)

  // position: "over" 인 글은 프레임 안 텍스트 레이어로 취급합니다.
  const overTexts: LayoutItem[] = scene.captions
    .filter((c) => c.position === 'over')
    .map((c, i) => ({
      id: `over-${i}`,
      kind: 'text',
      text: c.content,
      x: c.x ?? 8,
      y: c.y ?? 8,
      width: c.width ?? 60,
      size: c.size,
      align: c.align,
      font: c.style === 'line' || c.style === 'note' ? c.style : c.font,
      color: c.color,
      step: c.step,
      hideAt: c.hideAt,
      z: c.z ?? 50,
      exit: 'fade',
      sound: null,
      animation: c.animation,
    }))

  const items = [...layout.items, ...overTexts]

  return (
    <div className="scene-body" style={{ '--pad': `${padding}px` } as CSSProperties}>
      <Captions captions={scene.captions} step={step} reduced={reduced} position="above" instant={instant} />
      <div className="frame-area" ref={areaRef}>
        {frame.w > 0 && (
          <div className="frame" style={{ width: frame.w, height: frame.h }}>
            {items.map((item) => (
              <Layer
                key={item.id}
                item={item}
                step={step}
                fw={frame.w}
                reduced={reduced}
                instant={instant}
                hidden={hideLayers?.includes(item.id)}
                activated={!!item.tap && hotspot?.activated === item.id}
                hintTick={item.tap && scene.advance.target === item.id ? hotspot?.hintTick : 0}
              />
            ))}
          </div>
        )}
      </div>
      <Captions captions={scene.captions} step={step} reduced={reduced} position="below" instant={instant} />
      {foot}
    </div>
  )
}
