import { Router } from 'express'
import { body } from 'express-validator'
import { getProduct, listProducts, createProduct, updateProduct, listProductComments, createProductComment } from '../controllers/product.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.get('/', listProducts)
router.get('/:id', getProduct)
router.get('/:id/comments', listProductComments)
router.post(
  '/',
  authMiddleware,
  [
    body('name').isString().trim().isLength({ min: 2 }).withMessage('Name required'),
    body('description').isString().trim().isLength({ min: 5 }).withMessage('Description required'),
    body('price').isFloat({ gt: 0 }).withMessage('Price must be positive'),
    body('moq').isInt({ gt: 0 }).withMessage('MOQ must be positive'),
    body('category').isString().trim().isLength({ min: 2 }).withMessage('Category required'),
    body('images').optional().isArray().withMessage('Images must be an array'),
  ],
  createProduct,
)
router.put(
  '/:id',
  authMiddleware,
  [
    body('name').optional().isString().trim().isLength({ min: 2 }),
    body('description').optional().isString().trim().isLength({ min: 5 }),
    body('price').optional().isFloat({ gt: 0 }),
    body('moq').optional().isInt({ gt: 0 }),
    body('category').optional().isString().trim().isLength({ min: 2 }),
    body('images').optional().isArray(),
  ],
  updateProduct,
)
router.post('/:id/comments', authMiddleware, createProductComment)

export default router

