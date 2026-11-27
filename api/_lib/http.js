export function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

export function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export function requireAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD || process.env.VITE_ADMIN_PASSWORD || 'admin'
  const got = req.headers['x-admin-password']
  return Boolean(got && got === expected)
}

export function siteUrl(req) {
  const envUrl = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (envUrl) {
    return envUrl.startsWith('http') ? envUrl.replace(/\/$/, '') : `https://${envUrl.replace(/\/$/, '')}`
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host
  const proto = req.headers['x-forwarded-proto'] || 'https'
  return `${proto}://${host}`
}
