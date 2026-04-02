import prisma from './prisma.service.js'
import { computeAndStoreFraudInsight } from './fraud.service.js'

const hoursBetween = (start, end) => {
  if (!start || !end) return null
  const diffMs = end.getTime() - start.getTime()
  if (diffMs < 0) return null
  return diffMs / (1000 * 60 * 60)
}

export const recomputeSellerStats = async (supplierId) => {
  if (!supplierId) return null

  const [totalOrders, completedOrders, returnedOrders, cancelledOrders] = await Promise.all([
    prisma.order.count({ where: { supplierId } }),
    prisma.order.count({ where: { supplierId, status: 'COMPLETED' } }),
    prisma.order.count({ where: { supplierId, status: 'RETURNED' } }),
    prisma.order.count({ where: { supplierId, status: 'CANCELLED' } }),
  ])

  const lastOrder = await prisma.order.findFirst({
    where: { supplierId },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })

  const avgRatingAgg = await prisma.review.aggregate({
    where: { sellerId: supplierId },
    _avg: { rating: true },
  })

  const activeProducts = await prisma.product.count({
    where: { supplierId, status: 'ACTIVE' },
  })

  const leadsWithResponse = await prisma.lead.findMany({
    where: { supplierId, firstResponseAt: { not: null } },
    select: { createdAt: true, firstResponseAt: true },
  })
  const responseHours = leadsWithResponse
    .map((l) => hoursBetween(l.createdAt, l.firstResponseAt))
    .filter((v) => typeof v === 'number')
  const avgResponseTime =
    responseHours.length > 0 ? responseHours.reduce((a, b) => a + b, 0) / responseHours.length : 0

  const completionRate = totalOrders > 0 ? completedOrders / totalOrders : 0
  const returnRate = totalOrders > 0 ? returnedOrders / totalOrders : 0

  const stats = await prisma.sellerStats.upsert({
    where: { sellerId: supplierId },
    update: {
      totalOrders,
      completedOrders,
      cancelledOrders: cancelledOrders + returnedOrders,
      returnRate,
      avgRating: avgRatingAgg._avg.rating || 0,
      avgResponseTime,
      lastOrderAt: lastOrder?.createdAt || null,
      activeProducts,
      completionRate,
    },
    create: {
      sellerId: supplierId,
      totalOrders,
      completedOrders,
      cancelledOrders: cancelledOrders + returnedOrders,
      returnRate,
      avgRating: avgRatingAgg._avg.rating || 0,
      avgResponseTime,
      lastOrderAt: lastOrder?.createdAt || null,
      activeProducts,
      completionRate,
    },
  })

  // Fire-and-forget fraud insight computation; never block primary flows.
  setTimeout(() => {
    computeAndStoreFraudInsight(supplierId).catch(() => {})
  }, 0)

  return stats
}


