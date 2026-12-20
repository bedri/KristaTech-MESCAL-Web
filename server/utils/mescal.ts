import crypto from 'node:crypto'
import { secp256k1, schnorr } from '@noble/curves/secp256k1'
import type { NetworkType } from './rpc'

export type MescalCompileTarget = 'legacy' | 'tapscript'

export const MAX_STANDARD_BARE_MESCAL_SIZE = 1650
export const MAX_STANDARD_BARE_MESCAL_SIGOPS = 15
export const MAX_MESCAL_COMPILE_STEPS = 2048
export const MAX_MESCAL_EC_PUBKEY_CHECKS = 64

// Pay-to-Anchor (P2A / TX_WITNESS_V1_ANCHOR) script: OP_1 <0x4e73>
export const PAY_TO_ANCHOR_SCRIPT_HEX = '51024e73'

// BIP-352 Silent Payment HRPs (from src/chainparams.h SilentPaymentHRP())
export const SILENT_PAYMENT_HRPS = {
  mainnet: 'ktsp',
  testnet: 'tksp',
  regtest: 'ktrtsp'
} as const

// Standard BIP-341 NUMS (Nothing Up My Sleeve) x-only internal public key
export const DEFAULT_TAPROOT_INTERNAL_KEY =
  '50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0'

// KristaTech CScript Opcodes (from src/script/script.h)
export const OPCODES = {
  OP_0: 0x00,
  OP_FALSE: 0x00,
  OP_PUSHDATA1: 0x4c,
  OP_PUSHDATA2: 0x4d,
  OP_PUSHDATA4: 0x4e,
  OP_1NEGATE: 0x4f,
  OP_RESERVED: 0x50,
  OP_1: 0x51,
  OP_TRUE: 0x51,
  OP_2: 0x52,
  OP_3: 0x53,
  OP_4: 0x54,
  OP_5: 0x55,
  OP_6: 0x56,
  OP_7: 0x57,
  OP_8: 0x58,
  OP_9: 0x59,
  OP_10: 0x5a,
  OP_11: 0x5b,
  OP_12: 0x5c,
  OP_13: 0x5d,
  OP_14: 0x5e,
  OP_15: 0x5f,
  OP_16: 0x60,
  OP_NOP: 0x61,
  OP_IF: 0x63,
  OP_NOTIF: 0x64,
  OP_ELSE: 0x67,
  OP_ENDIF: 0x68,
  OP_VERIFY: 0x69,
  OP_RETURN: 0x6a,
  OP_2DROP: 0x6d,
  OP_DROP: 0x75,
  OP_DUP: 0x76,
  OP_EQUAL: 0x87,
  OP_EQUALVERIFY: 0x88,
  OP_ADD: 0x93,
  OP_SUB: 0x94,
  OP_BOOLAND: 0x9a,
  OP_BOOLOR: 0x9b,
  OP_NUMEQUAL: 0x9c,
  OP_GREATERTHAN: 0xa0,
  OP_RIPEMD160: 0xa6,
  OP_SHA256: 0xa8,
  OP_HASH160: 0xa9,
  OP_HASH256: 0xaa,
  OP_CODESEPARATOR: 0xab,
  OP_CHECKSIG: 0xac,
  OP_CHECKSIGVERIFY: 0xad,
  OP_CHECKMULTISIG: 0xae,
  OP_CHECKMULTISIGVERIFY: 0xaf,
  OP_NOP1: 0xb0,
  OP_CHECKLOCKTIMEVERIFY: 0xb1,
  OP_CHECKSEQUENCEVERIFY: 0xb2,
  OP_CHECKTEMPLATEVERIFY: 0xb3,
  OP_NOP4: 0xb3,
  OP_NOP5: 0xb4,
  OP_NOP6: 0xb5,
  OP_NOP7: 0xb6,
  OP_NOP8: 0xb7,
  OP_NOP9: 0xb8,
  OP_NOP10: 0xb9,
  OP_CHECKSIGADD: 0xba
} as const

const OPCODE_NAMES: Record<number, string> = {
  0x00: 'OP_0',
  0x4f: 'OP_1NEGATE',
  0x50: 'OP_RESERVED',
  0x51: 'OP_1',
  0x52: 'OP_2',
  0x53: 'OP_3',
  0x54: 'OP_4',
  0x55: 'OP_5',
  0x56: 'OP_6',
  0x57: 'OP_7',
  0x58: 'OP_8',
  0x59: 'OP_9',
  0x5a: 'OP_10',
  0x5b: 'OP_11',
  0x5c: 'OP_12',
  0x5d: 'OP_13',
  0x5e: 'OP_14',
  0x5f: 'OP_15',
  0x60: 'OP_16',
  0x61: 'OP_NOP',
  0x63: 'OP_IF',
  0x64: 'OP_NOTIF',
  0x67: 'OP_ELSE',
  0x68: 'OP_ENDIF',
  0x69: 'OP_VERIFY',
  0x6a: 'OP_RETURN',
  0x6d: 'OP_2DROP',
  0x75: 'OP_DROP',
  0x76: 'OP_DUP',
  0x87: 'OP_EQUAL',
  0x88: 'OP_EQUALVERIFY',
  0x93: 'OP_ADD',
  0x94: 'OP_SUB',
  0x9a: 'OP_BOOLAND',
  0x9b: 'OP_BOOLOR',
  0x9c: 'OP_NUMEQUAL',
  0xa0: 'OP_GREATERTHAN',
  0xa6: 'OP_RIPEMD160',
  0xa8: 'OP_SHA256',
  0xa9: 'OP_HASH160',
  0xaa: 'OP_HASH256',
  0xab: 'OP_CODESEPARATOR',
  0xac: 'OP_CHECKSIG',
  0xad: 'OP_CHECKSIGVERIFY',
  0xae: 'OP_CHECKMULTISIG',
  0xaf: 'OP_CHECKMULTISIGVERIFY',
  0xb0: 'OP_NOP1',
  0xb1: 'OP_CHECKLOCKTIMEVERIFY',
  0xb2: 'OP_CHECKSEQUENCEVERIFY',
  0xb3: 'OP_CHECKTEMPLATEVERIFY',
  0xb4: 'OP_NOP5',
  0xb5: 'OP_NOP6',
  0xb6: 'OP_NOP7',
  0xb7: 'OP_NOP8',
  0xb8: 'OP_NOP9',
  0xb9: 'OP_NOP10',
  0xba: 'OP_CHECKSIGADD',
  // Disabled legacy opcodes (KRISTA SEC-10: permanently deactivated with SCRIPT_ERR_DISABLED_OPCODE)
  0xc4: 'OP_MLOAD',
  0xc5: 'OP_MSTORE',
  0xc7: 'OP_SLOAD',
  0xc8: 'OP_SSTORE',
  0xc9: 'OP_PUBLISH',
  0xca: 'OP_RUN',
  0xcb: 'OP_UPDATE_STATUS'
}

const DISABLED_SEC10_OPCODES = new Set<number>([0xc4, 0xc5, 0xc7, 0xc8, 0xc9, 0xca, 0xcb])

export function sha256(buf: Buffer): Buffer {
  return crypto.createHash('sha256').update(buf).digest()
}

export function hash256(buf: Buffer): Buffer {
  return sha256(sha256(buf))
}

export function ripemd160(buf: Buffer): Buffer {
  return crypto.createHash('ripemd160').update(buf).digest()
}

export function hash160(buf: Buffer): Buffer {
  return ripemd160(sha256(buf))
}

export function taggedHash(tag: string, data: Buffer): Buffer {
  const tagDigest = sha256(Buffer.from(tag, 'utf8'))
  return sha256(Buffer.concat([tagDigest, tagDigest, data]))
}

export function encodeCompactSize(n: number): Buffer {
  if (n < 253) {
    return Buffer.from([n])
  } else if (n <= 0xffff) {
    const b = Buffer.alloc(3)
    b[0] = 253
    b.writeUInt16LE(n, 1)
    return b
  } else if (n <= 0xffffffff) {
    const b = Buffer.alloc(5)
    b[0] = 254
    b.writeUInt32LE(n, 1)
    return b
  } else {
    const b = Buffer.alloc(9)
    b[0] = 255
    b.writeBigUInt64LE(BigInt(n), 1)
    return b
  }
}

export function isHex(str: string): boolean {
  if (!str || typeof str !== 'string' || str.length % 2 !== 0) return false
  return /^[0-9a-fA-F]+$/.test(str)
}

export function isSafeObjectKey(key: string): boolean {
  return Boolean(key) && key !== '__proto__' && key !== 'constructor' && key !== 'prototype'
}

export function isValidPubkeyHex(pk: unknown): pk is string {
  if (typeof pk !== 'string' || !isHex(pk)) return false
  const lower = pk.toLowerCase()
  const isValidFormat =
    (lower.length === 66 && (lower.startsWith('02') || lower.startsWith('03'))) ||
    (lower.length === 130 && lower.startsWith('04'))
  if (!isValidFormat) return false
  try {
    const pt = secp256k1.ProjectivePoint.fromHex(lower)
    pt.assertValidity()
    return !pt.equals(secp256k1.ProjectivePoint.ZERO)
  } catch {
    return false
  }
}

export function isValidCompressedPubkeyHex(pk: unknown): pk is string {
  return isValidPubkeyHex(pk) && pk.length === 66
}

export function isValidXOnlyPubkeyHex(pk: unknown): pk is string {
  if (typeof pk !== 'string' || !isHex(pk) || pk.length !== 64) return false
  const lower = pk.toLowerCase()
  try {
    const pt = secp256k1.ProjectivePoint.fromHex('02' + lower)
    pt.assertValidity()
    return !pt.equals(secp256k1.ProjectivePoint.ZERO)
  } catch {
    return false
  }
}

export function isValidTxid(txid: unknown): txid is string {
  return typeof txid === 'string' && txid.length === 64 && isHex(txid)
}

export function isValidKristaAddress(addr: unknown): addr is string {
  if (typeof addr !== 'string') return false
  const trimmed = addr.trim()
  if (trimmed.length < 20 || trimmed.length > 100) return false
  // Bech32m P2TR (kt1p..., tk1p..., ktrt1p...) or Base58Check P2PKH/P2SH
  return /^(?:(?:kt|tk|ktrt)1[a-z0-9]{20,90}|[123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]{25,45})$/i.test(
    trimmed
  )
}

export function escapeShellSingleQuote(str: string): string {
  return String(str || '').replace(/'/g, "'\\''")
}

export const MAX_MESCAL_INPUT_LENGTH = 100_000
export const MAX_SCRIPT_ELEMENT_SIZE = 520
export const MIN_SCRIPT_NUM = -2147483647n
export const MAX_SCRIPT_NUM = 2147483647n
const MAX_INT64 = 9223372036854775807n
const MIN_INT64 = -9223372036854775807n
const MAX_UINT32 = 4294967295n

// Base58Check implementation for KristaTech addresses & WIF
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

export function base58Encode(payload: Buffer): string {
  let zeroes = 0
  while (zeroes < payload.length && payload[zeroes] === 0) {
    zeroes++
  }
  const digits: number[] = [0]
  for (let i = zeroes; i < payload.length; i++) {
    let carry = payload[i]!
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
  let res = BASE58_ALPHABET[0]!.repeat(zeroes)
  for (let i = digits.length - 1; i >= 0; i--) {
    res += BASE58_ALPHABET[digits[i]!]
  }
  return res
}

export function base58CheckEncode(versionBytes: number[], data: Buffer): string {
  const prefix = Buffer.from(versionBytes)
  const body = Buffer.concat([prefix, data])
  const checksum = hash256(body).subarray(0, 4)
  return base58Encode(Buffer.concat([body, checksum]))
}

export function base58Decode(str: string): Buffer | null {
  const trimmed = (str || '').trim()
  if (!trimmed) return null
  let zeroes = 0
  while (zeroes < trimmed.length && trimmed[zeroes] === BASE58_ALPHABET[0]) {
    zeroes++
  }
  const b256: number[] = []
  for (let i = zeroes; i < trimmed.length; i++) {
    const ch = BASE58_ALPHABET.indexOf(trimmed[i]!)
    if (ch === -1) return null
    let carry = ch
    for (let j = 0; j < b256.length; j++) {
      carry += b256[j]! * 58
      b256[j] = carry & 0xff
      carry >>= 8
    }
    while (carry > 0) {
      b256.push(carry & 0xff)
      carry >>= 8
    }
  }
  const out = Buffer.alloc(zeroes + b256.length)
  for (let i = 0; i < b256.length; i++) {
    out[zeroes + i] = b256[b256.length - 1 - i]!
  }
  return out
}

export function base58CheckDecode(str: string): Buffer | null {
  const decoded = base58Decode(str)
  if (!decoded || decoded.length < 5) return null
  const body = decoded.subarray(0, decoded.length - 4)
  const checksum = decoded.subarray(decoded.length - 4)
  const expected = hash256(body).subarray(0, 4)
  if (!checksum.equals(expected)) return null
  return body
}

// Bech32 (BIP-173) / Bech32m (BIP-350) implementation matching src/bech32.cpp & src/base58.cpp
const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'
const BECH32_CONST = 1
const BECH32M_CONST = 0x2bc830a3
const LEGACY_BECH32M_CONST = 0x3fffffff

function bech32Polymod(values: number[]): number {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
  let chk = 1
  for (const v of values) {
    const b = chk >>> 25
    chk = ((chk & 0x1ffffff) << 5) ^ v
    for (let i = 0; i < 5; i++) {
      if ((b >>> i) & 1) chk ^= GEN[i]!
    }
  }
  return chk
}

function bech32HrpExpand(hrp: string): number[] {
  const ret: number[] = []
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) >>> 5)
  ret.push(0)
  for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) & 31)
  return ret
}

function convertBits(data: Uint8Array, fromBits: number, toBits: number, pad: boolean): number[] {
  let acc = 0
  let bits = 0
  const ret: number[] = []
  const maxv = (1 << toBits) - 1
  const maxAcc = (1 << (fromBits + toBits - 1)) - 1
  for (const value of data) {
    acc = ((acc << fromBits) | value) & maxAcc
    bits += fromBits
    while (bits >= toBits) {
      bits -= toBits
      ret.push((acc >>> bits) & maxv)
    }
  }
  if (pad) {
    if (bits > 0) ret.push((acc << (toBits - bits)) & maxv)
  }
  return ret
}

export function encodeBech32Address(hrp: string, witnessVersion: number, program: Buffer): string {
  const checksumConst = witnessVersion === 0 ? BECH32_CONST : BECH32M_CONST
  const words = [witnessVersion, ...convertBits(program, 8, 5, true)]
  const values = [...bech32HrpExpand(hrp), ...words, 0, 0, 0, 0, 0, 0]
  const polymod = bech32Polymod(values) ^ checksumConst
  const checksum: number[] = []
  for (let i = 0; i < 6; i++) {
    checksum.push((polymod >>> (5 * (5 - i))) & 31)
  }
  const combined = [...words, ...checksum]
  return `${hrp}1${combined.map(c => BECH32_CHARSET[c]).join('')}`
}

export function encodeBech32mAddress(hrp: string, witnessVersion: number, program: Buffer): string {
  return encodeBech32Address(hrp, witnessVersion, program)
}

export function decodeBech32mAddress(addr: string): { hrp: string; witnessVersion: number; program: Buffer } | null {
  const lower = (addr || '').trim().toLowerCase()
  const pos = lower.lastIndexOf('1')
  if (pos < 1 || pos + 7 > lower.length || lower.length > 90) return null
  const hrp = lower.slice(0, pos)
  const dataChars = lower.slice(pos + 1)
  const dataWords: number[] = []
  for (const ch of dataChars) {
    const idx = BECH32_CHARSET.indexOf(ch)
    if (idx === -1) return null
    dataWords.push(idx)
  }
  const payloadWords = dataWords.slice(0, dataWords.length - 6)
  if (payloadWords.length < 1) return null
  const witnessVersion = payloadWords[0]!
  if (witnessVersion > 16) return null
  const polymod = bech32Polymod([...bech32HrpExpand(hrp), ...dataWords])
  if (witnessVersion === 0) {
    if (polymod !== BECH32_CONST) return null
  } else {
    if (polymod !== BECH32M_CONST && polymod !== LEGACY_BECH32M_CONST) return null
  }
  const progBytes = convertBits(Uint8Array.from(payloadWords.slice(1)), 5, 8, false)
  return {
    hrp,
    witnessVersion,
    program: Buffer.from(progBytes)
  }
}

// CScriptNum minimal serialization & deserialization (matching src/script/script.h)
export function serializeScriptNum(value: bigint | number): Buffer {
  const n = BigInt(value)
  if (n === 0n) return Buffer.alloc(0)
  const neg = n < 0n
  let absvalue = neg ? -n : n
  const result: number[] = []
  while (absvalue > 0n) {
    result.push(Number(absvalue & 0xffn))
    absvalue >>= 8n
  }
  const lastIdx = result.length - 1
  if ((result[lastIdx]! & 0x80) !== 0) {
    result.push(neg ? 0x80 : 0x00)
  } else if (neg) {
    result[lastIdx]! |= 0x80
  }
  return Buffer.from(result)
}

export function deserializeScriptNum(buf: Buffer): bigint {
  if (buf.length === 0) return 0n
  let result = 0n
  for (let i = 0; i < buf.length; i++) {
    result |= BigInt(buf[i]!) << BigInt(8 * i)
  }
  const lastByte = buf[buf.length - 1]!
  if ((lastByte & 0x80) !== 0) {
    const mask = ~(0x80n << BigInt(8 * (buf.length - 1)))
    return -(result & mask)
  }
  return result
}

export function pushData(data: Buffer): Buffer {
  const len = data.length
  if (len === 0) {
    return Buffer.from([OPCODES.OP_0])
  }
  if (len === 1 && data[0]! >= 1 && data[0]! <= 16) {
    // Notice: CScript::operator<<(const std::vector<unsigned char>& b) in Bitcoin/KristaTech
    // pushes raw byte vector with length prefix (1..75), while push_int64 uses OP_1..OP_16.
    return Buffer.concat([Buffer.from([len]), data])
  }
  if (len < OPCODES.OP_PUSHDATA1) {
    return Buffer.concat([Buffer.from([len]), data])
  } else if (len <= 0xff) {
    return Buffer.concat([Buffer.from([OPCODES.OP_PUSHDATA1, len]), data])
  } else if (len <= 0xffff) {
    const header = Buffer.alloc(3)
    header[0] = OPCODES.OP_PUSHDATA2
    header.writeUInt16LE(len, 1)
    return Buffer.concat([header, data])
  } else {
    const header = Buffer.alloc(5)
    header[0] = OPCODES.OP_PUSHDATA4
    header.writeUInt32LE(len, 1)
    return Buffer.concat([header, data])
  }
}

