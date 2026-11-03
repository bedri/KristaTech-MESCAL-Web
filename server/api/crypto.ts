import {
  generateKristaKeypair,
  hash160,
  sha256,
  hash256,
  isHex,
  mescalJsonToYaml,
  yamlToMescalJson,
  MAX_MESCAL_INPUT_LENGTH
} from '../utils/mescal'
import type { NetworkType } from '../utils/rpc'

export default defineEventHandler(async event => {
  const body = await readBody(event)
  const action = String(body?.action || 'keypair')
  const network: NetworkType =
    body?.network === 'mainnet' ? 'mainnet' : body?.network === 'regtest' ? 'regtest' : 'testnet'

  if (action === 'keypair') {
    const seed = body?.seed ? String(body.seed).slice(0, 4096) : undefined
    return {
      ok: true,
      keypair: generateKristaKeypair(network, seed)
    }
  }

  if (action === 'hash') {
    const input = String(body?.input || '')
    if (input.length > MAX_MESCAL_INPUT_LENGTH) {
      throw createError({
        statusCode: 400,
        statusMessage: `Input exceeds maximum length (${MAX_MESCAL_INPUT_LENGTH} chars)`
      })
    }
    const mode = body?.mode === 'hex' ? 'hex' : 'text'
    let buf: Buffer
    if (mode === 'hex' && isHex(input.replace(/^0x/i, ''))) {
      buf = Buffer.from(input.replace(/^0x/i, ''), 'hex')
    } else {
      buf = Buffer.from(input, 'utf8')
    }

    return {
      ok: true,
      inputHex: buf.toString('hex'),
      byteLength: buf.length,
      hash160: hash160(buf).toString('hex'),
      sha256: sha256(buf).toString('hex'),
      hash256: hash256(buf).toString('hex')
    }
  }

  if (action === 'convert') {
    const direction = body?.direction === 'yaml-to-json' ? 'yaml-to-json' : 'json-to-yaml'
    const text = String(body?.text || '')
    if (text.length > MAX_MESCAL_INPUT_LENGTH) {
      throw createError({
        statusCode: 400,
        statusMessage: `Input exceeds maximum length (${MAX_MESCAL_INPUT_LENGTH} chars)`
      })
    }
    try {
      if (direction === 'json-to-yaml') {
        const parsed = JSON.parse(text)
        return { ok: true, result: mescalJsonToYaml(parsed) }
      } else {
        const obj = yamlToMescalJson(text)
        return { ok: true, result: JSON.stringify(obj, null, 2), object: obj }
      }
    } catch (err: any) {
      throw createError({
        statusCode: 400,
        statusMessage: `Format dönüştürme hatası: ${err?.message || 'Geçersiz girdi'}`
      })
    }
  }

  throw createError({
    statusCode: 400,
    statusMessage: `Unknown crypto action: ${action}`
  })
})
