// Single-origin demo server. Keep the local development entry point unchanged.
const { resolve } = require('node:path')
const { createApp } = require('./dist/main.js')

async function start() {
  const app = await createApp()
  const root = resolve(__dirname, '../web/dist')
  app.useStaticAssets(root)
  app.use((req, res, next) => {
    if (req.method !== 'GET' || /^\/api(?:\/|$)/i.test(req.path) || !req.accepts('html')) {
      return next()
    }
    res.sendFile(resolve(root, 'index.html'))
  })
  app.enableShutdownHooks()
  await app.listen(Number(process.env.PORT || 10000), '0.0.0.0')
}
start().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
