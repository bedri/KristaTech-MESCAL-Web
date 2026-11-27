import { request as httpRequest } from 'node:http'

export type KristaNetwork = 'testnet' | 'mainnet' | 'regtest'
export type NetworkType = KristaNetwork

export interface RpcConnectionConfig {
  host: string
  port: string
  user: string
  password: string
  isConfigured: boolean
}

export const KRISTA_CORE_SUBVERSION = '/KristaTech Core:1.5.9/'
export const KRISTA_PROTOCOL_VERSION = 70983

export interface NetworkUpgradeGate {
  name: string
  activationHeight: number
  status: 'active' | 'pending'
  info: string
}

export const KRISTA_CONSENSUS_UPGRADES_DEFAULT: Record<KristaNetwork, NetworkUpgradeGate[]> = {
  mainnet: [
    { name: 'Hardening v1', activationHeight: 1, status: 'active', info: 'Spork/LLMQ hardening & Taproot input spoofing protection' },
    { name: 'Hardening v2', activationHeight: 1, status: 'active', info: 'HashX11KVS Sybil PoW & Open PoW cap' },
    { name: 'Hardening v3', activationHeight: 1, status: 'active', info: 'Pre-seed LLMQ snapshot, KTDIP3 v2 BLS PoP, strict DER & BIP-341 Taproot sighash' },
    { name: 'Hardening v4', activationHeight: 1, status: 'active', info: 'BLS-pinned miner registrations (<48B> <96B> OP_2DROP), Model D threshold 8 & LLMQ 2/3 BFT (4/5–11/15)' },
    { name: 'DIP3', activationHeight: 1, status: 'active', info: 'KTDIP3 evodb Masternodes & Hot/Cold BLS separation' },
    { name: 'Fairness', activationHeight: 1, status: 'active', info: 'UPGRADE_FAIRNESS equal-pay, signer LLMQ, PoM 1.25x & PoL 3x' },
    { name: 'PoS', activationHeight: 200, status: 'pending', info: 'Proof-of-Stake block production' },
    { name: 'ADAM', activationHeight: 200, status: 'pending', info: 'ADAM cooperative validator consensus loop' },
    { name: 'ADAM Dual Track', activationHeight: 200, status: 'pending', info: 'Dual-Track validator quotas (7+1+3 bootstrap -> 8+2+3+2 Model D)' },
    { name: 'ADAM Open Entry', activationHeight: 2500, status: 'pending', info: 'Permanent 0-KRISTA Open-Entry validator admission' },
    { name: 'PoMBL', activationHeight: 4800, status: 'pending', info: 'Standard V12 multi-proof algorithm (4,080 permutations)' },
    { name: 'Model D', activationHeight: 5000, status: 'pending', info: 'Balanced Model D 5/10/60/25 splits (15 seats: 4.00%/seat) & 2/3 BFT LLMQ quorum (4/5–11/15)' },
    { name: 'ADAM v2', activationHeight: 5000, status: 'pending', info: 'ADAM puzzle difficulty shift V2 (nAdamDifficultyShiftV2 = 6)' },
    { name: 'Treasury Governance', activationHeight: 5000, status: 'pending', info: 'Developer Treasury governance spending activation' },
    { name: 'Stake Min Depth v2', activationHeight: 5001, status: 'pending', info: 'Minimum PoS stake depth increase to 600 blocks' }
  ],
  testnet: [
    { name: 'Hardening v1', activationHeight: 1, status: 'active', info: 'Spork/LLMQ hardening & Taproot input spoofing protection' },
    { name: 'Hardening v2', activationHeight: 1, status: 'active', info: 'HashX11KVS Sybil PoW & Open PoW cap' },
    { name: 'Hardening v3', activationHeight: 1, status: 'active', info: 'Pre-seed LLMQ snapshot, KTDIP3 v2 BLS PoP, strict DER & BIP-341 Taproot sighash' },
    { name: 'Hardening v4', activationHeight: 1, status: 'active', info: 'BLS-pinned miner registrations (<48B> <96B> OP_2DROP), Model D threshold 8 & LLMQ 2/3 BFT (4/5–11/15)' },
    { name: 'DIP3', activationHeight: 1, status: 'active', info: 'KTDIP3 evodb Masternodes & Hot/Cold BLS separation' },
    { name: 'Fairness', activationHeight: 1, status: 'active', info: 'UPGRADE_FAIRNESS equal-pay, signer LLMQ, PoM 1.25x & PoL 3x' },
    { name: 'ADAM Open Entry', activationHeight: 1, status: 'active', info: 'Permanent 0-KRISTA Open-Entry validator admission' },
    { name: 'PoS', activationHeight: 200, status: 'pending', info: 'Proof-of-Stake block production' },
    { name: 'ADAM', activationHeight: 200, status: 'pending', info: 'ADAM cooperative validator consensus loop' },
    { name: 'ADAM Dual Track', activationHeight: 200, status: 'pending', info: 'Dual-Track validator quotas (7+1+3 bootstrap -> 8+2+3+2 Model D)' },
    { name: 'Treasury Governance', activationHeight: 200, status: 'pending', info: 'Developer Treasury governance spending activation' },
    { name: 'PoMBL', activationHeight: 400, status: 'pending', info: 'Standard V12 multi-proof algorithm (4,080 permutations)' },
    { name: 'Model D', activationHeight: 500, status: 'pending', info: 'Balanced Model D 5/10/60/25 splits (15 seats: 4.00%/seat) & 2/3 BFT LLMQ quorum (4/5–11/15)' },
    { name: 'ADAM v2', activationHeight: 500, status: 'pending', info: 'ADAM puzzle difficulty shift V2 (nAdamDifficultyShiftV2 = 6)' },
    { name: 'Stake Min Depth v2', activationHeight: 5001, status: 'pending', info: 'Testnet Stake Min Depth V2 gate' }
  ],
  regtest: [
    { name: 'Hardening v1', activationHeight: 1, status: 'active', info: 'Spork/LLMQ hardening & Taproot input spoofing protection' },
    { name: 'Hardening v2', activationHeight: 1, status: 'active', info: 'HashX11KVS Sybil PoW & Open PoW cap' },
    { name: 'Hardening v3', activationHeight: 1, status: 'active', info: 'Pre-seed LLMQ snapshot, KTDIP3 v2 BLS PoP, strict DER & BIP-341 Taproot sighash' },
    { name: 'Hardening v4', activationHeight: 1, status: 'active', info: 'BLS-pinned miner registrations (<48B> <96B> OP_2DROP), Model D threshold 8 & LLMQ 2/3 BFT (4/5–11/15)' },
    { name: 'DIP3', activationHeight: 1, status: 'active', info: 'KTDIP3 evodb Masternodes & Hot/Cold BLS separation' },
    { name: 'Fairness', activationHeight: 1, status: 'active', info: 'UPGRADE_FAIRNESS equal-pay, signer LLMQ, PoM 1.25x & PoL 3x' },
    { name: 'ADAM Dual Track', activationHeight: 1, status: 'active', info: 'Dual-Track validator quotas (7+1+3 bootstrap -> 8+2+3+2 Model D)' },
    { name: 'ADAM Open Entry', activationHeight: 1, status: 'active', info: 'Permanent 0-KRISTA Open-Entry validator admission' },
    { name: 'Treasury Governance', activationHeight: 100, status: 'pending', info: 'Developer Treasury governance spending activation' },
    { name: 'ADAM', activationHeight: 200, status: 'pending', info: 'ADAM cooperative validator consensus loop' },
    { name: 'Model D', activationHeight: 200, status: 'pending', info: 'Balanced Model D 5/10/60/25 splits (15 seats: 4.00%/seat) & 2/3 BFT LLMQ quorum (4/5–11/15)' },
    { name: 'ADAM v2', activationHeight: 200, status: 'pending', info: 'ADAM puzzle difficulty shift V2 (nAdamDifficultyShiftV2 = 6)' },
    { name: 'PoS', activationHeight: 251, status: 'pending', info: 'Proof-of-Stake block production' },
    { name: 'PoMBL', activationHeight: 300, status: 'pending', info: 'Standard V12 multi-proof algorithm (4,080 permutations)' }
  ]
}

