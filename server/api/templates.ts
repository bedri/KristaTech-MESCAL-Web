import { MESCAL_TEMPLATES, applyTemplateParams } from '../utils/templates'
import { compileMescal, DEFAULT_TAPROOT_INTERNAL_KEY } from '../utils/mescal'
import type { NetworkType } from '../utils/rpc'

export default defineEventHandler(async event => {
  if (event.method === 'POST') {
    const body = await readBody(event)
    const templateId = String(body?.templateId || '')
    const params = body?.params || {}
    const network: NetworkType =
      body?.network === 'mainnet' ? 'mainnet' : body?.network === 'regtest' ? 'regtest' : 'testnet'
    const internalPubkey = String(body?.internalPubkey || DEFAULT_TAPROOT_INTERNAL_KEY)

    const mescalJson = applyTemplateParams(templateId, params)
    if (!mescalJson) {
      throw createError({
        statusCode: 404,
        statusMessage: `Template not found: ${templateId}`
      })
    }

    const compiled = compileMescal(mescalJson, network, internalPubkey)
    return {
      templateId,
      mescalJson,
      compiled
    }
  }

  return {
    templates: MESCAL_TEMPLATES
  }
})
