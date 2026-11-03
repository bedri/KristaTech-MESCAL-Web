import { getNodeTelemetry, type NetworkType } from '../utils/rpc'
import { MESCAL_TEMPLATES } from '../utils/templates'
import { getTrackedContracts, getStudioActivities } from '../utils/store'

export default defineEventHandler(async event => {
  const query = getQuery(event)
  const network: NetworkType =
    query.network === 'mainnet' ? 'mainnet' : query.network === 'regtest' ? 'regtest' : 'testnet'

  const telemetry = await getNodeTelemetry(network)
  const contracts = getTrackedContracts()
  const activities = getStudioActivities()

  return {
    network,
    telemetry,
    studio: {
      version: '1.0.0',
      engineMode: telemetry.online ? 'hybrid-rpc-live' : 'built-in-l1-compiler',
      templateCount: MESCAL_TEMPLATES.length,
      supportedBasicRoles: 15,
      maxRecursionDepth: 32,
      trackedContractsCount: contracts.length,
      totalLockedKrista: contracts
        .filter(c => c.status !== 'spent')
        .reduce((acc, c) => acc + (Number(c.amountKrista) || 0), 0),
      recentActivities: activities.slice(0, 8)
    }
  }
})
