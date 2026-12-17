import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// story.json 과 이미지/사운드는 public/ 아래에 두고 런타임에 불러옵니다.
// 그래서 콘텐츠를 바꿀 때 코드 수정이 필요 없습니다.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', assetsDir: '_app', assetsInlineLimit: 0 },
  server: { host: true },
})
