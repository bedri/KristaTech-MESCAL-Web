import { renderSVG } from 'uqr'

export default defineEventHandler(event => {
  const query = getQuery(event)
  const rawText = String(query.text || 'kristatech:mescal').trim()
  const text = (rawText || 'kristatech:mescal').slice(0, 512)

  let svg: string
  try {
    svg = renderSVG(text, {
      ecc: 'M',
      border: 2,
      whiteColor: '#ffffff',
      blackColor: '#0d1321'
    })
  } catch {
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffffff"/></svg>'
  }

  setHeader(event, 'Content-Type', 'image/svg+xml')
  setHeader(event, 'Cache-Control', 'public, max-age=3600')
  return svg
})