export const DEFAULT_KRISTA_RPC_PORTS: Record<KristaNetwork, string> = {
  mainnet: '27979',
  testnet: '27919',
  regtest: '27929'
}

export function getRpcConfig(network: KristaNetwork): RpcConnectionConfig {
  const config: Record<string, any> =
    typeof useRuntimeConfig === 'function' ? useRuntimeConfig() : {}

  const defaultHost = String(config.kristaRpcHost || process.env.NUXT_KRISTA_RPC_HOST || '127.0.0.1').trim()
  const sharedPort = String(config.kristaRpcPort || process.env.NUXT_KRISTA_RPC_PORT || '').trim()
  const defaultUser = String(config.kristaRpcUser || process.env.NUXT_KRISTA_RPC_USER || 'kristarpc').trim()
  const defaultPassword = String(config.kristaRpcPassword || process.env.NUXT_KRISTA_RPC_PASSWORD || 'kristapassword').trim()

  if (network === 'mainnet') {
    const host = String(config.kristaMainnetRpcHost || process.env.NUXT_KRISTA_MAINNET_RPC_HOST || defaultHost).trim()
    const port = String(
      config.kristaMainnetRpcPort ||
        process.env.NUXT_KRISTA_MAINNET_RPC_PORT ||
        sharedPort ||
        DEFAULT_KRISTA_RPC_PORTS.mainnet
    ).trim()
    const user = String(config.kristaMainnetRpcUser || process.env.NUXT_KRISTA_MAINNET_RPC_USER || defaultUser).trim()
    const password = String(config.kristaMainnetRpcPassword || process.env.NUXT_KRISTA_MAINNET_RPC_PASSWORD || defaultPassword).trim()

    return {
      host,
      port,
      user,
      password,
      isConfigured: Boolean(host && port && user && password)
    }
  }

  if (network === 'regtest') {
    const host = String(process.env.NUXT_KRISTA_REGTEST_RPC_HOST || process.env.NUXT_KRISTA_TESTNET_RPC_HOST || defaultHost).trim()
    const port = String(
      process.env.NUXT_KRISTA_REGTEST_RPC_PORT ||
        sharedPort ||
        DEFAULT_KRISTA_RPC_PORTS.regtest
    ).trim()
    const user = String(process.env.NUXT_KRISTA_REGTEST_RPC_USER || process.env.NUXT_KRISTA_TESTNET_RPC_USER || defaultUser).trim()
    const password = String(process.env.NUXT_KRISTA_REGTEST_RPC_PASSWORD || process.env.NUXT_KRISTA_TESTNET_RPC_PASSWORD || defaultPassword).trim()

    return {
      host,
      port,
      user,
      password,
      isConfigured: Boolean(host && port && user && password)
    }
  }

  const host = String(process.env.NUXT_KRISTA_TESTNET_RPC_HOST || defaultHost).trim()
  const port = String(
    process.env.NUXT_KRISTA_TESTNET_RPC_PORT ||
      sharedPort ||
      DEFAULT_KRISTA_RPC_PORTS.testnet
  ).trim()
  const user = String(process.env.NUXT_KRISTA_TESTNET_RPC_USER || defaultUser).trim()
  const password = String(process.env.NUXT_KRISTA_TESTNET_RPC_PASSWORD || defaultPassword).trim()

  return {
    host,
    port,
    user,
    password,
    isConfigured: Boolean(host && port && user && password)
  }
}

