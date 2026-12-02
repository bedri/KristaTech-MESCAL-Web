import {
  compileMescal,
  buildUnlockScriptSig,
  buildAndSignUnlockTransaction,
  DEFAULT_TAPROOT_INTERNAL_KEY,
  isHex,
  isValidTxid,
  isValidKristaAddress,
  escapeShellSingleQuote,
  type UnlockStackItem
} from '../utils/mescal'
import {
  getTrackedContracts,
  saveTrackedContract,
  updateContractStatus,
  getStudioActivities,
  logStudioActivity
} from '../utils/store'
import { callRpcSafe, type NetworkType } from '../utils/rpc'

function isRpcBroadcastAllowed(): boolean {
  const cfg: Record<string, any> =
    typeof useRuntimeConfig === 'function' ? useRuntimeConfig() : {}
  return Boolean(
    cfg.allowRpcBroadcast === true ||
    cfg.allowRpcBroadcast === 'true' ||
    process.env.NUXT_ALLOW_RPC_BROADCAST === 'true'
  )
}

function satsStrToKristaNumber(satsStr: string): number {
  const sats = BigInt(satsStr || '0')
  const whole = sats / 100_000_000n
  const frac = sats % 100_000_000n
  return Number(`${whole}.${frac.toString().padStart(8, '0')}`)
}

