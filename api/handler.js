import { createCustomers } from '../customers.js'

let customers

async function parse(req) {
  if (req.body !== undefined) return req.body
  let raw = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 16384) throw Error()
  }
  return JSON.parse(raw)
}

async function route(req) {
  const action = new URL(req.url, 'http://localhost').searchParams.get('action')
  customers ??= createCustomers()
  const headers = new Headers({ cookie: req.headers.cookie || '' })
  if (action === 'profile' || action === 'addresses')
    return req.method === 'GET' ? customers.read(action, headers) : [405]
  if (!['signup', 'login', 'logout'].includes(action)) return [404]
  if (req.method !== 'POST') return [405]
  if (req.headers.origin !== customers.origin) return [403]
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return [415]
  headers.set('origin', customers.origin)
  if (action === 'logout') return customers.logout(headers)
  if (Number(req.headers['content-length']) > 16384) return [413]
  let body
  try { body = await parse(req) } catch { return [400] }
  const ip = process.env.VERCEL ? req.headers['x-real-ip'] : req.socket.remoteAddress
  return customers.authenticate(action, body, ip || 'unknown', headers)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  try {
    const [status, data, cookies] = await route(req)
    if (cookies?.length) res.setHeader('Set-Cookie', cookies)
    res.writeHead(status).end(JSON.stringify(data || { ok: false }))
  } catch {
    res.writeHead(503).end('{"ok":false}')
  }
}
