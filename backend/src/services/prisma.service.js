import { PrismaClient } from '@prisma/client'

// Singleton Prisma client to reuse connections across routes
const prisma = new PrismaClient()

export default prisma

