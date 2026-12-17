import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import pg from 'pg'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const { Pool } = pg
const app = express()
const port = Number(process.env.PORT || 4000)
const secret = process.env.ADMIN_SESSION_SECRET || ''
const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD || ''
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined, max: process.env.NETLIFY ? 1 : 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, allowExitOnIdle: true })
const root = path.dirname(fileURLToPath(import.meta.url))
const tokenTtlSeconds = 8 * 60 * 60

app.disable('x-powered-by')
app.set('trust proxy', Number(process.env.TRUST_PROXY || 0))
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"] } } }))
app.use(express.json({ limit: '64kb' }))
app.use('/api/admin/login', rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false }))

function signSession(email) {
  const payload = Buffer.from(JSON.stringify({ sub: email, exp: Math.floor(Date.now() / 1000) + tokenTtlSeconds })).toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}
function verifySession(token) {
  if (!token || !secret) return false
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return false
  const expected = createHmac('sha256', secret).update(payload).digest()
  let received
  try { received = Buffer.from(signature, 'base64url') } catch { return false }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.sub === adminEmail && data.exp > Date.now() / 1000 } catch { return false }
}
function signAccountSession(id, email) {
  const payload = Buffer.from(JSON.stringify({ sub: id, email, typ: 'account', exp: Math.floor(Date.now() / 1000) + tokenTtlSeconds })).toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}
