let warnedOnce = false

const warnOnce = (msg) => {
  if (!warnedOnce) {
    warnedOnce = true
    console.info(msg)
  }
}

const withTimeout = (ms) => {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), ms)
  return { signal: controller.signal, cancel: () => clearTimeout(id) }
}

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000'

export const fetchSellerScore = async (features) => {
  try {
    const t = withTimeout(2000)
    const res = await fetch(`${AI_SERVICE_URL}/ai/seller-score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(features),
      signal: t.signal,
    })
    t.cancel()
    if (!res.ok) return null
    const data = await res.json()
    return data
  } catch (err) {
    warnOnce(`[ai] FastAPI service not reachable (${err?.message || err}) — using rule-only scoring.`)
    return null
  }
}

export const pingAiService = async () => {
  try {
    const t = withTimeout(1500)
    const res = await fetch(`${AI_SERVICE_URL}/health`, { signal: t.signal })
    t.cancel()
    if (!res.ok) return false
    return true
  } catch (_err) {
    return false
  }
}

export const fetchAnomalyScore = async (features) => {
  try {
    const t = withTimeout(2000)
    const res = await fetch(`${AI_SERVICE_URL}/ai/seller-anomaly`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(features),
      signal: t.signal,
    })
    t.cancel()
    if (!res.ok) return null
    const data = await res.json()
    return typeof data?.anomaly_score === 'number' ? data.anomaly_score : null
  } catch (err) {
    warnOnce(`[ai] Anomaly service not reachable (${err?.message || err}) — using rule-only fraud scoring.`)
    return null
  }
}



