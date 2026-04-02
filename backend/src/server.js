import dotenv from 'dotenv'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dotEnvPath = path.resolve(__dirname, '../.env')
const fallbackEnvPath = path.resolve(__dirname, '../env.example')

// Load env.example first (safe defaults for local dev), then let .env override it if present.
// This avoids the common "empty .env exists" issue where DATABASE_URL becomes an empty string.
dotenv.config({ path: fallbackEnvPath })
if (fs.existsSync(dotEnvPath)) {
  dotenv.config({ path: dotEnvPath, override: true })
}

// Important: load env BEFORE importing the app, because Prisma reads DATABASE_URL during module init.
const { default: app } = await import('./app.js')
import { pingAiService } from './services/ai.service.js'

const port = process.env.PORT || 4000

app.listen(port, () => {
  console.log(`DealsDouble.AI API listening on port ${port}`)
  ;(async () => {
    const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000'
    let aiReachable = false
    try {
      aiReachable = await pingAiService()
    } catch (err) {
      aiReachable = false
      console.info(`[health] AI service check failed (${err?.message || err})`)
    }
    console.info(`[health] AI_SERVICE_URL=${aiUrl} reachable=${aiReachable} ml_boost=${aiReachable}`)
  })()
})

// nodemon restart trigger (no-op)

