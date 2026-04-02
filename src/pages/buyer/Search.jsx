import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Layout, Card, Row, Col, Select, Input, Space, Typography, Skeleton, Empty, InputNumber, Segmented, Result, Button } from 'antd'
import { FilterOutlined, AppstoreOutlined, SortAscendingOutlined } from '@ant-design/icons'
import Sidebar from '../../components/Sidebar.jsx'
import ProductCard from '../../components/ProductCard.jsx'
import { categories } from '../../data/categories.js'
import { getProducts } from '../../services/api.js'
import { useRole } from '../../context/RoleContext.jsx'

const navItems = [
  { labelKey: 'nav_overview', path: '/buyer', icon: 'home' },
  { labelKey: 'nav_search', path: '/buyer/search', icon: 'search' },
  { labelKey: 'nav_rfq', path: '/buyer/rfq', icon: 'rfq' },
  { labelKey: 'nav_messages', path: '/buyer/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/buyer/orders', icon: 'orders' },
]

const CACHE_TTL = 2 * 60 * 1000

const mapProductForUi = (p) => ({
  ...p,
  supplierName: p.supplier?.companyName || p.supplier?.name || p.supplier || 'Supplier',
  createdAt: p.createdAt ? new Date(p.createdAt).getTime() : 0,
})

