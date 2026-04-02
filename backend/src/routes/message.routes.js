import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { listConversations, listMessagesForLead, sendMessage, markMessagesRead } from '../controllers/message.controller.js'

const router = Router()

router.get('/messages', authMiddleware, listConversations)
router.get('/leads/:leadId/messages', authMiddleware, listMessagesForLead)
router.post('/leads/:leadId/messages', authMiddleware, sendMessage)
router.patch('/leads/:leadId/messages/read', authMiddleware, markMessagesRead)

export default router