export function pushInt64(n: bigint | number): Buffer {
  const val = BigInt(n)
  if (val === -1n) return Buffer.from([OPCODES.OP_1NEGATE])
  if (val === 0n) return Buffer.from([OPCODES.OP_0])
  if (val >= 1n && val <= 16n) {
    return Buffer.from([OPCODES.OP_1 + Number(val) - 1])
  }
  return pushData(serializeScriptNum(val))
}

export interface ScriptChunk {
  opcode: number
  data?: Buffer
}

export function parseScriptChunks(script: Buffer): ScriptChunk[] | null {
  const chunks: ScriptChunk[] = []
  let pc = 0
  while (pc < script.length) {
    const opcode = script[pc++]!
    if (opcode > 0 && opcode < OPCODES.OP_PUSHDATA1) {
      if (pc + opcode > script.length) return null
      chunks.push({ opcode, data: script.subarray(pc, pc + opcode) })
      pc += opcode
    } else if (opcode === OPCODES.OP_PUSHDATA1) {
      if (pc + 1 > script.length) return null
      const size = script[pc++]!
      if (pc + size > script.length) return null
      chunks.push({ opcode, data: script.subarray(pc, pc + size) })
      pc += size
    } else if (opcode === OPCODES.OP_PUSHDATA2) {
      if (pc + 2 > script.length) return null
      const size = script.readUInt16LE(pc)
      pc += 2
      if (pc + size > script.length) return null
      chunks.push({ opcode, data: script.subarray(pc, pc + size) })
      pc += size
    } else if (opcode === OPCODES.OP_PUSHDATA4) {
      if (pc + 4 > script.length) return null
      const size = script.readUInt32LE(pc)
      pc += 4
      if (pc + size > script.length) return null
      chunks.push({ opcode, data: script.subarray(pc, pc + size) })
      pc += size
    } else {
      chunks.push({ opcode })
    }
  }
  return chunks
}

/**
 * Computes accurate signature operation count matching CScript::GetSigOpCount(true)
 * in KristaTech Core (used for MAX_STANDARD_BARE_MESCAL_SIGOPS = 15 policy).
 */
export function computeAccurateSigOpCount(scriptBuf: Buffer): number {
  const chunks = parseScriptChunks(scriptBuf)
  if (!chunks) return 0
  let n = 0
  let lastOpcode = 0xff
  let lastHasData = false
  for (const chunk of chunks) {
    if (!chunk.data) {
      if (chunk.opcode === OPCODES.OP_CHECKSIG || chunk.opcode === OPCODES.OP_CHECKSIGVERIFY) {
        n += 1
      } else if (
        chunk.opcode === OPCODES.OP_CHECKMULTISIG ||
        chunk.opcode === OPCODES.OP_CHECKMULTISIGVERIFY
      ) {
        if (!lastHasData && lastOpcode >= OPCODES.OP_1 && lastOpcode <= OPCODES.OP_16) {
          n += lastOpcode - OPCODES.OP_1 + 1
        } else {
          n += 20
        }
      }
    }
    lastOpcode = chunk.opcode
    lastHasData = Boolean(chunk.data)
  }
  return n
}

export function scriptToAsm(scriptHex: string): string {
  if (!scriptHex || !isHex(scriptHex)) return ''
  const buf = Buffer.from(scriptHex, 'hex')
  const chunks = parseScriptChunks(buf)
  if (!chunks) return '[Invalid Script]'
  return chunks
    .map(c => {
      if (c.data) {
        if (c.data.length <= 4) {
          const num = deserializeScriptNum(c.data)
          return `${c.data.toString('hex')} (${num.toString()})`
        }
        return c.data.toString('hex')
      }
      return OPCODE_NAMES[c.opcode] || `OP_UNKNOWN_0x${c.opcode.toString(16)}`
    })
    .join(' ')
}

function getIntFromVal(val: any): bigint | null {
  if (typeof val === 'number' && Number.isInteger(val)) return BigInt(val)
  if (typeof val === 'bigint') return val
  if (typeof val === 'string' && /^-?\d+$/.test(val.trim())) {
    try {
      return BigInt(val.trim())
    } catch {
      return null
    }
  }
  return null
}

export interface MescalInputEntry {
  name: string
  type: string
  value: any
}

export function extractBasicParams(basicObj: Record<string, any>): Record<string, any> {
  if (!basicObj || typeof basicObj !== 'object') return {}
  const inputs: MescalInputEntry[] = Array.isArray(basicObj.inputs) ? basicObj.inputs : []

  function findInput(names: string[], fallbackIndex?: number): any {
    const lowerNames = names.map(n => n.toLowerCase())
    for (const inp of inputs) {
      if (!inp || typeof inp !== 'object') continue
      const nm = String(inp.name || '').toLowerCase()
      const tp = String(inp.type || '').toLowerCase()
      if (lowerNames.includes(nm) || lowerNames.includes(tp)) {
        return inp.value
      }
    }
    if (fallbackIndex !== undefined && inputs[fallbackIndex] && typeof inputs[fallbackIndex] === 'object') {
      return inputs[fallbackIndex]!.value
    }
    return undefined
  }

  const role = String(basicObj.role || '')

  if (role === 'lock-time') {
    const time = basicObj.time ?? findInput(['lock-time', 'time', 'locktime'], 0)
    return { time }
  }

  if (role === 'check-signature-verification') {
    const pubkey = basicObj.pubkey ?? findInput(['pubkey', 'public-key', 'key'], 0)
    const pubkeyHash =
      basicObj['pubkey-hash'] ??
      basicObj.pubkeyHash ??
      findInput(['pubkey-hash', 'pubkeyhash', 'hash160'], 0)
    const verify = Boolean(basicObj.verify || basicObj.opcode === 'OP_CHECKSIGVERIFY')
    return { pubkey, 'pubkey-hash': pubkeyHash, verify }
  }

  if (role === 'equalverify-checksig') {
    const pubkeyHash =
      basicObj['pubkey-hash'] ??
      basicObj.pubkeyHash ??
      findInput(['pubkey-hash', 'pubkeyhash', 'hash160', 'hash'], 0)
    return { 'pubkey-hash': pubkeyHash }
  }

  if (role === 'hash160') {
    const hash =
      basicObj.hash ??
      basicObj.value ??
      findInput(['hash160', 'hash', 'value', 'data', 'string-or-number-to-hash'], 0)
    const firstInput = inputs[0]
    const inferredMode =
      basicObj.mode ??
      (firstInput &&
      (String(firstInput.name || '').toLowerCase() === 'string-or-number-to-hash' ||
        String(firstInput.type || '').toLowerCase() === 'string-or-number')
        ? 'cpp-push-hash160'
        : undefined)
    return { hash, mode: inferredMode }
  }

  if (role === 'number') {
    const value = basicObj.value ?? findInput(['value', 'number', 'int'], 0)
    return { value }
  }

  if (role === 'multi-signature') {
    if (basicObj.m !== undefined && basicObj.n !== undefined && Array.isArray(basicObj.pubkeys)) {
      return {
        m: basicObj.m,
        n: basicObj.n,
        pubkeys: basicObj.pubkeys,
        verify: Boolean(basicObj.verify)
      }
    }
    let mVal = basicObj.m ?? findInput(['m', 'required'])
    let nVal = basicObj.n ?? findInput(['n', 'total'])
    let pubkeys: any[] = Array.isArray(basicObj.pubkeys) ? [...basicObj.pubkeys] : []

    if (pubkeys.length === 0 && inputs.length > 0) {
      const arrInput = inputs.find(i => i && Array.isArray(i.value))
      if (arrInput) {
        pubkeys = arrInput.value
      } else {
        const pkInputs = inputs.filter(
          i =>
            i &&
            typeof i === 'object' &&
            (String(i.name || '').toLowerCase().startsWith('pubkey') ||
              String(i.type || '').toLowerCase() === 'pubkey' ||
              isValidPubkeyHex(i.value) ||
              isValidXOnlyPubkeyHex(i.value))
        )
        if (pkInputs.length > 0) {
          pubkeys = pkInputs.map(i => i.value)
        } else if (inputs.length >= 3) {
          mVal = mVal ?? inputs[0]?.value
          nVal = nVal ?? inputs[inputs.length - 1]?.value
          pubkeys = inputs.slice(1, -1).map(i => i?.value)
        }
      }
      if (mVal === undefined && inputs[0] && !isValidPubkeyHex(inputs[0].value) && !isValidXOnlyPubkeyHex(inputs[0].value)) {
        mVal = inputs[0].value
      }
      if (
        nVal === undefined &&
        inputs[inputs.length - 1] &&
        !isValidPubkeyHex(inputs[inputs.length - 1]!.value) &&
        !isValidXOnlyPubkeyHex(inputs[inputs.length - 1]!.value)
      ) {
        nVal = inputs[inputs.length - 1]!.value
      }
    }
    if (nVal === undefined && pubkeys.length > 0) {
      nVal = pubkeys.length
    }
    return { m: mVal, n: nVal, pubkeys, verify: Boolean(basicObj.verify) }
  }

  if (role === 'coin-lock-miner') {
    const pubkey =
      basicObj.pubkey ??
      basicObj.minerPubkey ??
      basicObj['miner-pubkey'] ??
      findInput(['miner-pubkey', 'pubkey', 'minerpubkey'], 0)
    const time =
      basicObj.time ??
      basicObj.lockTime ??
      basicObj['lock-time'] ??
      findInput(['lock-time', 'time', 'locktime'], 1)
    let pubkeyHash =
      basicObj['pubkey-hash'] ??
      basicObj.pubkeyHash ??
      findInput(['pubkey-hash', 'pubkeyhash', 'hash160'], 2)
    if (!pubkeyHash && isValidPubkeyHex(pubkey)) {
      pubkeyHash = hash160(Buffer.from(pubkey, 'hex')).toString('hex')
    }
    const blsPubKey =
      basicObj.blsPubKey ??
      basicObj['bls-pubkey'] ??
      basicObj.blsPubkey ??
      findInput(['bls-pubkey', 'blspubkey'])
    const blsPoP =
      basicObj.blsPoP ??
      basicObj['bls-pop'] ??
      basicObj.blsPop ??
      findInput(['bls-pop', 'blspop'])
    return {
      pubkey,
      time,
      'pubkey-hash': pubkeyHash,
      ...(blsPubKey !== undefined ? { blsPubKey } : {}),
      ...(blsPoP !== undefined ? { blsPoP } : {})
    }
  }

  if (role === 'pow-miner') {
    const nonce = basicObj.nonce ?? findInput(['nonce'], 0)
    const challenge =
      basicObj.challenge ??
      findInput(['challenge', 'difficulty'], 1)
    const pubkey =
      basicObj.pubkey ??
      basicObj.minerPubkey ??
      basicObj['miner-pubkey'] ??
      findInput(['miner-pubkey', 'pubkey', 'minerpubkey'], 2)
    const time =
      basicObj.time ??
      basicObj.lockTime ??
      basicObj['lock-time'] ??
      findInput(['lock-time', 'time', 'locktime'], 3)
    let pubkeyHash =
      basicObj['pubkey-hash'] ??
      basicObj.pubkeyHash ??
      findInput(['pubkey-hash', 'pubkeyhash', 'hash160'], 4)
    if (!pubkeyHash && isValidPubkeyHex(pubkey)) {
      pubkeyHash = hash160(Buffer.from(pubkey, 'hex')).toString('hex')
    }
    const blsPubKey =
      basicObj.blsPubKey ??
      basicObj['bls-pubkey'] ??
      basicObj.blsPubkey ??
      findInput(['bls-pubkey', 'blspubkey'])
    const blsPoP =
      basicObj.blsPoP ??
      basicObj['bls-pop'] ??
      basicObj.blsPop ??
      findInput(['bls-pop', 'blspop'])
    return {
      nonce,
      challenge,
      pubkey,
      time,
      'pubkey-hash': pubkeyHash,
      ...(blsPubKey !== undefined ? { blsPubKey } : {}),
      ...(blsPoP !== undefined ? { blsPoP } : {})
    }
  }

  return { ...basicObj }
}

function resolveOptionalV4BlsPrefix(
  params: Record<string, any>,
  roleName: string
): { ok: true; prefixParts: Buffer[] } | { ok: false; error: string } {
  const rawPk = params.blsPubKey
  const rawPoP = params.blsPoP
  const hasPk = rawPk !== undefined && rawPk !== null && String(rawPk).trim() !== ''
  const hasPoP = rawPoP !== undefined && rawPoP !== null && String(rawPoP).trim() !== ''
  if (!hasPk && !hasPoP) {
    return { ok: true, prefixParts: [] }
  }
  if (!hasPk || !hasPoP) {
    return {
      ok: false,
      error: `${roleName} V4 BLS prefix requires both 48-byte bls-pubkey and 96-byte bls-pop`
    }
  }
  const cleanPk = String(rawPk).trim().replace(/^0x/i, '')
  const cleanPoP = String(rawPoP).trim().replace(/^0x/i, '')
  if (!isHex(cleanPk) || cleanPk.length !== 96) {
    return { ok: false, error: `Invalid bls-pubkey in ${roleName} (must be 96 hex chars / 48 bytes)` }
  }
  if (!isHex(cleanPoP) || cleanPoP.length !== 192) {
    return { ok: false, error: `Invalid bls-pop in ${roleName} (must be 192 hex chars / 96 bytes)` }
  }
  return {
    ok: true,
    prefixParts: [
      pushData(Buffer.from(cleanPk, 'hex')),
      pushData(Buffer.from(cleanPoP, 'hex')),
      Buffer.from([OPCODES.OP_2DROP])
    ]
  }
}

