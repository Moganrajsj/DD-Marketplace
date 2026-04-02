import prisma from '../services/prisma.service.js'
import { recomputeSellerStats } from '../services/sellerStats.service.js'

export const listLeads = async (req, res, next) => {
  try {
    const where = {}
    if (req.user?.roles?.includes('SELLER')) {
      where.supplier = { userId: req.user.id }
    } else if (req.user?.roles?.includes('BUYER')) {
      where.buyerId = req.user.id
    } else {
      return res.json([])
    }

    const leads = await prisma.lead.findMany({
      where,
      include: { product: true, supplier: true, buyer: true },
      orderBy: { createdAt: 'desc' },
    })
    res.json(leads)
  } catch (err) {
    next(err)
  }
}

export const getLead = async (req, res, next) => {
  try {
    const { id } = req.params
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { product: true, supplier: true, buyer: true },
    })
    if (!lead) return res.status(404).json({ error: 'Lead not found' })

    if (req.user?.roles?.includes('SELLER') && lead.supplier?.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not allowed' })
    }
    if (req.user?.roles?.includes('BUYER') && lead.buyerId !== req.user.id) {
      return res.status(403).json({ error: 'Not allowed' })
    }

    res.json(lead)
  } catch (err) {
    next(err)
  }
}

export const updateLeadStatus = async (req, res, next) => {
  try {
    if (!req.user?.roles?.includes('SELLER')) return res.status(403).json({ error: 'Seller role required' })
    if ((req.user?.activeRole || '').toUpperCase() !== 'SELLER') return res.status(403).json({ error: 'Switch to Seller role to respond' })
    const { id } = req.params
    const { status } = req.body
    const nextStatus = (status || '').toUpperCase()
    if (!['RESPONDED', 'QUOTED', 'CANCELLED', 'EXPIRED'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status' })
    }

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { supplier: true },
    })
    if (!lead) return res.status(404).json({ error: 'Lead not found' })
    if (lead.supplier?.userId !== req.user.id) return res.status(403).json({ error: 'Not allowed' })

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        status: nextStatus,
        firstResponseAt: lead.firstResponseAt || new Date(),
      },
      include: { product: true, supplier: true, buyer: true },
    })
    await recomputeSellerStats(lead.supplierId)
    res.json(updated)
  } catch (err) {
    next(err)
  }
}


