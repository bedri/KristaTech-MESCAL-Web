import {
  compileMescal,
  decompileMescal,
  computeP2shAddress,
  compileScriptToTaproot,
  DEFAULT_TAPROOT_INTERNAL_KEY,
  isHex
} from '../utils/mescal'
import { callRpcSafe, getNodeTelemetry, type NetworkType } from '../utils/rpc'
import { getTrackedContracts } from '../utils/store'

function deriveInspectTaproot(decompiled: ReturnType<typeof decompileMescal>, scriptBuf: Buffer, network: NetworkType) {
  if (decompiled.valid && decompiled.contract) {
    const compiled = compileMescal(decompiled.contract, network, DEFAULT_TAPROOT_INTERNAL_KEY)
    if (compiled.valid) {
      return compiled.taproot
    }
  }
  return compileScriptToTaproot(scriptBuf, DEFAULT_TAPROOT_INTERNAL_KEY, network)
}

export default defineEventHandler(async event => {
  const body = event.method === 'POST' ? await readBody(event) : getQuery(event)
  const rawQuery = String(body?.query || '').trim()
  const network: NetworkType =
    body?.network === 'testnet' ? 'testnet' : body?.network === 'regtest' ? 'regtest' : 'mainnet'

  if (!rawQuery) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Sorgulanacak TXID, Kontrat ID, Adres veya Script Hex girilmelidir.'
    })
  }

  const telemetry = await getNodeTelemetry(network)
  const currentUnixTime = Math.floor(Date.now() / 1000)
  const currentBlockHeight = telemetry.blocks || 0

  const trackedList = getTrackedContracts(network)

  // 1. Check if query matches a tracked contract by ID, TXID, P2TR address, P2SH address, or scriptHex
  let queryTxid = rawQuery
  let queryVout: number | undefined
  if (rawQuery.includes(':')) {
    const parts = rawQuery.split(':')
    queryTxid = parts[0]!.trim()
    queryVout = Number(parts[1])
  }

  const matchedTracked = trackedList.find(
    c =>
      c.id.toLowerCase() === rawQuery.toLowerCase() ||
      (c.txid && c.txid.toLowerCase() === queryTxid.toLowerCase()) ||
      c.taproot.address.toLowerCase() === rawQuery.toLowerCase() ||
      c.p2shAddress.toLowerCase() === rawQuery.toLowerCase() ||
      c.scriptHex.toLowerCase() === rawQuery.toLowerCase()
  )

  // 2. If query is a 64-char TXID and RPC is online, query getrawtransaction & gettxout
  if (isHex(queryTxid) && queryTxid.length === 64 && telemetry.online) {
    const txRes = await callRpcSafe<any>('getrawtransaction', [queryTxid, 1], network)
    if (txRes.ok && txRes.result && Array.isArray(txRes.result.vout)) {
      const vouts = txRes.result.vout
      let targetVout = queryVout !== undefined ? vouts[queryVout] : null

      if (!targetVout) {
        // Find first output that decompiles as MESCAL or matches tracked contract
        for (const v of vouts) {
          const hex = v?.scriptPubKey?.hex
          if (hex && decompileMescal(hex).valid) {
            targetVout = v
            break
          }
        }
        if (!targetVout && vouts.length > 0) {
          targetVout = vouts[0]
        }
      }

      if (targetVout) {
        const voutIdx = targetVout.n ?? 0
        const utxoRes = await callRpcSafe<any>('gettxout', [queryTxid, voutIdx, true], network)
        const isUnspent = Boolean(utxoRes.ok && utxoRes.result)
        const outScriptHex = matchedTracked?.scriptHex || targetVout?.scriptPubKey?.hex || ''
        const decompiled = decompileMescal(outScriptHex)

        if (decompiled.valid) {
          const scriptBuf = Buffer.from(decompiled.scriptHex, 'hex')
          return {
            found: true,
            telemetryOnline: telemetry.online,
            source: 'onchain-rpc',
            txid: queryTxid,
            vout: voutIdx,
            amountKrista: Number(targetVout.value ?? matchedTracked?.amountKrista ?? 0),
            confirmations: Number(txRes.result.confirmations ?? 0),
            unspent: isUnspent,
            title: matchedTracked?.title || `On-Chain MESCAL Kontratı (${queryTxid.slice(0, 10)}...:${voutIdx})`,
            category: matchedTracked?.category || 'custom',
            notes: matchedTracked?.notes || '',
            decompiled,
            p2shAddress: computeP2shAddress(scriptBuf, network),
            taproot: deriveInspectTaproot(decompiled, scriptBuf, network),
            lockStatus: evaluateLockStatus(decompiled.summary, currentBlockHeight, currentUnixTime)
          }
        }
      }
    }
  }

  // 3. If matched in tracked contracts registry
  if (matchedTracked) {
    const decompiled = decompileMescal(matchedTracked.scriptHex)
    return {
      found: true,
      telemetryOnline: telemetry.online,
      source: 'registry',
      contractId: matchedTracked.id,
      txid: matchedTracked.txid || null,
      vout: matchedTracked.vout ?? 0,
      amountKrista: matchedTracked.amountKrista,
      confirmations: telemetry.online ? 12 : 0,
      unspent: matchedTracked.status !== 'spent',
      title: matchedTracked.title,
      category: matchedTracked.category,
      notes: matchedTracked.notes || '',
      decompiled,
      p2shAddress: matchedTracked.p2shAddress,
      taproot: matchedTracked.taproot,
      lockStatus: evaluateLockStatus(matchedTracked.summary, currentBlockHeight, currentUnixTime)
    }
  }

  // 4. Otherwise treat rawQuery as raw scriptPubKey Hex and decompile directly
  const cleanedHex = rawQuery.replace(/^0x/i, '')
  if (isHex(cleanedHex)) {
    const decompiled = decompileMescal(cleanedHex)
    if (decompiled.valid) {
      const scriptBuf = Buffer.from(decompiled.scriptHex, 'hex')
      return {
        found: true,
        telemetryOnline: telemetry.online,
        source: 'raw-script',
        txid: null,
        vout: 0,
        amountKrista: 0,
        confirmations: 0,
        unspent: true,
        title: 'Ham CScript / MESCAL Çıktısı',
        category: 'custom',
        notes: 'Doğrudan CScript Hex üzerinden çözümlendi',
        decompiled,
        p2shAddress: computeP2shAddress(scriptBuf, network),
        taproot: deriveInspectTaproot(decompiled, scriptBuf, network),
        lockStatus: evaluateLockStatus(decompiled.summary, currentBlockHeight, currentUnixTime)
      }
    }
  }

  return {
    found: false,
    telemetryOnline: telemetry.online,
    error:
      'Girilen TXID, Kontrat Adresi veya Script Hex için geçerli bir MESCAL kontratı bulunamadı. Lütfen geçerli bir CScript Hex, Taproot/P2SH adresi veya kayıtlı Kontrat TXID girin.'
  }
})

