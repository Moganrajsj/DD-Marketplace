/* eslint-env node */
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import process from 'process'
import prisma from '../services/prisma.service.js'

const signToken = (user) => {
  const payload = { id: user.id, email: user.email, roles: user.roles, activeRole: user.activeRole }
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' })
}

export const register = async (req, res, next) => {
  try {
    const { name, email, password, asSeller = false } = req.body
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' })
    const exists = await prisma.user.findUnique({ where: { email } })
    if (exists) return res.status(400).json({ error: 'Email already registered' })

    const hashed = await bcrypt.hash(password, 10)
    const roles = asSeller ? ['BUYER', 'SELLER'] : ['BUYER']
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        roles,
        activeRole: 'BUYER',
      },
    })
    const token = signToken(user)
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, roles: user.roles, activeRole: user.activeRole } })
  } catch (err) {
    next(err)
  }
}

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.status(400).json({ error: 'Invalid credentials' })
    const ok = await bcrypt.compare(password, user.password)
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' })
    const token = signToken(user)
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, roles: user.roles, activeRole: user.activeRole } })
  } catch (err) {
    next(err)
  }
}

export const me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, roles: true, activeRole: true },
    })
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) {
    next(err)
  }
}

export const switchRole = async (req, res, next) => {
  try {
    const { role } = req.body
    if (!role || !['BUYER', 'SELLER'].includes(role)) return res.status(400).json({ error: 'Role must be BUYER or SELLER' })
    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    if (!user) return res.status(404).json({ error: 'User not found' })
    if (!user.roles.includes(role)) return res.status(400).json({ error: 'Role not assigned to user' })
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { activeRole: role },
      select: { id: true, name: true, email: true, roles: true, activeRole: true },
    })
    const token = signToken(updated)
    res.json({ token, user: updated })
  } catch (err) {
    next(err)
  }
}

export const addRole = async (req, res, next) => {
  try {
    const { role } = req.body
    if (!role || !['BUYER', 'SELLER'].includes(role)) return res.status(400).json({ error: 'Role must be BUYER or SELLER' })

    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    if (!user) return res.status(404).json({ error: 'User not found' })

    const roles = user.roles.includes(role) ? user.roles : [...user.roles, role]
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { roles: { set: roles } },
      select: { id: true, name: true, email: true, roles: true, activeRole: true },
    })
    const token = signToken(updated)
    res.json({ token, user: updated })
  } catch (err) {
    next(err)
  }
}

