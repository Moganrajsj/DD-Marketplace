import { Router } from 'express'
import { addRole, login, me, register, switchRole } from '../controllers/auth.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authMiddleware, me)
router.post('/switch-role', authMiddleware, switchRole)
router.post('/add-role', authMiddleware, addRole)

export default router
