import { compileMescal, DEFAULT_TAPROOT_INTERNAL_KEY } from '../utils/mescal'
import { callRpcSafe, type NetworkType } from '../utils/rpc'
import { logStudioActivity } from '../utils/store'

export default defineEventHandler(async event => {
  const body = await readBody(event)
  const input = body?.input ?? ''
  const network: NetworkType =
    body?.network === 'mainnet' ? 'mainnet' : body?.network === 'regtest' ? 'regtest' : 'testnet'
  const internalPubkey = String(body?.internalPubkey || DEFAULT_TAPROOT_INTERNAL_KEY).trim()

  const localResult = compileMescal(input, network, internalPubkey)
  if (!localResult.valid) {
    return {
      ...localResult,
      rpcVerified: false,
      cliCommands: null
    }
  }

  const jsonCompact = JSON.stringify(localResult.normalizedJson)
  let rpcVerified = false
  let rpcTaprootAddress: string | null = null
  let rpcTaprootError: string | null = null

  // Attempt live RPC verification if KristaTech daemon is online
  const rpcCompile = await callRpcSafe<string | { hex?: string; asm?: string }>('compilemescal', [jsonCompact], network)
  if (rpcCompile.ok && rpcCompile.result) {
    const remoteHex =
      typeof rpcCompile.result === 'string'
        ? rpcCompile.result.trim()
        : String(rpcCompile.result.hex || '').trim()
    if (remoteHex) {
      rpcVerified = remoteHex.toLowerCase() === localResult.scriptHex.toLowerCase()
    }
  }

  if (localResult.taproot.spendable) {
    const rpcTaproot = await callRpcSafe<{
      address: string
      scriptPubKey: string
      merkleRoot?: string
      leafScript?: string
      controlBlock?: string
      merkle_root?: string
      leaf_script?: string
      control_block?: string
    }>('compilemescaltotaproot', [jsonCompact, localResult.taproot.internalPubkey], network)

    if (rpcTaproot.ok && rpcTaproot.result?.address) {
      rpcTaprootAddress = rpcTaproot.result.address
      const remoteLeaf = rpcTaproot.result.leafScript || rpcTaproot.result.leaf_script
      if (!rpcVerified && remoteLeaf) {
        rpcVerified = remoteLeaf.toLowerCase() === localResult.taproot.leafScript.toLowerCase()
      }
    } else if (!rpcTaproot.ok && rpcTaproot.error) {
      rpcTaprootError = rpcTaproot.error
    }
  } else {
    rpcTaprootError = localResult.taproot.unsupportedReason || null
  }

  const netFlag = network === 'testnet' ? '-testnet ' : network === 'regtest' ? '-regtest ' : ''
  const escapedJson = jsonCompact.replace(/'/g, "'\\''")

  const cliCommands: Record<string, string> = {
    compileMescal: `kristatech-cli ${netFlag}compilemescal '${escapedJson}'`,
    decompileMescal: `kristatech-cli ${netFlag}decompilemescal "${localResult.scriptHex}"`,
    fundP2sh: `kristatech-cli ${netFlag}sendtoaddress "${localResult.p2shAddress}" 100.0`
  }
  if (localResult.taproot.spendable) {
    cliCommands.compileTaproot = `kristatech-cli ${netFlag}compilemescaltotaproot '${escapedJson}' "${localResult.taproot.internalPubkey}"`
    cliCommands.fundTaproot = `kristatech-cli ${netFlag}sendtoaddress "${localResult.taproot.address}" 100.0`
  }

  if (body?.logActivity) {
    logStudioActivity({
      type: 'compile',
      title: `Kontrat Derlendi: ${localResult.contractName} (${localResult.byteSize} Bayt)`,
      network,
      scriptHex: localResult.scriptHex
    })
  }

  return {
    ...localResult,
    rpcVerified,
    rpcTaprootAddress,
    rpcTaprootError,
    cliCommands
  }
})
