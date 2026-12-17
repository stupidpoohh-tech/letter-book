import { motion } from 'framer-motion'
import { useState } from 'react'
import { useGesture } from '../hooks/useGesture.ts'
import type { Player } from '../hooks/usePlayer.ts'
import type { MergeTiming, Meta, Track } from '../types.ts'
import { Divider, Progress } from './Chrome.tsx'
import { Scene } from './Scene.tsx'
import { Stage } from './Stage.tsx'

// Phase 1: 두 이야기를 나란히(PC: 좌우, 모바일: 위아래) 놓고 각자 넘깁니다.
// 한쪽 영역을 누르면 그쪽 이야기만 넘어갑니다.

interface RegionProps {
  track: Track
  player: Player
  meta: Meta
  reduced: boolean
  otherDone: boolean
  locked: boolean
  onTouch: (key: Track['key']) => void
}

function Region({ track, player, meta, reduced, otherDone, locked, onTouch }: RegionProps) {
  const [touched, setTouched] = useState(false)
  const gesture = useGesture({
    onTap: () => {
      if (locked) return
      setTouched(true)
      onTouch(track.key)
      player.next() // 마지막 컷이면 아무 일도 일어나지 않습니다 ('end')
    },
    onSwipe: (d) => {
      if (locked) return
      setTouched(true)
      onTouch(track.key)
      if (d > 0) player.next()
      else player.prev()
    },
  })
  const { view, done } = player
  return (
    <section
      className={`region region-${track.key}${done ? ' is-done' : ''}`}
      style={{ background: track.background }}
      aria-label={track.title}
      data-index={view.index}
      data-step={view.step}
      data-done={done ? '1' : '0'}
      {...gesture}
    >
      <Stage
        player={player}
        reduced={reduced}
        render={(scene) => <Scene scene={scene} step={player.view.step} padding={scene.padding ?? meta.splitPadding} maxFrameWidth={meta.maxFrameWidth} reduced={reduced} />}
      />
      <p className="region-label">{track.title}</p>
      <Progress index={view.index} total={player.total} className="region-progress" />
      {meta.startHint && view.index === 0 && view.step === 0 && !touched && (
        <motion.p className="region-hint" initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} transition={{ delay: 1.2, duration: 1.2 }}>
          {meta.startHint}
        </motion.p>
      )}
      {done && !otherDone && track.doneText && (
        <motion.p className="region-hint region-done" initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} transition={{ delay: 0.8, duration: 1 }}>
          {track.doneText}
        </motion.p>
      )}
    </section>
  )
}

interface Props {
  cat: Track
  dog: Track
  catPlayer: Player
  dogPlayer: Player
  meta: Meta
  reduced: boolean
  landscape: boolean
  merging: MergeTiming | null // 두 이야기가 모두 끝나 합류가 시작되면 설정됩니다
  onTouch: (key: Track['key']) => void
}

export function Split({ cat, dog, catPlayer, dogPlayer, meta, reduced, landscape, merging, onTouch }: Props) {
  const k = reduced ? 0.4 : 1
  return (
    <motion.div
      className={`split ${landscape ? 'is-row' : 'is-column'}${merging ? ' is-merging' : ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: merging ? 0 : 1 }}
      transition={
        merging
          ? { duration: (merging.fadeOut / 1000) * k, delay: ((merging.hold + merging.dividerFade) / 1000) * k, ease: 'easeInOut' }
          : { duration: 0.8 }
      }
    >
      <Region track={cat} player={catPlayer} meta={meta} reduced={reduced} otherDone={dogPlayer.done} locked={!!merging} onTouch={onTouch} />
      <motion.div
        className="divider"
        initial={false}
        animate={{ opacity: merging ? 0 : 1 }}
        transition={merging ? { duration: (merging.dividerFade / 1000) * k, delay: (merging.hold / 1000) * k } : { duration: 0.4 }}
      >
        <Divider landscape={landscape} />
      </motion.div>
      <Region track={dog} player={dogPlayer} meta={meta} reduced={reduced} otherDone={catPlayer.done} locked={!!merging} onTouch={onTouch} />
    </motion.div>
  )
}
