import prisma from '../services/prisma.service.js'
import { recomputeSellerStats } from '../services/sellerStats.service.js'

export const listOrders = async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: { product: true, supplier: true, buyer: true, seller: true },
      orderBy: { createdAt: 'desc' },
    })
    res.json(orders.map((o) => ({ ...o, totalAmount: o.orderValue || o.totalPrice || 0 })))
  } catch (err) {
    next(err)
  }
}

export const getOrder = async (req, res, next) => {
  try {
    const { id } = req.params
    const order = await prisma.order.findUnique({
      where: { id },
      include: { product: true, supplier: true, buyer: true, seller: true },
    })
    if (!order) return res.status(404).json({ error: 'Order not found' })
    res.json({ ...order, totalAmount: order.orderValue || order.totalPrice || 0 })
  } catch (err) {
    next(err)
  }
}

export const createOrder = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body
    const qtyRaw = quantity === undefined || quantity === null || quantity === '' ? null : Number(quantity)
    if (!productId) return res.status(400).json({ error: 'productId required' })
    if (!req.user?.roles?.includes('BUYER')) return res.status(403).json({ error: 'Buyer role required' })
    if ((req.user?.activeRole || '').toUpperCase() !== 'BUYER') return res.status(403).json({ error: 'Switch to Buyer role to place orders' })

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { supplier: true },
    })
    if (!product) return res.status(404).json({ error: 'Product not found' })

    const qty = qtyRaw && qtyRaw > 0 ? qtyRaw : product.moq
    if (!qty || qty <= 0) return res.status(400).json({ error: 'quantity must be positive' })
    if (qty < product.moq) return res.status(400).json({ error: `Quantity must be at least MOQ (${product.moq})` })

    // sellerId is derived from the supplier's linked user. If missing, we can't route the order to a seller inbox safely.
    const sellerId = product.supplier?.userId || null
    if (!sellerId) return res.status(409).json({ error: 'Supplier is not configured to receive orders yet' })

    // Prevent duplicate orders on rapid clicks (idempotent-ish): if same buyer/product exists very recently, return it.
    const recent = await prisma.order.findFirst({
      where: {
        buyerId: req.user.id,
        productId: product.id,
        status: 'PLACED',
        createdAt: { gte: new Date(Date.now() - 15 * 1000) },
      },
      include: { product: true, supplier: true, buyer: true, seller: true },
    })
    if (recent) return res.status(200).json({ ...recent, totalAmount: recent.orderValue || recent.totalPrice })

    const totalPrice = product.price * qty
    const order = await prisma.order.create({
      data: {
        productId: product.id,
        supplierId: product.supplierId,
        quantity: qty,
        totalPrice,
        orderValue: totalPrice,
        status: 'PLACED',
        buyerId: req.user.id,
        sellerId,
      },
      include: { product: true, supplier: true, buyer: true, seller: true },
    })
    await recomputeSellerStats(product.supplierId)
    res.status(201).json({ ...order, totalAmount: order.orderValue || order.totalPrice || 0 })
  } catch (err) {
    next(err)
  }
}

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status } = req.body
    const nextStatus = (status || '').toUpperCase()
    if (!['CONFIRMED', 'COMPLETED', 'CANCELLED', 'RETURNED'].includes(nextStatus)) {
      return res.status(400).json({ error: 'status must be CONFIRMED, COMPLETED, CANCELLED, or RETURNED' })
    }
    if (!req.user?.roles?.includes('SELLER')) return res.status(403).json({ error: 'Seller role required' })
    if ((req.user?.activeRole || '').toUpperCase() !== 'SELLER') return res.status(403).json({ error: 'Switch to Seller role to update orders' })

    const order = await prisma.order.findUnique({
      where: { id },
      include: { supplier: true },
    })
    if (!order) return res.status(404).json({ error: 'Order not found' })

    // Ensure seller owns this supplier profile if linked.
    if (order.supplier?.userId && order.supplier.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not allowed' })
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(nextStatus === 'COMPLETED' ? { completedAt: new Date() } : {}),
      },
      include: { product: true, supplier: true, buyer: true, seller: true },
    })
    await recomputeSellerStats(order.supplierId)
    res.json({ ...updated, totalAmount: updated.orderValue || updated.totalPrice || 0 })
  } catch (err) {
    next(err)
  }
}

