import { getNodeTelemetry, type NetworkType } from '../utils/rpc'
import { MESCAL_TEMPLATES } from '../utils/templates'
import { getTrackedContracts, getStudioActivities } from '../utils/store'

export default defineEventHandler(async event => {
  const query = getQuery(event)
  const network: NetworkType =
    query.network === 'testnet' ? 'testnet' : query.network === 'regtest' ? 'regtest' : 'mainnet'

  const telemetry = await getNodeTelemetry(network)
  const contracts = getTrackedContracts(network)
  const activities = getStudioActivities()

  return {
    network,
    telemetry,
    studio: {
      version: '2.0.0',
      engineMode: telemetry.online ? 'hybrid-rpc-live' : 'built-in-l1-compiler',
      templateCount: MESCAL_TEMPLATES.length,
      supportedBasicRoles: 16,
      maxRecursionDepth: 32,
      trackedContractsCount: contracts.length,
      totalLockedKrista: contracts
        .filter(c => c.status !== 'spent')
        .reduce((acc, c) => acc + (Number(c.amountKrista) || 0), 0),
      recentActivities: activities.slice(0, 8)
    }
  }
})
