import {
  defineEventHandler,
  getRequestHeader,
  getRequestIP,
  setHeader,
  createError
} from 'h3'

const MAX_API_BODY_BYTES = 262_144 // 256 KB
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const POST_RATE_LIMIT_WINDOW_MS = 60_000
const POST_RATE_LIMIT_MAX = 60
const MAX_RATE_BUCKETS = 4096

const rateBuckets = new Map<string, { count: number; resetAt: number }>()

function isPrivateProxyIp(ip: string): boolean {
  const norm = ip.startsWith('::ffff:') ? ip.slice(7) : ip
  if (norm === '127.0.0.1' || norm === '::1') return true
  if (norm.startsWith('10.') || norm.startsWith('192.168.')) return true
  return /^172\.(1[6-9]|2\d|3[0-1])\./.test(norm)
}

function getClientIpSafe(event: any): string {
  const socketIp = String(event?.node?.req?.socket?.remoteAddress || '127.0.0.1').trim()
  if (isPrivateProxyIp(socketIp)) {
    const realIp = getRequestHeader(event, 'x-real-ip')?.trim()
    if (realIp) return realIp
    const xff = getRequestHeader(event, 'x-forwarded-for')
    if (xff) {
      const hops = xff.split(',').map((s) => s.trim()).filter(Boolean)
      if (hops.length > 0) return hops[hops.length - 1]!
    }
  }
  return socketIp
}

function checkPostRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  const entry = rateBuckets.get(ip)
  if (!entry || entry.resetAt <= now) {
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [k, v] of rateBuckets.entries()) {
        if (v.resetAt <= now) rateBuckets.delete(k)
      }
      while (rateBuckets.size >= MAX_RATE_BUCKETS) {
        const oldest = rateBuckets.keys().next().value
        if (oldest === undefined) break
        rateBuckets.delete(oldest)
      }
    }
    rateBuckets.set(ip, { count: 1, resetAt: now + POST_RATE_LIMIT_WINDOW_MS })
    return { allowed: true, retryAfterSec: 0 }
  }
  entry.count += 1
  if (entry.count > POST_RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    }
  }
  return { allowed: true, retryAfterSec: 0 }
}

export default defineEventHandler((event) => {
  const forwardedProto = String(getRequestHeader(event, 'x-forwarded-proto') || '')
    .split(',')[0]
    ?.trim()
    .toLowerCase()
  const isEncrypted = Boolean((event.node?.req?.socket as any)?.encrypted)
  if (forwardedProto === 'https' || isEncrypted) {
    setHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }

  const rawPath = (event.path || '').split('?')[0] || '/'
  let normalizedPath = rawPath
  try {
    normalizedPath = decodeURIComponent(rawPath)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request: Malformed URL encoding.' })
  }
  normalizedPath = normalizedPath.replace(/\/+/g, '/').toLowerCase()

  if (!normalizedPath.startsWith('/api/')) {
    return
  }

  setHeader(event, 'Vary', 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site, Origin')

  const method = (event.method || 'GET').toUpperCase()
  const secFetchSite = (getRequestHeader(event, 'sec-fetch-site') || '').trim().toLowerCase()
  const secFetchMode = (getRequestHeader(event, 'sec-fetch-mode') || '').trim().toLowerCase()

  if (secFetchSite && secFetchSite === 'cross-site') {
    const allowNavGet = method === 'GET' && secFetchMode === 'navigate'
    if (!allowNavGet) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden: Cross-site API request rejected.'
      })
    }
  }

  if (MUTATING_METHODS.has(method)) {
    const originHeader = getRequestHeader(event, 'origin')
    const hostHeader = getRequestHeader(event, 'host')
    if (originHeader) {
      let originHost = ''
      try {
        originHost = new URL(originHeader).host.toLowerCase()
      } catch {
        throw createError({ statusCode: 403, statusMessage: 'Forbidden: Malformed Origin header.' })
      }
      if (!hostHeader || originHost !== hostHeader.trim().toLowerCase()) {
        throw createError({ statusCode: 403, statusMessage: 'Forbidden: Cross-origin POST rejected.' })
      }
    }

    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      const contentType = (getRequestHeader(event, 'content-type') || '').trim().toLowerCase()
      if (!contentType.startsWith('application/json')) {
        throw createError({
          statusCode: 415,
          statusMessage: 'Unsupported Media Type: application/json is required.'
        })
      }

      const contentLengthRaw = getRequestHeader(event, 'content-length')
      if (contentLengthRaw !== undefined) {
        const contentLength = Number(contentLengthRaw)
        if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > MAX_API_BODY_BYTES) {
          throw createError({
            statusCode: 413,
            statusMessage: 'Payload Too Large: Request body exceeds 256 KB limit.'
          })
        }
      }

      const clientIp = getClientIpSafe(event) || getRequestIP(event) || 'unknown'
      const rate = checkPostRateLimit(clientIp)
      if (!rate.allowed) {
        setHeader(event, 'Retry-After', String(rate.retryAfterSec))
        throw createError({
          statusCode: 429,
          statusMessage: 'Too Many Requests: Rate limit exceeded.'
        })
      }
    }
  }
})
