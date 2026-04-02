// TEMP DEMO DATA: synthetic marketplace for validation/presentations only.

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import { recomputeSellerStats } from '../src/services/sellerStats.service.js'

const prisma = new PrismaClient()
const now = Date.now()
const day = 24 * 60 * 60 * 1000

const rand = (min, max) => Math.random() * (max - min) + min
const randInt = (min, max) => Math.floor(rand(min, max + 1))
const pick = (arr) => arr[randInt(0, arr.length - 1)]
const datePast = (daysBack) => new Date(now - rand(0, daysBack) * day)

const categories = {
  machinery: ['CNC Milling Machine', 'Hydraulic Press', 'Industrial Conveyor Belt', 'Lathe Machine', 'Industrial Gearbox'],
  electronics: ['Power Supply Unit', 'PCB Assembly Batch', 'IoT Sensor Module', 'Control Panel', 'Servo Motor 5kW'],
  fmcg: ['Refined Cooking Oil (Bulk)', 'Organic Rice 25kg Bag', 'Sugar Wholesale Pack', 'Tea Dust Bulk', 'Coffee Beans Bulk'],
  automation: ['PLC Controller', 'VFD Drive', 'Robotic Arm Kit', 'SCADA Panel', 'Servo Drive'],
  apparel: ['Cotton T-Shirts Bulk', 'Formal Shirts Bulk', 'Workwear Overalls', 'Polyester Hoodies', 'Athleisure Track Pants'],
  packaging: ['Corrugated Boxes', 'Bubble Wrap Rolls', 'Stretch Film', 'Kraft Paper Rolls', 'PP Strapping'],
  home: ['Office Chairs Bulk', 'Modular Desks', 'LED Panel Lights', 'Ceiling Fans Bulk', 'Storage Racks'],
  plastics: ['HDPE Granules', 'PP Sheets', 'PVC Pipes', 'Plastic Crates', 'Injection Molded Buckets'],
  tools: ['Impact Drill', 'Angle Grinder', 'Claw Hammer', 'Socket Set', 'Measuring Tape'],
  chemicals: ['Industrial Solvent', 'Cleaning Agent', 'Adhesive Resin', 'Epoxy Hardener', 'Defoaming Agent'],
  construction: ['Ready-mix Concrete M40', 'Concrete Additive', 'Rebar Ties', 'Floor Tile Adhesive', 'Waterproofing Compound'],
  mixed: ['Bulk Stationery Pack', 'LED Bulb Bulk', 'Power Extension Boards', 'Disposable Gloves', 'Hand Sanitizer Bulk'],
}

