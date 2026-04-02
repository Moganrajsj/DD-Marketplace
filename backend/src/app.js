import express from 'express'
import cors from 'cors'
import productRoutes from './routes/product.routes.js'
import supplierRoutes from './routes/supplier.routes.js'
import orderRoutes from './routes/order.routes.js'
import authRoutes from './routes/auth.routes.js'
import leadRoutes from './routes/lead.routes.js'
import trustRoutes from './routes/trust.routes.js'
import analyticsRoutes from './routes/analytics.routes.js'
import messageRoutes from './routes/message.routes.js'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'DealsDouble.AI API', uptime: process.uptime() })
})

app.use('/api/products', productRoutes)
app.use('/api/suppliers', supplierRoutes)
// Buyer alias (same data/shape; allows buyer-specific path without breaking changes)
app.use('/api/buyer/suppliers', supplierRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/leads', leadRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/trust', trustRoutes)
app.use('/api', analyticsRoutes)
app.use('/api', messageRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  const isProd = process.env.NODE_ENV === 'production'
  res.status(500).json({
    error: 'Internal server error',
    ...(isProd ? {} : { details: err?.message || String(err) }),
  })
})

export default app

