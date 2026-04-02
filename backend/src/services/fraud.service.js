import prisma from './prisma.service.js'
import { fetchAnomalyScore } from './ai.service.js'

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

const weightSignals = (signals) => {
  // Each signal contributes 0–20; cap at 100
  let score = 0
  if (signals.very_low_completion_rate) score += 20
  if (signals.high_cancellation_rate) score += 20
  if (signals.abnormal_rating_pattern) score += 15
  if (signals.zero_response_or_slow_response) score += 15
  if (signals.high_lead_drop_rate) score += 15
  if (signals.sudden_spike_in_orders) score += 15
  return clamp(score, 0, 100)
}

const bandForRisk = (score) => {
  if (score >= 61) return 'High'
  if (score >= 31) return 'Medium'
  return 'Low'
}

export const computeFraudSignals = async (sellerId) => {
  if (!sellerId) return null

  const [stats, supplier] = await Promise.all([
    prisma.sellerStats.findUnique({ where: { sellerId } }),
    prisma.supplier.findUnique({ where: { id: sellerId } }),
  ])
  if (!stats || !supplier) return null

  const now = Date.now()
  const twoWeeksAgo = new Date(now - 14 * 24 * 60 * 60 * 1000)
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000)
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)

  const [recentFiveStar, leadDropAgg, ordersLast7, ordersPrev30, leadsNoResponse] = await Promise.all([
    prisma.review.count({ where: { sellerId, rating: 5, createdAt: { gte: twoWeeksAgo } } }),
    prisma.lead.groupBy({
      by: ['status'],
      where: { supplierId: sellerId, createdAt: { gte: thirtyDaysAgo } },
      _count: { _all: true },
    }),
    prisma.order.count({ where: { supplierId: sellerId, createdAt: { gte: sevenDaysAgo } } }),
    prisma.order.count({ where: { supplierId: sellerId, createdAt: { lt: sevenDaysAgo, gte: thirtyDaysAgo } } }),
    prisma.lead.count({ where: { supplierId: sellerId, firstResponseAt: null } }),
  ])

  const totalOrders = stats.totalOrders || 0
  const completionRate = stats.completionRate || 0
  const cancellationRate = totalOrders > 0 ? (stats.cancelledOrders || 0) / totalOrders : 0

  const dropTotal = leadDropAgg.reduce((a, b) => a + b._count._all, 0)
  const dropCount = leadDropAgg
    .filter((g) => ['EXPIRED', 'CANCELLED'].includes(g.status))
    .reduce((a, b) => a + b._count._all, 0)
  const leadDropRate = dropTotal > 0 ? dropCount / dropTotal : 0

  const orderVelocityPrev30 = ordersPrev30 / 30
  const orderVelocity7 = ordersLast7 / 7
  const suddenSpike =
    orderVelocityPrev30 > 0 ? orderVelocity7 > orderVelocityPrev30 * 2.5 : ordersLast7 >= 5 // heuristic fallback

  const signals = {
    very_low_completion_rate: completionRate < 0.4,
    high_cancellation_rate: cancellationRate > 0.3,
    abnormal_rating_pattern: recentFiveStar >= 3,
    zero_response_or_slow_response: (stats.avgResponseTime || 0) >= 48 || leadsNoResponse > 0,
    high_lead_drop_rate: leadDropRate > 0.5,
    sudden_spike_in_orders: suddenSpike,
  }

  const baseScore = weightSignals(signals)
  const fraudBand = bandForRisk(baseScore)

  // Optional ML anomaly adjust (max +15)
  let mlAnomalyScore = null
  let adjustedScore = baseScore
  try {
    const anomaly = await fetchAnomalyScore({
      completion_rate: completionRate,
      cancellation_rate: cancellationRate,
      return_rate: stats.returnRate || 0,
      avg_rating: stats.avgRating || 0,
      avg_response_time: stats.avgResponseTime || 0,
      order_velocity_7d: orderVelocity7,
    })
    if (typeof anomaly === 'number') {
      mlAnomalyScore = anomaly
      adjustedScore = clamp(baseScore + anomaly * 15, 0, 100)
    }
  } catch (err) {
    // Swallow errors to keep non-blocking
    console.info(`[fraud] anomaly fetch failed for seller ${sellerId}: ${err?.message || err}`)
  }

  const adjustedBand = bandForRisk(adjustedScore)

  return {
    sellerId,
    ruleSignals: signals,
    fraudRiskScore: adjustedScore,
    fraudRiskBand: adjustedBand,
    mlAnomalyScore,
    baseScore,
    baseBand: fraudBand,
    computedAt: new Date(),
  }
}

export const persistFraudInsight = async (insight) => {
  if (!insight?.sellerId) return null
  const { sellerId } = insight
  try {
    const saved = await prisma.sellerFraudInsight.upsert({
      where: { sellerId },
      update: {
        fraudRiskScore: insight.fraudRiskScore,
        fraudRiskBand: insight.fraudRiskBand,
        ruleSignals: insight.ruleSignals,
        mlAnomalyScore: insight.mlAnomalyScore,
        computedAt: insight.computedAt || new Date(),
      },
      create: {
        sellerId,
        fraudRiskScore: insight.fraudRiskScore,
        fraudRiskBand: insight.fraudRiskBand,
        ruleSignals: insight.ruleSignals,
        mlAnomalyScore: insight.mlAnomalyScore,
        computedAt: insight.computedAt || new Date(),
      },
    })
    console.info(
      `[fraud] seller=${sellerId} risk=${saved.fraudRiskScore.toFixed(1)} band=${saved.fraudRiskBand} ai_used=${
        insight.mlAnomalyScore !== null
      }`,
    )
    return saved
  } catch (err) {
    console.info(`[fraud] persist failed for seller ${sellerId}: ${err?.message || err}`)
    return null
  }
}

export const computeAndStoreFraudInsight = async (sellerId) => {
  const insight = await computeFraudSignals(sellerId)
  if (!insight) return null
  return persistFraudInsight(insight)
}


