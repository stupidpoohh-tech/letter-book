import { useEffect, useState } from 'react'
import { normalizeStory } from './lib/story.ts'
import { loadAll } from './lib/assets.ts'
import { sceneImages } from './lib/story.ts'
import { Book } from './components/Book.tsx'
import type { Story } from './types.ts'

// story.json 은 빌드에 포함되지 않고 실행 시점에 불러옵니다.
// → public/story.json 만 고치면 코드 수정 없이 이야기가 바뀝니다.
export function App() {
  const [story, setStory] = useState<Story | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('story.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`story.json 을 찾을 수 없습니다 (${r.status})`)
        return r.json()
      })
      .then(async (raw) => {
        const s = normalizeStory(raw)
        if (!s.allScenes.length) throw new Error('story.json 에 장면이 없습니다')
        if (s.meta.title) document.title = s.meta.title
        if (s.meta.lang) document.documentElement.lang = s.meta.lang
        // 두 이야기의 첫 컷을 함께 불러온 뒤 시작합니다 (한쪽만 먼저 뜨지 않도록).
        const first = [s.cat.scenes[0], s.dog.scenes[0]].filter(Boolean)
        await loadAll(first.flatMap(sceneImages))
        setStory(s)
      })
      .catch((e) => setError(e.message || String(e)))
  }, [])

  if (error) return <div className="boot boot-error">{error}</div>
  if (!story) return <div className="boot" aria-busy="true" />
  return <Book story={story} />
}
