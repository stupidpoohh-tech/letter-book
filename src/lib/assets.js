// 이미지 사전 로딩 + 원본 크기 캐시
// 장면이 화면에 나오기 전에 decode 까지 끝내 두어, 넘길 때 그림이 끊기지 않게 합니다.

const cache = new Map() // src → Promise<{w,h}>
const sizes = new Map() // src → {w,h}

export function loadImage(src) {
  if (!src) return Promise.resolve(null)
  if (cache.has(src)) return cache.get(src)
  const p = new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    const done = () => {
      const size = { w: img.naturalWidth || 1, h: img.naturalHeight || 1 }
      sizes.set(src, size)
      resolve(size)
    }
    img.onload = () => {
      if (img.decode) img.decode().then(done, done)
      else done()
    }
    img.onerror = () => {
      console.warn('[letter-book] 이미지를 불러오지 못했습니다:', src)
      sizes.set(src, { w: 4, h: 3, missing: true })
      resolve(sizes.get(src))
    }
    img.src = src
  })
  cache.set(src, p)
  return p
}

export function loadAll(srcs) {
  return Promise.all(srcs.map(loadImage))
}

export function sizeOf(src) {
  return sizes.get(src) || null
}

export function isLoaded(srcs) {
  return srcs.every((s) => sizes.has(s))
}
