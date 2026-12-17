import { useMemo, useRef } from 'react'
import { computeLayout, fitRect } from '../lib/layout.js'
import { useSize } from '../hooks/useSize.js'
import { Layer } from './Layer.jsx'
import { Captions } from './Captions.jsx'

// 그림 장면 (cover / illustration / animated / interactive / ending)
export function Scene({ scene, meta, step, reduced, hotspot, onHotspot, onRestart, showHint }) {
  const areaRef = useRef(null)
  const area = useSize(areaRef)
  const layout = useMemo(() => computeLayout(scene), [scene])
  const frame = fitRect(layout.aspect, area.w, area.h, meta.maxFrameWidth)

  // position: "over" 인 글은 프레임 안 텍스트 레이어로 취급합니다.
  const overTexts = scene.captions
    .filter((c) => c.position === 'over')
    .map((c, i) => ({
      id: `over-${i}`,
      kind: 'text',
      text: c.content,
      x: c.x ?? 8,
      y: c.y ?? 8,
      width: c.width ?? 84,
      size: c.size,
      align: c.align,
      font: c.font,
      color: c.color,
      step: c.step,
      z: c.z ?? 50,
      animation: c.animation,
    }))

  const items = [...layout.items, ...overTexts]
  const hintText = scene.type === 'interactive' ? scene.advance.hint : scene.type === 'cover' ? scene.hint ?? meta.startHint : null

  return (
    <div className="scene-body" style={{ '--pad': `${meta.padding}px` }}>
      <Captions captions={scene.captions} step={step} reduced={reduced} position="above" />
      <div className="frame-area" ref={areaRef}>
        {frame.w > 0 && (
          <div className="frame" style={{ width: frame.w, height: frame.h }}>
            {items.map((item) => (
              <Layer
                key={item.id}
                item={item}
                visible={step >= (item.step ?? 0)}
                fw={frame.w}
                reduced={reduced}
                activated={!!item.tap && hotspot.activated === item.id}
                hintTick={item.tap && scene.advance.target === item.id ? hotspot.hintTick : 0}
                onTap={onHotspot}
              />
            ))}
          </div>
        )}
      </div>
      <Captions captions={scene.captions} step={step} reduced={reduced} position="below" />
      {(hintText || scene.type === 'ending') && (
        <div className="scene-foot">
          {hintText && (
            <p className={`scene-hint${showHint ? ' is-on' : ''}`} aria-live="polite">
              {hintText}
            </p>
          )}
          {scene.type === 'ending' && (
            <button className="restart" data-no-nav="" data-action="restart" onClick={(e) => e.detail === 0 && onRestart()}>
              {scene.restart ?? meta.restartLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