export async function callKristaRpc<T = any>(
  network: KristaNetwork,
  method: string,
  params: any[] = [],
  timeoutMs = 5000
): Promise<T> {
  const rpc = getRpcConfig(network)

  if (!rpc.isConfigured) {
    throw new Error(
      network === 'mainnet'
        ? 'Mainnet RPC credentials are not configured in environment (.env)'
        : 'Testnet RPC credentials are not configured in environment (.env)'
    )
  }

  const auth = Buffer.from(`${rpc.user}:${rpc.password}`).toString('base64')
  const payload = JSON.stringify({
    jsonrpc: '1.0',
    id: `krista-mescal-${method}`,
    method,
    params
  })

  return new Promise<T>((resolve, reject) => {
    const req = httpRequest(
      {
        hostname: rpc.host,
        port: Number(rpc.port),
        path: '/',
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;',
          'Content-Length': Buffer.byteLength(payload),
          'Authorization': `Basic ${auth}`
        },
        timeout: timeoutMs
      },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf-8')
          const statusCode = res.statusCode || 500

          if (statusCode < 200 || statusCode >= 300) {
            let parsedErr = text
            try {
              const errJson = JSON.parse(text)
              if (errJson?.error?.message) {
                parsedErr = errJson.error.message
              }
            } catch {}
            return reject(new Error(`RPC HTTP ${statusCode}: ${parsedErr || res.statusMessage}`))
          }

          try {
            const json = JSON.parse(text)
            if (json.error) {
              return reject(new Error(json.error.message || JSON.stringify(json.error)))
            }
            resolve(json.result as T)
          } catch (err: any) {
            reject(new Error(`Invalid RPC JSON response: ${err?.message || text}`))
          }
        })
      }
    )

    req.on('timeout', () => {
      req.destroy(new Error(`RPC request timed out after ${timeoutMs}ms`))
    })

    req.on('error', (err) => {
      reject(err)
    })

    req.write(payload)
    req.end()
  })
}

