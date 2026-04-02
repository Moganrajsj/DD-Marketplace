import prisma from '../services/prisma.service.js'
import { getSellerTrust } from '../services/trust.service.js'

const attachTrust = async (suppliers) => {
  return Promise.all(
    suppliers.map(async (s) => {
      const trust = await getSellerTrust(s.id)
      const trustScore = trust?.trust_score ?? 0
      const trustLevel = trust?.trust_level ?? 'LOW'
      const rankScore = trust?.supplier_rank_score ?? trustScore
      const rankBand = trust?.supplier_rank_band ?? 'Standard'
      // Backward compatibility: keep boolean flags derived from score (no UI changes required)
      const verifiedRule = trustScore >= 71
      const aiVerified = trustScore >= 71
      return {
        ...s,
        trustScore,
        trust_level: trustLevel,
        trust_score: trustScore,
        supplier_rank_score: rankScore,
        supplier_rank_band: rankBand,
        verifiedRule,
        aiVerified,
      }
    }),
  )
}

export const listSuppliers = async (_req, res, next) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { createdAt: 'desc' },
    })
    const enriched = await attachTrust(suppliers)
    const sorted = [...enriched].sort((a, b) => {
      const rankDiff = (b.supplier_rank_score || 0) - (a.supplier_rank_score || 0)
      if (rankDiff !== 0) return rankDiff
      return (b.trust_score || 0) - (a.trust_score || 0)
    })
    res.json(sorted)
  } catch (err) {
    next(err)
  }
}

export const getSupplier = async (req, res, next) => {
  try {
    const { id } = req.params
    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        products: true,
      },
    })
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' })
    const [enriched] = await attachTrust([supplier])
    res.json(enriched)
  } catch (err) {
    next(err)
  }
}