function compileBasicObj(
  basicObj: Record<string, any>,
  outParts: Buffer[],
  inConditionExpr: boolean = false,
  target: MescalCompileTarget = 'legacy'
): { ok: boolean; error?: string } {
  if (!basicObj || typeof basicObj !== 'object' || typeof basicObj.role !== 'string') {
    return { ok: false, error: "Basic object missing 'role'" }
  }
  const role = basicObj.role
  const params = extractBasicParams(basicObj)

  if (role === 'hash160') {
    const rawVal = params.hash
    if (typeof rawVal !== 'string' || !rawVal.trim()) {
      return { ok: false, error: 'Invalid hash160 value (must be 40 hex chars / 20 bytes)' }
    }
    if (inConditionExpr && (params.mode === 'hash-equalverify' || params.mode === 'cpp-push-hash160')) {
      return {
        ok: false,
        error: 'hash160 inside if-condition expressions must use htlc-equal mode (OP_HASH160 <hash20> OP_EQUAL)'
      }
    }
    if (params.mode === 'cpp-push-hash160') {
      // C++ mescal.cpp legacy pattern: <val> OP_HASH160
      const dataBuf = isHex(rawVal) ? Buffer.from(rawVal, 'hex') : Buffer.from(rawVal, 'utf8')
      if (dataBuf.length > MAX_SCRIPT_ELEMENT_SIZE) {
        return { ok: false, error: 'hash160 data exceeds MAX_SCRIPT_ELEMENT_SIZE (520 bytes)' }
      }
      outParts.push(pushData(dataBuf))
      outParts.push(Buffer.from([OPCODES.OP_HASH160]))
    } else if (params.mode === 'hash-equalverify') {
      if (!isHex(rawVal) || rawVal.length !== 40) {
        return { ok: false, error: 'Invalid hash160 value (must be 40 hex chars / 20 bytes)' }
      }
      outParts.push(Buffer.from([OPCODES.OP_HASH160]))
      outParts.push(pushData(Buffer.from(rawVal, 'hex')))
      outParts.push(Buffer.from([OPCODES.OP_EQUALVERIFY]))
    } else {
      if (!isHex(rawVal) || rawVal.length !== 40) {
        return { ok: false, error: 'Invalid hash160 value (must be 40 hex chars / 20 bytes)' }
      }
      outParts.push(Buffer.from([OPCODES.OP_HASH160]))
      outParts.push(pushData(Buffer.from(rawVal, 'hex')))
      outParts.push(Buffer.from([OPCODES.OP_EQUAL]))
    }
  } else if (role === 'check-signature-verification') {
    if (basicObj.verify !== undefined && typeof basicObj.verify !== 'boolean') {
      return { ok: false, error: "check-signature-verification 'verify' field must be a boolean" }
    }
    const candidateHash =
      typeof params['pubkey-hash'] === 'string' && isHex(params['pubkey-hash']) && params['pubkey-hash'].length === 40
        ? params['pubkey-hash']
        : typeof params.pubkey === 'string' && isHex(params.pubkey) && params.pubkey.length === 40
          ? params.pubkey
          : null
    const allowXOnly = target === 'tapscript'
    const isValidSigKey = allowXOnly
      ? isValidPubkeyHex(params.pubkey) || isValidXOnlyPubkeyHex(params.pubkey)
      : isValidPubkeyHex(params.pubkey)
    if (candidateHash && !isValidSigKey) {
      // C++ decompiler compatibility: if check-signature-verification carries a 20-byte pubkey-hash, emit standard P2PKH (equalverify-checksig)
      outParts.push(Buffer.from([OPCODES.OP_DUP, OPCODES.OP_HASH160]))
      outParts.push(pushData(Buffer.from(candidateHash, 'hex')))
      outParts.push(Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG]))
    } else {
      if (inConditionExpr && params.verify === true) {
        return {
          ok: false,
          error: 'check-signature-verification inside if-condition expressions cannot set verify=true'
        }
      }
      if (!isValidSigKey) {
        return {
          ok: false,
          error: allowXOnly
            ? 'Invalid pubkey value (must be 32-byte x-only, 33-byte compressed 02/03, or 65-byte uncompressed 04 on secp256k1)'
            : 'Invalid pubkey value (must be 66 hex chars starting with 02/03 or 130 hex chars starting with 04 on secp256k1)'
        }
      }
      outParts.push(pushData(Buffer.from(params.pubkey, 'hex')))
      outParts.push(Buffer.from([params.verify && !inConditionExpr ? OPCODES.OP_CHECKSIGVERIFY : OPCODES.OP_CHECKSIG]))
    }
  } else if (role === 'equalverify-checksig') {
    const pkHash = params['pubkey-hash']
    if (typeof pkHash !== 'string' || !isHex(pkHash) || pkHash.length !== 40) {
      return { ok: false, error: 'Invalid pubkey-hash value (must be 40 hex chars / 20 bytes)' }
    }
    outParts.push(Buffer.from([OPCODES.OP_DUP, OPCODES.OP_HASH160]))
    outParts.push(pushData(Buffer.from(pkHash, 'hex')))
    outParts.push(Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG]))
  } else if (role === 'number') {
    const val = getIntFromVal(params.value)
    if (val === null || val < MIN_SCRIPT_NUM || val > MAX_SCRIPT_NUM) {
      return { ok: false, error: 'number value exceeds signed 4-byte CScriptNum range [-2147483647, 2147483647]' }
    }
    outParts.push(pushInt64(val))
  } else if (role === 'multi-signature') {
    const mBig = getIntFromVal(params.m)
    const nBig = getIntFromVal(params.n)
    if (mBig === null || nBig === null || !Array.isArray(params.pubkeys)) {
      return { ok: false, error: 'Invalid multi-signature parameters' }
    }
    const m = Number(mBig)
    const n = Number(nBig)
    if (m < 1 || n < m || n > 20 || params.pubkeys.length !== n) {
      return { ok: false, error: 'Invalid m or n in multi-signature (1 <= m <= n <= 20)' }
    }
    const isTapscript = target === 'tapscript'
    for (const pk of params.pubkeys) {
      const validKey = isTapscript ? isValidPubkeyHex(pk) || isValidXOnlyPubkeyHex(pk) : isValidPubkeyHex(pk)
      if (!validKey) {
        return { ok: false, error: 'Invalid pubkey in multi-signature' }
      }
    }
    if (isTapscript) {
      // BIP-342 Tapscript multisig: <pk_0> OP_CHECKSIG <pk_1> OP_CHECKSIGADD ... <m> OP_NUMEQUAL
      outParts.push(pushData(Buffer.from(params.pubkeys[0], 'hex')))
      outParts.push(Buffer.from([OPCODES.OP_CHECKSIG]))
      for (let i = 1; i < params.pubkeys.length; i++) {
        outParts.push(pushData(Buffer.from(params.pubkeys[i], 'hex')))
        outParts.push(Buffer.from([OPCODES.OP_CHECKSIGADD]))
      }
      outParts.push(pushInt64(m))
      outParts.push(Buffer.from([OPCODES.OP_NUMEQUAL]))
    } else {
      outParts.push(pushInt64(m))
      for (const pk of params.pubkeys) {
        outParts.push(pushData(Buffer.from(pk, 'hex')))
      }
      outParts.push(pushInt64(n))
      outParts.push(Buffer.from([params.verify ? OPCODES.OP_CHECKMULTISIGVERIFY : OPCODES.OP_CHECKMULTISIG]))
    }
  } else if (role === 'lock-time') {
    if (inConditionExpr) {
      return { ok: false, error: 'lock-time cannot be used inside an if-condition expression' }
    }
    const lockTime = getIntFromVal(params.time)
    if (lockTime === null || lockTime < 0n || lockTime > MAX_UINT32) {
      return { ok: false, error: 'Invalid time in lock-time (must be integer between 0 and 4294967295)' }
    }
    outParts.push(pushInt64(lockTime))
    outParts.push(Buffer.from([OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP]))
  } else if (role === 'add') {
    outParts.push(Buffer.from([OPCODES.OP_ADD]))
  } else if (role === 'sub') {
    outParts.push(Buffer.from([OPCODES.OP_SUB]))
  } else if (role === 'bool-and') {
    outParts.push(Buffer.from([OPCODES.OP_BOOLAND]))
  } else if (role === 'bool-or') {
    outParts.push(Buffer.from([OPCODES.OP_BOOLOR]))
  } else if (role === 'num-equal') {
    outParts.push(Buffer.from([OPCODES.OP_NUMEQUAL]))
  } else if (role === 'greater-than') {
    outParts.push(Buffer.from([OPCODES.OP_GREATERTHAN]))
  } else if (role === 'drop') {
    if (inConditionExpr) {
      return { ok: false, error: 'drop cannot be used inside an if-condition expression' }
    }
    outParts.push(Buffer.from([OPCODES.OP_DROP]))
  } else if (role === 'coin-lock-miner') {
    if (inConditionExpr) {
      return { ok: false, error: 'coin-lock-miner cannot be used inside an if-condition expression' }
    }
    // Real KristaTech Core TX_ADAM_COINLOCK script (optional V4 leading BLS prefix):
    // [<48B BLSPubKey> <96B BLSPoP> OP_2DROP] <MinerPubKey(33B)> OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG
    if (!isValidCompressedPubkeyHex(params.pubkey)) {
      return {
        ok: false,
        error: 'Invalid miner pubkey in coin-lock-miner (must be 33-byte compressed public key starting with 02/03)'
      }
    }
    const lockTime = getIntFromVal(params.time)
    if (lockTime === null || lockTime < 0n || lockTime > MAX_UINT32) {
      return { ok: false, error: 'Invalid lock-time in coin-lock-miner (0..4294967295)' }
    }
    const pkHash = params['pubkey-hash']
    if (typeof pkHash !== 'string' || !isHex(pkHash) || pkHash.length !== 40) {
      return { ok: false, error: 'Invalid pubkey-hash in coin-lock-miner (must be 40 hex chars)' }
    }
    const blsRes = resolveOptionalV4BlsPrefix(params, 'coin-lock-miner')
    if (!blsRes.ok) {
      return { ok: false, error: blsRes.error }
    }
    outParts.push(...blsRes.prefixParts)
    outParts.push(pushData(Buffer.from(params.pubkey, 'hex')))
    outParts.push(Buffer.from([OPCODES.OP_DROP]))
    outParts.push(pushInt64(lockTime))
    outParts.push(Buffer.from([OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP]))
    outParts.push(Buffer.from([OPCODES.OP_DUP, OPCODES.OP_HASH160]))
    outParts.push(pushData(Buffer.from(pkHash, 'hex')))
    outParts.push(Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG]))
  } else if (role === 'pow-miner') {
    if (inConditionExpr) {
      return { ok: false, error: 'pow-miner cannot be used inside an if-condition expression' }
    }
    // Real KristaTech Core TX_ADAM_POWLOCK script (optional V4 leading BLS prefix):
    // [<48B BLSPubKey> <96B BLSPoP> OP_2DROP] <Nonce(1..520B)> <Challenge(32B)> <MinerPubKey(33B)> OP_DROP OP_DROP OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash(20B)> OP_EQUALVERIFY OP_CHECKSIG
    let noncePush: Buffer | null = null
    if (typeof params.nonce === 'string') {
      const cleanNonce = params.nonce.trim()
      if (isHex(cleanNonce) && cleanNonce.length >= 2 && cleanNonce.length <= MAX_SCRIPT_ELEMENT_SIZE * 2) {
        noncePush = pushData(Buffer.from(cleanNonce, 'hex'))
      }
    } else if (typeof params.nonce === 'number' || typeof params.nonce === 'bigint') {
      const nonceVal = getIntFromVal(params.nonce)
      if (nonceVal !== null && nonceVal >= 0n && nonceVal <= MAX_UINT32) {
        const le4 = Buffer.alloc(4)
        le4.writeUInt32LE(Number(nonceVal), 0)
        noncePush = pushData(le4)
      }
    }
    if (!noncePush) {
      return {
        ok: false,
        error: 'Invalid nonce in pow-miner (must be even-length hex 1..520 bytes or uint32 integer 0..4294967295)'
      }
    }
    const challengeRaw = params.challenge
    if (typeof challengeRaw !== 'string' || !isHex(challengeRaw.trim()) || challengeRaw.trim().length !== 64) {
      return {
        ok: false,
        error: 'Invalid challenge in pow-miner (must be exact 64-char hex / 32 bytes)'
      }
    }
    const challengePush = pushData(Buffer.from(challengeRaw.trim(), 'hex'))
    if (!isValidCompressedPubkeyHex(params.pubkey)) {
      return {
        ok: false,
        error: 'Invalid miner pubkey in pow-miner (must be 33-byte compressed public key starting with 02/03)'
      }
    }
    const lockTime = getIntFromVal(params.time)
    if (lockTime === null || lockTime < 0n || lockTime > MAX_UINT32) {
      return { ok: false, error: 'Invalid lock-time in pow-miner (0..4294967295)' }
    }
    const pkHash = params['pubkey-hash']
    if (typeof pkHash !== 'string' || !isHex(pkHash) || pkHash.length !== 40) {
      return { ok: false, error: 'Invalid pubkey-hash in pow-miner (must be 40 hex chars)' }
    }
    const blsRes = resolveOptionalV4BlsPrefix(params, 'pow-miner')
    if (!blsRes.ok) {
      return { ok: false, error: blsRes.error }
    }
    outParts.push(...blsRes.prefixParts)
    outParts.push(noncePush)
    outParts.push(challengePush)
    outParts.push(pushData(Buffer.from(params.pubkey, 'hex')))
    outParts.push(Buffer.from([OPCODES.OP_DROP, OPCODES.OP_DROP, OPCODES.OP_DROP]))
    outParts.push(pushInt64(lockTime))
    outParts.push(Buffer.from([OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP]))
    outParts.push(Buffer.from([OPCODES.OP_DUP, OPCODES.OP_HASH160]))
    outParts.push(pushData(Buffer.from(pkHash, 'hex')))
    outParts.push(Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG]))
  } else if (role === 'stack-input') {
    if (!inConditionExpr) {
      return { ok: false, error: 'stack-input can only be used inside an if-condition expression' }
    }
    // Consumes boolean expression value from witness/scriptSig stack before OP_IF (emits 0 bytes)
  } else {
    return { ok: false, error: `Unknown basic role: ${role}` }
  }

  return { ok: true }
}

function compileActionNode(
  node: any,
  root: any,
  outParts: Buffer[],
  depth: number,
  inConditionExpr: boolean = false,
  target: MescalCompileTarget = 'legacy',
  stepsRef: { count: number } = { count: 0 }
): { ok: boolean; error?: string } {
  if (depth > 32) {
    return { ok: false, error: 'Maximum recursion depth (32) exceeded' }
  }
  if (++stepsRef.count > MAX_MESCAL_COMPILE_STEPS) {
    return { ok: false, error: 'Maximum MESCAL compilation complexity exceeded' }
  }

  let resolved = node
  const symName =
    typeof node === 'string'
      ? node
      : node && typeof node === 'object' && !node.role && !Array.isArray(node.actions) && typeof node.name === 'string'
        ? node.name
        : null
  if (symName) {
    if (!isSafeObjectKey(symName)) {
      return { ok: false, error: `Invalid symbol reference: ${symName}` }
    }
    if (
      root?.['symbol-table'] &&
      typeof root['symbol-table'] === 'object' &&
      Object.prototype.hasOwnProperty.call(root['symbol-table'], symName)
    ) {
      resolved = { ...root['symbol-table'][symName] }
    } else if (
      root?.basic &&
      typeof root.basic === 'object' &&
      Object.prototype.hasOwnProperty.call(root.basic, symName)
    ) {
      resolved = { ...root.basic[symName], type: 'basic' }
    } else if (
      root?.condition &&
      typeof root.condition === 'object' &&
      Object.prototype.hasOwnProperty.call(root.condition, symName)
    ) {
      resolved = { ...root.condition[symName], type: 'condition' }
    } else if (
      root?.contract &&
      typeof root.contract === 'object' &&
      Object.prototype.hasOwnProperty.call(root.contract, symName)
    ) {
      resolved = { ...root.contract[symName], type: 'contract' }
    } else {
      return { ok: false, error: `Undefined symbol reference: ${symName}` }
    }
  }

  if (!resolved || typeof resolved !== 'object') {
    return { ok: false, error: 'Action node must be an object or symbol reference' }
  }

  const type = resolved.type
  if (type === 'basic') {
    return compileBasicObj(resolved, outParts, inConditionExpr, target)
  } else if (type === 'condition') {
    if (inConditionExpr) {
      return { ok: false, error: 'Nested condition blocks are not allowed inside condition expressions' }
    }
    if (++stepsRef.count > MAX_MESCAL_COMPILE_STEPS) {
      return { ok: false, error: 'Maximum MESCAL compilation complexity exceeded' }
    }
    if (resolved.role !== 'if-condition') {
      return { ok: false, error: 'Unsupported condition role (expected if-condition)' }
    }
    if (!Array.isArray(resolved.expressions) || resolved.expressions.length === 0) {
      return { ok: false, error: 'if-condition requires a non-empty expressions array' }
    }
    const trueBranch = resolved.true === undefined ? [] : resolved.true
    const falseBranch = resolved.false === undefined ? [] : resolved.false
    if (!Array.isArray(trueBranch) || !Array.isArray(falseBranch)) {
      return { ok: false, error: "if-condition 'true' and 'false' branches must be arrays" }
    }
    if (trueBranch.length === 0 && falseBranch.length === 0) {
      return { ok: false, error: "if-condition requires at least one non-empty branch ('true' or 'false')" }
    }
    for (let i = 0; i < resolved.expressions.length; i++) {
      const res = compileActionNode(resolved.expressions[i], root, outParts, depth + 1, true, target, stepsRef)
      if (!res.ok) return res
      if (i > 0) {
        outParts.push(Buffer.from([OPCODES.OP_BOOLAND]))
      }
    }
    outParts.push(Buffer.from([OPCODES.OP_IF]))
    for (const item of trueBranch) {
      const res = compileActionNode(item, root, outParts, depth + 1, false, target, stepsRef)
      if (!res.ok) return res
    }
    if (falseBranch.length > 0) {
      outParts.push(Buffer.from([OPCODES.OP_ELSE]))
      for (const item of falseBranch) {
        const res = compileActionNode(item, root, outParts, depth + 1, false, target, stepsRef)
        if (!res.ok) return res
      }
    }
    outParts.push(Buffer.from([OPCODES.OP_ENDIF]))
    return { ok: true }
  } else if (type === 'contract') {
    if (!Array.isArray(resolved.actions) || resolved.actions.length === 0) {
      return { ok: false, error: 'Contract actions must be a non-empty array' }
    }
    for (const item of resolved.actions) {
      const res = compileActionNode(item, root, outParts, depth + 1, inConditionExpr, target, stepsRef)
      if (!res.ok) return res
    }
    return { ok: true }
  }

  return { ok: false, error: `Unknown node type: ${String(type)}` }
}

export interface SecurityWarning {
  severity: 'info' | 'warning' | 'critical'
  code: string
  messageTr: string
  messageEn: string
}

export interface TaprootOutput {
  address: string
  scriptPubKey: string
  internalPubkey: string
  tweakedPubkey: string
  merkleRoot: string
  leafScript: string
  controlBlock: string
  parity: number
  spendable: boolean
  unsupportedReason?: string
}

export interface MescalCompileResult {
  valid: boolean
  error?: string
  contractName: string
  target: MescalCompileTarget
  scriptHex: string
  asm: string
  taprootAsm: string
  byteSize: number
  opcodeCount: number
  sigOpCount: number
  recommendedAddressType: 'taproot' | 'p2sh'
  p2shAddress: string
  taproot: TaprootOutput
  normalizedJson: Record<string, any>
  yaml: string
  warnings: SecurityWarning[]
  summary: ContractAnalysisSummary
}

export interface ContractBranchInfo {
  pathLabel: string
  requiresPreimageHash160?: string
  requiresLockTime?: number
  lockTimeType?: 'block' | 'timestamp'
  requiresSignatures: number
  totalSigners: number
  hasMultiSig?: boolean
  pubkeys: string[]
  pubkeyHashes: string[]
  requiresCoinLockMiner?: string
  requiresPowMiner?: string | number
  conditionExprKind?: 'hash160' | 'checksig' | 'multisig' | 'other'
  conditionExprM?: number
  conditionExprN?: number
}

export interface ContractAnalysisSummary {
  rolesUsed: string[]
  hasConditionalBranches: boolean
  hasTimeLock: boolean
  lockTimes: Array<{ value: number; mode: 'block' | 'timestamp' }>
  hasHashLock: boolean
  hashes: string[]
  hasMultiSig: boolean
  multiSigs: Array<{ m: number; n: number; pubkeys: string[] }>
  singleSigPubkeys: string[]
  pubkeyHashes: string[]
  hasMinerLock: boolean
  branches: ContractBranchInfo[]
}