function verifyAccountSession(token) {
  if (!token || !secret) return false
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return false
  const expected = createHmac('sha256', secret).update(payload).digest()
  let received
  try { received = Buffer.from(signature, 'base64url') } catch { return false }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return data.typ === 'account' && data.sub && data.exp > Date.now() / 1000 ? data : false } catch { return false }
}
function accountToken(req) {
  const value = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('aleo_account='))?.slice('aleo_account='.length)
  try { return decodeURIComponent(value || '') } catch { return '' }
}
async function notifyOwner(subject, text) {
  const key = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM
  const to = process.env.ADMIN_NOTIFICATION_EMAIL
  if (!key || !from || !to) { const error = new Error('Falta configurar el servicio de correo de notificaciones.'); error.statusCode = 503; throw error }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) { const error = new Error('No se pudo entregar el aviso por correo.'); error.statusCode = 502; throw error }
}
function requireAdmin(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!verifySession(token)) return res.status(401).json({ error: 'Sesión inválida o vencida. Inicia sesión de nuevo.' })
  next()
}
const validDate = z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).refine(value => { if (!value) return true; const date = new Date(`${value}T00:00:00.000Z`); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value })
const campaignSchema = z.object({ id: z.string().uuid(), title: z.string().trim().min(3).max(140), date: validDate, time: z.union([z.literal(''), z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)]), location: z.string().trim().min(2).max(180), seats: z.string().trim().max(180), kind: z.string().trim().min(2).max(80), status: z.enum(['Borrador', 'Publicada', 'Cancelada']) })
const listSchema = z.object({ campaigns: z.array(campaignSchema).max(100) })
const columns = `id, title, to_char(event_date, 'YYYY-MM-DD') AS date, to_char(start_time, 'HH24:MI') AS time, location_general AS location, capacity_note AS seats, kind, status`

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }) }
  catch { res.status(503).json({ status: 'unavailable', database: 'disconnected' }) }
})
const registrationSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => { const d = new Date(`${value}T00:00:00.000Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value }),
  phone: z.string().trim().regex(/^\+?[\d\s().-]{8,24}$/),
  email: z.email().max(254).transform(value => value.trim().toLowerCase()),
  password: z.string().min(12).max(128),
  privacyConsent: z.literal(true),
})
function isAdult(dateString) {
  const birth = new Date(`${dateString}T00:00:00.000Z`)
  const now = new Date()
  let age = now.getUTCFullYear() - birth.getUTCFullYear()
  if (now.getUTCMonth() < birth.getUTCMonth() || (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) age -= 1
  return age >= 18
}
function setAccountCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' || Boolean(process.env.NETLIFY)
  res.setHeader('Set-Cookie', `aleo_account=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${tokenTtlSeconds}${secure ? '; Secure' : ''}`)
}
app.post('/api/auth/register', async (req, res, next) => {
  const parsed = registrationSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Revisa tus datos y acepta el aviso de privacidad.' })
  const profile = parsed.data
  if (!isAdult(profile.birthDate)) return res.status(400).json({ error: 'El registro está disponible para personas mayores de 18 años.' })
  const client = await pool.connect()
  try {
    const passwordHash = await bcrypt.hash(profile.password, 12)
    await client.query('BEGIN')
    const result = await client.query(`INSERT INTO community_accounts (id,full_name,birth_date,phone,email,password_hash,privacy_consent_at)
      VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING id,full_name,to_char(birth_date,'YYYY-MM-DD') AS birth_date,phone,email`, [randomUUID(),profile.fullName,profile.birthDate,profile.phone,profile.email,passwordHash])
    const account = result.rows[0]
    await notifyOwner('Nuevo registro de Aleo Huellitas', `Se registró una cuenta nueva.\n\nNombre: ${account.full_name}\nFecha de nacimiento: ${account.birth_date}\nTeléfono: ${account.phone}\nCorreo: ${account.email}\n\nLa contraseña no se incluye en este aviso.`)
    await client.query('COMMIT')
    setAccountCookie(res, signAccountSession(account.id, account.email))
    res.status(201).json({ account: { id: account.id, fullName: account.full_name, email: account.email } })
  } catch (error) {
    await client.query('ROLLBACK')
    if (error?.code === '23505') return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' })
    next(error)
  } finally { client.release() }
})
const loginSchema = z.object({ email: z.email().max(254).transform(value => value.trim().toLowerCase()), password: z.string().min(1).max(128) })
app.post('/api/auth/login', async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Escribe un correo y contraseña válidos.' })
  try {
    const result = await pool.query('SELECT id,email,password_hash,full_name FROM community_accounts WHERE email=$1', [parsed.data.email])
    const account = result.rows[0]
    if (!account || !(await bcrypt.compare(parsed.data.password, account.password_hash))) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' })
    setAccountCookie(res, signAccountSession(account.id, account.email))
    res.json({ account: { id: account.id, fullName: account.full_name, email: account.email } })
  } catch (error) { next(error) }
})
app.post('/api/auth/logout', (_req, res) => { res.setHeader('Set-Cookie', 'aleo_account=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure'); res.status(204).end() })
app.get('/api/auth/me', async (req, res, next) => {
  const session = verifyAccountSession(accountToken(req))
  if (!session) return res.status(401).json({ error: 'Inicia sesión para continuar.' })
  try {
    const result = await pool.query('SELECT id,full_name,email FROM community_accounts WHERE id=$1', [session.sub])
    if (!result.rows[0]) return res.status(401).json({ error: 'La cuenta no está disponible.' })
    const account = result.rows[0]
    res.json({ account: { id: account.id, fullName: account.full_name, email: account.email } })
  } catch (error) { next(error) }
})
app.use('/api/submissions', rateLimit({ windowMs: 15 * 60_000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false }))
const submissionSchema = z.object({
  category: z.enum(['report','adoption','material-donation','campaign-registration','newsletter','other']),
  fields: z.record(z.string().max(60), z.string().max(2000)).refine(fields => Object.keys(fields).length <= 24),
  privacyConsent: z.literal(true),
  website: z.string().max(0).optional(),
})
app.post('/api/submissions', async (req, res, next) => {
  const parsed = submissionSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Revisa la información y acepta el aviso de privacidad.' })
  if (parsed.data.website) return res.status(202).json({ received: true })
  const labels = { report: 'Reporte de perrito', adoption: 'Solicitud de adopción', 'material-donation': 'Oferta de donación en especie', 'campaign-registration': 'Inscripción a campaña', newsletter: 'Suscripción a novedades', other: 'Nuevo mensaje' }
  const fieldsText = Object.entries(parsed.data.fields).map(([key, value]) => `${key}: ${value}`).join('\n')
  try {
    await notifyOwner(`${labels[parsed.data.category]} — Aleo Huellitas`, `${labels[parsed.data.category]}\n\n${fieldsText}\n\nEl aviso de privacidad fue aceptado.`)
    res.status(202).json({ received: true })
  } catch (error) { next(error) }
})
app.post('/api/admin/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!adminEmail || !adminPassword || !secret) return res.status(503).json({ error: 'Faltan credenciales administrativas en la configuración del servidor.' })
  const a = Buffer.from(email); const b = Buffer.from(adminEmail)
  const emailOk = a.length === b.length && timingSafeEqual(a, b)
  const p = Buffer.from(password); const q = Buffer.from(adminPassword)
  const passwordOk = p.length === q.length && timingSafeEqual(p, q)
  if (!emailOk || !passwordOk) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' })
  res.json({ token: signSession(email), expiresIn: tokenTtlSeconds })
})
app.get('/api/campaigns', async (_req, res, next) => {
  try { const result = await pool.query(`SELECT ${columns} FROM campaigns WHERE status = 'Publicada' AND event_date >= (NOW() AT TIME ZONE 'America/Mexico_City')::date ORDER BY event_date, start_time LIMIT 50`); res.set('Cache-Control', 'public, max-age=60'); res.json(result.rows) } catch (error) { next(error) }
})
app.get('/api/admin/campaigns', requireAdmin, async (_req, res, next) => {
  try { const result = await pool.query(`SELECT ${columns} FROM campaigns ORDER BY event_date NULLS LAST, updated_at DESC LIMIT 100`); res.json(result.rows) } catch (error) { next(error) }
})
app.put('/api/admin/campaigns', requireAdmin, async (req, res, next) => {
  const parsed = listSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Revisa los campos de campañas.', details: parsed.error.flatten() })
  const ids = new Set()
  for (const item of parsed.data.campaigns) {
    if (ids.has(item.id)) return res.status(400).json({ error: 'Hay identificadores de campaña repetidos.' })
    ids.add(item.id)
    if (item.status === 'Publicada' && (!item.date || !item.time)) return res.status(400).json({ error: `Completa fecha y hora antes de publicar “${item.title}”.` })
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const idsArr = parsed.data.campaigns.map(c => c.id)
    if (idsArr.length) await client.query('DELETE FROM campaigns WHERE NOT (id = ANY($1::uuid[]))', [idsArr])
    else await client.query('DELETE FROM campaigns')
    for (const c of parsed.data.campaigns) await client.query(`INSERT INTO campaigns (id,title,event_date,start_time,location_general,capacity_note,kind,status,updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW()) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,event_date=EXCLUDED.event_date,start_time=EXCLUDED.start_time,location_general=EXCLUDED.location_general,capacity_note=EXCLUDED.capacity_note,kind=EXCLUDED.kind,status=EXCLUDED.status,updated_at=NOW()`, [c.id,c.title,c.date||null,c.time||null,c.location,c.seats,c.kind,c.status])
    await client.query('COMMIT')
    const result = await pool.query(`SELECT ${columns} FROM campaigns ORDER BY event_date NULLS LAST, updated_at DESC LIMIT 100`)
    res.json({ campaigns: result.rows })
  } catch (error) { await client.query('ROLLBACK'); next(error) } finally { client.release() }
})

const distDir = path.resolve(root, '../dist')
app.use(express.static(distDir, { index: false, maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }))
app.get('/admin.html', (_req, res) => res.sendFile(path.resolve(root, '../admin.html')))
app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta de API no encontrada.' }))
app.get(/.*/, (_req, res) => res.sendFile(path.resolve(root, '../dist/index.html')))
app.use((error, _req, res, _next) => { console.error('API error:', error); res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Ocurrió un error interno.' }) })

let schemaReady
export function initializeDatabase() {
  if (!schemaReady) schemaReady = (async () => {
  if (secret.length < 32 || secret.startsWith('replace-') || adminPassword.length < 16 || adminPassword.startsWith('replace-') || !adminEmail || adminEmail.endsWith('@example.com')) throw new Error('Configura secretos reales: ADMIN_SESSION_SECRET (32+ caracteres), ADMIN_PASSWORD (16+) y ADMIN_EMAIL. No uses los marcadores de .env.example.')
  const schema = await readFile(path.join(root, 'schema.sql'), 'utf8')
  await pool.query(schema)
  })().catch(error => { schemaReady = undefined; throw error })
  return schemaReady
}

export { app }

async function start() {
  await initializeDatabase()
  app.listen(port, '0.0.0.0', () => console.log(`Aleo Huellitas API listening on ${port}`))
}

if (!process.env.NETLIFY) start().catch(error => { console.error(error.message); process.exit(1) })
