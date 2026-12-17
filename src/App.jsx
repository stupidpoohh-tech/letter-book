import { useEffect, useState } from 'react'
import { normalizeStory } from './lib/story.js'
import { Book } from './components/Book.jsx'

// story.json 은 빌드에 포함되지 않고 실행 시점에 불러옵니다.
// → public/story.json 만 고치면 코드 수정 없이 이야기가 바뀝니다.
export function App() {
  const [story, setStory] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('story.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`story.json 을 찾을 수 없습니다 (${r.status})`)
        return r.json()
      })
      .then((raw) => {
        const s = normalizeStory(raw)
        if (!s.scenes.length) throw new Error('story.json 에 장면(scenes)이 없습니다')
        if (s.meta.title) document.title = s.meta.title
        if (s.meta.lang) document.documentElement.lang = s.meta.lang
        setStory(s)
      })
      .catch((e) => setError(e.message || String(e)))
  }, [])

  if (error) return <div className="boot boot-error">{error}</div>
  if (!story) return <div className="boot" aria-busy="true" />
  return <Book story={story} />
}