export function analyzeMescalJson(contractObj: Record<string, any>): {
  summary: ContractAnalysisSummary
  warnings: SecurityWarning[]
} {
  const rolesUsed = new Set<string>()
  let hasConditionalBranches = false
  let hasTimeLock = false
  const lockTimes: Array<{ value: number; mode: 'block' | 'timestamp' }> = []
  let hasHashLock = false
  const hashes: string[] = []
  let hasMultiSig = false
  const multiSigs: Array<{ m: number; n: number; pubkeys: string[] }> = []
  const singleSigPubkeys: string[] = []
  const pubkeyHashes: string[] = []
  let hasMinerLock = false
  const branches: ContractBranchInfo[] = []
  const warnings: SecurityWarning[] = []

  function auditMinerRegistration(roleName: 'coin-lock-miner' | 'pow-miner', params: Record<string, any>, pathLabel: string) {
    const txLabel = roleName === 'coin-lock-miner' ? 'TX_ADAM_COINLOCK' : 'TX_ADAM_POWLOCK'
    const pk = String(params.pubkey || '')
    const pkh = String(params['pubkey-hash'] || '')
    const t = Number(params.time || 0)

    if (isValidPubkeyHex(pk) && !isValidCompressedPubkeyHex(pk)) {
      warnings.push({
        severity: 'critical',
        code: 'MINER_UNCOMPRESSED_PUBKEY',
        messageTr: `${pathLabel} dalındaki ${txLabel} kaydında sıkıştırılmamış (65-bayt) açık anahtar kullanılmış. KristaTech Core v2.6.0.0 yalnızca 33-bayt sıkıştırılmış açık anahtar (02/03...) kabul eder.`,
        messageEn: `Branch ${pathLabel} uses an uncompressed (65-byte) public key in ${txLabel}. KristaTech Core v2.6.0.0 strictly requires a 33-byte compressed public key (02/03...).`
      })
    }
    if (isValidCompressedPubkeyHex(pk) && isHex(pkh) && pkh.length === 40) {
      const expectedPkh = hash160(Buffer.from(pk, 'hex')).toString('hex')
      if (expectedPkh !== pkh.toLowerCase()) {
        warnings.push({
          severity: 'critical',
          code: 'MINER_PUBKEY_HASH_MISMATCH',
          messageTr: `${pathLabel} dalındaki ${txLabel} açık anahtarı ile pubkey-hash değeri eşleşmiyor (pubkey.GetID() != pubkeyHash). Düğüm madenci kaydını reddedecektir.`,
          messageEn: `Branch ${pathLabel} ${txLabel} pubkey does not match pubkey-hash (pubkey.GetID() != pubkeyHash). Live nodes will reject this miner registration.`
        })
      }
    }
    if (t >= 500_000_000) {
      warnings.push({
        severity: 'warning',
        code: 'MINER_LOCKTIME_NOT_BLOCK_HEIGHT',
        messageTr: `${pathLabel} dalındaki ${txLabel} için UNIX zaman damgası (${t}) girilmiş. KristaTech v2.6.0.0 madenci kilitlerinde yalnızca < 500.000.000 blok yüksekliği (örn. +2900 blok) kabul edilir.`,
        messageEn: `Branch ${pathLabel} uses a UNIX timestamp (${t}) in ${txLabel}. KristaTech v2.6.0.0 requires a block-height locktime < 500,000,000 (e.g. nextHeight + 2900).`
      })
    }
    if (roleName === 'pow-miner') {
      const nonceRaw = params.nonce
      if (typeof nonceRaw === 'string' && (!isHex(nonceRaw) || nonceRaw.length !== 8)) {
        warnings.push({
          severity: 'warning',
          code: 'POW_MINER_NONCE_SIZE',
          messageTr: `${pathLabel} dalındaki TX_ADAM_POWLOCK nonce alanı tam 4 bayt (8 hex karakter, uint32 LE) olmalıdır (ör. "00000000").`,
          messageEn: `Branch ${pathLabel} TX_ADAM_POWLOCK nonce should be an exact 4-byte (8 hex chars, uint32 LE) value (e.g. "00000000").`
        })
      }
      const chRaw = params.challenge
      if (typeof chRaw !== 'string' || !isHex(chRaw) || chRaw.length !== 64) {
        warnings.push({
          severity: 'warning',
          code: 'POW_MINER_CHALLENGE_SIZE',
          messageTr: `${pathLabel} dalındaki TX_ADAM_POWLOCK challenge alanı tam 32 baytlık blok hash (64 hex karakter, <= 20 blok taze) olmalıdır.`,
          messageEn: `Branch ${pathLabel} TX_ADAM_POWLOCK challenge must be an exact 32-byte block hash (64 hex chars, <= 20 blocks old) to pass MatchPoWLockRegistration.`
        })
      }
    }
  }

  function inspectActionList(
    actions: any[],
    pathLabel: string,
    branchMeta?: {
      conditionExprKind?: 'hash160' | 'checksig' | 'multisig' | 'other'
      conditionExprM?: number
      conditionExprN?: number
    }
  ) {
    const branchInfo: ContractBranchInfo = {
      pathLabel,
      requiresSignatures: 0,
      totalSigners: 0,
      hasMultiSig: false,
      pubkeys: [],
      pubkeyHashes: [],
      ...(branchMeta
        ? {
            conditionExprKind: branchMeta.conditionExprKind,
            conditionExprM: branchMeta.conditionExprM,
            conditionExprN: branchMeta.conditionExprN
          }
        : {})
    }
    let seenTerminalSig = false
    let seenLockTimeAfterSig = false
    let hasSubCondition = false
    const precedingBasics: any[] = []

    for (const act of actions || []) {
      if (!act || typeof act !== 'object') continue
      if (act.type === 'basic') {
        precedingBasics.push(act)
        const r = act.role
        const params = extractBasicParams(act)
        if (r) rolesUsed.add(r)
        if (r === 'lock-time') {
          hasTimeLock = true
          const t = Number(params.time || 0)
          const mode = t < 500_000_000 ? 'block' : 'timestamp'
          if (!lockTimes.some(lt => lt.value === t && lt.mode === mode)) {
            lockTimes.push({ value: t, mode })
          }
          branchInfo.requiresLockTime = t
          branchInfo.lockTimeType = mode
          if (seenTerminalSig) {
            seenLockTimeAfterSig = true
          }
        } else if (r === 'hash160') {
          hasHashLock = true
          if (params.hash) {
            hashes.push(params.hash)
            branchInfo.requiresPreimageHash160 = params.hash
          }
        } else if (r === 'check-signature-verification') {
          seenTerminalSig = true
          branchInfo.requiresSignatures += 1
          branchInfo.totalSigners += 1
          if (params.pubkey) {
            singleSigPubkeys.push(params.pubkey)
            branchInfo.pubkeys.push(params.pubkey)
          }
        } else if (r === 'equalverify-checksig') {
          seenTerminalSig = true
          branchInfo.requiresSignatures += 1
          branchInfo.totalSigners += 1
          if (params['pubkey-hash']) {
            pubkeyHashes.push(params['pubkey-hash'])
            branchInfo.pubkeyHashes.push(params['pubkey-hash'])
          }
        } else if (r === 'multi-signature') {
          hasMultiSig = true
          branchInfo.hasMultiSig = true
          seenTerminalSig = true
          const m = Number(params.m || 1)
          const n = Number(params.n || 1)
          const pks = Array.isArray(params.pubkeys) ? params.pubkeys : []
          multiSigs.push({ m, n, pubkeys: pks })
          branchInfo.requiresSignatures += m
          branchInfo.totalSigners += n
          branchInfo.pubkeys.push(...pks)

          const uniquePks = new Set(pks.map((p: any) => String(p).toLowerCase()))
          if (pks.length > 1 && uniquePks.size < pks.length) {
            warnings.push({
              severity: 'warning',
              code: 'DUPLICATE_MULTISIG_PUBKEY',
              messageTr: `${pathLabel} dalındaki çoklu imza (multi-signature) kuralında mükerrer (aynı) açık anahtar kullanılmış. Tek bir anahtar sahibi birden fazla imza üreterek eşiği tek başına geçebilir.`,
              messageEn: `Duplicate public keys detected in multi-signature on branch ${pathLabel}. A single key holder could sign multiple times to bypass the multi-party threshold.`
            })
          }
        } else if (r === 'coin-lock-miner' || r === 'pow-miner') {
          hasMinerLock = true
          hasTimeLock = true
          seenTerminalSig = true
          const t = Number(params.time || 0)
          const mode = t < 500_000_000 ? 'block' : 'timestamp'
          if (t > 0 && !lockTimes.some(lt => lt.value === t && lt.mode === mode)) {
            lockTimes.push({ value: t, mode })
          }
          branchInfo.requiresLockTime = t
          branchInfo.lockTimeType = mode
          branchInfo.requiresSignatures += 1
          branchInfo.totalSigners += 1
          if (r === 'coin-lock-miner') {
            branchInfo.requiresCoinLockMiner = String(params.pubkey || '')
          } else {
            const rawNonce = params.nonce
            branchInfo.requiresPowMiner =
              rawNonce !== undefined && rawNonce !== null && String(rawNonce).trim() !== ''
                ? String(rawNonce)
                : '00000000'
          }
          if (params.pubkey) {
            singleSigPubkeys.push(params.pubkey)
            branchInfo.pubkeys.push(params.pubkey)
          }
          if (params['pubkey-hash']) {
            pubkeyHashes.push(params['pubkey-hash'])
            branchInfo.pubkeyHashes.push(params['pubkey-hash'])
          }
          auditMinerRegistration(r, params, pathLabel)
        }
      } else if (act.type === 'condition' && act.role === 'if-condition') {
        hasConditionalBranches = true
        hasSubCondition = true
        const exprs = Array.isArray(act.expressions) ? act.expressions : []
        for (const ex of exprs) {
          if (ex?.role) rolesUsed.add(ex.role)
          const exParams = extractBasicParams(ex)
          if (ex?.role === 'hash160' && exParams.hash) {
            hasHashLock = true
            hashes.push(exParams.hash)
          }
        }
        let exprKind: 'hash160' | 'checksig' | 'multisig' | 'other' = 'other'
        let exprM: number | undefined
        let exprN: number | undefined
        if (exprs.some((ex: any) => ex?.role === 'hash160')) {
          exprKind = 'hash160'
        } else {
          const msEx = exprs.find((ex: any) => ex?.role === 'multi-signature')
          if (msEx) {
            exprKind = 'multisig'
            const msParams = extractBasicParams(msEx)
            exprM = Number(msParams.m || 1)
            exprN = Number(msParams.n || (Array.isArray(msParams.pubkeys) ? msParams.pubkeys.length : exprM))
          } else if (
            exprs.some(
              (ex: any) => ex?.role === 'check-signature-verification' || ex?.role === 'equalverify-checksig'
            )
          ) {
            exprKind = 'checksig'
          }
        }
        const subMeta = { conditionExprKind: exprKind, conditionExprM: exprM, conditionExprN: exprN }
        if (Array.isArray(act.true)) {
          const combinedTrue = [...precedingBasics, ...exprs, ...act.true]
          inspectActionList(combinedTrue, `${pathLabel} → IF (TRUE)`, subMeta)
        }
        if (Array.isArray(act.false) && act.false.length > 0) {
          const combinedFalse = [...precedingBasics, ...act.false]
          inspectActionList(combinedFalse, `${pathLabel} → ELSE (FALSE)`, subMeta)
        }
      }
    }

    if (seenLockTimeAfterSig) {
      warnings.push({
        severity: 'critical',
        code: 'CLTV_AFTER_SIG',
        messageTr: `${pathLabel} dalında 'lock-time' kuralı imza doğrulamasından sonra tanımlanmış. CScript yığınında OP_CHECKSIG sonucu düşürüleceği için kontrat kilitlenebilir; 'lock-time' her zaman imza kontrolünden ÖNCE gelmelidir.`,
        messageEn: `In branch ${pathLabel}, 'lock-time' is placed after signature verification. Because OP_DROP pops the stack top, 'lock-time' must always precede signature checks.`
      })
    }

    // Only push leaf branch if it does not split further into a sub-condition
    const hasDirectBasic = (actions || []).some((a: any) => a?.type === 'basic')
    if (hasDirectBasic && !hasSubCondition) {
      branches.push(branchInfo)
      if (branchInfo.requiresSignatures === 0 && !branchInfo.requiresCoinLockMiner && !branchInfo.requiresPowMiner) {
        warnings.push({
          severity: 'warning',
          code: 'NO_SIG_IN_BRANCH',
          messageTr: `${pathLabel} dalında kriptografik imza doğrulaması (checksig / multisig) bulunmuyor. Mempool'da ön-görüntüyü (preimage) gören herhangi biri çıktıyı kendi adresine yönlendirebilir.`,
          messageEn: `Branch ${pathLabel} has no signature check (checksig / multisig). Anyone observing the unlocking witness in the mempool could front-run the spend.`
        })
      }
    }
  }

  const rootActions = Array.isArray(contractObj?.actions) ? contractObj.actions : []
  inspectActionList(rootActions, 'MAIN')

  if (warnings.length === 0) {
    warnings.push({
      severity: 'info',
      code: 'AUDIT_PASSED',
      messageTr: 'MESCAL statik güvenlik denetimi başarılı: Yığın (stack) sıralaması, zaman kilitleri ve imza kontrolleri L-1 konsensüs kurallarına uygun.',
      messageEn: 'MESCAL static security audit passed: Stack ordering, time-locks, and signature verifications comply with L-1 consensus rules.'
    })
  }

  return {
    summary: {
      rolesUsed: Array.from(rolesUsed),
      hasConditionalBranches,
      hasTimeLock,
      lockTimes,
      hasHashLock,
      hashes: Array.from(new Set(hashes)),
      hasMultiSig,
      multiSigs,
      singleSigPubkeys: Array.from(new Set(singleSigPubkeys)),
      pubkeyHashes: Array.from(new Set(pubkeyHashes)),
      hasMinerLock,
      branches
    },
    warnings
  }
}

export function computeP2shAddress(scriptBuf: Buffer, network: NetworkType = 'testnet'): string {
  const scriptHash = hash160(scriptBuf)
  // From src/chainparams.cpp: Mainnet SCRIPT_ADDRESS = [16], Testnet/Regtest SCRIPT_ADDRESS = [19]
  const prefix = network === 'mainnet' ? [16] : [19]
  return base58CheckEncode(prefix, scriptHash)
}

export function compileScriptToTaproot(
  scriptBuf: Buffer,
  internalPubkeyHex: string = DEFAULT_TAPROOT_INTERNAL_KEY,
  network: NetworkType = 'testnet'
): TaprootOutput {
  let cleanPubkey = (internalPubkeyHex || DEFAULT_TAPROOT_INTERNAL_KEY).trim().toLowerCase()
  if (cleanPubkey.length === 66 && (cleanPubkey.startsWith('02') || cleanPubkey.startsWith('03'))) {
    cleanPubkey = cleanPubkey.slice(2)
  }
  if (!isHex(cleanPubkey) || cleanPubkey.length !== 64) {
    cleanPubkey = DEFAULT_TAPROOT_INTERNAL_KEY
  }

  const leafVersion = 0xc0
  const leafData = Buffer.concat([
    Buffer.from([leafVersion]),
    encodeCompactSize(scriptBuf.length),
    scriptBuf
  ])
  const merkleRoot = taggedHash('TapLeaf', leafData)

  let internalKeyBuf = Buffer.from(cleanPubkey, 'hex')
  let P: InstanceType<typeof secp256k1.ProjectivePoint>
  try {
    P = secp256k1.ProjectivePoint.fromHex('02' + cleanPubkey)
    P.assertValidity()
    if (P.equals(secp256k1.ProjectivePoint.ZERO)) {
      throw new Error('Invalid point')
    }
  } catch {
    cleanPubkey = DEFAULT_TAPROOT_INTERNAL_KEY
    internalKeyBuf = Buffer.from(cleanPubkey, 'hex')
    P = secp256k1.ProjectivePoint.fromHex('02' + cleanPubkey)
  }

  const tweakHash = taggedHash('TapTweak', Buffer.concat([internalKeyBuf, merkleRoot]))
  const tweakScalar = BigInt('0x' + tweakHash.toString('hex'))
  if (tweakScalar <= 0n || tweakScalar >= secp256k1.CURVE.n) {
    throw new Error('Invalid TapTweak scalar (out of secp256k1 curve order)')
  }
  const Q = P.add(secp256k1.ProjectivePoint.BASE.multiply(tweakScalar))
  if (Q.equals(secp256k1.ProjectivePoint.ZERO)) {
    throw new Error('Invalid tweaked Taproot point (point at infinity)')
  }

  const affineQ = Q.toAffine()
  const qXHex = affineQ.x.toString(16).padStart(64, '0')
  const parity = Number(affineQ.y & 1n)
  const qXBuf = Buffer.from(qXHex, 'hex')

  // Witness v1 scriptPubKey: OP_1 (0x51) + 0x20 + 32-byte tweaked pubkey
  const scriptPubKeyBuf = Buffer.concat([Buffer.from([0x51, 0x20]), qXBuf])

  // Control block: (leafVersion | parity) + 32-byte internal pubkey
  const controlByte = (leafVersion | parity) & 0xff
  const controlBlockBuf = Buffer.concat([Buffer.from([controlByte]), internalKeyBuf])

  const hrp = network === 'mainnet' ? 'kt' : network === 'regtest' ? 'ktrt' : 'tk'
  const address = encodeBech32mAddress(hrp, 1, qXBuf)

  let spendable = true
  let unsupportedReason: string | undefined
  if (scriptBuf.length === 0 || scriptBuf.length > MAX_SCRIPT_ELEMENT_SIZE) {
    spendable = false
    unsupportedReason = 'Compiled MESCAL script size must be 1..520 bytes for Taproot witness spendability'
  } else {
    const parsedChunks = parseScriptChunks(scriptBuf)
    if (!parsedChunks) {
      spendable = false
      unsupportedReason = 'Compiled MESCAL script contains malformed opcodes'
    } else if (
      parsedChunks.some(
        c => !c.data && (c.opcode === OPCODES.OP_CHECKMULTISIG || c.opcode === OPCODES.OP_CHECKMULTISIGVERIFY)
      )
    ) {
      spendable = false
      unsupportedReason =
        'OP_CHECKMULTISIG is disabled in Tapscript (BIP342); use legacy P2SH or Tapscript CHECKSIG/CHECKSIGADD patterns'
    }
  }

  return {
    address,
    scriptPubKey: scriptPubKeyBuf.toString('hex'),
    internalPubkey: cleanPubkey,
    tweakedPubkey: qXHex,
    merkleRoot: merkleRoot.toString('hex'),
    leafScript: scriptBuf.toString('hex'),
    controlBlock: controlBlockBuf.toString('hex'),
    parity,
    spendable,
    ...(unsupportedReason ? { unsupportedReason } : {})
  }
}

function compileAstRoot(
  root: any,
  target: MescalCompileTarget
):
  | {
      ok: true
      contractName: string
      scriptBuf: Buffer
      opcodeCount: number
      normalizedContract: Record<string, any>
    }
  | { ok: false; error: string } {
  const outParts: Buffer[] = []
  let contractName = 'MescalContract'
  let normalizedContract: Record<string, any> = root
  const stepsRef = { count: 0 }

  if (root.type === 'contract' && Array.isArray(root.actions)) {
    if (typeof root.name === 'string' && root.name.trim()) {
      contractName = root.name.trim().slice(0, 128)
    }
    const res = compileActionNode(root, root, outParts, 0, false, target, stepsRef)
    if (!res.ok) return { ok: false, error: res.error || 'Compilation error' }
  } else if (root.contract && typeof root.contract === 'object' && !Array.isArray(root.contract)) {
    if (Array.isArray(root.contract.actions)) {
      if (typeof root.contract.name === 'string' && root.contract.name.trim()) {
        contractName = root.contract.name.trim().slice(0, 128)
      } else if (typeof root.name === 'string' && root.name.trim()) {
        contractName = root.name.trim().slice(0, 128)
      }
      const targetContract = { ...root.contract, type: 'contract', name: contractName }
      const res = compileActionNode(targetContract, root, outParts, 0, false, target, stepsRef)
      if (!res.ok) return { ok: false, error: res.error || 'Compilation error' }
      normalizedContract = targetContract
    } else {
      const keys = Object.keys(root.contract).filter(isSafeObjectKey)
      if (keys.length === 0) {
        return { ok: false, error: "No contracts defined in 'contract' section" }
      }
      let targetName = keys[0]!
      if (
        typeof root.active_contract === 'string' &&
        isSafeObjectKey(root.active_contract) &&
        Object.prototype.hasOwnProperty.call(root.contract, root.active_contract)
      ) {
        targetName = root.active_contract
      }
      contractName = targetName.slice(0, 128)
      const targetContract = { ...root.contract[targetName], type: 'contract', name: contractName }
      const res = compileActionNode(targetContract, root, outParts, 0, false, target, stepsRef)
      if (!res.ok) return { ok: false, error: res.error || 'Compilation error' }
      normalizedContract = targetContract
    }
  } else {
    return { ok: false, error: "JSON must have 'type': 'contract' or a 'contract' section" }
  }

  const scriptBuf = Buffer.concat(outParts)
  if (scriptBuf.length > 10000) {
    return {
      ok: false,
      error: `Compiled script exceeds maximum 10,000 byte limit (${scriptBuf.length} bytes)`
    }
  }

  const chunks = parseScriptChunks(scriptBuf) || []
  const opcodeCount = chunks.filter(c => !c.data && c.opcode > OPCODES.OP_16).length
  if (opcodeCount > 201) {
    return {
      ok: false,
      error: `Compiled script exceeds 201 non-push opcode limit (${opcodeCount} opcodes)`
    }
  }

  return { ok: true, contractName, scriptBuf, opcodeCount, normalizedContract }
}

