import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useGesture } from '../hooks/useGesture.ts'
import type { Player } from '../hooks/usePlayer.ts'
import type { MergeTiming, Meta, Track } from '../types.ts'
import { Divider, Progress } from './Chrome.tsx'
import { Scene } from './Scene.tsx'
import { Stage } from './Stage.tsx'

// Phase 1: 두 이야기를 나란히(PC: 좌우, 모바일: 위아래) 놓고 각자 넘깁니다.
// 한쪽 영역을 누르면 그쪽 이야기만 넘어갑니다.
// 마지막 컷에서 한 번 더 누르면 그쪽은 '다 읽음' → 이름·진행 표시가 사라지고
// "기다리는 중…" 이 잠깐 보인 뒤, 그쪽 화면이 옅어져 시선이 상대 쪽으로 넘어갑니다.

interface RegionProps {
  track: Track
  player: Player
  meta: Meta
  reduced: boolean
  otherDone: boolean
  locked: boolean
  merging: MergeTiming | null
  toward: { x: number; y: number } // 합류 때 가운데로 다가가는 방향
  onTouch: (key: Track['key']) => void
}

function Region({ track, player, meta, reduced, otherDone, locked, merging, toward, onTouch }: RegionProps) {
  const gesture = useGesture({
    onTap: () => {
      if (locked) return
      onTouch(track.key)
      player.next() // 마지막 컷에서 누르면 '다 읽음'
    },
    onSwipe: (d) => {
      if (locked) return
      onTouch(track.key)
      if (d > 0) player.next()
      else player.prev()
    },
  })
  const { view, done } = player
  const waiting = done && !otherDone && !merging
  // 기다리는 문구는 잠깐만 보여줍니다
  const [note, setNote] = useState(false)
  useEffect(() => {
    if (!waiting) return setNote(false)
    setNote(true)
    const t = setTimeout(() => setNote(false), 2600)
    return () => clearTimeout(t)
  }, [waiting])
  const k = reduced ? 0.4 : 1
  const chromeHidden = done || !!merging
  const m = merging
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
      <motion.div
        className="region-stage"
        initial={false}
        animate={
          m
            ? { opacity: 1, x: `${toward.x}%`, y: `${toward.y}%` }
            : { opacity: waiting && !note ? 0.45 : 1, x: 0, y: 0 }
        }
        transition={
          m
            ? { duration: ((m.dividerFade + m.fadeOut) / 1000) * k, delay: ((m.hold + m.dividerFade * 0.4) / 1000) * k, ease: [0.4, 0, 0.2, 1] }
            : { duration: 1.2 }
        }
      >
        <Stage
          player={player}
          reduced={reduced}
          render={(scene) => <Scene scene={scene} step={player.view.step} padding={scene.padding ?? meta.splitPadding} maxFrameWidth={meta.maxFrameWidth} reduced={reduced} />}
        />
      </motion.div>
      <motion.div className="region-chrome" initial={false} animate={{ opacity: chromeHidden ? 0 : 1 }} transition={{ duration: m ? 0.5 * k : 0.6 }}>
        <p className="region-label">{track.title}</p>
        <Progress index={view.index} total={player.total} className="region-progress" />
      </motion.div>
      {track.waitText && (
        <motion.p className="region-hint region-wait" initial={false} animate={{ opacity: note ? 0.5 : 0 }} transition={{ duration: 0.8, delay: note ? 0.3 : 0 }}>
          {track.waitText}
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

// 합류: 두 장면이 잠시 머무름 → 이름·진행 표시 사라짐 → 가운데 선이 가운데부터 지워짐
// → 두 장면이 가운데 쪽으로 조금 다가가며 옅어짐 → 함께 있는 그림
export function Split({ cat, dog, catPlayer, dogPlayer, meta, reduced, landscape, merging, onTouch }: Props) {
  const k = reduced ? 0.4 : 1
  const d = reduced ? 0 : 7 // 다가가는 거리(영역 크기의 %)
  const catToward = landscape ? { x: d, y: 0 } : { x: 0, y: d }
  const dogToward = landscape ? { x: -d, y: 0 } : { x: 0, y: -d }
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
      <Region track={cat} player={catPlayer} meta={meta} reduced={reduced} otherDone={dogPlayer.done} locked={!!merging} merging={merging} toward={catToward} onTouch={onTouch} />
      <div className="divider">
        <Divider landscape={landscape} />
        {/* 지우개: 선의 가운데에서 양 끝으로 넓어지며 선을 지웁니다 */}
        <motion.span
          className="divider-eraser"
          style={{ background: meta.background }}
          initial={false}
          animate={landscape ? { scaleY: merging ? 1 : 0 } : { scaleX: merging ? 1 : 0 }}
          transition={merging ? { duration: (merging.dividerFade / 1000) * k, delay: (merging.hold / 1000) * k, ease: [0.5, 0, 0.3, 1] } : { duration: 0 }}
        />
      </div>
      <Region track={dog} player={dogPlayer} meta={meta} reduced={reduced} otherDone={catPlayer.done} locked={!!merging} merging={merging} toward={dogToward} onTouch={onTouch} />
    </motion.div>
  )
}
