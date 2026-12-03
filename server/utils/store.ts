import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  compileMescal,
  computeP2shAddress,
  compileScriptToTaproot,
  DEFAULT_TAPROOT_INTERNAL_KEY,
  type TaprootOutput,
  type ContractAnalysisSummary
} from './mescal'
import { MESCAL_TEMPLATES } from './templates'
import type { NetworkType } from './rpc'

export interface TrackedMescalContract {
  id: string
  title: string
  templateId?: string
  category: string
  network: NetworkType
  status: 'ready' | 'funded' | 'timelocked' | 'spent'
  txid?: string
  vout?: number
  amountKrista: number
  createdAt: string
  scriptHex: string
  asm: string
  p2shAddress: string
  taproot: TaprootOutput
  mescalJson: Record<string, any>
  yaml: string
  summary: ContractAnalysisSummary
  notes?: string
}

export interface StudioActivityEntry {
  id: string
  type: 'compile' | 'decompile' | 'deploy' | 'unlock'
  title: string
  network: NetworkType
  timestamp: string
  txid?: string
  scriptHex?: string
}

interface StoreData {
  contracts: TrackedMescalContract[]
  activities: StudioActivityEntry[]
}

const DATA_DIR = path.resolve(process.cwd(), '.data')
const STORE_PATH = path.join(DATA_DIR, 'mescal-store.json')

function seedInitialContracts(): TrackedMescalContract[] {
  const seeds = [
    {
      id: 'ctr-genesis-htlc',
      title: 'KRISTA ↔ BTC Atomik Takas Kasası #101',
      templateId: 'htlc-atomic-swap',
      category: 'defi',
      network: 'testnet' as NetworkType,
      status: 'funded' as const,
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      amountKrista: 25000,
      notes: 'Gizli sır (Preimage): KRISTA2026 | HASH160: b472a266d0bd89c13706a4132ccfb16f7c3b9fcb'
    },
    {
      id: 'ctr-board-treasury',
      title: 'KristaTech Vakfı 3-of-5 Yönetim Kurulu Hazinesi',
      templateId: 'board-multisig',
      category: 'dao',
      network: 'testnet' as NetworkType,
      status: 'funded' as const,
      txid: '4a7b9c2d1e0f8a6b5c3d2e1f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b',
      vout: 1,
      amountKrista: 500000,
      notes: 'Kurumsal Hazine Çoklu İmza (3/5) L-1 Kontratı'
    },
    {
      id: 'ctr-timelock-vault',
      title: 'Lansman Öncesi Ekip Hak Ediş (Time-Locked Deposit)',
      templateId: 'time-locked-deposit',
      category: 'security',
      network: 'testnet' as NetworkType,
      status: 'timelocked' as const,
      txid: '1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e',
      vout: 0,
      amountKrista: 120000,
      notes: 'CLTV Zaman Kilidi: 1798761600 (2027-01-01 00:00:00 UTC)'
    },
    {
      id: 'ctr-antitheft-cold',
      title: 'Sıcak/Soğuk Hırsızlık Önleyici Kasa (Anti-Theft Vault)',
      templateId: 'anti-theft-vault',
      category: 'security',
      network: 'testnet' as NetworkType,
      status: 'ready' as const,
      txid: '9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b',
      vout: 0,
      amountKrista: 75000,
      notes: 'IF: 2/2 Sıcak+Soğuk Anında | ELSE: 7 Gün Zaman Kilidi + Sıcak Anahtar'
    },
    {
      id: 'ctr-miner-collateral',
      title: 'L-1 Madenci Teminat Kilidi (TX_ADAM_COINLOCK)',
      templateId: 'coin-lock-miner',
      category: 'mining',
      network: 'testnet' as NetworkType,
      status: 'funded' as const,
      txid: '6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d',
      vout: 0,
      amountKrista: 250,
      notes: 'Blok 2.900’e kadar 250 KRISTA TX_ADAM_COINLOCK teminatı'
    }
  ]

  const out: TrackedMescalContract[] = []
  for (const s of seeds) {
    const tpl = MESCAL_TEMPLATES.find(t => t.id === s.templateId)
    if (!tpl) continue
    const compiled = compileMescal(tpl.mescalJson, s.network, DEFAULT_TAPROOT_INTERNAL_KEY)
    if (!compiled.valid) continue
    out.push({
      id: s.id,
      title: s.title,
      templateId: s.templateId,
      category: s.category,
      network: s.network,
      status: s.status,
      txid: s.txid,
      vout: s.vout,
      amountKrista: s.amountKrista,
      createdAt: new Date().toISOString(),
      scriptHex: compiled.scriptHex,
      asm: compiled.asm,
      p2shAddress: compiled.p2shAddress,
      taproot: compiled.taproot,
      mescalJson: compiled.normalizedJson,
      yaml: compiled.yaml,
      summary: compiled.summary,
      notes: s.notes
    })
  }
  return out
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8')
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.contracts)) {
        return {
          contracts: parsed.contracts,
          activities: Array.isArray(parsed.activities) ? parsed.activities : []
        }
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const initial: StoreData = {
    contracts: seedInitialContracts(),
    activities: [
      {
        id: 'act-init-1',
        type: 'compile',
        title: 'MESCAL v2 L-1 Derleyici ve Taproot (P2TR) Motoru Başlatıldı',
        network: 'testnet',
        timestamp: new Date().toISOString()
      }
    ]
  }
  saveStore(initial)
  return initial
}