const sellerPersonas = [
  // High quality (6)
  { name: 'Titanix Industrial Solutions', category: 'machinery', quality: 'high', baseRating: [4.7, 5], completion: [0.88, 0.95], responseHrs: [4, 10], products: [10, 16] },
  { name: 'NovaMach Engineering Pvt Ltd', category: 'machinery', quality: 'high', baseRating: [4.6, 4.9], completion: [0.87, 0.93], responseHrs: [6, 12], products: [10, 15] },
  { name: 'GreenCore FMCG Exports', category: 'fmcg', quality: 'high', baseRating: [4.5, 4.9], completion: [0.88, 0.94], responseHrs: [4, 8], products: [12, 16] },
  { name: 'Apex Automation Systems', category: 'automation', quality: 'high', baseRating: [4.6, 4.9], completion: [0.9, 0.95], responseHrs: [4, 9], products: [11, 15] },
  { name: 'BlueOrbit Electronics', category: 'electronics', quality: 'high', baseRating: [4.5, 4.8], completion: [0.86, 0.92], responseHrs: [6, 10], products: [10, 14] },
  { name: 'PrimeBulk Traders', category: 'fmcg', quality: 'high', baseRating: [4.6, 4.9], completion: [0.9, 0.95], responseHrs: [5, 10], products: [12, 16] },
  // Average (6)
  { name: 'UrbanWeave Textiles', category: 'apparel', quality: 'avg', baseRating: [3.9, 4.3], completion: [0.65, 0.75], responseHrs: [24, 36], products: [6, 9] },
  { name: 'PackRight Packaging Co', category: 'packaging', quality: 'avg', baseRating: [3.8, 4.2], completion: [0.6, 0.72], responseHrs: [24, 32], products: [6, 9] },
  { name: 'HomeEase Supplies', category: 'home', quality: 'avg', baseRating: [3.9, 4.2], completion: [0.62, 0.7], responseHrs: [26, 34], products: [5, 8] },
  { name: 'MetroPlast Industries', category: 'plastics', quality: 'avg', baseRating: [3.8, 4.1], completion: [0.65, 0.73], responseHrs: [24, 32], products: [6, 9] },
  { name: 'CraftLine Apparels', category: 'apparel', quality: 'avg', baseRating: [3.8, 4.1], completion: [0.6, 0.7], responseHrs: [26, 34], products: [5, 8] },
  { name: 'OmniTools Distributors', category: 'tools', quality: 'avg', baseRating: [3.9, 4.3], completion: [0.65, 0.74], responseHrs: [24, 32], products: [6, 9] },
  // New (4)
  { name: 'StartForge Tools', category: 'tools', quality: 'new', baseRating: [0, 0], completion: [0.1, 0.2], responseHrs: [18, 36], products: [3, 5] },
  { name: 'NeoChem Labs', category: 'chemicals', quality: 'new', baseRating: [0, 0], completion: [0.15, 0.25], responseHrs: [24, 36], products: [3, 5] },
  { name: 'BuildEdge Materials', category: 'construction', quality: 'new', baseRating: [0, 0], completion: [0.2, 0.3], responseHrs: [20, 36], products: [3, 5] },
  { name: 'SparkTrade Co', category: 'mixed', quality: 'new', baseRating: [0, 0], completion: [0.1, 0.25], responseHrs: [18, 36], products: [3, 5] },
  // Risky (4)
  { name: 'QuickDeal Traders', category: 'mixed', quality: 'risky', baseRating: [2.8, 4.9], completion: [0.3, 0.45], responseHrs: [36, 72], products: [5, 8] },
  { name: 'FlashSupply Hub', category: 'mixed', quality: 'risky', baseRating: [2.5, 4.8], completion: [0.25, 0.4], responseHrs: [30, 72], products: [5, 8] },
  { name: 'RapidSell Network', category: 'mixed', quality: 'risky', baseRating: [2.6, 4.6], completion: [0.2, 0.4], responseHrs: [30, 72], products: [5, 8] },
  { name: 'BulkNow Mart', category: 'mixed', quality: 'risky', baseRating: [2.7, 4.7], completion: [0.25, 0.42], responseHrs: [30, 72], products: [5, 8] },
]

const buyerCompanyBase = ['Reliant Retailers', 'MetroBuild Corp', 'FreshMart Wholesale', 'OmniStore India', 'Vertex Procurement', 'NexGen Imports', 'Silverline Traders', 'Everest Projects', 'PrimeWave Retail', 'BluePeak Procurement']

const personaSplit = {
  active: 15,
  casual: 20,
  browsers: 10,
  abusive: 5,
}

const statusPool = ['PLACED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RETURNED']

