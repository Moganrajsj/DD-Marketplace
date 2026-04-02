// Minimal Phase 6/7 verification script (no test framework required).
// Usage: node scripts/verify-phase6.js
// Requires BACKEND_URL env (defaults to http://localhost:4000/api).

const BASE = process.env.BACKEND_URL || 'http://localhost:4000/api'

const fetchJson = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed ${res.status}`)
  return res.json()
}

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg)
}

const main = async () => {
  console.log(`[verify] Using backend: ${BASE}`)
  const suppliers = await fetchJson(`${BASE}/suppliers`)
  assert(Array.isArray(suppliers) && suppliers.length > 0, 'No suppliers returned')

  const first = suppliers[0]
  const trust = await fetchJson(`${BASE}/trust/seller/${first.id}`)

  // Trust API checks
  assert(typeof trust.trust_score === 'number', 'trust_score missing')
  assert(['HIGH', 'MEDIUM', 'LOW'].includes(trust.trust_level), 'trust_level invalid')
  assert(typeof trust.verifiedRule === 'boolean' || trust.verifiedRule === undefined, 'verifiedRule missing/invalid')
  assert(typeof trust.aiVerified === 'boolean' || trust.aiVerified === undefined, 'aiVerified missing/invalid')
  assert(typeof trust.disclosure === 'string' && trust.disclosure.length > 0, 'disclosure missing')

  // Buyer supplier list checks
  const buyerSuppliers = await fetchJson(`${BASE}/buyer/suppliers`)
  assert(Array.isArray(buyerSuppliers) && buyerSuppliers.length > 0, 'Buyer suppliers empty')
  assert(typeof buyerSuppliers[0].supplier_rank_score === 'number', 'supplier_rank_score missing')
  assert(typeof buyerSuppliers[0].supplier_rank_band === 'string', 'supplier_rank_band missing')

  const sorted = [...buyerSuppliers].sort((a, b) => {
    const rankDiff = (b.supplier_rank_score || 0) - (a.supplier_rank_score || 0)
    if (rankDiff !== 0) return rankDiff
    return (b.trust_score || 0) - (a.trust_score || 0)
  })
  const isSorted = buyerSuppliers.every((s, idx) => s.id === sorted[idx]?.id)
  assert(isSorted, 'Buyer suppliers not sorted by rank then trust')

  console.log('[verify] Phase 6 checks PASSED')
  console.log('[verify] Phase 7 fraud logic is internal-only; no API shape checks needed.')
}

main().catch((err) => {
  console.error('[verify] Phase 6 checks FAILED:', err.message)
  process.exit(1)
})