function BuyerSearch() {
  const [filters, setFilters] = useState({ category: 'All', location: 'All', priceMin: null, priceMax: null, moqMin: null, ratingMin: null })
  const [searchTerm, setSearchTerm] = useState('')
  const [sortKey, setSortKey] = useState('relevance')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const cachedOnce = useRef(false)
  const abortRef = useRef(null)
  const { activeRole } = useRole()

  const CACHE_KEY = `product_list_${activeRole}`

  const readCache = useCallback(() => {
    if (typeof window === 'undefined') return null
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw)
      if (Date.now() - parsed.ts > CACHE_TTL) return null
      return parsed.data
    } catch {
      return null
    }
  }, [CACHE_KEY])

  const writeCache = useCallback(
    (data) => {
      if (typeof window === 'undefined') return
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }))
    },
    [CACHE_KEY],
  )

  useEffect(() => {
    if (abortRef.current) abortRef.current.abort()
    const cached = readCache()
    if (cached) {
      setProducts(cached)
      setLoading(false)
      cachedOnce.current = true
    } else {
      setLoading(true)
    }

    const controller = new AbortController()
    abortRef.current = controller

    const fetchData = async () => {
      setError(null)
      try {
        const data = await getProducts({ signal: controller.signal })
        if (controller.signal.aborted) return
        const mapped = (data || []).map((p) => mapProductForUi(p))
        setProducts(mapped)
        writeCache(mapped)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.message || 'Failed to load products')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchData()
    return () => controller.abort()
  }, [activeRole, readCache, writeCache])

  const locations = useMemo(() => ['All', ...new Set(products.map((p) => p.location || '')).filter(Boolean)], [products])
  const hasRatings = useMemo(() => products.some((p) => typeof p.rating === 'number'), [products])

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    let list = products.filter((p) => {
      const matchesCategory = filters.category === 'All' || p.category === filters.category
      const matchesLocation = filters.location === 'All' || p.location === filters.location
      const matchesPrice =
        (filters.priceMin == null || (p.price || 0) >= filters.priceMin) && (filters.priceMax == null || (p.price || 0) <= filters.priceMax)
      const matchesMoq = filters.moqMin == null || (p.moq || 0) >= filters.moqMin
      const matchesRating = filters.ratingMin == null || typeof p.rating !== 'number' || p.rating >= filters.ratingMin
      const matchesTerm =
        !term ||
        p.name?.toLowerCase().includes(term) ||
        p.category?.toLowerCase().includes(term) ||
        p.supplierName?.toLowerCase().includes(term)
      return matchesCategory && matchesLocation && matchesPrice && matchesMoq && matchesRating && matchesTerm
    })

    if (sortKey === 'latest') {
      list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    } else if (sortKey === 'price') {
      list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0))
    }
    return list
  }, [products, filters, searchTerm, sortKey])

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <Sidebar navItems={navItems} title="Buyer Workspace" />

        <Layout.Content className="flex-1 space-y-6">
          <Card bordered={false} className="shadow-[var(--shadow-soft)]">
            <Typography.Text type="secondary" strong>
              Product search · Mode: {activeRole}
            </Typography.Text>
            <Typography.Title level={3} style={{ marginTop: 6 }}>
              Find suppliers quickly
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
              Use filters to refine by category and location. Results are powered by real marketplace data.
            </Typography.Paragraph>
          </Card>

          <Card bordered className="shadow-sm">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Row gutter={[12, 12]} align="middle">
                <Col xs={24} md={12}>
                  <Input
                    allowClear
                    placeholder="Search products, suppliers, categories"
                    prefix={<AppstoreOutlined />}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </Col>
                <Col xs={24} md={12} className="flex justify-end">
                  <Segmented
                    value={sortKey}
                    onChange={setSortKey}
                    options={[
                      { label: 'Relevance', value: 'relevance', icon: <SortAscendingOutlined /> },
                      { label: 'Latest', value: 'latest' },
                      { label: 'Price', value: 'price' },
                    ]}
                  />
                </Col>
              </Row>

              <Row gutter={[12, 12]}>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Category</Typography.Text>
                  <Select
                    value={filters.category}
                    onChange={(value) => setFilters((prev) => ({ ...prev, category: value }))}
                    options={[{ value: 'All', label: 'All' }, ...categories.map((cat) => ({ value: cat.name, label: cat.name }))]}
                    className="mt-2 w-full"
                    suffixIcon={<FilterOutlined />}
                  />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Location</Typography.Text>
                  <Select
                    value={filters.location}
                    onChange={(value) => setFilters((prev) => ({ ...prev, location: value }))}
                    options={locations.map((loc) => ({ value: loc, label: loc }))}
                    className="mt-2 w-full"
                  />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Price min</Typography.Text>
                  <InputNumber
                    className="mt-2 w-full"
                    min={0}
                    value={filters.priceMin}
                    onChange={(v) => setFilters((p) => ({ ...p, priceMin: v ?? null }))}
                  />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Price max</Typography.Text>
                  <InputNumber
                    className="mt-2 w-full"
                    min={0}
                    value={filters.priceMax}
                    onChange={(v) => setFilters((p) => ({ ...p, priceMax: v ?? null }))}
                  />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">MOQ min</Typography.Text>
                  <InputNumber
                    className="mt-2 w-full"
                    min={0}
                    value={filters.moqMin}
                    onChange={(v) => setFilters((p) => ({ ...p, moqMin: v ?? null }))}
                  />
                </Col>
                {hasRatings && (
                  <Col xs={24} sm={12} md={6}>
                    <Typography.Text className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Rating ≥</Typography.Text>
                    <Select
                      className="mt-2 w-full"
                      value={filters.ratingMin ?? undefined}
                      onChange={(v) => setFilters((p) => ({ ...p, ratingMin: v }))}
                      allowClear
                      options={[{ value: 3, label: '3+' }, { value: 4, label: '4+' }]}
                    />
                  </Col>
                )}
              </Row>
            </Space>
          </Card>

          {loading && !cachedOnce.current && (
            <Card bordered className="shadow-sm">
              <Skeleton active paragraph={{ rows: 4 }} />
            </Card>
          )}

          {error && (
            <Result
              status="warning"
              title="Failed to load products"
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
                    getProducts({ signal: controller.signal })
                      .then((data) => {
                        const mapped = (data || []).map((p) => mapProductForUi(p))
                        setProducts(mapped)
                        writeCache(mapped)
                      })
                      .catch((err) => {
                        if (!controller.signal.aborted) setError(err.message || 'Failed to load products')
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

          {!loading && !error && (
            <Row gutter={[16, 16]}>
              {filteredProducts.map((product) => (
                <Col key={product.id} xs={24} sm={12} lg={8}>
                  <ProductCard product={product} />
                </Col>
              ))}
              {filteredProducts.length === 0 && (
                <Col span={24}>
                  <Card bordered className="shadow-sm">
                    <Empty description="No products found" />
                  </Card>
                </Col>
              )}
            </Row>
          )}
        </Layout.Content>
      </div>
    </Layout>
  )
}

export default BuyerSearch