export interface NetworkNodeStatus {
  network: KristaNetwork
  online: boolean
  isConfigured: boolean
  balance: number
  unconfirmedBalance: number
  blockHeight: number
  headers: number
  syncProgress: number
  difficulty: number
  networkHashPs: number
  connections: number
  mempoolTxCount: number
  mempoolBytes: number
  bestBlockHash: string
  subversion: string
  protocolVersion: number
  chain: string
  txCount: number
  uptimeSeconds: number
  mescalRpcSupported: boolean
  upgrades: NetworkUpgradeGate[]
  error?: string
}

function parseBlockchainUpgrades(rawUpgrades: any, network: KristaNetwork): NetworkUpgradeGate[] {
  if (rawUpgrades && typeof rawUpgrades === 'object' && !Array.isArray(rawUpgrades)) {
    const entries: NetworkUpgradeGate[] = []
    for (const [name, desc] of Object.entries(rawUpgrades)) {
      if (desc && typeof desc === 'object') {
        const obj = desc as Record<string, any>
        const height = Number(obj.activationheight ?? 0)
        const status = String(obj.status || '').toLowerCase() === 'active' ? 'active' : 'pending'
        const info = String(obj.info || '')
        entries.push({ name, activationHeight: height, status, info })
      }
    }
    if (entries.length > 0) {
      return entries
    }
  }
  return KRISTA_CONSENSUS_UPGRADES_DEFAULT[network]
}

