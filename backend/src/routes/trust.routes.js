import { Router } from 'express'
import { getSellerTrust } from '../controllers/trust.controller.js'

const router = Router()

router.get('/seller/:sellerId', getSellerTrust)

export default router


