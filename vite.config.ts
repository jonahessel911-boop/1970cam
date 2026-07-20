import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { wifiScanPlugin } from './vite.wifi-plugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), wifiScanPlugin()],
})