export function compileMescal(
  input: string | Record<string, any>,
  network: NetworkType = 'testnet',
  internalPubkeyHex: string = DEFAULT_TAPROOT_INTERNAL_KEY,
  targetOverride?: MescalCompileTarget
): MescalCompileResult {
  let root: any
  if (typeof input === 'string') {
    if (input.length > MAX_MESCAL_INPUT_LENGTH) {
      return makeCompileError(`MESCAL input exceeds maximum allowed length (${MAX_MESCAL_INPUT_LENGTH} chars)`)
    }
    const trimmed = input.trim()
    if (!trimmed) {
      return makeCompileError('Empty MESCAL input')
    }
    if (trimmed.startsWith('{')) {
      try {
        root = JSON.parse(trimmed)
      } catch (e: any) {
        return makeCompileError(`Invalid JSON syntax: ${e?.message || 'Parse error'}`)
      }
    } else {
      // Parse YAML into JSON
      try {
        root = yamlToMescalJson(trimmed)
      } catch (e: any) {
        return makeCompileError(`Invalid YAML/JSON syntax: ${e?.message || 'Parse error'}`)
      }
    }
  } else {
    root = input
  }

  if (!root || typeof root !== 'object' || Array.isArray(root)) {
    return makeCompileError('MESCAL input must be a JSON object')
  }

  let explicitTarget: MescalCompileTarget | undefined
  if (root.target !== undefined) {
    if (root.target !== 'legacy' && root.target !== 'tapscript') {
      return makeCompileError("MESCAL 'target' field must be 'legacy' or 'tapscript'")
    }
    explicitTarget = root.target
    if (explicitTarget === 'legacy' && targetOverride === 'tapscript') {
      return makeCompileError("MESCAL contract specifies target 'legacy', which is incompatible with Tapscript compilation")
    }
  }

  const effectiveTarget: MescalCompileTarget =
    explicitTarget === 'tapscript' ? 'tapscript' : targetOverride ?? 'legacy'

  const primary = compileAstRoot(root, effectiveTarget)
  if (!primary.ok) {
    return makeCompileError(primary.error)
  }

  const { contractName, scriptBuf, opcodeCount } = primary
  let normalizedContract = primary.normalizedContract
  const scriptHex = scriptBuf.toString('hex')
  const sigOpCount = computeAccurateSigOpCount(scriptBuf)

  // Decompile back to get normalized inline contract representation if symbol-table was used
  const decompiled = decompileMescal(scriptHex)
  if (decompiled.valid && decompiled.contract) {
    const acts = decompiled.contract.actions
    const resolvedTarget =
      explicitTarget ??
      (decompiled.contract.target === 'tapscript' ? 'tapscript' : undefined)
    normalizedContract = {
      type: 'contract',
      name: contractName,
      ...(resolvedTarget ? { target: resolvedTarget } : {}),
      active_contract: contractName,
      actions: acts,
      contract: {
        type: 'contract',
        name: contractName,
        ...(resolvedTarget ? { target: resolvedTarget } : {}),
        actions: acts,
        [contractName]: {
          type: 'contract',
          name: contractName,
          ...(resolvedTarget ? { target: resolvedTarget } : {}),
          actions: acts
        }
      }
    }
  }

  const { summary, warnings } = analyzeMescalJson(normalizedContract)

  let taproot: TaprootOutput
  if (explicitTarget === 'legacy') {
    taproot = compileScriptToTaproot(scriptBuf, internalPubkeyHex, network)
    taproot.spendable = false
    taproot.unsupportedReason =
      "MESCAL contract specifies target 'legacy', which is incompatible with Tapscript compilation"
  } else if (effectiveTarget === 'tapscript') {
    taproot = compileScriptToTaproot(scriptBuf, internalPubkeyHex, network)
  } else {
    // Mirror compilemescaltotaproot: compile the same AST with TAPSCRIPT so multi-signature uses OP_CHECKSIGADD
    const tapCompiled = compileAstRoot(root, 'tapscript')
    if (tapCompiled.ok) {
      taproot = compileScriptToTaproot(tapCompiled.scriptBuf, internalPubkeyHex, network)
    } else {
      taproot = compileScriptToTaproot(scriptBuf, internalPubkeyHex, network)
      taproot.spendable = false
      taproot.unsupportedReason = tapCompiled.error
    }
  }

  const tapLeafLen = Buffer.from(taproot.leafScript || '', 'hex').length
  const finalWarnings = [...warnings]
  const dropAuditPassed = () => {
    const passedIdx = finalWarnings.findIndex(w => w.code === 'AUDIT_PASSED')
    if (passedIdx !== -1) finalWarnings.splice(passedIdx, 1)
  }

  if (explicitTarget === 'legacy') {
    dropAuditPassed()
    finalWarnings.push({
      severity: 'warning',
      code: 'TAPSCRIPT_LEGACY_TARGET_P2SH_REQUIRED',
      messageTr:
        'Kontrat açıkça "target": "legacy" belirttiği için Taproot (compilemescaltotaproot) yerine Legacy P2SH adresi üzerinden harcanmalıdır.',
      messageEn:
        'Contract explicitly specifies "target": "legacy", which is incompatible with Tapscript (compilemescaltotaproot). Fund and spend using Legacy P2SH.'
    })
  } else if (tapLeafLen > MAX_SCRIPT_ELEMENT_SIZE) {
    dropAuditPassed()
    finalWarnings.push({
      severity: 'critical',
      code: 'TAPSCRIPT_MAX_ELEMENT_SIZE',
      messageTr: `Derlenen Tapscript yaprağı ${tapLeafLen} bayt uzunluğunda ve Taproot tanık sınırını (520 bayt / MAX_SCRIPT_ELEMENT_SIZE) aşıyor. compilemescaltotaproot bu betiği reddeder; Legacy P2SH adresini kullanın veya betiği sadeleştirin.`,
      messageEn: `Compiled Tapscript leaf is ${tapLeafLen} bytes, exceeding the 520-byte Taproot leaf limit (MAX_SCRIPT_ELEMENT_SIZE). compilemescaltotaproot rejects scripts over 520 bytes; use the Legacy P2SH address or simplify the script.`
    })
  }

  if (scriptBuf.length > MAX_STANDARD_BARE_MESCAL_SIZE || sigOpCount > MAX_STANDARD_BARE_MESCAL_SIGOPS) {
    dropAuditPassed()
    finalWarnings.push({
      severity: 'warning',
      code: 'BARE_MESCAL_POLICY_LIMIT',
      messageTr: `Çıplak MESCAL çıktısı (${scriptBuf.length} B / ${sigOpCount} sigop) Core v2.6.0.0 standart mempool sınırını (${MAX_STANDARD_BARE_MESCAL_SIZE} B / ${MAX_STANDARD_BARE_MESCAL_SIGOPS} sigop) aşıyor. Yayın için P2TR veya P2SH sarmalayıcı adres kullanın.`,
      messageEn: `Bare MESCAL output (${scriptBuf.length} B / ${sigOpCount} sigops) exceeds Core v2.6.0.0 standard relay limits (${MAX_STANDARD_BARE_MESCAL_SIZE} B / ${MAX_STANDARD_BARE_MESCAL_SIGOPS} sigops). Use P2TR or P2SH wrapping instead of bare scriptPubKey.`
    })
  }

  return {
    valid: true,
    contractName,
    target: effectiveTarget,
    scriptHex,
    asm: scriptToAsm(scriptHex),
    taprootAsm: scriptToAsm(taproot.leafScript || scriptHex),
    byteSize: scriptBuf.length,
    opcodeCount,
    sigOpCount,
    recommendedAddressType: taproot.spendable ? 'taproot' : 'p2sh',
    p2shAddress: computeP2shAddress(scriptBuf, network),
    taproot,
    normalizedJson: normalizedContract,
    yaml: mescalJsonToYaml(normalizedContract),
    warnings: finalWarnings,
    summary
  }
}

function makeCompileError(error: string): MescalCompileResult {
  return {
    valid: false,
    error,
    contractName: '',
    target: 'legacy',
    scriptHex: '',
    asm: '',
    taprootAsm: '',
    byteSize: 0,
    opcodeCount: 0,
    sigOpCount: 0,
    recommendedAddressType: 'p2sh',
    p2shAddress: '',
    taproot: {
      address: '',
      scriptPubKey: '',
      internalPubkey: DEFAULT_TAPROOT_INTERNAL_KEY,
      tweakedPubkey: '',
      merkleRoot: '',
      leafScript: '',
      controlBlock: '',
      parity: 0,
      spendable: false
    },
    normalizedJson: {},
    yaml: '',
    warnings: [],
    summary: {
      rolesUsed: [],
      hasConditionalBranches: false,
      hasTimeLock: false,
      lockTimes: [],
      hasHashLock: false,
      hashes: [],
      hasMultiSig: false,
      multiSigs: [],
      singleSigPubkeys: [],
      pubkeyHashes: [],
      hasMinerLock: false,
      branches: []
    }
  }
}

function isScriptNumChunk(chunk: ScriptChunk): boolean {
  const op = chunk.opcode
  return (
    op === OPCODES.OP_0 ||
    op === OPCODES.OP_1NEGATE ||
    (op >= OPCODES.OP_1 && op <= OPCODES.OP_16) ||
    Boolean(chunk.data && chunk.data.length <= 8)
  )
}

function isPubkeyChunk(chunk: ScriptChunk): boolean {
  if (!chunk.data) return false
  if (chunk.data.length === 33) {
    return chunk.data[0] === 0x02 || chunk.data[0] === 0x03
  }
  if (chunk.data.length === 65) {
    return chunk.data[0] === 0x04
  }
  return false
}

function isXOnlyPubkeyChunk(chunk: ScriptChunk): boolean {
  return Boolean(chunk.data && chunk.data.length === 32 && isValidXOnlyPubkeyHex(chunk.data.toString('hex')))
}

function isAnyPubkeyChunk(chunk: ScriptChunk): boolean {
  return isPubkeyChunk(chunk) || isXOnlyPubkeyChunk(chunk)
}

function chunkToBigInt(chunk: ScriptChunk): bigint {
  const op = chunk.opcode
  if (op === OPCODES.OP_0) return 0n
  if (op === OPCODES.OP_1NEGATE) return -1n
  if (op >= OPCODES.OP_1 && op <= OPCODES.OP_16) return BigInt(op - OPCODES.OP_1 + 1)
  if (chunk.data) return deserializeScriptNum(chunk.data)
  return 0n
}

// Strict minimal non-negative locktime decoder matching DecodeLockTimeSlot in src/script/mescal.cpp
function decodeLockTimeChunk(chunk: ScriptChunk): number | null {
  const op = chunk.opcode
  if (op === OPCODES.OP_0) return 0
  if (op >= OPCODES.OP_1 && op <= OPCODES.OP_16) {
    return op - OPCODES.OP_1 + 1
  }
  if (op >= 1 && op <= 5 && chunk.data && chunk.data.length === op) {
    if (
      chunk.data.length === 1 &&
      (chunk.data[0] === 0 || chunk.data[0] === 0x80 || (chunk.data[0]! >= 1 && chunk.data[0]! <= 16))
    ) {
      return null
    }
    if (
      chunk.data.length > 1 &&
      (chunk.data[chunk.data.length - 1]! & 0x7f) === 0 &&
      (chunk.data[chunk.data.length - 2]! & 0x80) === 0
    ) {
      return null
    }
    const val = deserializeScriptNum(chunk.data)
    if (val < 0n) return null
    return Number(val)
  }
  return null
}

