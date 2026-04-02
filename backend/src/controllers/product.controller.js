import prisma from '../services/prisma.service.js'
import { recomputeSellerStats } from '../services/sellerStats.service.js'
import { validationResult } from 'express-validator'

export const listProducts = async (req, res, next) => {
  try {
    const { supplierId, category } = req.query
    const products = await prisma.product.findMany({
      where: {
        supplierId: supplierId || undefined,
        category: category || undefined,
      },
      include: { supplier: true },
      orderBy: { createdAt: 'desc' },
    })
    res.json(products)
  } catch (err) {
    next(err)
  }
}

export const createProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg })
    if (!req.user?.roles?.includes('SELLER')) return res.status(403).json({ error: 'Seller role required' })
    if ((req.user?.activeRole || '').toUpperCase() !== 'SELLER') return res.status(403).json({ error: 'Switch to Seller role to add products' })

    const supplier = await prisma.supplier.findUnique({ where: { userId: req.user.id } })
    if (!supplier) return res.status(409).json({ error: 'Supplier profile not found for this seller' })

    const { name, description, price, moq, category, images = [] } = req.body

    // Prevent rapid duplicate submissions (same name) within 20 seconds
    const recent = await prisma.product.findFirst({
      where: { supplierId: supplier.id, name },
      orderBy: { createdAt: 'desc' },
    })
    if (recent && Date.now() - recent.createdAt.getTime() < 20_000) {
      return res.status(200).json(recent)
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        moq,
        category,
        images,
        supplierId: supplier.id,
        status: 'ACTIVE',
      },
      include: { supplier: true },
    })
    await recomputeSellerStats(supplier.id)
    res.status(201).json(product)
  } catch (err) {
    next(err)
  }
}

export const updateProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg })
    if (!req.user?.roles?.includes('SELLER')) return res.status(403).json({ error: 'Seller role required' })
    if ((req.user?.activeRole || '').toUpperCase() !== 'SELLER') return res.status(403).json({ error: 'Switch to Seller role to update products' })

    const supplier = await prisma.supplier.findUnique({ where: { userId: req.user.id } })
    if (!supplier) return res.status(409).json({ error: 'Supplier profile not found for this seller' })

    const { id } = req.params
    const existing = await prisma.product.findUnique({ where: { id } })
    if (!existing) return res.status(404).json({ error: 'Product not found' })
    if (existing.supplierId !== supplier.id) return res.status(403).json({ error: 'Not authorized to update this product' })

    const { name, description, price, moq, category, images } = req.body
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(description ? { description } : {}),
        ...(price !== undefined ? { price } : {}),
        ...(moq !== undefined ? { moq } : {}),
        ...(category ? { category } : {}),
        ...(images ? { images } : {}),
      },
      include: { supplier: true },
    })
    await recomputeSellerStats(supplier.id)
    res.json(product)
  } catch (err) {
    next(err)
  }
}

export const getProduct = async (req, res, next) => {
  try {
    const { id } = req.params
    const product = await prisma.product.findUnique({
      where: { id },
      include: { supplier: true },
    })
    if (!product) return res.status(404).json({ error: 'Product not found' })
    res.json(product)
  } catch (err) {
    next(err)
  }
}

export const listProductComments = async (req, res, next) => {
  try {
    const { id } = req.params
    const limit = Math.min(Number(req.query.limit) || 20, 50)
    const cursor = req.query.cursor
    const comments = await prisma.productComment.findMany({
      where: { productId: id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      include: { user: { select: { id: true, name: true, email: true, roles: true } } },
    })
    res.json(comments)
  } catch (err) {
    next(err)
  }
}

export const createProductComment = async (req, res, next) => {
  try {
    const { id } = req.params
    const { content } = req.body
    if (!content || typeof content !== 'string' || content.trim().length < 2) {
      return res.status(400).json({ error: 'Comment must be at least 2 characters' })
    }
    if (!req.user?.roles?.includes('BUYER')) {
      return res.status(403).json({ error: 'Only buyers can comment' })
    }
    const product = await prisma.product.findUnique({ where: { id } })
    if (!product) return res.status(404).json({ error: 'Product not found' })
    const hasCompletedOrder = await prisma.order.findFirst({
      where: {
        buyerId: req.user.id,
        productId: id,
        status: 'COMPLETED',
      },
    })
    if (!hasCompletedOrder) {
      return res.status(403).json({ error: 'Purchase and complete delivery before commenting' })
    }
    const comment = await prisma.productComment.create({
      data: {
        productId: id,
        userId: req.user.id,
        content: content.trim(),
        demoData: !!product.demoData,
      },
      include: { user: { select: { id: true, name: true, email: true, roles: true } } },
    })
    res.status(201).json(comment)
  } catch (err) {
    next(err)
  }
}

