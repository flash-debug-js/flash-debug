import { defineConfig } from 'nitro'

export default defineConfig({
  serverDir: './server',
  serveStatic: 'node',
  routeRules: {
    '/**': {
      cors: true,
    },
  },
  publicAssets: [
    {
      dir: '../inspector/dist',
      maxAge: 0,
    },
  ],
})
