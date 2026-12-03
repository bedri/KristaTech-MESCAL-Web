import { secp256k1, schnorr } from '@noble/curves/secp256k1'
import { sha256 } from '@noble/hashes/sha256'
import { ripemd160 } from '@noble/hashes/ripemd160'

export type ClientNetworkType = 'mainnet' | 'testnet' | 'regtest'

export interface ClientGeneratedKeypair {
  network: ClientNetworkType
  privateKeyHex: string
  wif: string
  publicKeyCompressed: string
  xOnlyPubkey: string
  pubkeyHash160: string
  address: string
}

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, '0')
  }
  return out
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, '')
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hex string')
  }
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

function hash256Bytes(data: Uint8Array): Uint8Array {
  return sha256(sha256(data))
}

function hash160Bytes(data: Uint8Array): Uint8Array {
  return ripemd160(sha256(data))
}

function base58Encode(bytes: Uint8Array): string {
  let digits = [0]
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i]!
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j]! << 8
      digits[j] = carry % 58
      carry = (carry / 58) | 0
    }
    while (carry > 0) {
      digits.push(carry % 58)
      carry = (carry / 58) | 0
    }
  }
  let res = ''
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) res += '1'
  for (let i = digits.length - 1; i >= 0; i--) res += BASE58_ALPHABET[digits[i]!]
  return res
}

function base58Decode(str: string): Uint8Array | null {
  if (!str) return null
  const bytes: number[] = [0]
  for (let i = 0; i < str.length; i++) {
    const chIdx = BASE58_ALPHABET.indexOf(str[i]!)
    if (chIdx === -1) return null
    let carry = chIdx
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j]! * 58
      bytes[j] = carry & 0xff
      carry >>= 8
    }
    while (carry > 0) {
      bytes.push(carry & 0xff)
      carry >>= 8
    }
  }
  for (let i = 0; i < str.length && str[i] === '1'; i++) {
    bytes.push(0)
  }
  return new Uint8Array(bytes.reverse())
}

function base58CheckEncode(versionBytes: number[], payload: Uint8Array): string {
  const full = concatBytes([new Uint8Array(versionBytes), payload])
  const checksum = hash256Bytes(full).subarray(0, 4)
  return base58Encode(concatBytes([full, checksum]))
}

function base58CheckDecode(str: string): Uint8Array | null {
  const decoded = base58Decode(str)
  if (!decoded || decoded.length < 5) return null
  const body = decoded.subarray(0, decoded.length - 4)
  const chk = decoded.subarray(decoded.length - 4)
  const expected = hash256Bytes(body).subarray(0, 4)
  for (let i = 0; i < 4; i++) {
    if (chk[i] !== expected[i]) return null
  }
  return body
}

function fillRandomBytes(buf: Uint8Array): void {
  if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Secure WebCrypto getRandomValues() is required for client-side key generation')
  }
  globalThis.crypto.getRandomValues(buf)
}

export function generateClientKeypair(
  network: ClientNetworkType = 'mainnet'
): ClientGeneratedKeypair {
  const priv = new Uint8Array(32)
  let wifPayload: Uint8Array | null = null
  try {
    do {
      fillRandomBytes(priv)
    } while (!secp256k1.utils.isValidPrivateKey(priv))

    const pubCompressed = secp256k1.getPublicKey(priv, true)
    const pubCompressedHex = bytesToHex(pubCompressed)
    const xOnlyPubkey = pubCompressedHex.slice(2)
    const pkHash = hash160Bytes(pubCompressed)

    const addrPrefix = network === 'mainnet' ? [10, 100] : [24, 181]
    const wifPrefix = network === 'mainnet' ? [43] : [239]

    const address = base58CheckEncode(addrPrefix, pkHash)
    wifPayload = concatBytes([priv, new Uint8Array([0x01])])
    const wif = base58CheckEncode(wifPrefix, wifPayload)

    return {
      network,
      privateKeyHex: bytesToHex(priv),
      wif,
      publicKeyCompressed: pubCompressedHex,
      xOnlyPubkey,
      pubkeyHash160: bytesToHex(pkHash),
      address
    }
  } finally {
    priv.fill(0)
    if (wifPayload) wifPayload.fill(0)
  }
}

function extractPrivateKeyBytes(wifOrHex: string): {
  valid: boolean
  privBytes: Uint8Array | null
  publicKeyCompressed: string
  error?: string
} {
  const cleaned = (wifOrHex || '').trim().replace(/^0x/i, '')
  if (!cleaned) {
    return { valid: false, privBytes: null, publicKeyCompressed: '', error: 'Empty private key' }
  }

  let body: Uint8Array | null = null
  const privBytes = new Uint8Array(32)
  let hasPriv = false
  try {
    if (/^[0-9a-fA-F]{64}$/.test(cleaned)) {
      privBytes.set(hexToBytes(cleaned))
      hasPriv = true
    } else {
      body = base58CheckDecode(cleaned)
      if (body && (body.length === 33 || (body.length === 34 && body[33] === 0x01))) {
        privBytes.set(body.subarray(1, 33))
        hasPriv = true
      }
    }

    if (!hasPriv || !secp256k1.utils.isValidPrivateKey(privBytes)) {
      privBytes.fill(0)
      return {
        valid: false,
        privBytes: null,
        publicKeyCompressed: '',
        error: 'Invalid WIF or 64-char hex private key'
      }
    }

    const pub = secp256k1.getPublicKey(privBytes, true)
    return {
      valid: true,
      privBytes,
      publicKeyCompressed: bytesToHex(pub)
    }
  } finally {
    if (body) body.fill(0)
  }
}

export function signSighashLocally(
  sighashHex: string,
  wifOrHex: string,
  scheme: 'ecdsa' | 'schnorr' = 'ecdsa'
): {
  valid: boolean
  signatureHex: string | null
  signerPubkey: string | null
  error?: string
} {
  const cleanHash = String(sighashHex || '').trim().replace(/^0x/i, '')
  if (!/^[0-9a-fA-F]{64}$/.test(cleanHash)) {
    return {
      valid: false,
      signatureHex: null,
      signerPubkey: null,
      error: 'Invalid 32-byte sighash hex'
    }
  }

  const decoded = extractPrivateKeyBytes(wifOrHex)
  if (!decoded.valid || !decoded.privBytes) {
    return {
      valid: false,
      signatureHex: null,
      signerPubkey: null,
      error: decoded.error || 'Invalid WIF or hex private key'
    }
  }

  try {
    const sighashBytes = hexToBytes(cleanHash)
    if (scheme === 'schnorr') {
      const sig = schnorr.sign(sighashBytes, decoded.privBytes)
      return {
        valid: true,
        signatureHex: bytesToHex(sig),
        signerPubkey: decoded.publicKeyCompressed.slice(2)
      }
    }

    const sigObj = secp256k1.sign(sighashBytes, decoded.privBytes, { lowS: true })
    const der = sigObj.toDERRawBytes()
    const withHashType = concatBytes([der, new Uint8Array([0x01])])
    return {
      valid: true,
      signatureHex: bytesToHex(withHashType),
      signerPubkey: decoded.publicKeyCompressed
    }
  } finally {
    decoded.privBytes.fill(0)
  }
}
