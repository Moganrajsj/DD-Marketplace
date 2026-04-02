import { Router } from 'express'
import { getSellerAnalytics } from '../controllers/analytics.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.get('/seller/analytics', authMiddleware, getSellerAnalytics)

export default router


