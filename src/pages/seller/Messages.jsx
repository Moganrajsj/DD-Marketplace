import { useEffect, useMemo, useRef, useState } from 'react'
import { Layout, Card, List, Avatar, Typography, Space, Badge, Skeleton, Empty, Input, Button, Divider, Result } from 'antd'
import { SendOutlined } from '@ant-design/icons'
import Sidebar from '../../components/Sidebar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRole } from '../../context/RoleContext.jsx'
import { getConversations, getLeadMessages, markLeadMessagesRead, sendLeadMessage } from '../../services/api.js'

const { Title, Text } = Typography

const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
  { labelKey: 'nav_analytics', path: '/seller/analytics', icon: 'revenue' },
]

const CACHE_TTL = 2 * 60 * 1000
const cacheKey = (role, suffix) => `messages_${role}_${suffix}`

function SellerMessages() {
  const { token, user } = useAuth()
  const { activeRole } = useRole()

  const [conversations, setConversations] = useState([])
  const [messagesByLead, setMessagesByLead] = useState({})
  const [activeLeadId, setActiveLeadId] = useState(null)
  const [draft, setDraft] = useState('')
  const [loadingConvos, setLoadingConvos] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const convAbortRef = useRef(null)
  const msgAbortRef = useRef(null)
  const convPollRef = useRef(null)
  const msgPollRef = useRef(null)

  const readCache = (key) => {
    if (typeof window === 'undefined') return null
    const raw = localStorage.getItem(key)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (Date.now() - parsed.ts > CACHE_TTL) return null
      return parsed.data
    } catch {
      return null
    }
  }

  const writeCache = (key, data) => {
    if (typeof window === 'undefined') return
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }))
  }

  const loadConversations = async () => {
    if (!token) return
    if (convAbortRef.current) convAbortRef.current.abort()
    const controller = new AbortController()
    convAbortRef.current = controller
    try {
      const data = await getConversations(token, { signal: controller.signal })
      if (controller.signal.aborted) return
      setConversations(data || [])
      writeCache(cacheKey(activeRole, 'inbox'), data || [])
      if (!activeLeadId && data?.length) setActiveLeadId(data[0].lead_id)
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message || 'Failed to load conversations')
    } finally {
      if (!controller.signal.aborted) setLoadingConvos(false)
    }
  }

  const loadMessages = async (leadId) => {
    if (!token || !leadId) return
    if (msgAbortRef.current) msgAbortRef.current.abort()
    const controller = new AbortController()
    msgAbortRef.current = controller
    setLoadingMsgs(true)
    try {
      const data = await getLeadMessages(leadId, token, { signal: controller.signal })
      if (controller.signal.aborted) return
      setMessagesByLead((prev) => ({ ...prev, [leadId]: data || [] }))
      writeCache(cacheKey(activeRole, `thread_${leadId}`), data || [])
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message || 'Failed to load messages')
    } finally {
      if (!controller.signal.aborted) setLoadingMsgs(false)
    }
  }

  const markRead = async (leadId) => {
    if (!token || !leadId) return
    try {
      await markLeadMessagesRead(leadId, token)
      loadConversations()
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    const cachedInbox = readCache(cacheKey(activeRole, 'inbox'))
    if (cachedInbox) {
      setConversations(cachedInbox)
      setLoadingConvos(false)
      if (!activeLeadId && cachedInbox.length) setActiveLeadId(cachedInbox[0].lead_id)
    }
    const cachedThread = cachedInbox?.[0]?.lead_id ? readCache(cacheKey(activeRole, `thread_${cachedInbox[0].lead_id}`)) : null
    if (cachedThread) {
      setMessagesByLead((prev) => ({ ...prev, [cachedInbox[0].lead_id]: cachedThread }))
    }

    loadConversations()
    const convPoll = setInterval(loadConversations, 12000)
    convPollRef.current = convPoll
    return () => {
      if (convAbortRef.current) convAbortRef.current.abort()
      clearInterval(convPoll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRole, token])

  useEffect(() => {
    if (!activeLeadId || !token) return
    const cachedThread = readCache(cacheKey(activeRole, `thread_${activeLeadId}`))
    if (cachedThread) {
      setMessagesByLead((prev) => ({ ...prev, [activeLeadId]: cachedThread }))
      setLoadingMsgs(false)
    }
    loadMessages(activeLeadId)
    markRead(activeLeadId)
    const poll = setInterval(() => loadMessages(activeLeadId), 8000)
    msgPollRef.current = poll
    return () => {
      if (msgAbortRef.current) msgAbortRef.current.abort()
      clearInterval(poll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLeadId, token, activeRole])

  const activeThread = useMemo(() => conversations.find((c) => c.lead_id === activeLeadId), [conversations, activeLeadId])
  const activeMessages = useMemo(() => messagesByLead[activeLeadId] || [], [messagesByLead, activeLeadId])

  const handleSend = async () => {
    if (!token || !activeLeadId || sending) return
    const text = draft.trim()
    if (!text) return
    setSending(true)
    const optimistic = {
      id: `tmp-${Date.now()}`,
      sender_id: user?.id,
      sender_name: 'You',
      message_type: 'text',
      content: text,
      created_at: new Date().toISOString(),
    }
    setMessagesByLead((prev) => ({ ...prev, [activeLeadId]: [optimistic, ...(prev[activeLeadId] || [])] }))
    setDraft('')
    try {
      await sendLeadMessage(activeLeadId, { message_type: 'text', content: text }, token)
      await loadMessages(activeLeadId)
      await loadConversations()
    } catch (err) {
      setMessagesByLead((prev) => ({
        ...prev,
        [activeLeadId]: (prev[activeLeadId] || []).filter((m) => m.id !== optimistic.id),
      }))
      setError(err.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Seller Workspace" />
        <Layout.Content className="flex-1 space-y-6">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Space direction="vertical" size={4}>
              <Text type="secondary">Messages · Mode: {activeRole}</Text>
              <Title level={3} style={{ margin: 0 }}>
                Conversations
              </Title>
              <Text type="secondary">Respond to buyers and manage RFQ threads.</Text>
            </Space>
          </Card>

          {error && (
            <Result
              status="warning"
              title="Messaging error"
              subTitle={error}
              extra={
                <Button
                  type="primary"
                  onClick={() => {
                    setError(null)
                    setLoadingConvos(true)
                    loadConversations()
                  }}
                >
                  Retry
                </Button>
              }
            />
          )}

          <Card bordered className="shadow-sm">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-1">
                {loadingConvos ? (
                  <Skeleton active avatar paragraph={{ rows: 4 }} />
                ) : (
                  <List
                    itemLayout="horizontal"
                    dataSource={conversations}
                    locale={{ emptyText: <Empty description="No conversations" /> }}
                    renderItem={(item) => {
                      const unread = item.unread_count > 0
                      return (
                        <List.Item
                          onClick={() => setActiveLeadId(item.lead_id)}
                          className={`rounded-lg px-2 ${activeLeadId === item.lead_id ? 'bg-[#e0eaff]' : ''}`}
                          style={{ cursor: 'pointer' }}
                        >
                          <List.Item.Meta
                            avatar={<Avatar>{(item.counterparty_name || 'B').charAt(0)}</Avatar>}
                            title={
                              <Space>
                                <Text strong>{item.counterparty_name || 'Buyer'}</Text>
                                {unread && <Badge count={item.unread_count} />}
                              </Space>
                            }
                            description={
                              <div className="text-xs text-slate-600">
                                <div>{item.last_message_preview || 'No messages yet'}</div>
                                <div>{item.lead_status || ''}</div>
                              </div>
                            }
                          />
                        </List.Item>
                      )
                    }}
                  />
                )}
              </div>

              <div className="lg:col-span-2 min-h-[400px] rounded-lg border border-slate-100 bg-white p-4">
                {loadingMsgs && !activeMessages.length ? (
                  <Skeleton active paragraph={{ rows: 6 }} />
                ) : activeThread ? (
                  <div className="flex h-full flex-col">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <Text strong>{activeThread.counterparty_name || 'Buyer'}</Text>
                        <div className="text-xs text-slate-500">{activeThread.lead_status || ''}</div>
                      </div>
                      <Tag>{activeThread.lead_id}</Tag>
                    </div>
                    <Divider style={{ margin: '8px 0' }} />
                    <div className="flex-1 space-y-2 overflow-y-auto pr-2" style={{ maxHeight: 420 }}>
                      {activeMessages.map((msg) => {
                        const mine = msg.sender_id === user?.id || msg.sender_name === 'You'
                        const msgType = (msg.message_type || '').toLowerCase()
                        return (
                          <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[80%] rounded-xl px-3 py-2 ${mine ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-900'}`}
                            >
                              <div className="flex items-center justify-between gap-3 text-[11px] opacity-80">
                                <span>{mine ? 'You' : msg.sender_name || 'User'}</span>
                                <span>{msg.created_at ? new Date(msg.created_at).toLocaleString() : ''}</span>
                              </div>
                              {msgType === 'quote' ? (
                                <div className="mt-1 text-xs">
                                  <Text strong>Quote</Text>
                                  {Object.entries(msg.content || {}).map(([k, v]) => (
                                    <div key={k}>
                                      {k}: {String(v)}
                                    </div>
                                  ))}
                                </div>
                              ) : msgType === 'system' ? (
                                <div className="mt-1 text-xs opacity-80">
                                  {typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}
                                </div>
                              ) : (
                                <div className="mt-1 text-sm">{typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}</div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <Divider style={{ margin: '12px 0' }} />
                    <Space.Compact style={{ width: '100%' }}>
                      <Input.TextArea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        placeholder="Type a message"
                      />
                      <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleSend}>
                        Send
                      </Button>
                    </Space.Compact>
                  </div>
                ) : (
                  <Empty description="Select a conversation" />
                )}
              </div>
            </div>
          </Card>
        </Layout.Content>
      </div>
    </Layout>
  )
}

export default SellerMessages

