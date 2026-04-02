import prisma from './prisma.service.js'
import { recomputeSellerStats } from './sellerStats.service.js'
import { fetchSellerScore } from './ai.service.js'

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

const recentActivityScore = (lastActiveAt) => {
  if (!lastActiveAt) return 0
  const days = (Date.now() - lastActiveAt.getTime()) / (1000 * 60 * 60 * 24)
  if (days <= 3) return 1
  if (days <= 14) return 0.7
  if (days <= 30) return 0.5
  if (days <= 60) return 0.3
  return 0.1
}

export const computeTrustScore = ({
  profileCompleteness = 0,
  activeProducts = 0,
  completionRate = 0,
  avgRating = 0,
  lastActiveAt = null,
}) => {
  const profileScore = clamp(profileCompleteness / 100, 0, 1)
  const activeProductsScore = activeProducts > 0 ? clamp(activeProducts / 5, 0, 1) : 0
  const successScore = clamp(completionRate, 0, 1)
  const ratingScore = clamp(avgRating / 5, 0, 1)
  const activityScore = recentActivityScore(lastActiveAt)

  const trustScore =
    profileScore * 25 +
    activeProductsScore * 20 +
    successScore * 25 +
    ratingScore * 20 +
    activityScore * 10

  const score = Math.round(clamp(trustScore, 0, 100))
  let trustBand = 'LOW'
  if (score >= 71) trustBand = 'HIGH'
  else if (score >= 41) trustBand = 'MEDIUM'

  return { score, trustBand }
}

// Lightweight telemetry (in-memory)
const telemetry = {
  requests: 0,
  mlUsed: 0,
  rankSum: 0,
  lastAiErrorLogged: false,
}

const logOnce = (msg) => {
  if (!telemetry.lastAiErrorLogged) {
    telemetry.lastAiErrorLogged = true
    console.info(msg)
  }
}

const computeRuleRank = ({ trustScore, recentScore, activeScore, aiAvailable }) => {
  // Base weights
  let wTrust = 0.7
  let wRecent = 0.1
  let wActive = 0.1
  let wAi = 0.1

  if (!aiAvailable) {
    // Re-normalize rule weights to 100%
    const total = wTrust + wRecent + wActive
    wTrust = (wTrust / total)
    wRecent = (wRecent / total)
    wActive = (wActive / total)
    wAi = 0
  }

  const ruleComponent = trustScore * wTrust + recentScore * wRecent + activeScore * wActive
  return { ruleComponent, wAi }
}

const bandForRank = (score) => {
  if (score >= 80) return 'Top Supplier'
  if (score >= 60) return 'Recommended'
  return 'Standard'
}

export const getSellerTrust = async (sellerId) => {
  if (!sellerId) return null

  const supplier = await prisma.supplier.findUnique({
    where: { id: sellerId },
    include: { user: true },
  })
  if (!supplier) return null

  const stats = await recomputeSellerStats(sellerId)
  const accountAgeDays = supplier.createdAt ? (Date.now() - supplier.createdAt.getTime()) / (1000 * 60 * 60 * 24) : 0

  const trust = computeTrustScore({
    profileCompleteness: supplier.user?.profileCompleteness || 0,
    activeProducts: stats?.activeProducts || 0,
    completionRate: stats?.completionRate || 0,
    avgRating: stats?.avgRating || 0,
    lastActiveAt: supplier.user?.lastActiveAt || supplier.createdAt,
  })

  const aiPayload = {
    profile_completeness: supplier.user?.profileCompleteness || 0,
    active_products_count: stats?.activeProducts || 0,
    order_completion_rate: stats?.completionRate || 0,
    return_rate: stats?.returnRate || 0,
    avg_rating: stats?.avgRating || 0,
    avg_response_time: stats?.avgResponseTime || 0,
    account_age_days: accountAgeDays,
  }
  const aiScore = await fetchSellerScore(aiPayload)
  const aiAvailable = !!aiScore
  if (!aiAvailable) {
    logOnce('[trust] AI service unavailable, falling back to rule-based ranking.')
  }

  const resolvedTrustScore = typeof aiScore?.trust_score === 'number' ? aiScore.trust_score : trust.score
  const resolvedTrustLevel =
    resolvedTrustScore >= 71 ? 'HIGH' : resolvedTrustScore >= 41 ? 'MEDIUM' : 'LOW'

  const recentScorePct = recentActivityScore(supplier.user?.lastActiveAt || supplier.createdAt) * 100
  const activeScorePct = (stats?.activeProducts || 0) > 0 ? clamp((stats.activeProducts / 5) * 100, 0, 100) : 0
  const { ruleComponent, wAi } = computeRuleRank({
    trustScore: resolvedTrustScore,
    recentScore: recentScorePct,
    activeScore: activeScorePct,
    aiAvailable,
  })
  const mlQualityScore = aiAvailable && typeof aiScore?.seller_quality_score === 'number' ? aiScore.seller_quality_score : null
  const aiComponent = mlQualityScore !== null ? mlQualityScore * 100 * wAi : 0
  const supplierRankScore = Math.round(clamp(ruleComponent + aiComponent, 0, 100))
  const supplierRankBand = bandForRank(supplierRankScore)

  telemetry.requests += 1
  telemetry.rankSum += supplierRankScore
  if (aiAvailable && mlQualityScore !== null) telemetry.mlUsed += 1
  if (telemetry.requests % 20 === 0) {
    console.info(
      `[trust] telemetry: ai_available=${aiAvailable} ml_usage_rate=${telemetry.requests ? (telemetry.mlUsed / telemetry.requests).toFixed(2) : 0} avg_rank_score=${telemetry.requests ? Math.round(telemetry.rankSum / telemetry.requests) : 0}`,
    )
  }

  return {
    sellerId,
    trust_score: resolvedTrustScore,
    trust_level: resolvedTrustLevel,
    supplier_rank_score: supplierRankScore,
    supplier_rank_band: supplierRankBand,
    profile_completeness: supplier.user?.profileCompleteness || 0,
    active_products: stats?.activeProducts || 0,
    order_completion_rate: stats?.completionRate || 0,
    avg_rating: stats?.avgRating || 0,
    avg_response_time: stats?.avgResponseTime || 0,
    return_rate: stats?.returnRate || 0,
    last_order_at: stats?.lastOrderAt || null,
    last_active_at: supplier.user?.lastActiveAt || null,
    manual_verified: supplier.user?.manualVerified || supplier.verified || false,
    seller_quality_score: aiScore?.seller_quality_score ?? null,
    risk: aiScore?.risk ?? null,
    ai_source: aiScore ? 'fastapi' : 'rule_fallback',
    disclosure:
      'AI-generated insights assist decision-making. Final outcomes are rule-validated and human-controlled.',
    telemetry: {
      ai_available: aiAvailable,
      ml_usage_rate: telemetry.requests ? Number((telemetry.mlUsed / telemetry.requests).toFixed(3)) : 0,
      avg_rank_score: telemetry.requests ? Math.round(telemetry.rankSum / telemetry.requests) : null,
    },
  }
}


