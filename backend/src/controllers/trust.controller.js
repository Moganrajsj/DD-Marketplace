import { getSellerTrust as fetchSellerTrust } from '../services/trust.service.js'

export const getSellerTrust = async (req, res, next) => {
  try {
    const { sellerId } = req.params
    const trust = await fetchSellerTrust(sellerId)
    if (!trust) return res.status(404).json({ error: 'Seller not found' })
    res.json(trust)
  } catch (err) {
    next(err)
  }
}