const genEmail = (name, domain = 'example.com') => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}${randInt(100, 999)}@${domain}`

const productForCategory = (cat, idx) => {
  const list = categories[cat] || categories.mixed
  const baseName = list[idx % list.length]
  const price = Math.round(rand(200, 20000) * 100) / 100
  const moq = randInt(1, 500)
  return {
    name: baseName,
    description: `${baseName} — industry grade, demo`,
    price,
    moq,
    category: cat,
    images: ['https://images.unsplash.com/photo-1509391366360-2e959784a276'],
    status: rand(0, 1) > 0.1 ? 'ACTIVE' : 'INACTIVE',
  }
}

const buildSellers = () =>
  sellerPersonas.map((s, idx) => ({
    ...s,
    email: genEmail(s.name, 'seller.demo'),
    phone: `+91-98${randInt(10000000, 99999999)}`,
    location: pick(['Delhi NCR', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Pune', 'Chennai', 'Ahmedabad']),
    profileCompleteness: s.quality === 'new' ? randInt(55, 75) : randInt(80, 100),
    manualVerified: s.quality === 'high',
    verified: s.quality === 'high',
    demoData: true,
  }))

const buildBuyers = () => {
  const buyers = []
  let counter = 1
  const createBuyer = (persona) => {
    const base = pick(buyerCompanyBase)
    const name = `${base} ${counter}`
    counter += 1
    return {
      name,
      email: genEmail(name, 'buyer.demo'),
      password: 'test1234',
      persona,
      demoData: true,
    }
  }
  const pushMany = (count, persona) => {
    for (let i = 0; i < count; i++) buyers.push(createBuyer(persona))
  }
  pushMany(personaSplit.active, 'active')
  pushMany(personaSplit.casual, 'casual')
  pushMany(personaSplit.browsers, 'browsers')
  pushMany(personaSplit.abusive, 'abusive')
  return buyers
}

const seedUsersAndSuppliers = async (sellerDefs) => {
  const suppliers = {}
  for (const s of sellerDefs) {
    const sellerPassword = await bcrypt.hash('test1234', 10)
    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        password: sellerPassword,
        roles: ['BUYER', 'SELLER'],
        activeRole: 'SELLER',
        profileCompleteness: s.profileCompleteness,
        manualVerified: s.manualVerified,
        lastActiveAt: datePast(10),
        demoData: true,
      },
    })
    const sup = await prisma.supplier.create({
      data: {
        name: s.name,
        companyName: s.name,
        email: s.email,
        phone: s.phone,
        location: s.location,
        verified: s.verified,
        rating: rand(s.baseRating[0], s.baseRating[1]),
        userId: user.id,
        demoData: true,
      },
    })
    suppliers[s.name] = { supplier: sup, user, def: s }
  }
  return suppliers
}

const seedBuyers = async (buyerDefs) => {
  const buyers = {}
  for (const b of buyerDefs) {
    const pwd = await bcrypt.hash(b.password, 10)
    const user = await prisma.user.create({
      data: {
        name: b.name,
        email: b.email,
        password: pwd,
        roles: ['BUYER'],
        activeRole: 'BUYER',
        profileCompleteness: randInt(65, 90),
        manualVerified: false,
        lastActiveAt: datePast(15),
        demoData: true,
      },
    })
    buyers[b.name] = { user, persona: b.persona }
  }
  return buyers
}

const seedProducts = async (supplierMap) => {
  const prodRecords = {}
  for (const { supplier, def } of Object.values(supplierMap)) {
    const count = randInt(def.products[0], def.products[1])
    for (let i = 0; i < count; i++) {
      const p = productForCategory(def.category, i)
      const record = await prisma.product.create({
        data: {
          ...p,
          supplierId: supplier.id,
          demoData: true,
        },
      })
      prodRecords[record.id] = { product: record, supplier, def }
    }
  }
  return prodRecords
}

const seedLeadsAndOrders = async (supplierMap, productMap, buyers) => {
  const leadRecords = []
  const orderRecords = []

  const buyerEntries = Object.values(buyers)
  const supplierEntries = Object.values(supplierMap)

  for (const buyer of buyerEntries) {
    const persona = buyer.persona
    const orderCount = persona === 'active' ? randInt(4, 8) : persona === 'casual' ? randInt(1, 3) : persona === 'abusive' ? randInt(2, 4) : 0
    const leadCount = persona === 'browsers' ? randInt(3, 6) : randInt(1, 3)

    for (let i = 0; i < leadCount; i++) {
      const supEntry = pick(supplierEntries)
      const prods = Object.values(productMap).filter((p) => p.supplier.id === supEntry.supplier.id)
      const prod = pick(prods)
      const createdAt = datePast(90)
      const responded = Math.random() > (supEntry.def.quality === 'risky' ? 0.6 : 0.3)
      const firstResponseAt = responded ? new Date(createdAt.getTime() + randInt(2, 48) * 60 * 60 * 1000) : null
      const statusPool = responded ? ['RESPONDED', 'QUOTED'] : ['NEW', 'EXPIRED', 'CANCELLED']
      const lead = await prisma.lead.create({
        data: {
          supplierId: supEntry.supplier.id,
          productId: prod.product.id,
          status: pick(statusPool),
          createdAt,
          ...(firstResponseAt ? { firstResponseAt } : {}),
          buyerId: buyer.user.id,
          demoData: true,
        },
      })
      leadRecords.push(lead)
    }

    for (let j = 0; j < orderCount; j++) {
      const supEntry = pick(supplierEntries)
      const prods = Object.values(productMap).filter((p) => p.supplier.id === supEntry.supplier.id)
      const prod = pick(prods)
      const qty = Math.max(prod.product.moq, randInt(prod.product.moq, prod.product.moq * 3))
      const status = supEntry.def.quality === 'risky' && Math.random() > 0.4 ? pick(['CANCELLED', 'RETURNED', 'PLACED']) : pick(statusPool)
      const createdAt = datePast(90)
      const completedAt = status === 'COMPLETED' ? new Date(createdAt.getTime() + randInt(24, 240) * 60 * 60 * 1000) : null
      const leadLink =
        leadRecords.find((l) => l.supplierId === supEntry.supplier.id && l.productId === prod.product.id && l.createdAt <= createdAt)?.id || null

      const order = await prisma.order.create({
        data: {
          productId: prod.product.id,
          supplierId: supEntry.supplier.id,
          buyerId: buyer.user.id,
          sellerId: supEntry.supplier.userId,
          quantity: qty,
          totalPrice: prod.product.price * qty,
          orderValue: prod.product.price * qty,
          status,
          ...(completedAt ? { completedAt } : {}),
          ...(leadLink ? { leadId: leadLink } : {}),
          buyerId: buyer.user.id,
          createdAt,
          demoData: true,
        },
      })
      orderRecords.push(order)
    }
  }

  return { leadRecords, orderRecords }
}

const seedReviews = async (orders, supplierMap) => {
  for (const order of orders) {
    if (order.status !== 'COMPLETED') continue
    const supEntry = supplierMap[Object.keys(supplierMap).find((k) => supplierMap[k].supplier.id === order.supplierId)]
    if (!supEntry) continue
    const quality = supEntry.def.quality
    const rating =
      quality === 'high'
        ? randInt(4, 5)
        : quality === 'avg'
          ? randInt(3, 5)
          : quality === 'risky'
            ? Math.random() > 0.5
              ? 5
              : randInt(1, 3)
            : randInt(3, 5)
    await prisma.review.create({
      data: {
        sellerId: order.supplierId,
        rating,
        createdAt: order.completedAt || order.createdAt,
        demoData: true,
      },
    })

    // Abnormal bursts for risky sellers
    if (quality === 'risky' && Math.random() > 0.6) {
      for (let i = 0; i < 3; i++) {
        await prisma.review.create({
          data: {
            sellerId: order.supplierId,
            rating: 5,
            createdAt: new Date((order.completedAt || order.createdAt).getTime() + i * 60 * 60 * 1000),
            demoData: true,
          },
        })
      }
    }
  }
}

async function main() {
  await prisma.order.deleteMany({ where: { demoData: true } })
  await prisma.lead.deleteMany({ where: { demoData: true } })
  await prisma.review.deleteMany({ where: { demoData: true } })
  await prisma.sellerFraudInsight.deleteMany({})
  await prisma.sellerStats.deleteMany({ where: { seller: { demoData: true } } })
  await prisma.product.deleteMany({ where: { demoData: true } })
  await prisma.supplier.deleteMany({ where: { demoData: true } })
  await prisma.user.deleteMany({ where: { demoData: true } })

  const sellerDefs = buildSellers()
  const buyerDefs = buildBuyers()

  const supplierMap = await seedUsersAndSuppliers(sellerDefs)
  const buyers = await seedBuyers(buyerDefs)
  const productMap = await seedProducts(supplierMap)
  const { orderRecords } = await seedLeadsAndOrders(supplierMap, productMap, buyers)
  await seedReviews(orderRecords, supplierMap)

  // Recompute stats + fraud (asynchronously from stats service)
  for (const { supplier } of Object.values(supplierMap)) {
    await recomputeSellerStats(supplier.id)
  }

  console.log('Demo seed completed (Phase 8A).')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

