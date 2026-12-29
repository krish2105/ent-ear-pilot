import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',                       // works from any folder on the college machine
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500, license: { fileName: 'licences/software.txt' } },
  test: { include: ['tests/unit/**/*.test.ts'] },
})
