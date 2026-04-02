import prisma from '../services/prisma.service.js'

const rangeToDays = (range) => {
  if (range === '60d') return 60
  if (range === '90d') return 90
  return 30
}

const demoFilter = (isDemo) => (isDemo ? { demoData: true } : { demoData: false })

const startOfDay = (d) => {
  const nd = new Date(d)
  nd.setHours(0, 0, 0, 0)
  return nd
}

const bucketKey = (date, useWeek) => {
  const d = new Date(date)
  if (!useWeek) {
    return d.toISOString().slice(0, 10)
  }
  const firstDayOfYear = new Date(d.getFullYear(), 0, 1)
  const pastDaysOfYear = (d - firstDayOfYear) / (24 * 60 * 60 * 1000)
  const week = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  return `${d.getFullYear()}-W${week}`
}

export const getSellerAnalytics = async (req, res, next) => {
  try {
    if (!req.user?.roles?.includes('SELLER')) return res.status(403).json({ error: 'Seller role required' })
    const sellerUserId = req.user.id
    const supplier = await prisma.supplier.findUnique({
      where: { userId: sellerUserId },
      select: { id: true, demoData: true },
    })
    if (!supplier) return res.status(409).json({ error: 'Supplier profile not found for this seller' })

    const days = rangeToDays(req.query.range)
    const now = new Date()
    const currentStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
    const prevStart = new Date(currentStart.getTime() - days * 24 * 60 * 60 * 1000)
    const prevEnd = currentStart

    const demoWhere = demoFilter(!!supplier.demoData)
    const orderBaseWhere = {
      supplierId: supplier.id,
      status: 'COMPLETED',
      completedAt: { gte: currentStart },
      ...demoWhere,
    }

    // Revenue current & previous
    const [currentRevenueAgg, prevRevenueAgg] = await Promise.all([
      prisma.order.aggregate({
        where: orderBaseWhere,
        _sum: { orderValue: true },
      }),
      prisma.order.aggregate({
        where: {
          supplierId: supplier.id,
          status: 'COMPLETED',
          completedAt: { gte: prevStart, lt: prevEnd },
          ...demoWhere,
        },
        _sum: { orderValue: true },
      }),
    ])
    const revenue = currentRevenueAgg._sum.orderValue || 0
    const prevRevenue = prevRevenueAgg._sum.orderValue || 0
    const revenueChangePct = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : revenue > 0 ? 100 : 0

    // Conversion: completed orders / total leads in range
    const [completedOrdersCount, totalLeadsCount] = await Promise.all([
      prisma.order.count({ where: orderBaseWhere }),
      prisma.lead.count({
        where: { supplierId: supplier.id, createdAt: { gte: currentStart }, ...demoWhere },
      }),
    ])
    const conversion = totalLeadsCount > 0 ? (completedOrdersCount / totalLeadsCount) * 100 : 0

    // On-time dispatch: completedAt <= createdAt + 7 days
    const completedOrders = await prisma.order.findMany({
      where: orderBaseWhere,
      select: { createdAt: true, completedAt: true },
    })
    let onTimeDispatch = 0
    if (completedOrders.length) {
      const onTime = completedOrders.filter((o) => {
        if (!o.completedAt || !o.createdAt) return false
        const slaMs = 7 * 24 * 60 * 60 * 1000
        return o.completedAt.getTime() <= o.createdAt.getTime() + slaMs
      }).length
      onTimeDispatch = (onTime / completedOrders.length) * 100
    }

    // Revenue trend (day or week buckets)
    const useWeek = days > 45
    const ordersForTrend = await prisma.order.findMany({
      where: orderBaseWhere,
      select: { completedAt: true, orderValue: true },
      orderBy: { completedAt: 'asc' },
    })
    const trendMap = new Map()
    ordersForTrend.forEach((o) => {
      if (!o.completedAt) return
      const key = bucketKey(o.completedAt, useWeek)
      trendMap.set(key, (trendMap.get(key) || 0) + (o.orderValue || 0))
    })
    const revenueTrend = Array.from(trendMap.entries())
      .map(([period, value]) => ({ period, value }))
      .sort((a, b) => (a.period > b.period ? 1 : -1))

    // Region performance (buyer location not stored today) -> empty if not available
    const topRegions = []

    // Product mix (completed orders by product)
    const productMixAgg = await prisma.order.groupBy({
      by: ['productId'],
      where: orderBaseWhere,
      _count: { _all: true },
    })
    const productIds = productMixAgg.map((p) => p.productId)
    const products = productIds.length
      ? await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } })
      : []
    const productNameMap = Object.fromEntries(products.map((p) => [p.id, p.name]))
    const productMix = productMixAgg.map((p) => ({
      productId: p.productId,
      name: productNameMap[p.productId] || 'Product',
      count: p._count._all,
    }))

    // Alerts
    const alerts = []
    // avg_response_time > 20 mins (stats stored in hours)
    const statsCurrent = await prisma.sellerStats.findUnique({ where: { sellerId: supplier.id } })
    const statsPrev = await prisma.sellerStats.findFirst({
      where: { sellerId: supplier.id },
      orderBy: { updatedAt: 'desc' },
    })
    const avgResponseMins = (statsCurrent?.avgResponseTime || 0) * 60
    if (avgResponseMins > 20) {
      alerts.push('Lead response time above 20 mins — improve follow-ups.')
    }
    // completion rate drop >10% vs previous period
    if (statsCurrent) {
      const currentRate = statsCurrent.completionRate || 0
      const prevRate = statsPrev?.completionRate || 0
      if (prevRate > 0 && prevRate - currentRate > 0.1) {
        alerts.push('Completion rate dropped >10% vs previous period — review pipeline.')
      }
    }
    // fraud risk high
    const fraudInsight = await prisma.sellerFraudInsight.findUnique({ where: { sellerId: supplier.id } })
    if (fraudInsight?.fraudRiskBand?.toLowerCase() === 'high') {
      alerts.push('Internal caution: elevated fraud signals detected.')
    }
    // no orders in last 14 days
    const recentOrders = await prisma.order.count({
      where: {
        supplierId: supplier.id,
        status: 'COMPLETED',
        completedAt: { gte: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) },
        ...demoWhere,
      },
    })
    if (recentOrders === 0) {
      alerts.push('No completed orders in the last 14 days — re-engage leads.')
    }

    const response = {
      mode: 'real',
      revenue,
      revenueChangePct,
      conversion,
      onTimeDispatch,
      revenueTrend,
      topRegions,
      productMix,
      alerts,
    }

    res.json(response)
  } catch (err) {
    next(err)
  }
}


