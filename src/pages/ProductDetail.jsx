import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Row, Col, Card, Typography, Space, Tag, Image, Skeleton, Button, Divider, List, Input, Alert, Empty, Result } from 'antd'
import { ArrowLeftOutlined, CheckCircleOutlined, StarFilled, EnvironmentOutlined } from '@ant-design/icons'
import { getProductById, getProducts, getProductComments, addProductComment } from '../services/api.js'
import ProductCard from '../components/ProductCard.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getOrders } from '../services/api.js'

const { Title, Paragraph, Text } = Typography
const CACHE_TTL = 2 * 60 * 1000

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

const ProductDetail = () => {
  const { productId } = useParams()
  const navigate = useNavigate()
  const { activeRole } = useRole()
  const { user } = useAuth()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [suggested, setSuggested] = useState([])
  const [suggestedError, setSuggestedError] = useState(null)
  const [comments, setComments] = useState([])
  const [commentLoadError, setCommentLoadError] = useState(null)
  const [commentError, setCommentError] = useState(null)
  const [draft, setDraft] = useState('')
  const [posting, setPosting] = useState(false)
  const [canComment, setCanComment] = useState(false)

  const abortRef = useRef(null)
  const suggestedAbortRef = useRef(null)
  const commentsAbortRef = useRef(null)
  const pollRef = useRef(null)

  const productCache = useCache(`product_detail_${productId}`)
  const commentCache = useCache(`product_comments_${productId}`)

  useEffect(() => {
    if (abortRef.current) abortRef.current.abort()
    const cached = productCache.read()
    if (cached) {
      setProduct(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }

    const controller = new AbortController()
    abortRef.current = controller
    const fetchProduct = async () => {
      setError(null)
      try {
        const data = await getProductById(productId, { signal: controller.signal })
        if (controller.signal.aborted) return
        setProduct(data)
        productCache.write(data)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.message || 'Failed to load product')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    fetchProduct()
    return () => controller.abort()
  }, [productId, productCache])

  useEffect(() => {
    let cancelled = false
    if (suggestedAbortRef.current) suggestedAbortRef.current.abort()
    const controller = new AbortController()
    suggestedAbortRef.current = controller
    const fetchSuggested = async () => {
      setSuggestedError(null)
      try {
        const all = await getProducts({ signal: controller.signal })
        if (cancelled || controller.signal.aborted) return
        const pool = Array.isArray(all) ? all : []
        const cat = product?.category
        const filtered = pool.filter((p) => p.id !== productId && (!cat || p.category === cat)).slice(0, 4)
        const fallback = filtered.length > 0 ? filtered : pool.filter((p) => p.id !== productId).slice(0, 4)
        setSuggested(fallback)
      } catch (err) {
        if (!cancelled) {
          setSuggested([])
          setSuggestedError(err?.message || 'Failed to load suggestions')
        }
      }
    }
    if (product) fetchSuggested()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [product, productId])

  useEffect(() => {
    if (commentsAbortRef.current) commentsAbortRef.current.abort()
    if (pollRef.current) clearInterval(pollRef.current)
    const cached = commentCache.read()
    if (cached) setComments(cached)

    const controller = new AbortController()
    commentsAbortRef.current = controller

    const loadComments = async () => {
      setCommentLoadError(null)
      try {
        const data = await getProductComments(productId, { limit: 20, signal: controller.signal })
        if (controller.signal.aborted) return
        const list = Array.isArray(data) ? data : []
        setComments(list)
        commentCache.write(list)
      } catch (err) {
        if (controller.signal.aborted) return
        setCommentLoadError(err.message || 'Failed to load comments')
      }
    }

    loadComments().then(() => {
      pollRef.current = setInterval(loadComments, 10000)
    })

    return () => {
      controller.abort()
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [productId, commentCache])

  useEffect(() => {
    let cancelled = false
    const checkEligibility = async () => {
      if (!user) {
        setCanComment(false)
        return
      }
      try {
        const orders = await getOrders()
        if (cancelled) return
        const ok = Array.isArray(orders)
          ? orders.some((o) => (o.status || '').toUpperCase() === 'COMPLETED' && (o.productId === productId || o.product?.id === productId))
          : false
        setCanComment(ok)
      } catch {
        if (!cancelled) setCanComment(false)
      }
    }
    checkEligibility()
    return () => {
      cancelled = true
    }
  }, [productId, user])

  const handleAddComment = async () => {
    if (!user) {
      navigate('/auth')
      return
    }
    const content = draft.trim()
    if (content.length < 2 || posting) return
    setPosting(true)
    setCommentError(null)
    const optimistic = {
      id: `tmp-${Date.now()}`,
      content,
      createdAt: new Date().toISOString(),
      user: { id: user.id, name: user.name, email: user.email },
    }
    setComments((prev) => [optimistic, ...prev])
    setDraft('')
    try {
      const saved = await addProductComment(productId, content)
      setComments((prev) => {
        const withoutTmp = prev.filter((c) => c.id !== optimistic.id)
        return [saved, ...withoutTmp]
      })
      commentCache.write([saved, ...comments.filter((c) => c.id !== optimistic.id)])
    } catch (err) {
      setComments((prev) => prev.filter((c) => c.id !== optimistic.id))
      setCommentError(err.message || 'Failed to post comment')
    } finally {
      setPosting(false)
    }
  }

  const seller = product?.supplier
  const reviewAvg = product?.reviewsSummary?.avgRating
  const reviewCount = product?.reviewsSummary?.count

  const specs = useMemo(() => {
    const s = []
    if (product?.category) s.push({ label: 'Category', value: product.category })
    if (product?.moq) s.push({ label: 'MOQ', value: product.moq })
    if (product?.leadTime) s.push({ label: 'Lead time', value: product.leadTime })
    return s
  }, [product])

  return (
    <Layout className="bg-transparent">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 12 }}>
          Back
        </Button>

        {loading && (
          <Card>
            <Skeleton active avatar paragraph={{ rows: 6 }} />
          </Card>
        )}

        {error && (
          <Result
            status="warning"
            title="Failed to load product"
            subTitle={error}
            extra={
              <Button type="primary" onClick={() => navigate(0)}>
                Retry
              </Button>
            }
          />
        )}

        {!loading && !error && product && (
          <Card bordered className="shadow-[var(--shadow-soft)]">
            <Row gutter={[24, 24]}>
              <Col xs={24} md={12}>
                {product.images?.length ? (
                  <Image src={product.images[0]} alt={product.name} width="100%" style={{ borderRadius: 16 }} />
                ) : (
                  <div className="h-64 w-full rounded-2xl bg-slate-100" />
                )}
                <Space direction="vertical" size={8} style={{ marginTop: 12 }}>
                  <Text type="secondary">{product.category}</Text>
                  <Title level={3} style={{ margin: 0 }}>
                    {product.name}
                  </Title>
                  {product.description && <Paragraph type="secondary">{product.description}</Paragraph>}
                  <Space size={[8, 8]} wrap>
                    {product.location && (
                      <Tag icon={<EnvironmentOutlined />} color="default">
                        {product.location}
                      </Tag>
                    )}
                    {typeof product.rating === 'number' && (
                      <Tag icon={<StarFilled />} color="gold">
                        {product.rating}
                      </Tag>
                    )}
                    {product.supplier?.verified && (
                      <Tag icon={<CheckCircleOutlined />} color="success">
                        Verified supplier
                      </Tag>
                    )}
                  </Space>
                </Space>
              </Col>

              <Col xs={24} md={12}>
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <Card size="small" bordered>
                    <Space direction="vertical" size={4}>
                      <Text type="secondary">Price</Text>
                      <Title level={4} style={{ margin: 0 }}>
                        ₹{product.price}
                      </Title>
                      <Text type="secondary">MOQ: {product.moq || '—'}</Text>
                    </Space>
                  </Card>

                  <Card size="small" bordered>
                    <Space direction="vertical" size={4}>
                      <Text type="secondary">Seller</Text>
                      <Text strong>{seller?.companyName || seller?.name || 'Supplier'}</Text>
                      {typeof seller?.trust_score === 'number' && <Text type="success">Trust score: {seller.trust_score}</Text>}
                      {seller?.trust_level && <Text type="secondary">Trust level: {seller.trust_level}</Text>}
                    </Space>
                  </Card>

                  <Card size="small" bordered>
                    <Space direction="vertical" size={4}>
                      <Text type="secondary">Reviews</Text>
                      <Text>{reviewAvg ? `${reviewAvg.toFixed(1)} / 5` : 'No ratings yet'} ({reviewCount || 0})</Text>
                    </Space>
                  </Card>

                  <Space>
                    <Button type="primary">Contact Seller</Button>
                    <Button>Send RFQ</Button>
                  </Space>

                  <Space direction="vertical" size={6}>
                    <Text type="secondary" className="uppercase text-[11px] tracking-[0.08em]">
                      Mode: {activeRole}
                    </Text>
                  </Space>
                </Space>
              </Col>
            </Row>

            {specs.length > 0 && (
              <>
                <Divider />
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <Title level={4} style={{ margin: 0 }}>
                    Specifications
                  </Title>
                  <Row gutter={[12, 12]}>
                    {specs.map((s) => (
                      <Col key={s.label} xs={24} sm={12} md={8}>
                        <Card size="small" bordered>
                          <Text type="secondary">{s.label}</Text>
                          <div className="text-sm font-semibold text-slate-900">{s.value}</div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </Space>
              </>
            )}
          </Card>
        )}

        {!loading && (
          <Card className="mt-4" bordered>
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <div className="flex items-center justify-between">
                <Text strong>Suggested products</Text>
                <Text type="secondary">Based on category</Text>
              </div>
              {suggestedError ? (
                <Result
                  status="warning"
                  title="Failed to load suggestions"
                  subTitle={suggestedError}
                  extra={
                    <Button
                      type="primary"
                      onClick={() => {
                        setSuggestedError(null)
                        if (suggestedAbortRef.current) suggestedAbortRef.current.abort()
                        const controller = new AbortController()
                        suggestedAbortRef.current = controller
                        getProducts({ signal: controller.signal })
                          .then((all) => {
                            const pool = Array.isArray(all) ? all : []
                            const cat = product?.category
                            const filtered = pool.filter((p) => p.id !== productId && (!cat || p.category === cat)).slice(0, 4)
                            const fallback = filtered.length > 0 ? filtered : pool.filter((p) => p.id !== productId).slice(0, 4)
                            setSuggested(fallback)
                          })
                          .catch((err) => {
                            if (!controller.signal.aborted) setSuggestedError(err?.message || 'Failed to load suggestions')
                          })
                      }}
                    >
                      Retry
                    </Button>
                  }
                />
              ) : suggested.length > 0 ? (
                <Row gutter={[16, 16]}>
                  {suggested.map((p) => (
                    <Col key={p.id} xs={24} sm={12} md={12}>
                      <ProductCard product={p} />
                    </Col>
                  ))}
                </Row>
              ) : (
                <Empty description="No suggestions available" />
              )}
            </Space>
          </Card>
        )}

        {!loading && (
          <Card className="mt-4" bordered>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <div className="flex items-center justify-between">
                <Text strong>Comments</Text>
                <Text type="secondary">Share feedback or questions</Text>
              </div>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Input.TextArea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={canComment ? 'Write a comment...' : 'Purchase and complete delivery to comment'}
                  disabled={!canComment}
                  rows={3}
                />
                <div className="flex justify-end">
                  <Button type="primary" onClick={handleAddComment} loading={posting} disabled={draft.trim().length < 2 || !canComment}>
                    {posting ? 'Posting...' : 'Post'}
                  </Button>
                </div>
              </Space>

              {commentLoadError && (
                <Result
                  status="warning"
                  title="Failed to load comments"
                  subTitle={commentLoadError}
                  extra={
                    <Button
                      type="primary"
                      onClick={() => {
                        setCommentLoadError(null)
                        if (commentsAbortRef.current) commentsAbortRef.current.abort()
                        const controller = new AbortController()
                        commentsAbortRef.current = controller
                        getProductComments(productId, { limit: 20, signal: controller.signal })
                          .then((data) => {
                            const list = Array.isArray(data) ? data : []
                            setComments(list)
                            commentCache.write(list)
                          })
                          .catch((err) => {
                            if (!controller.signal.aborted) setCommentLoadError(err?.message || 'Failed to load comments')
                          })
                      }}
                    >
                      Retry
                    </Button>
                  }
                />
              )}

              {commentError && !commentLoadError && <Alert type="error" message={commentError} showIcon />}

              <List
                itemLayout="vertical"
                dataSource={comments}
                locale={{ emptyText: <Empty description="No comments yet" /> }}
                renderItem={(c) => (
                  <List.Item key={c.id}>
                    <List.Item.Meta
                      title={c.user?.name || c.user?.email || 'User'}
                      description={new Date(c.createdAt).toLocaleString()}
                    />
                    <Text>{c.content}</Text>
                  </List.Item>
                )}
              />
            </Space>
          </Card>
        )}
      </div>
    </Layout>
  )
}

export default ProductDetail