// Decompiler matching CMescal::Decompile in src/script/mescal.cpp
function decompileRange(
  chunks: ScriptChunk[],
  posRef: { idx: number },
  endIdx: number,
  outActions: any[],
  stopOnIfElseEndif: boolean,
  depth: number,
  stateRef: { usedTapscript: boolean; ecPubKeyChecks: number }
): { ok: boolean; error?: string } {
  if (depth > 32) {
    return { ok: false, error: 'Maximum recursion depth (32) exceeded during decompilation' }
  }

  const checkIsXOnlyPubkey = (chunk: ScriptChunk): { match: boolean; error?: string } => {
    if (!chunk.data || chunk.data.length !== 32) return { match: false }
    if (stateRef.ecPubKeyChecks >= MAX_MESCAL_EC_PUBKEY_CHECKS) {
      return { match: false, error: 'Exceeded maximum EC pubkey parses in MESCAL script' }
    }
    stateRef.ecPubKeyChecks++
    return { match: isValidXOnlyPubkeyHex(chunk.data.toString('hex')) }
  }

  while (posRef.idx < endIdx) {
    const i = posRef.idx
    const op = chunks[i]!.opcode

    if (op === OPCODES.OP_NOTIF) {
      return { ok: false, error: 'OP_NOTIF is not supported in MESCAL contracts' }
    }

    if (stopOnIfElseEndif && (op === OPCODES.OP_ELSE || op === OPCODES.OP_ENDIF)) {
      return { ok: true }
    }

    // Optional Core V4 leading 3-token BLS prefix (<48B blsPubKey> <96B blsPoP> OP_2DROP)
    let hasV4BlsPrefix = false
    let blsPubKeyHex: string | undefined
    let blsPoPHex: string | undefined
    let minerStart = i
    if (
      i + 2 < endIdx &&
      chunks[i]!.data?.length === 48 &&
      chunks[i + 1]!.data?.length === 96 &&
      chunks[i + 2]!.opcode === OPCODES.OP_2DROP
    ) {
      hasV4BlsPrefix = true
      blsPubKeyHex = chunks[i]!.data!.toString('hex')
      blsPoPHex = chunks[i + 1]!.data!.toString('hex')
      minerStart = i + 3
    }

    // 0a. pow-miner (TX_ADAM_POWLOCK):
    // [<48B blsPubKey> <96B blsPoP> OP_2DROP] <Nonce> <Challenge> <MinerPubKey> OP_DROP OP_DROP OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG
    const powLockTime = minerStart + 13 < endIdx ? decodeLockTimeChunk(chunks[minerStart + 6]!) : null
    if (
      minerStart + 13 < endIdx &&
      (isScriptNumChunk(chunks[minerStart]!) || Boolean(chunks[minerStart]!.data)) &&
      (hasV4BlsPrefix
        ? chunks[minerStart + 1]!.data?.length === 32
        : isScriptNumChunk(chunks[minerStart + 1]!) || Boolean(chunks[minerStart + 1]!.data)) &&
      isPubkeyChunk(chunks[minerStart + 2]!) &&
      (!hasV4BlsPrefix || chunks[minerStart + 2]!.data?.length === 33) &&
      chunks[minerStart + 3]!.opcode === OPCODES.OP_DROP &&
      chunks[minerStart + 4]!.opcode === OPCODES.OP_DROP &&
      chunks[minerStart + 5]!.opcode === OPCODES.OP_DROP &&
      powLockTime !== null &&
      chunks[minerStart + 7]!.opcode === OPCODES.OP_CHECKLOCKTIMEVERIFY &&
      chunks[minerStart + 8]!.opcode === OPCODES.OP_DROP &&
      chunks[minerStart + 9]!.opcode === OPCODES.OP_DUP &&
      chunks[minerStart + 10]!.opcode === OPCODES.OP_HASH160 &&
      chunks[minerStart + 11]!.data?.length === 20 &&
      chunks[minerStart + 12]!.opcode === OPCODES.OP_EQUALVERIFY &&
      chunks[minerStart + 13]!.opcode === OPCODES.OP_CHECKSIG
    ) {
      const nonceChunk = chunks[minerStart]!
      const nonceHex =
        nonceChunk.data && nonceChunk.data.length > 0
          ? nonceChunk.data.toString('hex')
          : serializeScriptNum(chunkToBigInt(nonceChunk)).toString('hex') || '00'
      const chChunk = chunks[minerStart + 1]!
      const challenge =
        chChunk.data && chChunk.data.length > 0
          ? chChunk.data.toString('hex')
          : serializeScriptNum(chunkToBigInt(chChunk)).toString('hex') || '00'
      const pubkey = chunks[minerStart + 2]!.data!.toString('hex')
      const time = powLockTime
      const pkHash = chunks[minerStart + 11]!.data!.toString('hex')

      const powInputs: MescalInputEntry[] = [
        { name: 'nonce', type: 'string', value: nonceHex },
        { name: 'challenge', type: 'string', value: challenge },
        { name: 'pubkey', type: 'pubkey', value: pubkey },
        { name: 'lock-time', type: 'int', value: time },
        { name: 'pubkey-hash', type: 'string', value: pkHash }
      ]
      if (hasV4BlsPrefix && blsPubKeyHex && blsPoPHex) {
        powInputs.push(
          { name: 'bls-pubkey', type: 'bls-pubkey', value: blsPubKeyHex },
          { name: 'bls-pop', type: 'bls-pop', value: blsPoPHex }
        )
      }

      outActions.push({
        name: 'pow-miner',
        type: 'basic',
        role: 'pow-miner',
        nonce: nonceHex,
        challenge,
        pubkey,
        time,
        'pubkey-hash': pkHash,
        ...(hasV4BlsPrefix && blsPubKeyHex && blsPoPHex
          ? { blsPubKey: blsPubKeyHex, blsPoP: blsPoPHex }
          : {}),
        inputs: powInputs
      })
      posRef.idx = minerStart + 14
      continue
    }

    // 0b. coin-lock-miner (TX_ADAM_COINLOCK):
    // [<48B blsPubKey> <96B blsPoP> OP_2DROP] <MinerPubKey> OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG
    const coinLockTime = minerStart + 9 < endIdx ? decodeLockTimeChunk(chunks[minerStart + 2]!) : null
    if (
      minerStart + 9 < endIdx &&
      isPubkeyChunk(chunks[minerStart]!) &&
      (!hasV4BlsPrefix || chunks[minerStart]!.data?.length === 33) &&
      chunks[minerStart + 1]!.opcode === OPCODES.OP_DROP &&
      coinLockTime !== null &&
      chunks[minerStart + 3]!.opcode === OPCODES.OP_CHECKLOCKTIMEVERIFY &&
      chunks[minerStart + 4]!.opcode === OPCODES.OP_DROP &&
      chunks[minerStart + 5]!.opcode === OPCODES.OP_DUP &&
      chunks[minerStart + 6]!.opcode === OPCODES.OP_HASH160 &&
      chunks[minerStart + 7]!.data?.length === 20 &&
      chunks[minerStart + 8]!.opcode === OPCODES.OP_EQUALVERIFY &&
      chunks[minerStart + 9]!.opcode === OPCODES.OP_CHECKSIG
    ) {
      const pubkey = chunks[minerStart]!.data!.toString('hex')
      const time = coinLockTime
      const pkHash = chunks[minerStart + 7]!.data!.toString('hex')

      const coinLockInputs: MescalInputEntry[] = [
        { name: 'pubkey', type: 'pubkey', value: pubkey },
        { name: 'lock-time', type: 'int', value: time },
        { name: 'pubkey-hash', type: 'string', value: pkHash }
      ]
      if (hasV4BlsPrefix && blsPubKeyHex && blsPoPHex) {
        coinLockInputs.push(
          { name: 'bls-pubkey', type: 'bls-pubkey', value: blsPubKeyHex },
          { name: 'bls-pop', type: 'bls-pop', value: blsPoPHex }
        )
      }

      outActions.push({
        name: 'coin-lock-miner',
        type: 'basic',
        role: 'coin-lock-miner',
        pubkey,
        time,
        'pubkey-hash': pkHash,
        ...(hasV4BlsPrefix && blsPubKeyHex && blsPoPHex
          ? { blsPubKey: blsPubKeyHex, blsPoP: blsPoPHex }
          : {}),
        inputs: coinLockInputs
      })
      posRef.idx = minerStart + 10
      continue
    }

    // 1. equalverify-checksig: OP_DUP OP_HASH160 <20 bytes> OP_EQUALVERIFY OP_CHECKSIG
    if (
      i + 4 < endIdx &&
      chunks[i]!.opcode === OPCODES.OP_DUP &&
      chunks[i + 1]!.opcode === OPCODES.OP_HASH160 &&
      chunks[i + 2]!.data?.length === 20 &&
      chunks[i + 3]!.opcode === OPCODES.OP_EQUALVERIFY &&
      chunks[i + 4]!.opcode === OPCODES.OP_CHECKSIG
    ) {
      const pkHash = chunks[i + 2]!.data!.toString('hex')
      outActions.push({
        name: 'equalverify-checksig',
        type: 'basic',
        role: 'equalverify-checksig',
        'pubkey-hash': pkHash,
        inputs: [{ name: 'pubkey-hash', type: 'string', value: pkHash }]
      })
      posRef.idx += 5
      continue
    }

    // 2a. hash160 (Standard HTLC): OP_HASH160 <20 bytes> OP_EQUAL
    if (
      i + 2 < endIdx &&
      chunks[i]!.opcode === OPCODES.OP_HASH160 &&
      chunks[i + 1]!.data?.length === 20 &&
      chunks[i + 2]!.opcode === OPCODES.OP_EQUAL
    ) {
      const h = chunks[i + 1]!.data!.toString('hex')
      outActions.push({
        name: 'hash160',
        type: 'basic',
        role: 'hash160',
        mode: 'htlc-equal',
        hash: h,
        inputs: [{ name: 'hash160', type: 'hash160', value: h }]
      })
      posRef.idx += 3
      continue
    }

    // 2a-b. Standalone Hash-Lock (v1.6.0.0): OP_HASH160 <20 bytes> OP_EQUALVERIFY
    if (
      i + 2 < endIdx &&
      chunks[i]!.opcode === OPCODES.OP_HASH160 &&
      chunks[i + 1]!.data?.length === 20 &&
      chunks[i + 2]!.opcode === OPCODES.OP_EQUALVERIFY
    ) {
      const h = chunks[i + 1]!.data!.toString('hex')
      outActions.push({
        name: 'hash160',
        type: 'basic',
        role: 'hash160',
        mode: 'hash-equalverify',
        hash: h,
        inputs: [{ name: 'hash160', type: 'hash160', value: h }]
      })
      posRef.idx += 3
      continue
    }

    // 2b. hash160 (C++ Core mescal.cpp legacy): <val> OP_HASH160
    if (
      i + 1 < endIdx &&
      Boolean(chunks[i]!.data) &&
      chunks[i + 1]!.opcode === OPCODES.OP_HASH160 &&
      !(i + 3 < endIdx && chunks[i + 2]!.data?.length === 20 && chunks[i + 3]!.opcode === OPCODES.OP_EQUAL)
    ) {
      const rawHex = chunks[i]!.data!.toString('hex')
      outActions.push({
        name: 'hash160',
        type: 'basic',
        role: 'hash160',
        hash: rawHex,
        mode: 'cpp-push-hash160',
        inputs: [{ name: 'String-or-Number-to-Hash', type: 'string-or-number', value: rawHex }]
      })
      posRef.idx += 2
      continue
    }

    // 3a. Tapscript multi-signature: <pk_0> OP_CHECKSIG (<pk_i> OP_CHECKSIGADD)* <m> OP_NUMEQUAL
    // Must run BEFORE single check-signature-verification (<pk> OP_CHECKSIG).
    if (i + 3 < endIdx && chunks[i + 1]!.opcode === OPCODES.OP_CHECKSIG) {
      const isFirstLegacyPk = isPubkeyChunk(chunks[i]!)
      const firstXOnly = isFirstLegacyPk ? { match: false } : checkIsXOnlyPubkey(chunks[i]!)
      if (firstXOnly.error) {
        return { ok: false, error: firstXOnly.error }
      }
      if (isFirstLegacyPk || firstXOnly.match) {
        const pks: string[] = [chunks[i]!.data!.toString('hex')]
        let tempPos = i + 2
        while (
          pks.length < 20 &&
          tempPos + 1 < endIdx &&
          chunks[tempPos + 1]!.opcode === OPCODES.OP_CHECKSIGADD
        ) {
          const isNextLegacyPk = isPubkeyChunk(chunks[tempPos]!)
          const nextXOnly = isNextLegacyPk ? { match: false } : checkIsXOnlyPubkey(chunks[tempPos]!)
          if (nextXOnly.error) {
            return { ok: false, error: nextXOnly.error }
          }
          if (!isNextLegacyPk && !nextXOnly.match) break
          pks.push(chunks[tempPos]!.data!.toString('hex'))
          tempPos += 2
        }
        if (
          tempPos + 1 < endIdx &&
          isScriptNumChunk(chunks[tempPos]!) &&
          chunks[tempPos + 1]!.opcode === OPCODES.OP_NUMEQUAL
        ) {
          const mBig = chunkToBigInt(chunks[tempPos]!)
          const m = Number(mBig)
          const n = pks.length
          if (mBig >= 1n && m <= n && n <= 20) {
            stateRef.usedTapscript = true
            outActions.push({
              name: 'multi-signature',
              type: 'basic',
              role: 'multi-signature',
              m,
              n,
              pubkeys: pks,
              inputs: [
                { name: 'm', type: 'int', value: m },
                { name: 'Signatures', type: 'array', value: pks },
                { name: 'n', type: 'int', value: n }
              ]
            })
            posRef.idx = tempPos + 2
            continue
          }
        }
      }
    }

    // 3b. check-signature-verification: <32B x-only, 33B compressed, or 65B uncompressed> OP_CHECKSIG or OP_CHECKSIGVERIFY
    if (
      i + 1 < endIdx &&
      (chunks[i + 1]!.opcode === OPCODES.OP_CHECKSIG || chunks[i + 1]!.opcode === OPCODES.OP_CHECKSIGVERIFY)
    ) {
      const isLegacyPk = isPubkeyChunk(chunks[i]!)
      const xOnlyRes = isLegacyPk ? { match: false } : checkIsXOnlyPubkey(chunks[i]!)
      if (xOnlyRes.error) {
        return { ok: false, error: xOnlyRes.error }
      }
      if (isLegacyPk || xOnlyRes.match) {
        if (xOnlyRes.match) {
          stateRef.usedTapscript = true
        }
        const pk = chunks[i]!.data!.toString('hex')
        const isVerify = chunks[i + 1]!.opcode === OPCODES.OP_CHECKSIGVERIFY
        const actionObj: Record<string, any> = {
          name: 'check-signature-verification',
          type: 'basic',
          role: 'check-signature-verification',
          verify: isVerify,
          pubkey: pk,
          inputs: [{ name: 'pubkey', type: 'pubkey', value: pk }]
        }
        outActions.push(actionObj)
        posRef.idx += 2
        continue
      }
    }

    // 4. multi-signature: <m> <pk1>...<pkn> <n> OP_CHECKMULTISIG (0xae) or OP_CHECKMULTISIGVERIFY (0xaf)
    if (isScriptNumChunk(chunks[i]!)) {
      const mBig = chunkToBigInt(chunks[i]!)
      if (mBig >= 1n && mBig <= 20n) {
        const m = Number(mBig)
        let tempPos = i + 1
        const pks: string[] = []
        while (
          tempPos < endIdx &&
          isPubkeyChunk(chunks[tempPos]!)
        ) {
          pks.push(chunks[tempPos]!.data!.toString('hex'))
          tempPos++
        }
        if (
          pks.length > 0 &&
          tempPos + 1 < endIdx &&
          isScriptNumChunk(chunks[tempPos]!) &&
          (chunks[tempPos + 1]!.opcode === OPCODES.OP_CHECKMULTISIG ||
            chunks[tempPos + 1]!.opcode === OPCODES.OP_CHECKMULTISIGVERIFY)
        ) {
          const nBig = chunkToBigInt(chunks[tempPos]!)
          const n = Number(nBig)
          if (nBig >= 1n && nBig <= 20n && n === pks.length && m <= n) {
            const msObj: Record<string, any> = {
              name: 'multi-signature',
              type: 'basic',
              role: 'multi-signature',
              m,
              n,
              pubkeys: pks,
              inputs: [
                { name: 'm', type: 'int', value: m },
                { name: 'Signatures', type: 'array', value: pks },
                { name: 'n', type: 'int', value: n }
              ]
            }
            if (chunks[tempPos + 1]!.opcode === OPCODES.OP_CHECKMULTISIGVERIFY) {
              msObj.verify = true
            }
            outActions.push(msObj)
            posRef.idx = tempPos + 2
            continue
          }
        }
      }
    }

    // 5. lock-time: <num> OP_CHECKLOCKTIMEVERIFY OP_DROP
    if (
      i + 2 < endIdx &&
      chunks[i + 1]!.opcode === OPCODES.OP_CHECKLOCKTIMEVERIFY &&
      chunks[i + 2]!.opcode === OPCODES.OP_DROP
    ) {
      const lockTimeVal = decodeLockTimeChunk(chunks[i]!)
      if (lockTimeVal !== null) {
        outActions.push({
          name: 'lock-time',
          type: 'basic',
          role: 'lock-time',
          time: lockTimeVal,
          inputs: [{ name: 'lock-time', type: 'int', value: lockTimeVal }]
        })
        posRef.idx += 3
        continue
      }
    }

    // 6. if-condition: OP_IF ... [OP_ELSE ...] OP_ENDIF
    if (op === OPCODES.OP_IF) {
      const expressions: any[] = []
      while (outActions.length > 0) {
        const last = outActions[outActions.length - 1]
        if (last.type === 'basic' && last.role === 'bool-and') {
          outActions.pop()
          continue
        }
        if (
          last.type === 'basic' &&
          ((last.role === 'hash160' && last.mode !== 'hash-equalverify') ||
            (last.role === 'check-signature-verification' && !last.verify) ||
            last.role === 'equalverify-checksig' ||
            last.role === 'multi-signature' ||
            last.role === 'num-equal' ||
            last.role === 'greater-than' ||
            last.role === 'bool-or')
        ) {
          expressions.unshift(outActions.pop())
        } else if (expressions.length === 0 && last.type === 'basic' && last.role === 'number') {
          expressions.unshift(outActions.pop())
          break
        } else {
          break
        }
      }
      if (expressions.length === 0) {
        expressions.push({
          name: 'stack-input',
          type: 'basic',
          role: 'stack-input'
        })
      }

      posRef.idx++ // skip OP_IF
      const trueBranch: any[] = []
      const resTrue = decompileRange(chunks, posRef, endIdx, trueBranch, true, depth + 1, stateRef)
      if (!resTrue.ok) return resTrue

      const falseBranch: any[] = []
      if (posRef.idx < endIdx && chunks[posRef.idx]!.opcode === OPCODES.OP_ELSE) {
        posRef.idx++ // skip OP_ELSE
        const resFalse = decompileRange(chunks, posRef, endIdx, falseBranch, true, depth + 1, stateRef)
        if (!resFalse.ok) return resFalse
        if (posRef.idx < endIdx && chunks[posRef.idx]!.opcode === OPCODES.OP_ELSE) {
          return { ok: false, error: 'Duplicate OP_ELSE in MESCAL contract' }
        }
      }

      if (posRef.idx >= endIdx || chunks[posRef.idx]!.opcode !== OPCODES.OP_ENDIF) {
        return { ok: false, error: 'Missing OP_ENDIF in conditional block' }
      }
      posRef.idx++ // skip OP_ENDIF

      const condObj: Record<string, any> = {
        name: 'if-condition',
        type: 'condition',
        role: 'if-condition',
        expressions,
        true: trueBranch
      }
      if (falseBranch.length > 0) {
        condObj.false = falseBranch
      }
      outActions.push(condObj)
      continue
    }

    // 7. Single-opcode arithmetic / logic
    if (op === OPCODES.OP_ADD) {
      outActions.push({ name: 'add', type: 'basic', role: 'add' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_SUB) {
      outActions.push({ name: 'sub', type: 'basic', role: 'sub' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_BOOLAND) {
      outActions.push({ name: 'bool-and', type: 'basic', role: 'bool-and' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_BOOLOR) {
      outActions.push({ name: 'bool-or', type: 'basic', role: 'bool-or' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_NUMEQUAL) {
      outActions.push({ name: 'num-equal', type: 'basic', role: 'num-equal' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_GREATERTHAN) {
      outActions.push({ name: 'greater-than', type: 'basic', role: 'greater-than' })
      posRef.idx++
      continue
    }
    if (op === OPCODES.OP_DROP) {
      outActions.push({ name: 'drop', type: 'basic', role: 'drop' })
      posRef.idx++
      continue
    }

    // 8. Push number
    if (
      op === OPCODES.OP_0 ||
      op === OPCODES.OP_1NEGATE ||
      (op >= OPCODES.OP_1 && op <= OPCODES.OP_16) ||
      (chunks[i]!.data && chunks[i]!.data!.length <= 8)
    ) {
      const numVal = Number(chunkToBigInt(chunks[i]!))
      outActions.push({
        name: 'number',
        type: 'basic',
        role: 'number',
        value: numVal,
        inputs: [{ name: 'value', type: 'int', value: numVal }]
      })
      posRef.idx++
      continue
    }

    if (DISABLED_SEC10_OPCODES.has(op)) {
      return {
        ok: false,
        error: `Disabled legacy opcode ${OPCODE_NAMES[op]} (0x${op.toString(16)}) permanently deactivated under KristaTech SEC-10 (SCRIPT_ERR_DISABLED_OPCODE)`
      }
    }

    return {
      ok: false,
      error: `Unrecognized or unsupported MESCAL opcode pattern at chunk index ${i} (${OPCODE_NAMES[op] || '0x' + op.toString(16)})`
    }
  }

  return { ok: true }
}

export interface MescalDecompileResult {
  valid: boolean
  error?: string
  target?: MescalCompileTarget
  scriptHex: string
  asm: string
  byteSize: number
  contract?: Record<string, any>
  yaml?: string
  summary?: ContractAnalysisSummary
  warnings?: SecurityWarning[]
}

export function decompileMescal(scriptHex: string): MescalDecompileResult {
  if (typeof scriptHex === 'string' && scriptHex.length > MAX_MESCAL_INPUT_LENGTH) {
    return {
      valid: false,
      error: `Script hex input exceeds maximum allowed size (${MAX_MESCAL_INPUT_LENGTH} characters)`,
      scriptHex: '',
      asm: '',
      byteSize: 0
    }
  }
  const cleaned = (scriptHex || '').trim().replace(/^0x/i, '')
  if (!cleaned || !isHex(cleaned)) {
    return {
      valid: false,
      error: 'Invalid hex string',
      scriptHex: cleaned,
      asm: '',
      byteSize: 0
    }
  }

  const buf = Buffer.from(cleaned, 'hex')
  const chunks = parseScriptChunks(buf)
  if (!chunks) {
    return {
      valid: false,
      error: 'Malformed CScript bytes',
      scriptHex: cleaned,
      asm: '',
      byteSize: buf.length
    }
  }

  const actions: any[] = []
  const posRef = { idx: 0 }
  const stateRef = { usedTapscript: false, ecPubKeyChecks: 0 }
  const res = decompileRange(chunks, posRef, chunks.length, actions, false, 0, stateRef)
  if (!res.ok) {
    return {
      valid: false,
      error: res.error,
      scriptHex: cleaned,
      asm: scriptToAsm(cleaned),
      byteSize: buf.length
    }
  }

  const target: MescalCompileTarget = stateRef.usedTapscript ? 'tapscript' : 'legacy'
  const contract: Record<string, any> = {
    type: 'contract',
    name: 'DecompiledContract',
    ...(stateRef.usedTapscript ? { target: 'tapscript' } : {}),
    actions,
    contract: {
      type: 'contract',
      name: 'DecompiledContract',
      ...(stateRef.usedTapscript ? { target: 'tapscript' } : {}),
      actions
    }
  }
  const { summary, warnings } = analyzeMescalJson(contract)

  return {
    valid: true,
    target,
    scriptHex: cleaned,
    asm: scriptToAsm(cleaned),
    byteSize: buf.length,
    contract,
    yaml: mescalJsonToYaml(contract),
    summary,
    warnings
  }
}

// JSON <-> YAML converter matching UniValueToYAML / ParseYamlLines in smartcontractwidget.cpp
export function mescalJsonToYaml(val: any, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    const entries = Object.entries(val)
    const lines: string[] = []
    for (const [k, v] of entries) {
      if (!isSafeObjectKey(k)) continue
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        lines.push(`${pad}${k}:`)
        lines.push(mescalJsonToYaml(v, indent + 1))
      } else if (Array.isArray(v)) {
        if (v.length === 0) {
          lines.push(`${pad}${k}: []`)
        } else {
          lines.push(`${pad}${k}:`)
          lines.push(mescalJsonToYaml(v, indent + 1))
        }
      } else if (typeof v === 'string') {
        lines.push(`${pad}${k}: "${v}"`)
      } else {
        lines.push(`${pad}${k}: ${String(v)}`)
      }
    }
    return lines.join('\n')
  } else if (Array.isArray(val)) {
    const lines: string[] = []
    for (const item of val) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const sub = mescalJsonToYaml(item, indent + 1)
        const firstNewline = sub.indexOf('\n')
        const firstLine = (firstNewline === -1 ? sub : sub.slice(0, firstNewline)).trimStart()
        const rest = firstNewline === -1 ? '' : sub.slice(firstNewline)
        lines.push(`${pad}- ${firstLine}${rest}`)
      } else if (typeof item === 'string') {
        lines.push(`${pad}- "${item}"`)
      } else {
        lines.push(`${pad}- ${String(item)}`)
      }
    }
    return lines.join('\n')
  }
  return `${pad}${String(val)}`
}

interface YamlLine {
  indent: number
  text: string
}

function parseScalarYaml(s: string): any {
  const t = s.trim()
  if (t === '[]') return []
  if (t === '{}') return {}
  if (t === 'true') return true
  if (t === 'false') return false
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    return t.slice(1, -1)
  }
  if (/^-?\d+$/.test(t)) {
    return Number(t)
  }
  return t
}

function parseYamlLinesRecursive(
  lines: YamlLine[],
  posRef: { idx: number },
  minIndent: number,
  depth = 0
): any {
  if (depth > 32) {
    throw new Error('Maximum YAML nesting depth (32) exceeded')
  }
  if (posRef.idx >= lines.length) return {}
  const isList = lines[posRef.idx]!.text.startsWith('- ') || lines[posRef.idx]!.text === '-'

  if (isList) {
    const arr: any[] = []
    const listIndent = lines[posRef.idx]!.indent
    while (posRef.idx < lines.length && lines[posRef.idx]!.indent === listIndent) {
      const t = lines[posRef.idx]!.text
      if (!t.startsWith('-')) break
      const rest = t.slice(1).trim()
      posRef.idx++
      if (!rest) {
        if (posRef.idx < lines.length && lines[posRef.idx]!.indent > listIndent) {
          arr.push(parseYamlLinesRecursive(lines, posRef, lines[posRef.idx]!.indent, depth + 1))
        }
      } else if (rest.includes(':')) {
        const colonIdx = rest.indexOf(':')
        const key = rest.slice(0, colonIdx).trim()
        const valPart = rest.slice(colonIdx + 1).trim()
        const itemObj: Record<string, any> = {}
        if (isSafeObjectKey(key)) {
          if (!valPart) {
            if (posRef.idx < lines.length && lines[posRef.idx]!.indent > listIndent) {
              itemObj[key] = parseYamlLinesRecursive(lines, posRef, lines[posRef.idx]!.indent, depth + 1)
            } else {
              itemObj[key] = {}
            }
          } else {
            itemObj[key] = parseScalarYaml(valPart)
          }
        } else if (!valPart && posRef.idx < lines.length && lines[posRef.idx]!.indent > listIndent) {
          // Consume subtree even if key is unsafe
          parseYamlLinesRecursive(lines, posRef, lines[posRef.idx]!.indent, depth + 1)
        }
        if (
          posRef.idx < lines.length &&
          lines[posRef.idx]!.indent > listIndent &&
          !lines[posRef.idx]!.text.startsWith('-')
        ) {
          const extra = parseYamlLinesRecursive(lines, posRef, lines[posRef.idx]!.indent, depth + 1)
          if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
            for (const [ek, ev] of Object.entries(extra)) {
              if (isSafeObjectKey(ek)) {
                itemObj[ek] = ev
              }
            }
          }
        }
        arr.push(itemObj)
      } else {
        arr.push(parseScalarYaml(rest))
      }
    }
    return arr
  } else {
    const obj: Record<string, any> = {}
    const objIndent = lines[posRef.idx]!.indent
    if (objIndent < minIndent) return obj
    while (posRef.idx < lines.length && lines[posRef.idx]!.indent === objIndent) {
      const t = lines[posRef.idx]!.text
      if (t.startsWith('-')) break
      const colonIdx = t.indexOf(':')
      if (colonIdx === -1) {
        posRef.idx++
        continue
      }
      const key = t.slice(0, colonIdx).trim()
      const valPart = t.slice(colonIdx + 1).trim()
      posRef.idx++
      if (!valPart) {
        if (posRef.idx < lines.length && lines[posRef.idx]!.indent > objIndent) {
          const childVal = parseYamlLinesRecursive(lines, posRef, lines[posRef.idx]!.indent, depth + 1)
          if (isSafeObjectKey(key)) {
            obj[key] = childVal
          }
        } else if (isSafeObjectKey(key)) {
          obj[key] = {}
        }
      } else if (isSafeObjectKey(key)) {
        obj[key] = parseScalarYaml(valPart)
      }
    }
    return obj
  }
}

export function yamlToMescalJson(yamlText: string): Record<string, any> {
  if (typeof yamlText !== 'string' || yamlText.length > MAX_MESCAL_INPUT_LENGTH) {
    throw new Error(`YAML input exceeds maximum allowed size (${MAX_MESCAL_INPUT_LENGTH} characters)`)
  }
  const rawLines = yamlText.split('\n')
  const parsed: YamlLine[] = []
  for (const raw of rawLines) {
    let indent = 0
    while (indent < raw.length && raw[indent] === ' ') indent++
    const trimmed = raw.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    parsed.push({ indent, text: trimmed })
  }
  const posRef = { idx: 0 }
  return parseYamlLinesRecursive(parsed, posRef, 0, 0)
}

// Keypair & Cryptographic Toolkit Helpers
export interface GeneratedKeypair {
  network: NetworkType
  privateKeyHex: string
  wif: string
  publicKeyCompressed: string
  xOnlyPubkey: string
  pubkeyHash160: string
  address: string
}

export function generateKristaKeypair(
  network: NetworkType = 'testnet',
  seedOrPrivKey?: string
): GeneratedKeypair {
  let privBuf: Buffer
  if (seedOrPrivKey && seedOrPrivKey.trim()) {
    const clean = seedOrPrivKey.trim()
    if (isHex(clean) && clean.length === 64) {
      privBuf = Buffer.from(clean, 'hex')
    } else {
      privBuf = sha256(Buffer.from(clean, 'utf8'))
    }
  } else {
    privBuf = crypto.randomBytes(32)
  }

  let wifPayload: Buffer | null = null
  try {
    if (!secp256k1.utils.isValidPrivateKey(privBuf)) {
      const nextBuf = sha256(privBuf)
      privBuf.fill(0)
      privBuf = nextBuf
      if (!secp256k1.utils.isValidPrivateKey(privBuf)) {
        privBuf.fill(0)
        privBuf = Buffer.alloc(32, 0)
        privBuf[31] = 1
      }
    }

    const privateKeyHex = privBuf.toString('hex')
    const pubCompressedBuf = Buffer.from(secp256k1.getPublicKey(privBuf, true))
    const pubCompressedHex = pubCompressedBuf.toString('hex').toLowerCase()
    const xOnlyPubkey = pubCompressedHex.slice(2)
    const pkHash = hash160(pubCompressedBuf)

    // From src/chainparams.cpp:
    // Mainnet PUBKEY_ADDRESS = [10, 100] ('KT...'), SECRET_KEY = [43]
    // Testnet/Regtest PUBKEY_ADDRESS = [24, 181] ('kt...'), SECRET_KEY = [239]
    const addrPrefix = network === 'mainnet' ? [10, 100] : [24, 181]
    const wifPrefix = network === 'mainnet' ? [43] : [239]

    const address = base58CheckEncode(addrPrefix, pkHash)
    wifPayload = Buffer.concat([privBuf, Buffer.from([0x01])])
    const wif = base58CheckEncode(wifPrefix, wifPayload)

    return {
      network,
      privateKeyHex,
      wif,
      publicKeyCompressed: pubCompressedHex,
      xOnlyPubkey,
      pubkeyHash160: pkHash.toString('hex'),
      address
    }
  } finally {
    privBuf.fill(0)
    if (wifPayload) wifPayload.fill(0)
  }
}

export interface UnlockStackItem {
  type:
    | 'signature'
    | 'pubkey'
    | 'preimage_text'
    | 'preimage_hex'
    | 'number'
    | 'branch_bool'
    | 'leaf_script'
    | 'control_block'
  value: string
  label?: string
}

export interface BuildUnlockOptions {
  appendTaprootScriptPath?: boolean
  leafScriptHex?: string
  controlBlockHex?: string
  internalPubkeyHex?: string
  network?: NetworkType
}

export function buildUnlockScriptSig(
  items: UnlockStackItem[],
  options?: BuildUnlockOptions
): {
  scriptSigHex: string
  scriptSigAsm: string
  stackDescription: string[]
  witnessItemsHex: string[]
  leafScriptHex?: string
  controlBlockHex?: string
  isTaprootScriptPath: boolean
  taprootScriptPathAppended: boolean
} {
  const parts: Buffer[] = []
  const stackDescription: string[] = []
  const witnessItemsHex: string[] = []
  let hasExplicitControlBlock = false

  for (const item of items) {
    const val = (item.value || '').trim()
    if (item.type === 'branch_bool') {
      const isTrue = val === 'true' || val === '1' || val.toUpperCase() === 'TRUE' || val.toUpperCase() === 'IF'
      parts.push(Buffer.from([isTrue ? OPCODES.OP_1 : OPCODES.OP_0]))
      witnessItemsHex.push(isTrue ? '01' : '')
      stackDescription.push(isTrue ? 'OP_1 (Select IF / TRUE Branch)' : 'OP_0 (Select ELSE / FALSE Branch)')
    } else if (item.type === 'number') {
      const n = getIntFromVal(val) ?? 0n
      parts.push(pushInt64(n))
      witnessItemsHex.push(serializeScriptNum(n).toString('hex'))
      stackDescription.push(`Number: ${n.toString()}`)
    } else if (item.type === 'preimage_text') {
      const buf = Buffer.from(val, 'utf8')
      parts.push(pushData(buf))
      witnessItemsHex.push(buf.toString('hex'))
      stackDescription.push(`Preimage (UTF-8 "${val}" → Hash160: ${hash160(buf).toString('hex')})`)
    } else {
      if (item.type === 'control_block') {
        hasExplicitControlBlock = true
      }
      const hexClean = val.replace(/^0x/i, '')
      const buf = isHex(hexClean) ? Buffer.from(hexClean, 'hex') : Buffer.from(val, 'utf8')
      parts.push(pushData(buf))
      witnessItemsHex.push(buf.toString('hex'))
      stackDescription.push(`${item.type.toUpperCase()} (${buf.length} bytes)`)
    }
  }

  let finalLeafHex: string | undefined
  let finalControlHex: string | undefined
  const cleanLeaf = (options?.leafScriptHex || '').trim().replace(/^0x/i, '')

  if (options?.appendTaprootScriptPath && cleanLeaf && isHex(cleanLeaf) && !hasExplicitControlBlock) {
    const leafBuf = Buffer.from(cleanLeaf, 'hex')
    const taproot = compileScriptToTaproot(
      leafBuf,
      options.internalPubkeyHex || DEFAULT_TAPROOT_INTERNAL_KEY,
      options.network || 'testnet'
    )
    const cleanCtrl = (options.controlBlockHex || '').trim().replace(/^0x/i, '')
    const ctrlHex = cleanCtrl && isHex(cleanCtrl) ? cleanCtrl.toLowerCase() : taproot.controlBlock.toLowerCase()
    const ctrlBuf = Buffer.from(ctrlHex, 'hex')

    parts.push(pushData(leafBuf))
    parts.push(pushData(ctrlBuf))
    witnessItemsHex.push(cleanLeaf.toLowerCase(), ctrlHex)
    stackDescription.push(`TAPROOT LEAF_SCRIPT (${leafBuf.length} bytes)`)
    stackDescription.push(`TAPROOT CONTROL_BLOCK (${ctrlBuf.length} bytes — 0x${ctrlHex.slice(0, 2)})`)

    finalLeafHex = cleanLeaf.toLowerCase()
    finalControlHex = ctrlHex
  }

  const fullBuf = Buffer.concat(parts)
  const hex = fullBuf.toString('hex')
  return {
    scriptSigHex: hex,
    scriptSigAsm: scriptToAsm(hex),
    stackDescription,
    witnessItemsHex,
    leafScriptHex: finalLeafHex,
    controlBlockHex: finalControlHex,
    isTaprootScriptPath: Boolean(finalLeafHex && finalControlHex),
    taprootScriptPathAppended: Boolean(finalLeafHex && finalControlHex)
  }
}

export function decodeWifOrPrivKey(wifOrHex: string): {
  valid: boolean
  privateKeyHex: string
  publicKeyCompressed: string
  error?: string
} {
  const cleaned = (wifOrHex || '').trim().replace(/^0x/i, '')
  if (!cleaned) {
    return { valid: false, privateKeyHex: '', publicKeyCompressed: '', error: 'Empty private key' }
  }

  let body: Buffer | null = null
  let privBuf: Buffer | null = null
  try {
    if (isHex(cleaned) && cleaned.length === 64) {
      privBuf = Buffer.from(cleaned, 'hex')
    } else {
      body = base58CheckDecode(cleaned)
      if (body && (body.length === 33 || (body.length === 34 && body[33] === 0x01))) {
        privBuf = body.subarray(1, 33)
      }
    }

    if (!privBuf || privBuf.length !== 32) {
      return {
        valid: false,
        privateKeyHex: '',
        publicKeyCompressed: '',
        error: 'Invalid WIF or 64-char hex private key'
      }
    }

    if (!secp256k1.utils.isValidPrivateKey(privBuf)) {
      return {
        valid: false,
        privateKeyHex: '',
        publicKeyCompressed: '',
        error: 'Private key scalar out of secp256k1 range'
      }
    }

    const privateKeyHex = privBuf.toString('hex')
    const pubCompressed = Buffer.from(secp256k1.getPublicKey(privBuf, true)).toString('hex').toLowerCase()
    return {
      valid: true,
      privateKeyHex,
      publicKeyCompressed: pubCompressed
    }
  } finally {
    if (privBuf) privBuf.fill(0)
    if (body) body.fill(0)
  }
}

export function isPayToAnchorScript(scriptOrHex: Buffer | string): boolean {
  if (Buffer.isBuffer(scriptOrHex)) {
    return (
      scriptOrHex.length === 4 &&
      scriptOrHex[0] === 0x51 &&
      scriptOrHex[1] === 0x02 &&
      scriptOrHex[2] === 0x4e &&
      scriptOrHex[3] === 0x73
    )
  }
  if (typeof scriptOrHex !== 'string') return false
  return scriptOrHex.trim().replace(/^0x/i, '').toLowerCase() === PAY_TO_ANCHOR_SCRIPT_HEX
}

export function addressToScriptPubKey(address: string): Buffer | null {
  const trimmed = (address || '').trim()
  if (!trimmed) return null

  const bech = decodeBech32mAddress(trimmed)
  if (bech) {
    if (bech.witnessVersion === 0 && (bech.program.length === 20 || bech.program.length === 32)) {
      return Buffer.concat([Buffer.from([OPCODES.OP_0, bech.program.length]), bech.program])
    }
    if (bech.witnessVersion === 1 && bech.program.length === 32) {
      return Buffer.concat([Buffer.from([OPCODES.OP_1, 0x20]), bech.program])
    }
  }

  const b58 = base58CheckDecode(trimmed)
  if (b58 && b58.length >= 21) {
    const hash20 = b58.subarray(b58.length - 20)
    const prefix = b58.subarray(0, b58.length - 20)
    // KristaTech P2SH prefixes: [16] (Mainnet) or [19] (Testnet/Regtest) or Bitcoin [5]/[196]
    if (prefix.length === 1 && (prefix[0] === 16 || prefix[0] === 19 || prefix[0] === 5 || prefix[0] === 196)) {
      return Buffer.concat([
        Buffer.from([OPCODES.OP_HASH160, 0x14]),
        hash20,
        Buffer.from([OPCODES.OP_EQUAL])
      ])
    }
    // P2PKH: OP_DUP OP_HASH160 <20-byte-hash> OP_EQUALVERIFY OP_CHECKSIG
    return Buffer.concat([
      Buffer.from([OPCODES.OP_DUP, OPCODES.OP_HASH160, 0x14]),
      hash20,
      Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG])
    ])
  }

  return null
}

function serializeSingleInputTx(params: {
  txid: string
  vout: number
  sequence: number
  scriptSigBuf: Buffer
  outputValueSats: bigint
  outputScriptPubKey: Buffer
  lockTime: number
  witnessItems?: Buffer[]
}): Buffer {
  const ver = Buffer.alloc(4)
  ver.writeInt32LE(1, 0)

  const prevHashLE = Buffer.from(params.txid, 'hex').reverse()
  const prevVout = Buffer.alloc(4)
  prevVout.writeUInt32LE(params.vout >>> 0, 0)

  const seqBuf = Buffer.alloc(4)
  seqBuf.writeUInt32LE(params.sequence >>> 0, 0)

  const valBuf = Buffer.alloc(8)
  valBuf.writeBigInt64LE(params.outputValueSats, 0)

  const safeLockTime = Math.min(4294967295, Math.max(0, Math.trunc(Number(params.lockTime) || 0)))
  const lockBuf = Buffer.alloc(4)
  lockBuf.writeUInt32LE(safeLockTime >>> 0, 0)

  const hasWitness = Boolean(params.witnessItems && params.witnessItems.length > 0)
  const effectiveScriptSig = hasWitness ? Buffer.alloc(0) : params.scriptSigBuf

  const chunks: Buffer[] = [ver]
  if (hasWitness) {
    chunks.push(Buffer.from([0x00, 0x01])) // BIP-144 SegWit marker=0x00, flag=0x01
  }
  chunks.push(
    Buffer.from([0x01]), // 1 input
    prevHashLE,
    prevVout,
    encodeCompactSize(effectiveScriptSig.length),
    effectiveScriptSig,
    seqBuf,
    Buffer.from([0x01]), // 1 output
    valBuf,
    encodeCompactSize(params.outputScriptPubKey.length),
    params.outputScriptPubKey
  )
  if (hasWitness && params.witnessItems) {
    chunks.push(encodeCompactSize(params.witnessItems.length))
    for (const wItem of params.witnessItems) {
      chunks.push(encodeCompactSize(wItem.length), wItem)
    }
  }
  chunks.push(lockBuf)

  return Buffer.concat(chunks)
}

export function serializeSingleInputWitnessTx(params: {
  txid: string
  vout: number
  sequence: number
  outputValueSats: bigint
  outputScriptPubKey: Buffer
  witnessItems: Buffer[]
  lockTime: number
}): Buffer {
  return serializeSingleInputTx({
    ...params,
    scriptSigBuf: Buffer.alloc(0)
  })
}

export interface TaprootSighashInput {
  txid: string
  vout: number
  sequence: number
  spentAmountSats: bigint | number
  spentScriptPubKey: Buffer
}

export interface TaprootSighashOutput {
  amountSats: bigint | number
  scriptPubKey: Buffer
}

/**
 * Computes Core BIP-341 Tapscript sighash matching SignatureHashTaproot(..., SIGVERSION_TAPSCRIPT, fStrictBip341=true)
 * in KristaTech-KRISTA/src/script/interpreter.cpp:1390-1520.
 */
export function computeTaprootSighash(params: {
  version?: number
  lockTime: number
  inputs: TaprootSighashInput[]
  outputs: TaprootSighashOutput[]
  inputIndex: number
  hashType?: number
  leafScript: Buffer
  leafVersion?: number
  codesepPos?: number
}): Buffer {
  const {
    version = 1,
    lockTime,
    inputs,
    outputs,
    inputIndex,
    hashType = 0x01,
    leafScript,
    leafVersion = 0xc0,
    codesepPos = 0xffffffff
  } = params

  if (!Number.isInteger(inputIndex) || inputIndex < 0 || inputIndex >= inputs.length) {
    throw new Error(`Taproot sighash inputIndex ${inputIndex} out of bounds`)
  }

  const sighashType = hashType & 0xff
  const baseType = sighashType & ~0x80
  if (
    sighashType !== 0x00 &&
    ((sighashType & ~(0x03 | 0x80)) !== 0 || (baseType !== 0x01 && baseType !== 0x02 && baseType !== 0x03))
  ) {
    throw new Error(`Invalid BIP-341 sighash type: 0x${sighashType.toString(16)}`)
  }

  const anyoneCanPay = (sighashType & 0x80) !== 0
  const outputType = sighashType === 0x00 ? 0x01 : sighashType & 0x1f

  const parts: Buffer[] = [Buffer.from([0x00, sighashType])]

  const verLock = Buffer.alloc(8)
  verLock.writeInt32LE(Math.trunc(version), 0)
  verLock.writeUInt32LE(Math.trunc(lockTime) >>> 0, 4)
  parts.push(verLock)

  if (!anyoneCanPay) {
    const prevoutsBuf = Buffer.concat(
      inputs.map(inp => {
        const b = Buffer.alloc(36)
        Buffer.from(inp.txid, 'hex').reverse().copy(b, 0)
        b.writeUInt32LE(inp.vout >>> 0, 32)
        return b
      })
    )
    parts.push(sha256(prevoutsBuf))

    const spentAmtsBuf = Buffer.concat(
      inputs.map(inp => {
        const b = Buffer.alloc(8)
        b.writeBigInt64LE(BigInt(inp.spentAmountSats), 0)
        return b
      })
    )
    parts.push(sha256(spentAmtsBuf))

    const spentScriptsBuf = Buffer.concat(
      inputs.map(inp => Buffer.concat([encodeCompactSize(inp.spentScriptPubKey.length), inp.spentScriptPubKey]))
    )
    parts.push(sha256(spentScriptsBuf))

    const seqsBuf = Buffer.concat(
      inputs.map(inp => {
        const b = Buffer.alloc(4)
        b.writeUInt32LE(inp.sequence >>> 0, 0)
        return b
      })
    )
    parts.push(sha256(seqsBuf))
  }

  if (outputType !== 0x02 && outputType !== 0x03) {
    const outputsBuf = Buffer.concat(
      outputs.map(out => {
        const amt = Buffer.alloc(8)
        amt.writeBigInt64LE(BigInt(out.amountSats), 0)
        return Buffer.concat([amt, encodeCompactSize(out.scriptPubKey.length), out.scriptPubKey])
      })
    )
    parts.push(sha256(outputsBuf))
  }

  // spend_type = 0x02 (SIGVERSION_TAPSCRIPT, no annex)
  parts.push(Buffer.from([0x02]))

  if (anyoneCanPay) {
    const inp = inputs[inputIndex]!
    const prevBuf = Buffer.alloc(36)
    Buffer.from(inp.txid, 'hex').reverse().copy(prevBuf, 0)
    prevBuf.writeUInt32LE(inp.vout >>> 0, 32)
    const amtBuf = Buffer.alloc(8)
    amtBuf.writeBigInt64LE(BigInt(inp.spentAmountSats), 0)
    const seqBuf = Buffer.alloc(4)
    seqBuf.writeUInt32LE(inp.sequence >>> 0, 0)
    parts.push(
      prevBuf,
      amtBuf,
      encodeCompactSize(inp.spentScriptPubKey.length),
      inp.spentScriptPubKey,
      seqBuf
    )
  } else {
    const nInBuf = Buffer.alloc(4)
    nInBuf.writeUInt32LE(inputIndex >>> 0, 0)
    parts.push(nInBuf)
  }

  if (outputType === 0x03) {
    if (inputIndex >= outputs.length) {
      throw new Error(`SIGHASH_SINGLE inputIndex ${inputIndex} >= outputs.length (${outputs.length})`)
    }
    const out = outputs[inputIndex]!
    const amt = Buffer.alloc(8)
    amt.writeBigInt64LE(BigInt(out.amountSats), 0)
    parts.push(sha256(Buffer.concat([amt, encodeCompactSize(out.scriptPubKey.length), out.scriptPubKey])))
  }

  const tapleafHash = taggedHash(
    'TapLeaf',
    Buffer.concat([Buffer.from([leafVersion & 0xfe]), encodeCompactSize(leafScript.length), leafScript])
  )
  const codesepBuf = Buffer.alloc(5)
  codesepBuf[0] = 0x00 // key_version = 0
  codesepBuf.writeUInt32LE(codesepPos >>> 0, 1)
  parts.push(tapleafHash, codesepBuf)

  return taggedHash('TapSighash', Buffer.concat(parts))
}

export function buildAndSignUnlockTransaction(params: {
  txid: string
  vout: number
  sequence?: number
  destinationAddress: string
  spendAmountKrista?: number
  spendAmount?: number
  inputAmountSats?: number | bigint
  prevScriptPubKeyHex?: string
  lockTime: number
  leafScriptHex: string
  stackItems: UnlockStackItem[]
  appendTaprootScriptPath?: boolean
  controlBlockHex?: string
  internalPubkeyHex?: string
  network?: NetworkType
  privateKeyWifOrHex?: string
  privateKeyWif?: string
  signatureScheme?: 'ecdsa' | 'schnorr'
}): {
  unlockData: ReturnType<typeof buildUnlockScriptSig>
  sighashHex: string
  signatureHex: string | null
  signerPubkey: string | null
  signingError: string | null
  unsignedRawTxHex: string
  signedRawTxHex: string
  computedTxid: string
  computedWtxid: string
  isSegWitWitness: boolean
  sigVersion: 'SIGVERSION_TAPSCRIPT' | 'SIGVERSION_BASE'
  inputAmountSats: string
  outputAmountSats: string
  prevScriptPubKeyHex: string
} {
  const cleanTxid = isValidTxid(params.txid)
    ? params.txid
    : '0000000000000000000000000000000000000000000000000000000000000000'
  const outScriptPubKey =
    addressToScriptPubKey(params.destinationAddress) ||
    Buffer.concat([
      Buffer.from([OPCODES.OP_1, 0x20]),
      Buffer.from(DEFAULT_TAPROOT_INTERNAL_KEY, 'hex')
    ])

  const DEFAULT_UNLOCK_FEE_SATS = 100_000n // 0.001 KRISTA
  const hasExplicitSpend = params.spendAmountKrista !== undefined || params.spendAmount !== undefined
  const rawAmount = params.spendAmountKrista ?? params.spendAmount ?? 0
  const hasExplicitInputSats =
    params.inputAmountSats !== undefined && params.inputAmountSats !== null && String(params.inputAmountSats).trim() !== ''
  const explicitInputSats = hasExplicitInputSats ? BigInt(params.inputAmountSats!) : null
  let outputValueSats: bigint
  if (!hasExplicitSpend && explicitInputSats !== null && explicitInputSats > 0n) {
    outputValueSats =
      explicitInputSats > DEFAULT_UNLOCK_FEE_SATS + 10_000n ? explicitInputSats - DEFAULT_UNLOCK_FEE_SATS : 10_000n
  } else {
    const netKrista = Math.max(0.0001, Number(rawAmount) - 0.001)
    outputValueSats = BigInt(Math.round(netKrista * 1e8))
  }
  const spentAmountSats = explicitInputSats !== null ? explicitInputSats : outputValueSats + DEFAULT_UNLOCK_FEE_SATS

  const safeLockTime = Math.min(4294967295, Math.max(0, Math.trunc(Number(params.lockTime) || 0)))
  const effectiveSequence =
    params.sequence !== undefined ? params.sequence : safeLockTime > 0 ? 4294967294 : 4294967295

  const cleanLeafHex = (params.leafScriptHex || '').trim().replace(/^0x/i, '')
  const scriptCodeBuf = cleanLeafHex && isHex(cleanLeafHex) ? Buffer.from(cleanLeafHex, 'hex') : Buffer.from([OPCODES.OP_1])

  const rawInternalHex = (params.internalPubkeyHex || '').trim().replace(/^0x/i, '').toLowerCase()
  const rawCtrlHex = (params.controlBlockHex || '').trim().replace(/^0x/i, '').toLowerCase()
  let effectiveInternalKey = DEFAULT_TAPROOT_INTERNAL_KEY
  if (isHex(rawInternalHex) && rawInternalHex.length === 64) {
    effectiveInternalKey = rawInternalHex
  } else if (isHex(rawInternalHex) && rawInternalHex.length === 66 && (rawInternalHex.startsWith('02') || rawInternalHex.startsWith('03'))) {
    effectiveInternalKey = rawInternalHex.slice(2)
  } else if (isHex(rawCtrlHex) && rawCtrlHex.length >= 66) {
    effectiveInternalKey = rawCtrlHex.slice(2, 66)
  }

  const isTaprootSpend = Boolean(params.appendTaprootScriptPath)
  const cleanPrevSpkHex = (params.prevScriptPubKeyHex || '').trim().replace(/^0x/i, '').toLowerCase()
  let prevScriptPubKeyBuf: Buffer
  if (cleanPrevSpkHex && isHex(cleanPrevSpkHex)) {
    prevScriptPubKeyBuf = Buffer.from(cleanPrevSpkHex, 'hex')
  } else if (isTaprootSpend) {
    const tapInfo = compileScriptToTaproot(scriptCodeBuf, effectiveInternalKey, params.network || 'testnet')
    prevScriptPubKeyBuf = Buffer.from(tapInfo.scriptPubKey, 'hex')
  } else {
    prevScriptPubKeyBuf = Buffer.concat([
      Buffer.from([OPCODES.OP_HASH160, 0x14]),
      hash160(scriptCodeBuf),
      Buffer.from([OPCODES.OP_EQUAL])
    ])
  }

  const useSchnorr = isTaprootSpend && params.signatureScheme === 'schnorr'
  let sighashBuf: Buffer
  if (isTaprootSpend) {
    // BIP-341 Tapscript sighash (Core v2.6.0.0 SIGVERSION_TAPSCRIPT / Native SegWit Witness)
    sighashBuf = computeTaprootSighash({
      version: 1,
      lockTime: safeLockTime,
      inputs: [
        {
          txid: cleanTxid,
          vout: params.vout,
          sequence: effectiveSequence,
          spentAmountSats,
          spentScriptPubKey: prevScriptPubKeyBuf
        }
      ],
      outputs: [
        {
          amountSats: outputValueSats,
          scriptPubKey: outScriptPubKey
        }
      ],
      inputIndex: 0,
      hashType: useSchnorr ? 0x00 : 0x01,
      leafScript: scriptCodeBuf
    })
  } else {
    // Legacy P2SH SIGVERSION_BASE double-SHA256 SIGHASH_ALL (0x01) against scriptCode (redeemScript)
    const txForSig = serializeSingleInputTx({
      txid: cleanTxid,
      vout: params.vout,
      sequence: effectiveSequence,
      scriptSigBuf: scriptCodeBuf,
      outputValueSats,
      outputScriptPubKey: outScriptPubKey,
      lockTime: safeLockTime
    })
    const hashTypeBuf = Buffer.alloc(4)
    hashTypeBuf.writeUInt32LE(1, 0) // SIGHASH_ALL = 1
    sighashBuf = hash256(Buffer.concat([txForSig, hashTypeBuf]))
  }
  const sighashHex = sighashBuf.toString('hex')

  let signatureHex: string | null = null
  let signerPubkey: string | null = null
  let signingError: string | null = null
  const effectiveItems: UnlockStackItem[] = params.stackItems.map(item => ({ ...item }))

  const rawKeyInput = (params.privateKeyWifOrHex ?? params.privateKeyWif ?? '').trim()
  if (rawKeyInput) {
    const decodedKey = decodeWifOrPrivKey(rawKeyInput)
    if (decodedKey.valid) {
      const privBytes = Buffer.from(decodedKey.privateKeyHex, 'hex')
      try {
        if (useSchnorr) {
          const schnorrSig = schnorr.sign(sighashBuf, privBytes)
          signatureHex = Buffer.from(schnorrSig).toString('hex')
          signerPubkey = decodedKey.publicKeyCompressed.slice(2)
        } else {
          const sigObj = secp256k1.sign(sighashBuf, privBytes, { lowS: true })
          const derBytes = sigObj.toDERRawBytes()
          const sigWithHashType = Buffer.concat([Buffer.from(derBytes), Buffer.from([0x01])])
          signatureHex = sigWithHashType.toString('hex')
          signerPubkey = decodedKey.publicKeyCompressed
        }

        // Inject computed signature into stackItems
        const sigIdx = effectiveItems.findIndex(i => i.type === 'signature')
        if (sigIdx !== -1) {
          effectiveItems[sigIdx]!.value = signatureHex
        } else {
          effectiveItems.unshift({ type: 'signature', value: signatureHex })
        }
        // If P2PKH / Miner Lock needs a pubkey item and one exists, update it with signer's pubkey
        const pkIdx = effectiveItems.findIndex(i => i.type === 'pubkey')
        if (pkIdx !== -1 && signerPubkey) {
          effectiveItems[pkIdx]!.value = signerPubkey
        }
      } finally {
        privBytes.fill(0)
      }
    } else {
      signingError = decodedKey.error || 'Geçersiz WIF / Özel Anahtar formatı'
    }
  }

  const unlockData = buildUnlockScriptSig(effectiveItems, {
    appendTaprootScriptPath: params.appendTaprootScriptPath,
    leafScriptHex: cleanLeafHex,
    controlBlockHex: params.controlBlockHex,
    internalPubkeyHex: effectiveInternalKey,
    network: params.network
  })

  const unsignedRawTxBuf = serializeSingleInputTx({
    txid: cleanTxid,
    vout: params.vout,
    sequence: effectiveSequence,
    scriptSigBuf: Buffer.alloc(0),
    outputValueSats,
    outputScriptPubKey: outScriptPubKey,
    lockTime: safeLockTime
  })

  let signedRawTxBuf: Buffer
  let computedTxid: string
  let computedWtxid: string
  let isSegWitWitness = false

  if (isTaprootSpend) {
    const witnessBuffers = unlockData.witnessItemsHex.map(h =>
      h ? Buffer.from(h, 'hex') : Buffer.alloc(0)
    )
    signedRawTxBuf = serializeSingleInputWitnessTx({
      txid: cleanTxid,
      vout: params.vout,
      sequence: effectiveSequence,
      outputValueSats,
      outputScriptPubKey: outScriptPubKey,
      witnessItems: witnessBuffers,
      lockTime: safeLockTime
    })
    // BIP-141: SegWit txid commits only to non-witness fields (scriptSig is empty); wtxid includes marker/flag/witness.
    computedTxid = hash256(unsignedRawTxBuf).reverse().toString('hex')
    computedWtxid = hash256(signedRawTxBuf).reverse().toString('hex')
    isSegWitWitness = true
  } else {
    signedRawTxBuf = serializeSingleInputTx({
      txid: cleanTxid,
      vout: params.vout,
      sequence: effectiveSequence,
      scriptSigBuf: Buffer.from(unlockData.scriptSigHex, 'hex'),
      outputValueSats,
      outputScriptPubKey: outScriptPubKey,
      lockTime: safeLockTime
    })
    computedTxid = hash256(signedRawTxBuf).reverse().toString('hex')
    computedWtxid = computedTxid
  }

  return {
    unlockData,
    sighashHex,
    signatureHex,
    signerPubkey,
    signingError,
    unsignedRawTxHex: unsignedRawTxBuf.toString('hex'),
    signedRawTxHex: signedRawTxBuf.toString('hex'),
    computedTxid,
    computedWtxid,
    isSegWitWitness,
    sigVersion: isTaprootSpend ? 'SIGVERSION_TAPSCRIPT' : 'SIGVERSION_BASE',
    inputAmountSats: spentAmountSats.toString(),
    outputAmountSats: outputValueSats.toString(),
    prevScriptPubKeyHex: prevScriptPubKeyBuf.toString('hex')
  }
}
