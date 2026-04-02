import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Layout, Card, Table, Tag, Space, Typography, Result, Skeleton, Drawer, Descriptions, Button, Empty, Select } from 'antd'
import Sidebar from '../../components/Sidebar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRole } from '../../context/RoleContext.jsx'
import { useCurrency } from '../../context/CurrencyContext.jsx'
import { getOrders } from '../../services/api.js'

const { Title, Text } = Typography

const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
  { labelKey: 'nav_analytics', path: '/seller/analytics', icon: 'revenue' },
]

const statusColors = {
  PLACED: 'default',
  PENDING: 'default',
  CONFIRMED: 'processing',
  SHIPPED: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'red',
}

const CACHE_TTL = 2 * 60 * 1000
const cacheKeyFor = (role) => `orders_${role}`

function SellerOrders() {
  const { user } = useAuth()
  const { activeRole } = useRole()
  const { formatCurrency } = useCurrency()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const abortRef = useRef(null)

  const cacheKey = cacheKeyFor(activeRole)

  const readCache = useCallback(() => {
    if (typeof window === 'undefined') return null
    const raw = localStorage.getItem(cacheKey)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (Date.now() - parsed.ts > CACHE_TTL) return null
      return parsed.data
    } catch {
      return null
    }
  }, [cacheKey])

  const writeCache = useCallback(
    (data) => {
      if (typeof window === 'undefined') return
      localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }))
    },
    [cacheKey],
  )

  useEffect(() => {
    const cached = readCache()
    if (cached) {
      setOrders(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }

    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const load = async () => {
      setError(null)
      try {
        const data = await getOrders({}, { signal: controller.signal })
        if (controller.signal.aborted) return
        const scoped = user?.id
          ? data.filter((o) => {
              const sellerMatch = o?.sellerId && o.sellerId === user.id
              const supplierOwnerMatch = o?.supplier?.userId && o.supplier.userId === user.id
              return sellerMatch || supplierOwnerMatch
            })
          : data
        setOrders(scoped)
        writeCache(scoped)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.message || 'Failed to load orders')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()

    return () => controller.abort()
  }, [activeRole, user?.id, readCache, writeCache])

  const filtered = useMemo(() => {
    let list = orders
    if (statusFilter !== 'all') {
      list = list.filter((o) => (o.status || '').toUpperCase() === statusFilter.toUpperCase())
    }
    return list.map((o) => ({
      ...o,
      key: o.id,
      productName: o.product?.name || 'Product',
      buyerName: o.buyer?.name || o.buyer?.company || o.buyerId || 'Buyer',
      createdLabel: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '—',
      value: typeof o.totalPrice === 'number' ? o.totalPrice : 0,
    }))
  }, [orders, statusFilter])

  const columns = [
    { title: 'Order ID', dataIndex: 'id', key: 'id' },
    { title: 'Buyer', dataIndex: 'buyerName', key: 'buyer' },
    { title: 'Product', dataIndex: 'productName', key: 'product' },
    {
      title: 'Value',
      dataIndex: 'value',
      key: 'value',
      render: (v) => formatCurrency(v),
    },
    { title: 'Date', dataIndex: 'createdLabel', key: 'date' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color={statusColors[(status || '').toUpperCase()] || 'default'}>{status || '—'}</Tag>,
    },
  ]

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Seller Workspace" />

        <Layout.Content className="flex-1 space-y-6">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Space direction="vertical" size={4}>
              <Text type="secondary">Orders · Mode: {activeRole}</Text>
              <Title level={3} style={{ margin: 0 }}>
                Fulfillment overview
              </Title>
              <Text type="secondary">Track buyer orders, statuses, and values.</Text>
            </Space>
          </Card>

          <Card bordered className="shadow-sm">
            <Space wrap size="middle">
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'PLACED', label: 'Placed' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'CONFIRMED', label: 'Confirmed' },
                  { value: 'SHIPPED', label: 'Shipped' },
                  { value: 'COMPLETED', label: 'Completed' },
                  { value: 'CANCELLED', label: 'Cancelled' },
                ]}
              />
            </Space>
          </Card>

          {error && (
            <Result
              status="warning"
              title="Failed to load orders"
              subTitle={error}
              extra={
                <Button
                  type="primary"
                  onClick={() => {
                    setError(null)
                    setLoading(true)
                    if (abortRef.current) abortRef.current.abort()
                    const controller = new AbortController()
                    abortRef.current = controller
                    getOrders({}, { signal: controller.signal })
                      .then((data) => {
                        const scoped = user?.id
                          ? data.filter((o) => {
                              const sellerMatch = o?.sellerId && o.sellerId === user.id
                              const supplierOwnerMatch = o?.supplier?.userId && o.supplier.userId === user.id
                              return sellerMatch || supplierOwnerMatch
                            })
                          : data
                        setOrders(scoped)
                        writeCache(scoped)
                      })
                      .catch((err) => {
                        if (!controller.signal.aborted) setError(err.message || 'Failed to load orders')
                      })
                      .finally(() => {
                        if (!controller.signal.aborted) setLoading(false)
                      })
                  }}
                >
                  Retry
                </Button>
              }
            />
          )}
          {loading && (
            <Card>
              <Skeleton active paragraph={{ rows: 5 }} />
            </Card>
          )}

          {!loading && !error && (
            <Card bordered className="shadow-sm">
              <Table
                dataSource={filtered}
                columns={columns}
                pagination={{ pageSize: 10 }}
                onRow={(record) => ({
                  onClick: () => setSelected(record),
                })}
                locale={{ emptyText: <Empty description="No orders" /> }}
              />
            </Card>
          )}
        </Layout.Content>
      </div>

      <Drawer
        title={selected ? `Order ${selected.id}` : ''}
        placement="right"
        onClose={() => setSelected(null)}
        open={!!selected}
        width={420}
      >
        {selected ? (
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Buyer">{selected.buyerName}</Descriptions.Item>
              <Descriptions.Item label="Product">{selected.productName}</Descriptions.Item>
              <Descriptions.Item label="Quantity">{selected.quantity || '—'}</Descriptions.Item>
              <Descriptions.Item label="Value">{formatCurrency(selected.value)}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColors[(selected.status || '').toUpperCase()] || 'default'}>{selected.status || '—'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Created at">{selected.createdAt ? new Date(selected.createdAt).toLocaleString() : '—'}</Descriptions.Item>
            </Descriptions>
            <Button block type="primary">
              Update status
            </Button>
          </Space>
        ) : (
          <Empty description="Select an order to view details" />
        )}
      </Drawer>
    </Layout>
  )
}

export default SellerOrders

