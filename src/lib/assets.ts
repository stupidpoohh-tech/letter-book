// 이미지 사전 로딩 + 원본 크기 캐시
// 장면이 화면에 나오기 전에 decode 까지 끝내 두어, 넘길 때 그림이 끊기지 않게 합니다.

export interface Size {
  w: number
  h: number
  missing?: boolean
}

const cache = new Map<string, Promise<Size | null>>()
const sizes = new Map<string, Size>()

export function loadImage(src: string): Promise<Size | null> {
  if (!src) return Promise.resolve(null)
  const hit = cache.get(src)
  if (hit) return hit
  const p = new Promise<Size | null>((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    const done = () => {
      const size = { w: img.naturalWidth || 1, h: img.naturalHeight || 1 }
      sizes.set(src, size)
      resolve(size)
    }
    img.onload = () => {
      img.decode().then(done, done)
    }
    img.onerror = () => {
      console.warn('[letter-book] 이미지를 불러오지 못했습니다:', src)
      sizes.set(src, { w: 4, h: 3, missing: true })
      resolve(sizes.get(src) ?? null)
    }
    img.src = src
  })
  cache.set(src, p)
  return p
}

export function loadAll(srcs: string[]) {
  return Promise.all(srcs.map(loadImage))
}

export function sizeOf(src?: string | null): Size | null {
  if (!src) return null
  return sizes.get(src) || null
}

export function isLoaded(srcs: string[]) {
  return srcs.every((s) => sizes.has(s))
}
