import { useEffect, useMemo, useRef, useState } from 'react'
import { Layout, Card, Row, Col, Typography, Statistic, List, Skeleton, Empty, Tag, Result, Button } from 'antd'
import Sidebar from '../../components/Sidebar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRole } from '../../context/RoleContext.jsx'
import { getOrders, getProducts } from '../../services/api.js'
import { readDashboardCache, writeDashboardCache } from '../../utils/dashboardCache.js'

const { Title, Text } = Typography
const navItems = [
  { labelKey: 'nav_overview', path: '/buyer', icon: 'home' },
  { labelKey: 'nav_search', path: '/buyer/search', icon: 'search' },
  { labelKey: 'nav_rfq', path: '/buyer/rfq', icon: 'rfq' },
  { labelKey: 'nav_messages', path: '/buyer/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/buyer/orders', icon: 'orders' },
]

const TTL_MS = 2 * 60 * 1000
const mode = 'buyer'

const validStatuses = new Set(['PLACED', 'PENDING', 'CONFIRMED', 'SHIPPED', 'COMPLETED'])

function BuyerDashboard() {
  const { user } = useAuth()
  const { activeRole } = useRole()
  const cache = readDashboardCache(mode, TTL_MS).data
  const [orders, setOrders] = useState(cache?.orders || [])
  const [products, setProducts] = useState(cache?.products || [])
  const [nowValue] = useState(() => Date.now())
  const [loading, setLoading] = useState(!cache)
  const [ordersError, setOrdersError] = useState(null)
  const [productsError, setProductsError] = useState(null)
  const abortRef = useRef(false)
  const retryingRef = useRef(false)

  useEffect(() => {
    abortRef.current = false
    const cacheResult = readDashboardCache(mode, TTL_MS)
    const shouldFetch = !cacheResult.data || cacheResult.expired
    if (!shouldFetch) {
      return
    }

    const load = async () => {
      if (activeRole !== mode) return
      setLoading(true)
      setOrdersError(null)
      setProductsError(null)
      const results = await Promise.allSettled([getOrders(), getProducts()])
      if (abortRef.current) return
      if (activeRole !== mode) return
      const [ordersRes, productsRes] = results
      let nextOrders = []
      let nextProducts = []
      if (ordersRes.status === 'fulfilled') {
        nextOrders = Array.isArray(ordersRes.value) ? ordersRes.value : []
      } else {
        setOrdersError(ordersRes.reason?.message || 'Failed to load orders')
      }
      if (productsRes.status === 'fulfilled') {
        nextProducts = Array.isArray(productsRes.value) ? productsRes.value : []
      } else {
        setProductsError(productsRes.reason?.message || 'Failed to load products')
      }
      setOrders(nextOrders)
      setProducts(nextProducts)
      writeDashboardCache(mode, { orders: nextOrders, products: nextProducts })
      if (!abortRef.current) setLoading(false)
    }
    load()
    return () => {
      abortRef.current = true
    }
  }, [activeRole])

  const retryFetch = () => {
    if (retryingRef.current) return
    retryingRef.current = true
    setLoading(true)
    setOrdersError(null)
    setProductsError(null)
    abortRef.current = false
    Promise.allSettled([getOrders(), getProducts()]).then(([ordersRes, productsRes]) => {
      if (abortRef.current) return
      let nextOrders = []
      let nextProducts = []
      if (ordersRes.status === 'fulfilled') {
        nextOrders = Array.isArray(ordersRes.value) ? ordersRes.value : []
      } else {
        setOrdersError(ordersRes.reason?.message || 'Failed to load orders')
      }
      if (productsRes.status === 'fulfilled') {
        nextProducts = Array.isArray(productsRes.value) ? productsRes.value : []
      } else {
        setProductsError(productsRes.reason?.message || 'Failed to load products')
      }
      setOrders(nextOrders)
      setProducts(nextProducts)
      writeDashboardCache(mode, { orders: nextOrders, products: nextProducts })
      setLoading(false)
      retryingRef.current = false
    })
  }

  const spendByCategory = useMemo(() => {
    const map = new Map()
    orders.forEach((o) => {
      const status = (o.status || '').toUpperCase()
      if (!validStatuses.has(status)) return
      const cat = o.product?.category || products.find((p) => p.id === o.productId)?.category || 'Other'
      const amt = Number(o.totalPrice || o.totalAmount || 0)
      map.set(cat, (map.get(cat) || 0) + amt)
    })
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [orders, products])

  const topSuppliers = useMemo(() => {
    const map = new Map()
    orders.forEach((o) => {
      const sup = o.supplier?.companyName || o.supplier?.name || o.supplierId || 'Supplier'
      const amt = Number(o.totalPrice || o.totalAmount || 0)
      map.set(sup, (map.get(sup) || 0) + amt)
    })
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [orders])

  const reorderReminders = useMemo(() => {
    const now = nowValue
    if (!now) return []
    const latest = new Map()
    orders.forEach((o) => {
      const pid = o.productId || o.product?.id
      if (!pid || !o.createdAt) return
      const ts = new Date(o.createdAt).getTime()
      const prev = latest.get(pid)
      if (!prev || ts > prev) latest.set(pid, ts)
    })
    return Array.from(latest.entries())
      .filter(([, ts]) => now - ts >= 30 * 24 * 60 * 60 * 1000)
      .slice(0, 5)
      .map(([pid]) => products.find((p) => p.id === pid)?.name || 'Product')
  }, [orders, products, nowValue])

  const totals = useMemo(() => {
    const totalOrders = orders.filter((o) => validStatuses.has((o.status || '').toUpperCase())).length
    const totalSpend = orders
      .filter((o) => validStatuses.has((o.status || '').toUpperCase()))
      .reduce((sum, o) => sum + Number(o.totalPrice || o.totalAmount || 0), 0)
    const activeOrders = orders.filter((o) => ['PENDING', 'CONFIRMED', 'PLACED', 'SHIPPED'].includes((o.status || '').toUpperCase())).length
    return { totalOrders, totalSpend, activeOrders }
  }, [orders])

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Buyer Workspace" />

        <Layout.Content className="flex-1 space-y-12">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Text type="secondary">Buyer Dashboard · Mode: {activeRole}</Text>
              <Title level={3} style={{ margin: 0 }}>
                Welcome {user?.email || 'buyer'}
              </Title>
              <Text type="secondary">Track spend, suppliers, and reorders in one place.</Text>
            </Space>
          </Card>

          {loading && (
            <Card>
              <Skeleton active paragraph={{ rows: 6 }} />
            </Card>
          )}

          {!loading && (
            <>
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={8}>
                  <Card>
                    {ordersError ? (
                      <Result
                        status="warning"
                        title="Orders unavailable"
                        subTitle={ordersError}
                        extra={
                          <Button
                            type="primary"
                            onClick={retryFetch}
                          >
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <Statistic title="Total orders" value={totals.totalOrders} />
                    )}
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={8}>
                  <Card>
                    {ordersError ? (
                      <Result
                        status="warning"
                        title="Orders unavailable"
                        subTitle={ordersError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <Statistic title="Active orders" value={totals.activeOrders} />
                    )}
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={8}>
                  <Card>
                    {ordersError ? (
                      <Result
                        status="warning"
                        title="Orders unavailable"
                        subTitle={ordersError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <Statistic title="Total spend" value={totals.totalSpend} precision={0} prefix="₹" />
                    )}
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Card title="Spend by category">
                    {ordersError || productsError ? (
                      <Result status="warning" title="Data unavailable" subTitle={ordersError || productsError} />
                    ) : (
                      <List
                        dataSource={spendByCategory}
                        locale={{ emptyText: <Empty description="No spend yet" /> }}
                        renderItem={([cat, amt]) => (
                          <List.Item>
                            <div className="flex w-full items-center justify-between">
                              <Text>{cat}</Text>
                              <Text strong>₹{amt.toLocaleString()}</Text>
                            </div>
                          </List.Item>
                        )}
                      />
                    )}
                  </Card>
                </Col>
                <Col xs={24} md={12}>
                  <Card title="Top suppliers">
                    {ordersError ? (
                      <Result status="warning" title="Data unavailable" subTitle={ordersError} />
                    ) : (
                      <List
                        dataSource={topSuppliers}
                        locale={{ emptyText: <Empty description="No suppliers yet" /> }}
                        renderItem={([sup, amt]) => (
                          <List.Item>
                            <div className="flex w-full items-center justify-between">
                              <Text>{sup}</Text>
                              <Text strong>₹{amt.toLocaleString()}</Text>
                            </div>
                          </List.Item>
                        )}
                      />
                    )}
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Card title="Reorder reminders">
                    {ordersError || productsError ? (
                      <Result status="warning" title="Data unavailable" subTitle={ordersError || productsError} />
                    ) : (
                      <List
                        dataSource={reorderReminders}
                        locale={{ emptyText: <Empty description="No reminders" /> }}
                        renderItem={(name) => (
                          <List.Item>
                            <div className="flex w-full items-center justify-between">
                              <Text>{name}</Text>
                              <Tag color="blue">30+ days</Tag>
                            </div>
                          </List.Item>
                        )}
                      />
                    )}
                  </Card>
                </Col>
                <Col xs={24} md={12}>
                  <Card title="Quick links">
                    <Space direction="vertical">
                      <a href="/buyer/search">Search products</a>
                      <a href="/buyer/rfq">Post buy requirement</a>
                      <a href="/buyer/orders">View orders</a>
                      <a href="/buyer/messages">Messages</a>
                    </Space>
                  </Card>
                </Col>
              </Row>
            </>
          )}
        </Layout.Content>
      </div>
    </Layout>
  )
}

export default BuyerDashboard