export default defineEventHandler(async event => {
  if (event.method === 'GET') {
    const query = getQuery(event)
    const network: NetworkType =
      query.network === 'mainnet' ? 'mainnet' : query.network === 'regtest' ? 'regtest' : 'testnet'
    return {
      contracts: getTrackedContracts(network),
      activities: getStudioActivities()
    }
  }

  const body = await readBody(event)
  const action = String(body?.action || 'save')
  const network: NetworkType =
    body?.network === 'mainnet' ? 'mainnet' : body?.network === 'regtest' ? 'regtest' : 'testnet'

  if (action === 'save') {
    const title = String(body?.title || 'Yeni MESCAL Kontratı').trim().slice(0, 160)
    const input = body?.mescalJson || body?.input
    const internalPubkey = String(body?.internalPubkey || DEFAULT_TAPROOT_INTERNAL_KEY)
    const compiled = compileMescal(input, network, internalPubkey)

    if (!compiled.valid) {
      throw createError({
        statusCode: 400,
        statusMessage: compiled.error || 'Kontrat derlenemedi'
      })
    }

    const rawAmount = Number(body?.amountKrista ?? 100)
    const amountKrista = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 100
    const rawVout = Number(body?.vout ?? 0)
    const vout = Number.isInteger(rawVout) && rawVout >= 0 && rawVout <= 10000 ? rawVout : 0

    let txid = body?.txid ? String(body.txid).trim() : undefined
    if (txid && !isValidTxid(txid)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Geçersiz TXID formatı (64 karakterlik hex olmalıdır)'
      })
    }

    let status: 'ready' | 'funded' | 'timelocked' | 'spent' = compiled.summary.hasTimeLock
      ? 'timelocked'
      : 'ready'

    // If user requested live RPC funding to the Taproot or P2SH contract address
    if (body?.fundViaRpc && isRpcBroadcastAllowed()) {
      const targetAddr =
        body?.useP2sh || !compiled.taproot.spendable ? compiled.p2shAddress : compiled.taproot.address
      const sendRes = await callRpcSafe<string>('sendtoaddress', [targetAddr, amountKrista], network)
      if (sendRes.ok && sendRes.result && isValidTxid(sendRes.result)) {
        txid = sendRes.result
        status = 'funded'
      }
    }

    const saved = saveTrackedContract({
      title,
      templateId: body?.templateId ? String(body.templateId).slice(0, 80) : undefined,
      category: String(body?.category || 'custom').slice(0, 40),
      network,
      status,
      txid,
      vout,
      amountKrista,
      scriptHex: compiled.scriptHex,
      asm: compiled.asm,
      p2shAddress: compiled.p2shAddress,
      taproot: compiled.taproot,
      mescalJson: compiled.normalizedJson,
      yaml: compiled.yaml,
      summary: compiled.summary,
      notes: body?.notes ? String(body.notes).slice(0, 500) : undefined
    })

    return {
      ok: true,
      contract: saved
    }
  }

  if (action === 'unlock') {
    const contractId = String(body?.contractId || '').trim()
    const rawTxid = String(body?.txid || '0000000000000000000000000000000000000000000000000000000000000000').trim()
    const txid = isValidTxid(rawTxid)
      ? rawTxid
      : '0000000000000000000000000000000000000000000000000000000000000000'

    const rawVout = Number(body?.vout ?? 0)
    const vout = Number.isInteger(rawVout) && rawVout >= 0 && rawVout <= 10000 ? rawVout : 0

    const rawDest = String(body?.destinationAddress || '').trim()
    if (rawDest && !isValidKristaAddress(rawDest)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Geçersiz hedef Krista adresi formatı'
      })
    }
    const destinationAddress = rawDest

    const rawSpendAmount = Number(body?.spendAmount || 0)
    const spendAmount = Number.isFinite(rawSpendAmount) && rawSpendAmount >= 0 ? rawSpendAmount : 0

    let inputAmountSats: bigint | undefined
    if (
      body?.inputAmountSats !== undefined &&
      body?.inputAmountSats !== null &&
      String(body.inputAmountSats).trim() !== ''
    ) {
      const rawSatsStr = String(body.inputAmountSats).trim()
      if (!/^\d+$/.test(rawSatsStr)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Geçersiz inputAmountSats değeri (negatif olmayan tam satoshi olmalıdır)'
        })
      }
      inputAmountSats = BigInt(rawSatsStr)
    }

    const rawLockTime = Number(body?.lockTime || 0)
    const lockTime =
      Number.isInteger(rawLockTime) && rawLockTime >= 0 && rawLockTime <= 4294967295 ? rawLockTime : 0

    const rawScriptHex = String(body?.scriptHex || '').trim().replace(/^0x/i, '')
    const cleanScriptHex = rawScriptHex && isHex(rawScriptHex) ? rawScriptHex : ''

    const rawPrevScriptPubKeyHex = String(body?.prevScriptPubKeyHex || '').trim().replace(/^0x/i, '')
    const cleanPrevScriptPubKeyHex =
      rawPrevScriptPubKeyHex && isHex(rawPrevScriptPubKeyHex) ? rawPrevScriptPubKeyHex : ''

    const rawControlBlockHex = String(body?.controlBlockHex || '').trim().replace(/^0x/i, '')
    const cleanControlBlockHex = rawControlBlockHex && isHex(rawControlBlockHex) ? rawControlBlockHex : ''

    const rawInternalPubkeyHex = String(body?.internalPubkeyHex || DEFAULT_TAPROOT_INTERNAL_KEY).trim().replace(/^0x/i, '')
    const cleanInternalPubkeyHex = rawInternalPubkeyHex && isHex(rawInternalPubkeyHex) ? rawInternalPubkeyHex : DEFAULT_TAPROOT_INTERNAL_KEY

    const appendTaprootScriptPath = body?.appendTaprootScriptPath !== false
    const privateKeyWif = String(body?.privateKeyWif || '').trim()
    const signatureScheme = body?.signatureScheme === 'schnorr' ? 'schnorr' : 'ecdsa'

    const stackItems: UnlockStackItem[] = Array.isArray(body?.stackItems)
      ? body.stackItems.slice(0, 64)
      : []

    const signedResult = buildAndSignUnlockTransaction({
      txid,
      vout,
      destinationAddress,
      spendAmount,
      inputAmountSats,
      prevScriptPubKeyHex: cleanPrevScriptPubKeyHex || undefined,
      lockTime,
      leafScriptHex: cleanScriptHex,
      controlBlockHex: cleanControlBlockHex,
      internalPubkeyHex: cleanInternalPubkeyHex,
      appendTaprootScriptPath,
      privateKeyWif,
      signatureScheme,
      stackItems,
      network
    })

    const unlockData = signedResult.unlockData
    const netFlag = network === 'testnet' ? '-testnet ' : network === 'regtest' ? '-regtest ' : ''
    const sequence = lockTime > 0 ? 4294967294 : 4294967295 // 0xfffffffe enables nLockTime
    const prevTxAmountKrista = satsStrToKristaNumber(signedResult.inputAmountSats)
    const outputAmountKrista = satsStrToKristaNumber(signedResult.outputAmountSats)
    const effectivePrevScriptPubKey =
      cleanPrevScriptPubKeyHex || (cleanScriptHex ? signedResult.prevScriptPubKeyHex : '')

    const defaultPlaceholderAddr = network === 'mainnet' ? 'kt1p...' : network === 'regtest' ? 'ktrt1p...' : 'tk1p...'
    const inputsJson = JSON.stringify([{ txid, vout, sequence }])
    const outputsJson = JSON.stringify({
      [destinationAddress || defaultPlaceholderAddr]: outputAmountKrista
    })
    const prevTxEntry = effectivePrevScriptPubKey
      ? {
          txid,
          vout,
          scriptPubKey: effectivePrevScriptPubKey,
          ...(!appendTaprootScriptPath && cleanScriptHex ? { redeemScript: cleanScriptHex } : {}),
          amount: prevTxAmountKrista
        }
      : null
    const prevTxsJson = JSON.stringify(prevTxEntry ? [prevTxEntry] : [])

    let rpcRawTxHex: string | null = signedResult.signedRawTxHex || null
    let rpcBroadcastTxid: string | null = null
    let rpcError: string | null = signedResult.signingError || null

    if (body?.broadcastViaRpc) {
      if (!isRpcBroadcastAllowed()) {
        rpcError = 'Canlı RPC yayını güvenlik kilidi nedeniyle devre dışı (NUXT_ALLOW_RPC_BROADCAST=true gereklidir).'
      } else if (!destinationAddress || !isValidKristaAddress(destinationAddress)) {
        rpcError = 'Geçerli bir hedef Krista adresi girilmelidir.'
      } else if (!isValidTxid(rawTxid)) {
        rpcError = 'Geçerli bir 64 karakterlik fonlama TXID girilmelidir.'
      } else if (signedResult.signatureHex && signedResult.signedRawTxHex) {
        // Signed locally with WIF/Private Key + MESCAL branch witness + Taproot leafScript & controlBlock
        const sendRes = await callRpcSafe<string>('sendrawtransaction', [signedResult.signedRawTxHex], network)
        if (sendRes.ok && sendRes.result) {
          rpcBroadcastTxid = sendRes.result
          if (contractId) {
            updateContractStatus(contractId, 'spent', rpcBroadcastTxid)
          }
        } else {
          rpcError = sendRes.error || 'sendrawtransaction reddedildi'
        }
      } else {
        const createRes = await callRpcSafe<string>(
          'createrawtransaction',
          [
            [{ txid, vout, sequence }],
            { [destinationAddress]: outputAmountKrista },
            lockTime
          ],
          network
        )
        if (createRes.ok && createRes.result) {
          rpcRawTxHex = createRes.result
          const signParams: any[] = prevTxEntry
            ? [rpcRawTxHex, [prevTxEntry]]
            : [rpcRawTxHex]
          const signRes = await callRpcSafe<{ hex: string; complete: boolean }>(
            'signrawtransaction',
            signParams,
            network
          )
          const finalHex = signRes.ok && signRes.result?.hex ? signRes.result.hex : rpcRawTxHex
          const sendRes = await callRpcSafe<string>('sendrawtransaction', [finalHex], network)
          if (sendRes.ok && sendRes.result) {
            rpcBroadcastTxid = sendRes.result
            if (contractId) {
              updateContractStatus(contractId, 'spent', rpcBroadcastTxid)
            }
          } else {
            rpcError = sendRes.error || 'sendrawtransaction reddedildi'
          }
        } else {
          rpcError = createRes.error || 'createrawtransaction başarısız'
        }
      }
    }

    logStudioActivity({
      type: 'unlock',
      title: `Harcama / Kilit Açma Tanığı (Witness) Üretildi (${stackItems.length} Öğe${appendTaprootScriptPath ? ' + Taproot Script-Path' : ''})`,
      network,
      txid: rpcBroadcastTxid || signedResult.computedTxid || txid
    })

    return {
      ok: true,
      unlockData,
      lockTime,
      sequence,
      appendTaprootScriptPath,
      sigVersion: signedResult.sigVersion,
      inputAmountSats: signedResult.inputAmountSats,
      outputAmountSats: signedResult.outputAmountSats,
      prevScriptPubKeyHex: effectivePrevScriptPubKey,
      sighashHex: signedResult.sighashHex,
      signatureHex: signedResult.signatureHex,
      signerPubkey: signedResult.signerPubkey,
      signingError: signedResult.signingError,
      unsignedRawTxHex: signedResult.unsignedRawTxHex,
      signedRawTxHex: signedResult.signedRawTxHex,
      computedTxid: signedResult.computedTxid,
      computedWtxid: signedResult.computedWtxid,
      isSegWitWitness: signedResult.isSegWitWitness,
      rpcRawTxHex,
      rpcBroadcastTxid,
      rpcError,
      cliCommands: {
        createRawTx: `kristatech-cli ${netFlag}createrawtransaction '${escapeShellSingleQuote(inputsJson)}' '${escapeShellSingleQuote(outputsJson)}' ${lockTime}`,
        signRawTx: `kristatech-cli ${netFlag}signrawtransaction "<RAW_TX_HEX>" '${escapeShellSingleQuote(prevTxsJson)}'`,
        sendRawTx: `kristatech-cli ${netFlag}sendrawtransaction "${signedResult.signedRawTxHex || '<SIGNED_TX_HEX>'}"`
      }
    }
  }

  throw createError({
    statusCode: 400,
    statusMessage: `Unknown action: ${action}`
  })
})
