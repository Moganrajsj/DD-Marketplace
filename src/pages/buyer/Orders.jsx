import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Layout, Card, Table, Tag, Space, Typography, Result, Skeleton, Drawer, Descriptions, Button, Empty, DatePicker, Select } from 'antd'
import Sidebar from '../../components/Sidebar.jsx'
import { useRole } from '../../context/RoleContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { getOrders } from '../../services/api.js'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

const navItems = [
  { labelKey: 'nav_overview', path: '/buyer', icon: 'home' },
  { labelKey: 'nav_search', path: '/buyer/search', icon: 'search' },
  { labelKey: 'nav_rfq', path: '/buyer/rfq', icon: 'rfq' },
  { labelKey: 'nav_messages', path: '/buyer/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/buyer/orders', icon: 'orders' },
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

function BuyerOrders() {
  const { activeRole } = useRole()
  const { user } = useAuth()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateRange, setDateRange] = useState(null)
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
        const scoped = user?.id ? data.filter((o) => !o.buyerId || o.buyerId === user.id) : data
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
    if (dateRange && dateRange.length === 2) {
      const [start, end] = dateRange
      list = list.filter((o) => {
        if (!o.createdAt) return false
        const ts = new Date(o.createdAt).getTime()
        return ts >= start.startOf('day').valueOf() && ts <= end.endOf('day').valueOf()
      })
    }
    return list.map((o) => ({
      ...o,
      key: o.id,
      productName: o.product?.name || 'Product',
      supplierName: o.supplier?.companyName || o.supplier?.name || 'Supplier',
      createdLabel: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '—',
    }))
  }, [orders, statusFilter, dateRange])

  const columns = [
    { title: 'Order ID', dataIndex: 'id', key: 'id' },
    { title: 'Product', dataIndex: 'productName', key: 'product' },
    { title: 'Supplier', dataIndex: 'supplierName', key: 'supplier' },
    { title: 'Date', dataIndex: 'createdLabel', key: 'date' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color={statusColors[(status || '').toUpperCase()] || 'default'}>{status || '—'}</Tag>,
    },
    {
      title: 'Total',
      dataIndex: 'totalPrice',
      key: 'total',
      render: (v) => (typeof v === 'number' ? `₹${v}` : '—'),
    },
  ]

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Buyer Workspace" />

        <Layout.Content className="flex-1 space-y-6">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Space direction="vertical" size={4}>
              <Text type="secondary">Orders · Mode: {activeRole}</Text>
              <Title level={3} style={{ margin: 0 }}>
                Track purchases
              </Title>
              <Text type="secondary">View your orders, statuses, and details in one place.</Text>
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
              <RangePicker onChange={setDateRange} />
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
                        const scoped = user?.id ? data.filter((o) => !o.buyerId || o.buyerId === user.id) : data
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
              <Descriptions.Item label="Product">{selected.productName}</Descriptions.Item>
              <Descriptions.Item label="Supplier">{selected.supplierName}</Descriptions.Item>
              <Descriptions.Item label="Quantity">{selected.quantity || '—'}</Descriptions.Item>
              <Descriptions.Item label="Price">{typeof selected.price === 'number' ? `₹${selected.price}` : '—'}</Descriptions.Item>
              <Descriptions.Item label="Total">{typeof selected.totalPrice === 'number' ? `₹${selected.totalPrice}` : '—'}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColors[(selected.status || '').toUpperCase()] || 'default'}>{selected.status || '—'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Created at">{selected.createdAt ? new Date(selected.createdAt).toLocaleString() : '—'}</Descriptions.Item>
            </Descriptions>
            <Button type="primary" block>
              Reorder
            </Button>
          </Space>
        ) : (
          <Empty description="Select an order to view details" />
        )}
      </Drawer>
    </Layout>
  )
}

export default BuyerOrders

