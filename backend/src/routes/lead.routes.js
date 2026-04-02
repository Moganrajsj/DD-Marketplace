import { Router } from 'express'
import { body } from 'express-validator'
import { getLead, listLeads, updateLeadStatus } from '../controllers/lead.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.get('/', authMiddleware, listLeads)
router.get('/:id', authMiddleware, getLead)
router.patch(
  '/:id/status',
  authMiddleware,
  [body('status').isString().withMessage('status required')],
  updateLeadStatus,
)

export default router


