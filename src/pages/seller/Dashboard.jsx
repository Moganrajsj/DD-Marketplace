import { useEffect, useMemo, useRef, useState } from 'react'
import { Layout, Card, Row, Col, Typography, Statistic, List, Skeleton, Empty, Tag, Result, Button } from 'antd'
import Sidebar from '../../components/Sidebar.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRole } from '../../context/RoleContext.jsx'
import { getLeads, getOrders, getProducts } from '../../services/api.js'
import { readDashboardCache, writeDashboardCache } from '../../utils/dashboardCache.js'

const { Title, Text, Paragraph } = Typography
const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
  { labelKey: 'nav_analytics', path: '/seller/analytics', icon: 'revenue' },
]

const TTL_MS = 2 * 60 * 1000
const mode = 'seller'

function SellerDashboard() {
  const { user } = useAuth()
  const { activeRole } = useRole()
  const cache = readDashboardCache(mode, TTL_MS).data
  const [orders, setOrders] = useState(cache?.orders || [])
  const [leads, setLeads] = useState(cache?.leads || [])
  const [products, setProducts] = useState(cache?.products || [])
  const [loading, setLoading] = useState(!cache)
  const [ordersError, setOrdersError] = useState(null)
  const [leadsError, setLeadsError] = useState(null)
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
      setLeadsError(null)
      setProductsError(null)
      const results = await Promise.allSettled([getOrders(), getLeads(), getProducts()])
      if (abortRef.current) return
      if (activeRole !== mode) return
      const [oRes, lRes, pRes] = results
      let nextOrders = []
      let nextLeads = []
      let nextProducts = []
      if (oRes.status === 'fulfilled') {
        nextOrders = Array.isArray(oRes.value) ? oRes.value : []
      } else {
        setOrdersError(oRes.reason?.message || 'Failed to load orders')
      }
      if (lRes.status === 'fulfilled') {
        nextLeads = Array.isArray(lRes.value) ? lRes.value : []
      } else {
        setLeadsError(lRes.reason?.message || 'Failed to load leads')
      }
      if (pRes.status === 'fulfilled') {
        nextProducts = Array.isArray(pRes.value) ? pRes.value : []
      } else {
        setProductsError(pRes.reason?.message || 'Failed to load products')
      }
      setOrders(nextOrders)
      setLeads(nextLeads)
      setProducts(nextProducts)
      writeDashboardCache(mode, { orders: nextOrders, leads: nextLeads, products: nextProducts })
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
    setLeadsError(null)
    setProductsError(null)
    abortRef.current = false
    Promise.allSettled([getOrders(), getLeads(), getProducts()]).then(([oRes, lRes, pRes]) => {
      if (abortRef.current) return
      let nextOrders = []
      let nextLeads = []
      let nextProducts = []
      if (oRes.status === 'fulfilled') nextOrders = Array.isArray(oRes.value) ? oRes.value : []
      else setOrdersError(oRes.reason?.message || 'Failed to load orders')
      if (lRes.status === 'fulfilled') nextLeads = Array.isArray(lRes.value) ? lRes.value : []
      else setLeadsError(lRes.reason?.message || 'Failed to load leads')
      if (pRes.status === 'fulfilled') nextProducts = Array.isArray(pRes.value) ? pRes.value : []
      else setProductsError(pRes.reason?.message || 'Failed to load products')
      setOrders(nextOrders)
      setLeads(nextLeads)
      setProducts(nextProducts)
      writeDashboardCache(mode, { orders: nextOrders, leads: nextLeads, products: nextProducts })
      setLoading(false)
      retryingRef.current = false
    })
  }

  const winRate = useMemo(() => {
    const totalLeads = leads.filter((l) => (l.status || '').toUpperCase() !== 'CANCELLED').length
    if (totalLeads === 0) return 0
    const confirmedOrders = orders.filter((o) => (o.status || '').toUpperCase() === 'CONFIRMED').length
    return Math.round((confirmedOrders / totalLeads) * 100)
  }, [orders, leads])

  const responseTime = useMemo(() => {
    const diffs = []
    leads.forEach((l) => {
      const created = l.createdAt ? new Date(l.createdAt).getTime() : null
      const responded = l.firstResponseAt ? new Date(l.firstResponseAt).getTime() : null
      if (created && responded) {
        diffs.push(responded - created)
      } else if (created) {
        const match = orders.find((o) => o.leadId && l.id && o.leadId === l.id && o.createdAt)
        if (match) {
          diffs.push(new Date(match.createdAt).getTime() - created)
        }
      }
    })
    if (diffs.length === 0) return null
    const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length
    const mins = Math.max(1, Math.round(avgMs / 60000))
    return `${mins} mins`
  }, [leads, orders])

  const quoteCount = useMemo(() => {
    return leads.filter((l) => {
      const s = (l.status || '').toLowerCase()
      return s === 'quoted' || s === 'responded'
    }).length
  }, [leads])

  const topProducts = useMemo(() => {
    const map = new Map()
    orders.forEach((o) => {
      const pid = o.productId || o.product?.id
      if (!pid) return
      map.set(pid, (map.get(pid) || 0) + 1)
    })
    let arr = Array.from(map.entries()).sort((a, b) => b[1] - a[1])
    if (arr.length === 0) {
      const leadMap = new Map()
      leads.forEach((l) => {
        if (!l.productId) return
        leadMap.set(l.productId, (leadMap.get(l.productId) || 0) + 1)
      })
      arr = Array.from(leadMap.entries()).sort((a, b) => b[1] - a[1])
    }
    return arr.slice(0, 5)
  }, [orders, leads])

  const topProductsRows = useMemo(() => {
    const nameFor = (pid) => products.find((p) => p.id === pid)?.name || pid
    return topProducts.map(([pid, count]) => ({ name: nameFor(pid), count }))
  }, [topProducts, products])

  const revenue = useMemo(
    () =>
      orders
        .filter((o) => ['CONFIRMED', 'SHIPPED', 'COMPLETED'].includes((o.status || '').toUpperCase()))
        .reduce((sum, o) => sum + Number(o.totalPrice || o.totalAmount || 0), 0),
    [orders],
  )

  const activeOrders = useMemo(
    () => orders.filter((o) => ['PENDING', 'CONFIRMED', 'PLACED', 'SHIPPED'].includes((o.status || '').toUpperCase())).length,
    [orders],
  )

  const newLeadsCount = useMemo(() => leads.filter((l) => (l.status || '').toUpperCase() === 'NEW').length, [leads])

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Seller Workspace" />

        <Layout.Content className="flex-1 space-y-12">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Text type="secondary">Seller Dashboard · Mode: {activeRole}</Text>
              <Title level={3} style={{ margin: 0 }}>
                Welcome {user?.sellerProfile?.company || user?.email || 'seller'}
              </Title>
              <Text type="secondary">Monitor leads, orders, response, and revenue in one view.</Text>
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
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    {leadsError ? (
                      <Result
                        status="warning"
                        title="Leads unavailable"
                        subTitle={leadsError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <Statistic title="New leads" value={newLeadsCount} />
                    )}
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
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
                      <Statistic title="Active orders" value={activeOrders} />
                    )}
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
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
                      <Statistic title="Revenue" value={revenue} precision={0} prefix="₹" />
                    )}
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    {ordersError || leadsError ? (
                      <Result
                        status="warning"
                        title="Data unavailable"
                        subTitle={ordersError || leadsError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <Statistic title="Win rate" value={winRate} suffix="%" />
                    )}
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Card title="Response time">
                    {leadsError || ordersError ? (
                      <Result
                        status="warning"
                        title="Data unavailable"
                        subTitle={leadsError || ordersError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <>
                        <Text strong>{responseTime || '—'}</Text>
                        <Paragraph type="secondary" style={{ marginTop: 8 }}>
                          Aim for under 30 minutes to improve conversions.
                        </Paragraph>
                      </>
                    )}
                  </Card>
                </Col>
                <Col xs={24} md={12}>
                  <Card title="Quotes sent">
                    {leadsError ? (
                      <Result
                        status="warning"
                        title="Data unavailable"
                        subTitle={leadsError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <>
                        <Text strong>{quoteCount}</Text>
                        <Paragraph type="secondary" style={{ marginTop: 8 }}>
                          Count of leads marked quoted/responded.
                        </Paragraph>
                      </>
                    )}
                  </Card>
                </Col>
              </Row>

              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Card title="Top products">
                    {ordersError || leadsError || productsError ? (
                      <Result
                        status="warning"
                        title="Data unavailable"
                        subTitle={ordersError || leadsError || productsError}
                        extra={
                          <Button type="primary" onClick={retryFetch}>
                            Retry
                          </Button>
                        }
                      />
                    ) : (
                      <List
                        dataSource={topProductsRows}
                        locale={{ emptyText: <Empty description="No products yet" /> }}
                        renderItem={(item) => (
                          <List.Item>
                            <div className="flex w-full items-center justify-between">
                              <Text>{item.name}</Text>
                              <Tag color="blue">{item.count} orders</Tag>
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
                      <a href="/seller/leads">View leads</a>
                      <a href="/seller/products">Manage products</a>
                      <a href="/seller/orders">Orders</a>
                      <a href="/seller/analytics">Analytics</a>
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

export default SellerDashboard