export async function fetchNetworkNodeStatus(network: KristaNetwork): Promise<NetworkNodeStatus> {
  const rpc = getRpcConfig(network)

  const baseOffline: NetworkNodeStatus = {
    network,
    online: false,
    isConfigured: rpc.isConfigured,
    balance: 0,
    unconfirmedBalance: 0,
    blockHeight: 0,
    headers: 0,
    syncProgress: 0,
    difficulty: 0,
    networkHashPs: 0,
    connections: 0,
    mempoolTxCount: 0,
    mempoolBytes: 0,
    bestBlockHash: '',
    subversion: KRISTA_CORE_SUBVERSION,
    protocolVersion: KRISTA_PROTOCOL_VERSION,
    chain: network === 'mainnet' ? 'main' : network === 'regtest' ? 'regtest' : 'test',
    txCount: 0,
    uptimeSeconds: 0,
    mescalRpcSupported: true,
    upgrades: KRISTA_CONSENSUS_UPGRADES_DEFAULT[network]
  }

  if (!rpc.isConfigured) {
    return {
      ...baseOffline,
      error: network === 'mainnet'
        ? 'Mainnet RPC node is not configured or currently offline.'
        : 'Testnet RPC node is not configured.'
    }
  }

  try {
    const [
      blockCountRes,
      connectionsRes,
      walletInfoRes,
      blockchainInfoRes,
      networkInfoRes,
      mempoolInfoRes,
      miningInfoRes,
      uptimeRes
    ] = await Promise.allSettled([
      callKristaRpc<number>(network, 'getblockcount', [], 2500),
      callKristaRpc<number>(network, 'getconnectioncount', [], 2500),
      callKristaRpc<any>(network, 'getwalletinfo', [], 2500),
      callKristaRpc<any>(network, 'getblockchaininfo', [], 2500),
      callKristaRpc<any>(network, 'getnetworkinfo', [], 2500),
      callKristaRpc<any>(network, 'getmempoolinfo', [], 2500),
      callKristaRpc<any>(network, 'getmininginfo', [], 2500),
      callKristaRpc<number>(network, 'uptime', [], 2500)
    ])

    if (blockCountRes.status === 'rejected' && blockchainInfoRes.status === 'rejected') {
      throw blockCountRes.reason || new Error('Cannot connect to KristaTech RPC daemon')
    }

    const chainInfo = blockchainInfoRes.status === 'fulfilled' ? blockchainInfoRes.value : null
    const detectedChain = String(chainInfo?.chain || '').toLowerCase()

    const isMainChain = detectedChain === 'main' || detectedChain === 'mainnet'
    const isTestChain = detectedChain === 'test' || detectedChain === 'testnet' || detectedChain === 'regtest'

    if (network === 'mainnet' && isTestChain) {
      return {
        ...baseOffline,
        error: 'Connected RPC daemon is running on Testnet, not Mainnet.'
      }
    }
    if ((network === 'testnet' || network === 'regtest') && isMainChain) {
      return {
        ...baseOffline,
        error: 'Connected RPC daemon on port ' + rpc.port + ' is running on Mainnet (Testnet/Regtest daemon is not running).'
      }
    }

    const netInfo = networkInfoRes.status === 'fulfilled' ? networkInfoRes.value : null
    const mempoolInfo = mempoolInfoRes.status === 'fulfilled' ? mempoolInfoRes.value : null
    const miningInfo = miningInfoRes.status === 'fulfilled' ? miningInfoRes.value : null
    const walletInfo = walletInfoRes.status === 'fulfilled' ? walletInfoRes.value : null

    const blockHeight = blockCountRes.status === 'fulfilled'
      ? Number(blockCountRes.value)
      : Number(chainInfo?.blocks || 0)

    const headers = Number(chainInfo?.headers || blockHeight)
    const connections = connectionsRes.status === 'fulfilled'
      ? Number(connectionsRes.value)
      : Number(netInfo?.connections || 0)

    const walletBalance = Number(walletInfo?.balance || 0)
    const unconfirmedBalance = Number(walletInfo?.unconfirmed_balance || 0)
    const difficulty = Number(chainInfo?.difficulty ?? miningInfo?.difficulty ?? 0)
    const networkHashPs = Number(miningInfo?.networkhashps ?? 0)
    const syncProgress = chainInfo?.verificationprogress
      ? Math.min(100, Number(chainInfo.verificationprogress) * 100)
      : (headers > 0 ? Math.min(100, (blockHeight / headers) * 100) : 100)

    return {
      network,
      online: true,
      isConfigured: true,
      balance: walletBalance,
      unconfirmedBalance,
      blockHeight,
      headers,
      syncProgress,
      difficulty,
      networkHashPs,
      connections,
      mempoolTxCount: Number(mempoolInfo?.size || 0),
      mempoolBytes: Number(mempoolInfo?.bytes || 0),
      bestBlockHash: String(chainInfo?.bestblockhash || ''),
      subversion: String(netInfo?.subversion || KRISTA_CORE_SUBVERSION),
      protocolVersion: Number(netInfo?.protocolversion || KRISTA_PROTOCOL_VERSION),
      chain: detectedChain || (network === 'mainnet' ? 'main' : network === 'regtest' ? 'regtest' : 'test'),
      txCount: Number(walletInfo?.txcount || 0),
      uptimeSeconds: uptimeRes.status === 'fulfilled' ? Number(uptimeRes.value || 0) : 0,
      mescalRpcSupported: true,
      upgrades: parseBlockchainUpgrades(chainInfo?.upgrades, network)
    }
  } catch (err: any) {
    return {
      ...baseOffline,
      error: err?.message || 'Cannot connect to KristaTech RPC daemon'
    }
  }
}

export async function callRpcSafe<T = any>(
  method: string,
  params: any[] = [],
  network: NetworkType = 'testnet'
): Promise<{ ok: boolean; result?: T; error?: string }> {
  try {
    const result = await callKristaRpc<T>(network, method, params, 2500)
    return { ok: true, result }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'RPC call failed' }
  }
}

export async function getNodeTelemetry(network: NetworkType = 'testnet') {
  const status = await fetchNetworkNodeStatus(network)
  return {
    ...status,
    blocks: status.blockHeight
  }
}

