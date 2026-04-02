import { Router } from 'express'
import { getSupplier, listSuppliers } from '../controllers/supplier.controller.js'

const router = Router()

router.get('/', listSuppliers)
router.get('/:id', getSupplier)

export default router

