import prisma from '../services/prisma.service.js'

const demoFilter = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { demoData: true } })
  return user?.demoData ? {} : { demoData: false }
}

const getLeadForUser = async (leadId, user) => {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { supplier: { select: { userId: true, companyName: true, name: true, demoData: true } }, buyer: { select: { id: true, name: true, demoData: true } } },
  })
  if (!lead) return null
  const isSeller = user.roles?.includes('SELLER') && lead.supplier?.userId === user.id
  const isBuyer = user.roles?.includes('BUYER') && lead.buyerId && lead.buyerId === user.id
  if (!isSeller && !isBuyer) return null
  return { lead, isSeller, isBuyer }
}

export const listConversations = async (req, res, next) => {
  try {
    const includeDemo = await demoFilter(req.user.id)
    const leadWhere = {}
    if (req.user?.roles?.includes('SELLER')) {
      leadWhere.supplier = { userId: req.user.id }
    } else if (req.user?.roles?.includes('BUYER')) {
      leadWhere.buyerId = req.user.id
    } else {
      return res.json([])
    }
    Object.assign(leadWhere, includeDemo)

    const leads = await prisma.lead.findMany({
      where: leadWhere,
      select: {
        id: true,
        status: true,
        demoData: true,
        supplier: { select: { companyName: true, name: true } },
        buyer: { select: { name: true } },
      },
    })
    const leadIds = leads.map((l) => l.id)
    if (!leadIds.length) return res.json([])

    const msgWhere = { leadId: { in: leadIds }, ...includeDemo }
    const lastMsgs = await prisma.message.findMany({
      where: msgWhere,
      orderBy: { createdAt: 'desc' },
    })
    const unreadAgg = await prisma.message.groupBy({
      by: ['leadId'],
      where: { ...msgWhere, senderId: { not: req.user.id }, readAt: null },
      _count: { _all: true },
    })
    const unreadMap = Object.fromEntries(unreadAgg.map((u) => [u.leadId, u._count._all]))

    const firstLastByLead = {}
    for (const m of lastMsgs) {
      if (!firstLastByLead[m.leadId]) firstLastByLead[m.leadId] = m
    }

    const conversations = leads.map((l) => {
      const last = firstLastByLead[l.id]
      const preview =
        last?.messageType === 'QUOTE'
          ? 'Quote shared'
          : last?.messageType === 'SYSTEM'
            ? 'System update'
            : typeof last?.content === 'string'
              ? last.content
              : typeof last?.content === 'object'
                ? JSON.stringify(last.content)
                : ''
      const counterparty =
        req.user.roles?.includes('SELLER') ? l.buyer?.name || 'Buyer' : l.supplier?.companyName || l.supplier?.name || 'Supplier'

      return {
        lead_id: l.id,
        counterparty_name: counterparty,
        last_message_preview: preview,
        last_message_at: last?.createdAt || null,
        unread_count: unreadMap[l.id] || 0,
        lead_status: l.status,
      }
    })

    res.json(conversations)
  } catch (err) {
    next(err)
  }
}

export const listMessagesForLead = async (req, res, next) => {
  try {
    const { leadId } = req.params
    const access = await getLeadForUser(leadId, req.user)
    if (!access) return res.status(403).json({ error: 'Not allowed' })
    const includeDemo = await demoFilter(req.user.id)
    const messages = await prisma.message.findMany({
      where: { leadId, ...includeDemo },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, name: true } } },
    })
    res.json(
      messages.map((m) => ({
        id: m.id,
        lead_id: m.leadId,
        sender_id: m.senderId,
        sender_name: m.sender.name,
        sender_role: m.senderRole.toLowerCase(),
        message_type: m.messageType.toLowerCase(),
        content: m.content,
        created_at: m.createdAt,
        read_at: m.readAt,
      })),
    )
  } catch (err) {
    next(err)
  }
}

export const sendMessage = async (req, res, next) => {
  try {
    const { leadId } = req.params
    const { message_type, content } = req.body
    const access = await getLeadForUser(leadId, req.user)
    if (!access) return res.status(403).json({ error: 'Not allowed' })
    const { lead, isSeller, isBuyer } = access
    const msgType = (message_type || '').toUpperCase()
    if (!['TEXT', 'QUOTE', 'SYSTEM'].includes(msgType)) return res.status(400).json({ error: 'Invalid message_type' })
    if (isBuyer && msgType !== 'TEXT') return res.status(403).json({ error: 'Buyers can send text only' })
    if (isSeller && msgType === 'SYSTEM') return res.status(403).json({ error: 'System messages are internal only' })
    if (msgType === 'QUOTE' && typeof content !== 'object') return res.status(400).json({ error: 'Quote content must be object' })
    if (msgType === 'TEXT' && (content === null || content === undefined || content === '')) {
      return res.status(400).json({ error: 'Content required' })
    }

    const includeDemo = await demoFilter(req.user.id)

    const message = await prisma.message.create({
      data: {
        leadId,
        senderId: req.user.id,
        senderRole: isSeller ? 'SELLER' : 'BUYER',
        messageType: msgType,
        content,
        demoData: lead.demoData || false,
      },
    })

    // Update lead timestamp
    const leadUpdate = {}
    if (msgType === 'QUOTE' && lead.status !== 'CANCELLED' && lead.status !== 'EXPIRED') {
      leadUpdate.status = 'QUOTED'
    }
    leadUpdate.firstResponseAt = lead.firstResponseAt || new Date()

    await prisma.lead.update({
      where: { id: leadId },
      data: leadUpdate,
    })

    res.status(201).json({
      id: message.id,
      lead_id: message.leadId,
      sender_id: message.senderId,
      sender_role: message.senderRole.toLowerCase(),
      message_type: message.messageType.toLowerCase(),
      content: message.content,
      created_at: message.createdAt,
      read_at: message.readAt,
    })
  } catch (err) {
    next(err)
  }
}

export const markMessagesRead = async (req, res, next) => {
  try {
    const { leadId } = req.params
    const access = await getLeadForUser(leadId, req.user)
    if (!access) return res.status(403).json({ error: 'Not allowed' })
    const includeDemo = await demoFilter(req.user.id)
    const result = await prisma.message.updateMany({
      where: { leadId, senderId: { not: req.user.id }, readAt: null, ...includeDemo },
      data: { readAt: new Date() },
    })
    res.json({ updated: result.count })
  } catch (err) {
    next(err)
  }
}


