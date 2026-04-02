import { Router } from 'express'
import { createOrder, getOrder, listOrders, updateOrderStatus } from '../controllers/order.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.get('/', listOrders)
router.get('/:id', getOrder)
router.post('/', authMiddleware, createOrder)
router.patch('/:id/status', authMiddleware, updateOrderStatus)

export default router

