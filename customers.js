import { betterAuth } from 'better-auth'
import { createHmac } from 'node:crypto'
import pg from 'pg'
import { z } from 'zod'
import { digits, validPhone, validPostalCode, postalDigits } from './catalog.js'

const field = max => z.string().trim().min(1).max(max).regex(/^[^\x00]+$/)
const phone = value => digits(value).replace(/[\s()\-]/g, '')
const credentials = z.strictObject({
  email: field(254).toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(128),
})
const signup = credentials.extend({
  password: z.string().min(10).max(128),
  firstName: field(40), lastName: field(40),
  mobile: field(24).transform(phone).refine(value => validPhone(value) || /^\+[1-9]\d{7,14}$/.test(value)),
  homePhone: z.string().max(24).transform(phone).pipe(z.string().regex(/^(?:\+?\d{7,15})?$/)).optional(),
  country: field(70), province: field(70), city: field(70),
  postalCode: field(20), address: field(350).min(5),
}).refine(data => !/^(ایران|ايران|ir|iran)$/i.test(data.country) || validPostalCode(data.postalCode))

export function createCustomers() {
  const { DATABASE_URL, BETTER_AUTH_SECRET, VERCEL_URL, APP_ORIGIN, NODE_ENV } = process.env
  const origin = APP_ORIGIN || (VERCEL_URL && 'https://' + VERCEL_URL)
  const secure = NODE_ENV === 'production' || Boolean(VERCEL_URL) || origin?.startsWith('https:')
  if (!DATABASE_URL || !origin || BETTER_AUTH_SECRET?.length < 32 || !BETTER_AUTH_SECRET ||
      new URL(origin).origin !== origin || (secure && !origin.startsWith('https:'))) throw Error('Invalid configuration')
  const database = new pg.Pool({ connectionString: DATABASE_URL, max: 4, connectionTimeoutMillis: 8000 })
  database.on('error', () => console.error('Customer database connection lost'))
  const auth = betterAuth({
    database, baseURL: origin, secret: BETTER_AUTH_SECRET,
    logger: { disabled: true },
    advanced: { cookiePrefix: 'chichak_customer', useSecureCookies: secure,
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', secure } },
    user: { modelName: 'customer_user', additionalFields: {
      registration: { type: 'string', required: false, returned: false },
    } },
    session: { modelName: 'customer_session', disableSessionRefresh: true },
    account: { modelName: 'customer_account' },
    verification: { modelName: 'customer_verification' },
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128 },
  })

  async function allowed(key, limit) {
    const bucket = createHmac('sha256', BETTER_AUTH_SECRET).update(key).digest('hex')
    const result = await database.query(`
      INSERT INTO customer_attempt VALUES ($1, now() + interval '15 minutes', 1)
      ON CONFLICT (bucket) DO UPDATE SET
        attempts = CASE WHEN customer_attempt.expires <= now() THEN 1 ELSE customer_attempt.attempts + 1 END,
        expires = CASE WHEN customer_attempt.expires <= now() THEN excluded.expires ELSE customer_attempt.expires END
      RETURNING attempts`, [bucket])
    return result.rows[0].attempts <= limit
  }

  async function authenticate(action, input, ip, headers) {
    if (!await allowed(action + ':ip:' + ip, 40)) return [429]
    const parsed = (action === 'signup' ? signup : credentials).safeParse(input)
    if (!parsed.success) return [action === 'login' ? 401 : 422]
    const { email, password, ...details } = parsed.data
    if (!await allowed(action + ':email:' + email, 8)) return [429]
    if (Math.random() < 0.02) await database.query('DELETE FROM customer_attempt WHERE expires <= now()')
    const options = { headers, asResponse: true, body: { email, password } }
    let response
    if (action === 'signup') {
      if (/^(ایران|ايران|ir|iran)$/i.test(details.country)) details.postalCode = postalDigits(details.postalCode)
      options.body.name = details.firstName + ' ' + details.lastName
      options.body.registration = JSON.stringify(details)
      response = await auth.api.signUpEmail(options)
    } else {
      response = await auth.api.signInEmail(options)
    }
    if (!response.ok) return [response.status >= 500 ? 503 : action === 'login' ? 401 : 409]
    return [200, { ok: true }, response.headers.getSetCookie()]
  }

  async function read(action, headers) {
    const session = await auth.api.getSession({ headers })
    if (!session) return [401]
    const owner = [session.user.id]
    if (action === 'profile') {
      const result = await database.query('SELECT "firstName","lastName",mobile,"homePhone" FROM customer_profile WHERE user_id=$1', owner)
      return [200, { ...result.rows[0], email: session.user.email }]
    }
    const result = await database.query('SELECT id,country,province,city,"postalCode",address FROM customer_address WHERE user_id=$1 ORDER BY id', owner)
    return [200, result.rows]
  }

  async function logout(headers) {
    const response = await auth.api.signOut({ headers, asResponse: true })
    if (!response.ok || await auth.api.getSession({ headers })) return [503]
    return [200, { ok: true }, response.headers.getSetCookie()]
  }
  return { origin, authenticate, read, logout }
}