function evaluateLockStatus(
  summary: any,
  currentBlockHeight: number,
  currentUnixTime: number
) {
  const locks = Array.isArray(summary?.lockTimes) ? summary.lockTimes : []
  if (locks.length === 0) {
    return {
      hasLock: false,
      isMature: true,
      currentBlockHeight,
      currentUnixTime,
      details: []
    }
  }

  const details = locks.map((l: { value: number; mode: 'block' | 'timestamp' }) => {
    if (l.mode === 'block') {
      const remainingBlocks = Math.max(0, l.value - currentBlockHeight)
      return {
        mode: 'block',
        target: l.value,
        current: currentBlockHeight,
        isMature: currentBlockHeight >= l.value,
        remainingBlocks,
        formattedTarget: `Blok #${l.value.toLocaleString('tr-TR')}`
      }
    } else {
      const remainingSeconds = Math.max(0, l.value - currentUnixTime)
      const remainingDays = Math.ceil(remainingSeconds / 86400)
      return {
        mode: 'timestamp',
        target: l.value,
        current: currentUnixTime,
        isMature: currentUnixTime >= l.value,
        remainingSeconds,
        remainingDays,
        formattedTarget: new Date(l.value * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
      }
    }
  })

  return {
    hasLock: true,
    isMature: details.every((d: any) => d.isMature),
    currentBlockHeight,
    currentUnixTime,
    details
  }
}
