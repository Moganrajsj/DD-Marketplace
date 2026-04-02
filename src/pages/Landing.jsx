import { useEffect, useMemo, useRef, useState } from 'react'
import { Layout, Card, Row, Col, Typography, Input, Button, Space, Skeleton, Empty, Tag, Result } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard.jsx'
import { getProducts } from '../services/api.js'
import { categories as categoryList } from '../data/categories.js'

const { Title, Text } = Typography
const CACHE_TTL = 2 * 60 * 1000

const cacheKey = (suffix) => `home_${suffix}`

const useCache = (key) => {
  const read = () => {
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
  const write = (data) => {
    if (typeof window === 'undefined') return
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }))
  }
  return { read, write }
}

const pickTrending = (list) => {
  // Fallback: most ordered or createdAt recent
  return [...list]
    .sort((a, b) => (b.ordersCount || 0) - (a.ordersCount || 0) || (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0))
    .slice(0, 6)
}

const pickNew = (list) => {
  return [...list].sort((a, b) => (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0)).slice(0, 6)
}

function Landing() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)
  const prodCache = useCache(cacheKey('products'))

  useEffect(() => {
    const cached = prodCache.read()
    if (cached) {
      setProducts(cached)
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
        const data = await getProducts({}, { signal: controller.signal })
        if (controller.signal.aborted) return
        const mapped = Array.isArray(data) ? data : []
        setProducts(mapped)
        prodCache.write(mapped)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || 'Failed to load products')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const trending = useMemo(() => pickTrending(products), [products])
  const newProducts = useMemo(() => pickNew(products), [products])

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6">
        {/* Hero */}
        <Card bordered={false} className="shadow-[var(--shadow-soft)]">
          <Row gutter={[24, 24]} align="middle">
            <Col xs={24} md={14}>
              <Space direction="vertical" size={8}>
                <Tag color="blue">Trusted B2B marketplace</Tag>
                <Title level={2} style={{ margin: 0 }}>
                  Source verified products and suppliers in minutes
                </Title>
                <Text type="secondary">Search, filter, and connect with suppliers across categories. No fluff, just real listings.</Text>
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    placeholder="Search products or suppliers"
                    size="large"
                    prefix={<SearchOutlined />}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onPressEnter={() => navigate(`/buyer/search?query=${encodeURIComponent(query)}`)}
                  />
                  <Button
                    type="primary"
                    size="large"
                    onClick={() => navigate(`/buyer/search?query=${encodeURIComponent(query)}`)}
                    icon={<SearchOutlined />}
                  >
                    Search
                  </Button>
                </Space.Compact>
                <Space>
                  <Button type="primary" onClick={() => navigate('/buyer/rfq')}>
                    Post Buy Requirement
                  </Button>
                  <Button onClick={() => navigate('/buyer/search')}>Explore Products</Button>
                  <Button onClick={() => navigate('/seller')}>Become a Seller</Button>
                </Space>
              </Space>
            </Col>
            <Col xs={24} md={10}>
              <Card bordered className="shadow-sm">
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  <Text strong>Why buyers choose us</Text>
                  <Text type="secondary">Verified suppliers, transparent pricing, and fast RFQs.</Text>
                  <Text type="secondary">Active categories: {categoryList.length}+</Text>
                </Space>
              </Card>
            </Col>
          </Row>
        </Card>

        {/* Trending */}
        <Card title="Trending products" bordered className="shadow-sm" extra={<Text type="secondary">Based on recent orders</Text>}>
          {loading && !products.length ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : error ? (
            <Result
              status="warning"
              title="Failed to load trending"
              subTitle={error}
              extra={
                <Button
                  type="primary"
                  onClick={() => {
                    setError(null)
                    setLoading(true)
                    const controller = new AbortController()
                    abortRef.current = controller
                    getProducts({}, { signal: controller.signal })
                      .then((data) => {
                        const mapped = Array.isArray(data) ? data : []
                        setProducts(mapped)
                        prodCache.write(mapped)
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
          ) : trending.length ? (
            <Row gutter={[16, 16]}>
              {trending.map((p) => (
                <Col key={p.id} xs={24} sm={12} lg={8}>
                  <ProductCard product={p} />
                </Col>
              ))}
            </Row>
          ) : (
            <Empty description="No trending products yet" />
          )}
        </Card>

        {/* New products */}
        <Card title="New products" bordered className="shadow-sm" extra={<Text type="secondary">Recently added</Text>}>
          {loading && !products.length ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : error ? (
            <Result
              status="warning"
              title="Failed to load new products"
              subTitle={error}
              extra={
                <Button
                  type="primary"
                  onClick={() => {
                    setError(null)
                    setLoading(true)
                    const controller = new AbortController()
                    abortRef.current = controller
                    getProducts({}, { signal: controller.signal })
                      .then((data) => {
                        const mapped = Array.isArray(data) ? data : []
                        setProducts(mapped)
                        prodCache.write(mapped)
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
          ) : newProducts.length ? (
            <Row gutter={[16, 16]}>
              {newProducts.map((p) => (
                <Col key={p.id} xs={24} sm={12} lg={8}>
                  <ProductCard product={p} />
                </Col>
              ))}
            </Row>
          ) : (
            <Empty description="No new products yet" />
          )}
        </Card>

        {/* Categories */}
        <Card title="Browse by category" bordered className="shadow-sm">
          <Row gutter={[12, 12]}>
            {categoryList.map((cat) => (
              <Col key={cat.name || cat} xs={12} sm={8} md={6} lg={4}>
                <Button block onClick={() => navigate(`/buyer/search?category=${encodeURIComponent(cat.name || cat)}`)}>
                  {cat.name || cat}
                </Button>
              </Col>
            ))}
          </Row>
        </Card>

        {/* Trust/Credibility */}
        <Card bordered className="shadow-sm">
          <Space direction="vertical">
            <Title level={4} style={{ margin: 0 }}>
              Why trust us
            </Title>
            <Text type="secondary">Thousands of products, verified suppliers, and transparent RFQs.</Text>
          </Space>
        </Card>
      </div>
    </Layout>
  )
}

export default Landing