function saveStore(data: StoreData) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8')
  } catch {
    // Ignore write failure in read-only environments
  }
}

export function getTrackedContracts(network?: NetworkType): TrackedMescalContract[] {
  const store = loadStore()
  const filtered = network ? store.contracts.filter((c) => c.network === network) : store.contracts
  return filtered.map((c) => {
    if (!c.scriptHex) return c
    const targetNet = network || c.network
    try {
      const scriptBuf = Buffer.from(c.scriptHex, 'hex')
      const internalKey = c.taproot?.internalPubkey || DEFAULT_TAPROOT_INTERNAL_KEY
      let taproot: TaprootOutput
      if (c.mescalJson && c.mescalJson.target !== 'legacy') {
        const compiled = compileMescal(c.mescalJson, targetNet, internalKey)
        taproot = compiled.valid
          ? compiled.taproot
          : compileScriptToTaproot(Buffer.from(c.taproot?.leafScript || c.scriptHex, 'hex'), internalKey, targetNet)
      } else {
        taproot = compileScriptToTaproot(Buffer.from(c.taproot?.leafScript || c.scriptHex, 'hex'), internalKey, targetNet)
        if (c.mescalJson?.target === 'legacy') {
          taproot.spendable = false
          taproot.unsupportedReason =
            "MESCAL contract specifies target 'legacy', which is incompatible with Tapscript compilation"
        }
      }
      return {
        ...c,
        network: targetNet,
        p2shAddress: computeP2shAddress(scriptBuf, targetNet),
        taproot
      }
    } catch {
      return c
    }
  })
}

export function saveTrackedContract(item: Omit<TrackedMescalContract, 'id' | 'createdAt'> & { id?: string }): TrackedMescalContract {
  const store = loadStore()
  const record: TrackedMescalContract = {
    ...item,
    id: item.id || `ctr-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString()
  }
  store.contracts.unshift(record)
  if (store.contracts.length > 100) {
    store.contracts = store.contracts.slice(0, 100)
  }
  store.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    type: 'deploy',
    title: `Kontrat Kaydedildi: ${record.title}`,
    network: record.network,
    timestamp: record.createdAt,
    txid: record.txid,
    scriptHex: record.scriptHex
  })
  saveStore(store)
  return record
}

export function updateContractStatus(
  id: string,
  status: TrackedMescalContract['status'],
  txid?: string
): TrackedMescalContract | null {
  const store = loadStore()
  const idx = store.contracts.findIndex(c => c.id === id)
  if (idx === -1) return null
  store.contracts[idx]!.status = status
  if (txid) store.contracts[idx]!.txid = txid
  saveStore(store)
  return store.contracts[idx]!
}

export function logStudioActivity(entry: Omit<StudioActivityEntry, 'id' | 'timestamp'>) {
  const store = loadStore()
  store.activities.unshift({
    ...entry,
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString()
  })
  if (store.activities.length > 50) {
    store.activities = store.activities.slice(0, 50)
  }
  saveStore(store)
}

export function getStudioActivities(): StudioActivityEntry[] {
  return loadStore().activities
}
