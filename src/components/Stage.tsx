import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { sceneVariants, type SceneCustom } from '../lib/anim.ts'
import type { Player } from '../hooks/usePlayer.ts'
import type { Scene } from '../types.ts'

// 플레이어 하나의 현재 장면을 장면 전환 효과와 함께 그립니다.
export function Stage({ player, reduced, render, firstFade = true }: { player: Player; reduced: boolean; render: (scene: Scene) => ReactNode; firstFade?: boolean }) {
  const { view, scene, ready } = player
  const custom: SceneCustom = { dir: view.dir, t: view.transition || scene.transition, reduced }
  return (
    <div className="stage">
      {/* initial={false} 를 쓰면 안쪽 레이어의 등장 애니메이션(지연 포함)까지 생략되므로 쓰지 않습니다 */}
      <AnimatePresence custom={custom}>
        {ready && scene && (
          <motion.section
            key={`${scene.id}:${view.visit}`}
            className={`scene scene-${scene.type}`}
            style={{ background: scene.background, originX: 0, transformPerspective: 2200 }}
            custom={custom}
            variants={sceneVariants}
            initial={view.visit === 0 ? { opacity: firstFade ? 0 : 1 } : 'enter'}
            animate="center"
            exit="exit"
            aria-label={scene.alt || scene.id}
          >
            {render(scene)}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
