import {
  decompileMescal,
  computeP2shAddress,
  compileScriptToTaproot,
  DEFAULT_TAPROOT_INTERNAL_KEY,
  isHex
} from '../utils/mescal'
import { callRpcSafe, type NetworkType } from '../utils/rpc'
import { logStudioActivity } from '../utils/store'

export default defineEventHandler(async event => {
  const body = await readBody(event)
  const scriptHex = String(body?.scriptHex || '').trim().replace(/^0x/i, '')
  const network: NetworkType =
    body?.network === 'mainnet' ? 'mainnet' : body?.network === 'regtest' ? 'regtest' : 'testnet'

  const local = decompileMescal(scriptHex)
  if (!local.valid) {
    return {
      ...local,
      rpcVerified: false
    }
  }

  const buf = Buffer.from(local.scriptHex, 'hex')
  const p2shAddress = computeP2shAddress(buf, network)
  const taproot = compileScriptToTaproot(buf, DEFAULT_TAPROOT_INTERNAL_KEY, network)

  let rpcVerified = false
  if (isHex(local.scriptHex)) {
    const rpcRes = await callRpcSafe('decompilemescal', [local.scriptHex], network)
    if (rpcRes.ok && rpcRes.result) {
      rpcVerified = true
    }
  }

  logStudioActivity({
    type: 'decompile',
    title: `On-Chain CScript Çözümlendi (${local.byteSize} Bayt)`,
    network,
    scriptHex: local.scriptHex
  })

  return {
    ...local,
    p2shAddress,
    taproot,
    rpcVerified
  }
})
