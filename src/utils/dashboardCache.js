const KEY = (mode) => `ddai_cache_dashboard_${mode}`

export const readDashboardCache = (mode, ttlMs) => {
  if (typeof window === 'undefined') return { data: null, expired: true }
  try {
    const raw = localStorage.getItem(KEY(mode))
    if (!raw) return { data: null, expired: true }
    const parsed = JSON.parse(raw)
    const ts = parsed?.ts || 0
    const expired = Date.now() - ts > ttlMs
    return { data: parsed?.data || null, expired }
  } catch {
    return { data: null, expired: true }
  }
}

export const writeDashboardCache = (mode, data) => {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(KEY(mode), JSON.stringify({ ts: Date.now(), data }))
  } catch {
    /* ignore */
  }
}

export const clearDashboardCache = (mode) => {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(KEY(mode))
  } catch {
    /* ignore */
  }
}

