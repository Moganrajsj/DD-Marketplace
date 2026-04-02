import { useState } from 'react'
import { Card, Tag, Button, Space, Typography, Tooltip } from 'antd'
import { ArrowRightOutlined, EnvironmentOutlined, ClockCircleOutlined, StarFilled, CheckCircleOutlined } from '@ant-design/icons'
import { useCurrency } from '../context/CurrencyContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { createOrder } from '../services/api.js'
import { useNavigate } from 'react-router-dom'

const { Meta } = Card
const { Text } = Typography

const ProductCard = ({ product, onOrderPlaced }) => {
  const { formatCurrency } = useCurrency()
  const { user, token } = useAuth()
  const { activeRole } = useRole()
  const navigate = useNavigate()
  const [placing, setPlacing] = useState(false)
  const [message, setMessage] = useState(null)
  const supplierName = product.supplier?.companyName || product.supplier?.name || product.supplier || 'Supplier'

  const handlePlaceOrder = async () => {
    if (placing) return
    if (!user) {
      navigate('/auth')
      return
    }
    if (activeRole !== 'buyer') {
      setMessage({ type: 'warn', text: 'Switch to Buyer to place an order.' })
      return
    }
    if (!token) {
      setMessage({ type: 'error', text: 'Please login again.' })
      return
    }
    setPlacing(true)
    setMessage(null)
    try {
      const quantity = Math.max(1, product.moq || 1)
      const order = await createOrder({ productId: product.id, quantity, token })
      setMessage({ type: 'success', text: 'Order placed. We will confirm shortly.' })
      onOrderPlaced?.(order)
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to place order' })
    } finally {
      setPlacing(false)
    }
  }

  const infoChips = (
    <Space size={[6, 6]} wrap>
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
      {product.leadTime && (
        <Tag icon={<ClockCircleOutlined />} color="default">
          {product.leadTime}
        </Tag>
      )}
      {product.supplier?.verified && (
        <Tag icon={<CheckCircleOutlined />} color="success">
          Verified
        </Tag>
      )}
      {typeof product.matchScore === 'number' && (
        <Tag color="blue">{product.matchScore}% match</Tag>
      )}
    </Space>
  )

  return (
    <Card
      hoverable
      className="h-full"
      cover={
        product.image ? (
          <div className="relative h-44 overflow-hidden" onClick={() => navigate(`/products/${product.id}`)}>
            <img src={product.image} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
          </div>
        ) : null
      }
      actions={[
        <Tooltip title="View product" key="view">
          <ArrowRightOutlined onClick={() => navigate(`/products/${product.id}`)} />
        </Tooltip>,
      ]}
    >
      <Meta
        title={
          <div className="flex items-start justify-between">
            <div onClick={() => navigate(`/products/${product.id}`)} className="cursor-pointer">
              <Text type="secondary" className="text-[11px] uppercase tracking-wide">
                {product.category}
              </Text>
              <div className="text-base font-semibold text-slate-900">{product.name}</div>
              <div className="text-xs text-slate-600">{supplierName}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">MOQ</div>
              <div className="text-sm font-semibold text-slate-900">{product.moq}</div>
            </div>
          </div>
        }
        description={
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">Price</p>
                <p className="text-sm font-semibold text-slate-900">{formatCurrency(product.price)}</p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">Lead time</p>
                <p className="text-sm font-semibold text-slate-900">{product.leadTime || '—'}</p>
              </div>
            </div>
            {infoChips}
            <Space wrap className="w-full">
              <Button type="primary" block onClick={() => navigate(`/products/${product.id}`)}>
                Contact supplier
              </Button>
              <Button block loading={placing} onClick={handlePlaceOrder}>
                {placing ? 'Placing...' : 'Place order'}
              </Button>
            </Space>
            {message && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  message.type === 'success'
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-800'
                    : message.type === 'warn'
                      ? 'border-amber-100 bg-amber-50 text-amber-800'
                      : 'border-rose-100 bg-rose-50 text-rose-700'
                }`}
              >
                {message.text}
              </div>
            )}
          </div>
        }
      />
    </Card>
  )
}

export default ProductCard

