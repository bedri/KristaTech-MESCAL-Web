import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { secp256k1, schnorr } from '@noble/curves/secp256k1'
import {
  sha256,
  hash256,
  hash160,
  taggedHash,
  base58CheckEncode,
  encodeBech32Address,
  encodeBech32mAddress,
  decodeBech32mAddress,
  addressToScriptPubKey,
  isHex,
  isSafeObjectKey,
  isValidPubkeyHex,
  isValidXOnlyPubkeyHex,
  isValidTxid,
  isValidKristaAddress,
  escapeShellSingleQuote,
  MAX_MESCAL_INPUT_LENGTH,
  MAX_SCRIPT_ELEMENT_SIZE,
  MAX_STANDARD_BARE_MESCAL_SIZE,
  MAX_STANDARD_BARE_MESCAL_SIGOPS,
  MAX_MESCAL_COMPILE_STEPS,
  MAX_MESCAL_EC_PUBKEY_CHECKS,
  PAY_TO_ANCHOR_SCRIPT_HEX,
  isPayToAnchorScript,
  SILENT_PAYMENT_HRPS,
  DEFAULT_TAPROOT_INTERNAL_KEY,
  OPCODES,
  pushInt64,
  pushData,
  deserializeScriptNum,
  parseScriptChunks,
  scriptToAsm,
  computeAccurateSigOpCount,
  computeP2shAddress,
  compileScriptToTaproot,
  computeTaprootSighash,
  compileMescal,
  decompileMescal,
  analyzeMescalJson,
  mescalJsonToYaml,
  yamlToMescalJson,
  generateKristaKeypair,
  buildUnlockScriptSig,
  buildAndSignUnlockTransaction
} from '../server/utils/mescal.ts'
import {
  DEFAULT_KRISTA_RPC_PORTS,
  KRISTA_CORE_SUBVERSION,
  KRISTA_PROTOCOL_VERSION,
  KRISTA_CONSENSUS_UPGRADES_DEFAULT,
  getRpcConfig
} from '../server/utils/rpc.ts'
import {
  MESCAL_TEMPLATES,
  DEMO_KEYS,
  applyTemplateParams
} from '../server/utils/templates.ts'
import {
  getTrackedContracts,
  saveTrackedContract,
  updateContractStatus
} from '../server/utils/store.ts'
import {
  SERVICE_HOWTO_GUIDES,
  PRACTICAL_RECIPES
} from '../app/composables/useHowToGuides.ts'
import {
  generateClientKeypair,
  signSighashLocally
} from '../app/utils/clientCrypto.ts'

describe('1. Cryptographic Primitives & Encoding', () => {
  it('computes SHA-256, HASH256, HASH160, and BIP-340 TaggedHash accurately', () => {
    const data = Buffer.from('KRISTA2026', 'utf8')
    const s256 = sha256(data)
    const h256 = hash256(data)
    const h160 = hash160(data)
    const tHash = taggedHash('TapLeaf', data)

    assert.equal(s256.length, 32)
    assert.equal(h256.length, 32)
    assert.equal(h160.length, 20)
    assert.equal(tHash.length, 32)

    // Verify taggedHash('TapLeaf', m) == SHA256(SHA256('TapLeaf') || SHA256('TapLeaf') || m)
    const tagDigest = sha256(Buffer.from('TapLeaf', 'utf8'))
    const manualTagged = sha256(Buffer.concat([tagDigest, tagDigest, data]))
    assert.deepEqual(tHash, manualTagged)
  })

  it('encodes Base58Check and Bech32m addresses for Testnet, Mainnet, and Regtest', () => {
    const scriptBuf = Buffer.from([OPCODES.OP_1])

    const p2shTest = computeP2shAddress(scriptBuf, 'testnet')
    const p2shMain = computeP2shAddress(scriptBuf, 'mainnet')
    const p2shReg = computeP2shAddress(scriptBuf, 'regtest')

    // KristaTech P2SH prefixes: Testnet/Regtest = [19] ('8'/'9'), Mainnet = [16] ('7')
    assert.ok(/^[89]/.test(p2shTest), `Expected testnet P2SH to start with '8' or '9', got ${p2shTest}`)
    assert.ok(p2shMain.startsWith('7'), `Expected mainnet P2SH to start with '7', got ${p2shMain}`)
    assert.ok(/^[89]/.test(p2shReg), `Expected regtest P2SH to start with '8' or '9', got ${p2shReg}`)

    const trTest = compileScriptToTaproot(scriptBuf, DEFAULT_TAPROOT_INTERNAL_KEY, 'testnet')
    const trMain = compileScriptToTaproot(scriptBuf, DEFAULT_TAPROOT_INTERNAL_KEY, 'mainnet')
    const trReg = compileScriptToTaproot(scriptBuf, DEFAULT_TAPROOT_INTERNAL_KEY, 'regtest')

    assert.ok(trTest.address.startsWith('tk1p'), `Expected testnet P2TR to start with 'tk1p', got ${trTest.address}`)
    assert.ok(trMain.address.startsWith('kt1p'), `Expected mainnet P2TR to start with 'kt1p', got ${trMain.address}`)
    assert.ok(trReg.address.startsWith('ktrt1p'), `Expected regtest P2TR to start with 'ktrt1p', got ${trReg.address}`)
    assert.equal(trTest.scriptPubKey.slice(0, 4), '5120')
    assert.equal(trTest.scriptPubKey.length, 68)
    assert.equal(trTest.controlBlock.length, 66)

    // Verify exact KristaTech C++ Core bech32.cpp:123 BIP-350 checksum constant (0x2bc830a3) parity
    const bip350TaprootAddr = 'kt1prx3mugqfes0zl55hrsedk7cywgueklj6w287pyxch20g62xtuegqpygrp7'
    const legacyTaprootAddr = 'kt1prx3mugqfes0zl55hrsedk7cywgueklj6w287pyxch20g62xtuegqt88smz'
    const decodedBip350 = decodeBech32mAddress(bip350TaprootAddr)
    const decodedLegacy = decodeBech32mAddress(legacyTaprootAddr)
    assert.ok(decodedBip350 && decodedBip350.program.length === 32)
    assert.ok(decodedLegacy && decodedLegacy.program.equals(decodedBip350.program))
    assert.equal(encodeBech32mAddress('kt', 1, decodedBip350.program), bip350TaprootAddr)
  })

  it('falls back safely when an invalid curve point is passed as internalPubkeyHex', () => {
    const scriptBuf = Buffer.from([OPCODES.OP_1])
    // x = 0 is not on secp256k1 curve (y^2 = x^3 + 7 = 7 has no square root mod p)
    const invalidXOnly = '00'.repeat(32)
    const tr = compileScriptToTaproot(scriptBuf, invalidXOnly, 'testnet')
    assert.ok(tr.address.startsWith('tk1p'))
    assert.equal(tr.internalPubkey, DEFAULT_TAPROOT_INTERNAL_KEY)
  })
})

describe('2. Security Validation & Sanitization Helpers', () => {
  it('blocks prototype pollution keys in isSafeObjectKey', () => {
    assert.equal(isSafeObjectKey('__proto__'), false)
    assert.equal(isSafeObjectKey('constructor'), false)
    assert.equal(isSafeObjectKey('prototype'), false)
    assert.equal(isSafeObjectKey(''), false)
    assert.equal(isSafeObjectKey('actions'), true)
    assert.equal(isSafeObjectKey('symbol-table'), true)
  })

  it('validates compressed and uncompressed secp256k1 public keys strictly', () => {
    assert.equal(isValidPubkeyHex(DEMO_KEYS.alicePub), true)
    assert.equal(isValidPubkeyHex(DEMO_KEYS.davePub), true)
    // Valid uncompressed 65-byte secp256k1 point (1*G) starting with 04
    const uncompressed =
      '0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8'
    assert.equal(isValidPubkeyHex(uncompressed), true)

    // Off-curve synthetic pubkeys must be rejected just like CPubKey::IsFullyValid()
    assert.equal(isValidPubkeyHex('03de76ef1234a567bcde0123ef5678cd12345678ab12345678cd12345678ef1237'), false)
    assert.equal(isValidPubkeyHex('04' + 'ab'.repeat(64)), false)

    // Invalid prefix (05 or 00) on 33-byte key must be rejected
    assert.equal(isValidPubkeyHex('05' + DEMO_KEYS.alicePub.slice(2)), false)
    assert.equal(isValidPubkeyHex('00' + DEMO_KEYS.alicePub.slice(2)), false)
    // Invalid prefix (02) on 65-byte key must be rejected
    assert.equal(isValidPubkeyHex('02' + 'ab'.repeat(64)), false)
    // Wrong length
    assert.equal(isValidPubkeyHex('02abcd'), false)
  })

  it('validates TXIDs and Krista addresses properly', () => {
    assert.equal(isValidTxid('8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0'), true)
    assert.equal(isValidTxid('8f3e4c91'), false)
    assert.equal(isValidTxid('zz' + '00'.repeat(31)), false)

    assert.equal(isValidKristaAddress('tk1p50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0'), true)
    assert.equal(isValidKristaAddress('kt1p50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0'), true)
    assert.equal(isValidKristaAddress('2N2JD6wb56AfK4tfmM6PwdVmoYk2dCKf4Br'), true)
    assert.equal(isValidKristaAddress("tk1p'; rm -rf /; '"), false)
    assert.equal(isValidKristaAddress('invalid-address'), false)
  })

  it('escapes single quotes for POSIX shell CLI commands', () => {
    const malicious = `foo'bar$(whoami)`
    const escaped = escapeShellSingleQuote(malicious)
    assert.equal(escaped, `foo'\\''bar$(whoami)`)
  })
})

describe('3. CScript Number & Chunk Serialization', () => {
  it('round-trips CScriptNum values (0, -1, 1..16, positive & negative multi-byte integers)', () => {
    assert.deepEqual(pushInt64(0n), Buffer.from([OPCODES.OP_0]))
    assert.deepEqual(pushInt64(-1n), Buffer.from([OPCODES.OP_1NEGATE]))
    assert.deepEqual(pushInt64(1n), Buffer.from([OPCODES.OP_1]))
    assert.deepEqual(pushInt64(16n), Buffer.from([OPCODES.OP_16]))

    const testNums = [17n, 127n, 128n, 255n, 256n, -128n, -256n, 500_000n, 1798761600n, -9999999n]
    for (const n of testNums) {
      const pushed = pushInt64(n)
      const chunks = parseScriptChunks(pushed)
      assert.ok(chunks && chunks.length === 1)
      const decoded = deserializeScriptNum(chunks[0]!.data!)
      assert.equal(decoded, n, `Failed CScriptNum round-trip for ${n}`)
    }
  })

  it('rejects malformed CScript push lengths in parseScriptChunks', () => {
    // Push 10 bytes opcode (0x0a), but only 3 bytes follow
    const truncated = Buffer.from([0x0a, 0x01, 0x02, 0x03])
    assert.equal(parseScriptChunks(truncated), null)
  })
})

describe('4. MESCAL Compiler & Decompiler (All 15 Roles + Conditions + Symbol Table)', () => {
  it('compiles and decompiles all 15 basic roles accurately', () => {
    const contract = {
      type: 'contract',
      name: 'AllBasicRolesTest',
      actions: [
        { type: 'basic', role: 'number', value: 42 },
        { type: 'basic', role: 'number', value: 8 },
        { type: 'basic', role: 'add' },
        { type: 'basic', role: 'number', value: 10 },
        { type: 'basic', role: 'sub' },
        { type: 'basic', role: 'number', value: 40 },
        { type: 'basic', role: 'num-equal' },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'number', value: 100 },
        { type: 'basic', role: 'number', value: 50 },
        { type: 'basic', role: 'greater-than' },
        { type: 'basic', role: 'number', value: 1 },
        { type: 'basic', role: 'bool-and' },
        { type: 'basic', role: 'number', value: 0 },
        { type: 'basic', role: 'bool-or' },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'lock-time', time: 1798761600 },
        {
          type: 'basic',
          role: 'coin-lock-miner',
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        },
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: 1024,
          challenge: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90',
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        },
        { type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'equalverify-checksig', 'pubkey-hash': DEMO_KEYS.aliceHash160 },
        { type: 'basic', role: 'drop' },
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 3,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub, DEMO_KEYS.charliePub]
        },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    }

    const compiled = compileMescal(contract, 'testnet')
    assert.equal(compiled.valid, true, compiled.error)
    assert.ok(compiled.scriptHex.length > 0)
    assert.ok(compiled.asm.includes('OP_CHECKLOCKTIMEVERIFY'))
    assert.ok(!compiled.asm.includes('OP_COINLOCKMINER'))
    assert.ok(!compiled.asm.includes('OP_POWMINER'))
    assert.ok(compiled.asm.includes('OP_EQUALVERIFY OP_CHECKSIG'))
    assert.ok(compiled.asm.includes('OP_CHECKMULTISIG'))

    const decompiled = decompileMescal(compiled.scriptHex)
    assert.equal(decompiled.valid, true, decompiled.error)
    assert.equal(decompiled.contract?.actions.length, contract.actions.length)
    for (let i = 0; i < contract.actions.length; i++) {
      assert.equal(decompiled.contract?.actions[i].role, contract.actions[i]!.role)
    }
  })

  it('expands symbol-table references and compiles nested if-conditions', () => {
    const symContract = {
      type: 'contract',
      name: 'SymbolTableContract',
      'symbol-table': {
        aliceSig: {
          type: 'basic',
          role: 'check-signature-verification',
          pubkey: DEMO_KEYS.alicePub
        },
        bobSig: {
          type: 'basic',
          role: 'check-signature-verification',
          pubkey: DEMO_KEYS.bobPub
        },
        secretLock: {
          type: 'basic',
          role: 'hash160',
          hash: DEMO_KEYS.secretHash160
        },
        refundDelay: {
          type: 'basic',
          role: 'lock-time',
          time: 1798761600
        }
      },
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: ['secretLock'],
          true: ['aliceSig'],
          false: ['refundDelay', 'bobSig']
        }
      ]
    }

    const res = compileMescal(symContract, 'testnet')
    assert.equal(res.valid, true, res.error)
    assert.equal(res.summary.hasConditionalBranches, true)
    assert.equal(res.summary.hasTimeLock, true)
    assert.equal(res.summary.hasHashLock, true)
    assert.equal(res.summary.branches.length, 2)
  })

  it('enforces consensus bounds on lock-time, pow-miner, multi-signature, and pubkeys', () => {
    // 1. Negative lock-time
    const negLock = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'lock-time', time: -5 }]
    })
    assert.equal(negLock.valid, false)

    // 2. Overflow lock-time (> uint32 max 4294967295)
    const overflowLock = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'lock-time', time: 5000000000 }]
    })
    assert.equal(overflowLock.valid, false)

    // 3. Invalid pow-miner missing challenge / lock-time
    const badPow = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'pow-miner', nonce: -5 }]
    })
    assert.equal(badPow.valid, false)

    // 4. Invalid pubkey prefix (05...)
    const badPubkey = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'check-signature-verification',
          pubkey: '05' + DEMO_KEYS.alicePub.slice(2)
        }
      ]
    })
    assert.equal(badPubkey.valid, false)

    // 5. Invalid multisig m > n
    const badMultisig = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 3,
          n: 2,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
        }
      ]
    })
    assert.equal(badMultisig.valid, false)
  })
})

describe('5. Static Security Auditor (analyzeMescalJson)', () => {
  it('warns on CLTV_AFTER_SIG when lock-time comes after signature verification', () => {
    const { warnings } = analyzeMescalJson({
      type: 'contract',
      actions: [
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub },
        { type: 'basic', role: 'lock-time', time: 1798761600 }
      ]
    })
    assert.ok(warnings.some(w => w.code === 'CLTV_AFTER_SIG'))
  })

  it('warns on NO_SIG_IN_BRANCH when a branch has no signature check', () => {
    const { warnings } = analyzeMescalJson({
      type: 'contract',
      actions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }]
    })
    assert.ok(warnings.some(w => w.code === 'NO_SIG_IN_BRANCH'))
  })

  it('warns on DUPLICATE_MULTISIG_PUBKEY when identical pubkeys are repeated in multi-signature', () => {
    const { warnings } = analyzeMescalJson({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 2,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.alicePub]
        }
      ]
    })
    assert.ok(warnings.some(w => w.code === 'DUPLICATE_MULTISIG_PUBKEY'))
  })

  it('does not create phantom parent branches when basic actions precede an if-condition', () => {
    const contractWithPrecedingLock = {
      type: 'contract',
      name: 'PrecedingLockBeforeIf',
      actions: [
        { type: 'basic', role: 'lock-time', time: 1798761600 },
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', mode: 'htlc-equal', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }],
          false: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }]
        }
      ]
    }
    const compiled = compileMescal(contractWithPrecedingLock, 'testnet')
    assert.equal(compiled.valid, true)
    assert.equal(compiled.summary.branches.length, 2)
    assert.equal(compiled.warnings.some(w => w.code === 'NO_SIG_IN_BRANCH'), false)
    assert.equal(compiled.summary.branches[0]!.requiresLockTime, 1798761600)
    assert.equal(compiled.summary.branches[1]!.requiresLockTime, 1798761600)
  })
})

describe('6. YAML <-> JSON Converter & DoS / Prototype Pollution Defenses', () => {
  it('converts MESCAL JSON to YAML and back to identical JSON', () => {
    const tpl = MESCAL_TEMPLATES[0]!
    const yaml = mescalJsonToYaml(tpl.mescalJson)
    const parsedBack = yamlToMescalJson(yaml)
    assert.deepEqual(parsedBack, tpl.mescalJson)

    // Also compile directly from YAML string
    const fromYaml = compileMescal(yaml, 'testnet')
    const fromJson = compileMescal(tpl.mescalJson, 'testnet')
    assert.equal(fromYaml.valid, true)
    assert.equal(fromYaml.scriptHex, fromJson.scriptHex)
  })

  it('strips __proto__, constructor, and prototype keys during YAML parsing', () => {
    const maliciousYaml = [
      'type: "contract"',
      '__proto__:',
      '  polluted: "yes"',
      'constructor:',
      '  bad: true',
      'actions:',
      '  - type: "basic"',
      '    __proto__: "evil"',
      '    role: "number"',
      '    value: 7'
    ].join('\n')

    const parsed = yamlToMescalJson(maliciousYaml)
    assert.equal(( ({} as any).polluted ), undefined)
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false)
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'constructor'), false)
    assert.equal(parsed.actions[0].role, 'number')
    assert.equal(parsed.actions[0].value, 7)
  })

  it('enforces maximum YAML recursion depth (32) and input size limit', () => {
    let deepYaml = ''
    for (let i = 0; i < 40; i++) {
      deepYaml += `${'  '.repeat(i)}level${i}:\n`
    }
    deepYaml += `${'  '.repeat(40)}val: 1\n`

    assert.throws(() => yamlToMescalJson(deepYaml), /Maximum YAML nesting depth/)

    const hugeInput = 'a'.repeat(MAX_MESCAL_INPUT_LENGTH + 10)
    const res = compileMescal(hugeInput, 'testnet')
    assert.equal(res.valid, false)
    assert.match(res.error || '', /exceeds maximum allowed/)
  })
})

describe('7. Keypair Generator & Unlock Witness Builder', () => {
  it('generates valid secp256k1 keypairs and handles edge-case private key scalars safely', () => {
    const kpTest = generateKristaKeypair('testnet', 'test-seed-123')
    const kpMain = generateKristaKeypair('mainnet', 'test-seed-123')

    assert.equal(kpTest.publicKeyCompressed, kpMain.publicKeyCompressed)
    assert.equal(kpTest.xOnlyPubkey.length, 64)
    assert.equal(kpTest.pubkeyHash160.length, 40)
    assert.notEqual(kpTest.address, kpMain.address)

    // Edge case: all-zero 64-hex private key (0 is out of range for secp256k1)
    const kpZero = generateKristaKeypair('testnet', '00'.repeat(32))
    assert.equal(isValidPubkeyHex(kpZero.publicKeyCompressed), true)

    // Edge case: all-ff 64-hex private key (>= SECP256K1_ORDER)
    const kpMax = generateKristaKeypair('testnet', 'ff'.repeat(32))
    assert.equal(isValidPubkeyHex(kpMax.publicKeyCompressed), true)
  })

  it('builds unlock scriptSig from stack items accurately', () => {
    const built = buildUnlockScriptSig([
      { type: 'number', value: '0' },
      { type: 'signature', value: '30440220' + '11'.repeat(32) + '0220' + '22'.repeat(32) + '01' },
      { type: 'preimage_text', value: 'KRISTA2026' },
      { type: 'branch_bool', value: 'TRUE' }
    ])
    assert.ok(isHex(built.scriptSigHex))
    assert.ok(built.scriptSigAsm.includes('OP_0'))
    assert.ok(built.scriptSigAsm.includes('OP_1'))
    assert.equal(built.stackDescription.length, 4)
  })
})

describe('8. All 24 Institutional Templates & How-To Guide Cross-References', () => {
  it('compiles and decompiles all 24 MESCAL templates without errors', () => {
    assert.equal(MESCAL_TEMPLATES.length, 24)

    for (const tpl of MESCAL_TEMPLATES) {
      const defaultParams: Record<string, any> = {}
      for (const p of tpl.parameters) {
        defaultParams[p.key] = p.defaultValue
      }

      const appliedJson = applyTemplateParams(tpl.id, defaultParams)
      const compiled = compileMescal(appliedJson, 'testnet')

      assert.equal(compiled.valid, true, `Template "${tpl.id}" failed to compile: ${compiled.error}`)
      assert.ok(compiled.taproot.address.startsWith('tk1p'), `Template "${tpl.id}" invalid Taproot address`)
      assert.ok(/^[89]/.test(compiled.p2shAddress), `Template "${tpl.id}" invalid P2SH address`)

      const decompiled = decompileMescal(compiled.scriptHex)
      assert.equal(decompiled.valid, true, `Template "${tpl.id}" failed to decompile: ${decompiled.error}`)
    }
  })

  it('verifies every targetTemplateId in SERVICE_HOWTO_GUIDES and PRACTICAL_RECIPES exists in MESCAL_TEMPLATES', () => {
    const validIds = new Set(MESCAL_TEMPLATES.map(t => t.id))

    for (const guide of SERVICE_HOWTO_GUIDES) {
      if (guide.targetTemplateId) {
        assert.ok(
          validIds.has(guide.targetTemplateId),
          `Guide "${guide.id}" references non-existent templateId "${guide.targetTemplateId}"`
        )
      }
    }

    for (const recipe of PRACTICAL_RECIPES) {
      assert.ok(
        validIds.has(recipe.templateId),
        `Recipe "${recipe.id}" references non-existent templateId "${recipe.templateId}"`
      )
    }
  })
})

describe('9. Tracked Contracts Store & Network Isolation', () => {
  it('filters seeded testnet contracts away from mainnet and adapts addresses only for matching network', () => {
    const testnetContracts = getTrackedContracts('testnet')
    const mainnetContracts = getTrackedContracts('mainnet')

    assert.ok(testnetContracts.length >= 5)
    assert.ok(testnetContracts.every((c) => c.network === 'testnet'))
    assert.ok(testnetContracts[0]!.taproot.address.startsWith('tk1p'))
    assert.ok(/^[89]/.test(testnetContracts[0]!.p2shAddress))

    // Initial store only seeds testnet demo contracts — mainnet must never show relabeled testnet fakes
    assert.ok(mainnetContracts.every((c) => c.network === 'mainnet'))
    assert.equal(mainnetContracts.some((c) => c.id === 'ctr-genesis-htlc'), false)
  })
})

describe('10. C++ Core (kristatechd / kristatech-qt) ↔ Web Studio 5-Point Interoperability', () => {
  it('1. compiles C++ inputs array schema identically to flat schema and emits inputs array on decompilation', () => {
    const cppInputsContract = {
      type: 'contract',
      name: 'CppInputsContract',
      actions: [
        {
          type: 'basic',
          role: 'lock-time',
          inputs: [{ name: 'lock-time', type: 'number', value: 1798761600 }]
        },
        {
          type: 'basic',
          role: 'check-signature-verification',
          inputs: [{ name: 'public-key', type: 'pubkey', value: DEMO_KEYS.alicePub }]
        }
      ]
    }
    const flatContract = {
      type: 'contract',
      name: 'FlatContract',
      actions: [
        { type: 'basic', role: 'lock-time', time: 1798761600 },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    }

    const resCpp = compileMescal(cppInputsContract, 'testnet')
    const resFlat = compileMescal(flatContract, 'testnet')
    assert.equal(resCpp.valid, true, resCpp.error)
    assert.equal(resFlat.valid, true, resFlat.error)
    assert.equal(resCpp.scriptHex, resFlat.scriptHex)

    // Decompiled actions include canonical C++ inputs array
    assert.ok(Array.isArray(resFlat.normalizedJson?.actions[0]?.inputs))
    assert.equal(resFlat.normalizedJson?.actions[0]?.inputs[0]?.name, 'lock-time')
    assert.equal(resFlat.normalizedJson?.actions[0]?.inputs[0]?.value, 1798761600)
    assert.equal(resFlat.normalizedJson?.actions[1]?.inputs[0]?.type, 'pubkey')
    assert.equal(resFlat.normalizedJson?.actions[1]?.inputs[0]?.value, DEMO_KEYS.alicePub)
  })

  it('2. compiles coin-lock-miner (TX_ADAM_COINLOCK) and pow-miner (TX_ADAM_POWLOCK) without fictional 0xb4/0xb5 opcodes', () => {
    assert.equal(OPCODES.OP_NOP5, 0xb4)
    assert.equal(OPCODES.OP_NOP6, 0xb5)

    const coinLockRes = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'coin-lock-miner',
          inputs: [
            { name: 'public-key', type: 'pubkey', value: DEMO_KEYS.alicePub },
            { name: 'lock-time', type: 'number', value: 250000 },
            { name: 'pubkey-hash', type: 'hash160', value: DEMO_KEYS.aliceHash160 }
          ]
        }
      ]
    })
    assert.equal(coinLockRes.valid, true, coinLockRes.error)
    assert.match(
      coinLockRes.asm,
      new RegExp(
        `^${DEMO_KEYS.alicePub} OP_DROP .+ OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 ${DEMO_KEYS.aliceHash160} OP_EQUALVERIFY OP_CHECKSIG$`
      )
    )

    const powLockRes = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          inputs: [
            { name: 'nonce', type: 'number', value: 1024 },
            { name: 'challenge', type: 'string', value: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90' },
            { name: 'public-key', type: 'pubkey', value: DEMO_KEYS.alicePub },
            { name: 'lock-time', type: 'number', value: 250000 },
            { name: 'pubkey-hash', type: 'hash160', value: DEMO_KEYS.aliceHash160 }
          ]
        }
      ]
    })
    assert.equal(powLockRes.valid, true, powLockRes.error)
    assert.match(
      powLockRes.asm,
      new RegExp(
        `OP_DROP OP_DROP OP_DROP .+ OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 ${DEMO_KEYS.aliceHash160} OP_EQUALVERIFY OP_CHECKSIG$`
      )
    )
  })

  it('3. decompiles C++ core <val> OP_HASH160, <pubkey> OP_CHECKSIGVERIFY, and stack-consuming if-condition', () => {
    // Build raw C++ style bytecode: <secret> OP_HASH160 OP_IF <pubkey> OP_CHECKSIGVERIFY OP_ENDIF
    const secretBytes = Buffer.from('KRISTA2026', 'utf8')
    const pkBytes = Buffer.from(DEMO_KEYS.alicePub, 'hex')
    const rawCppScript = Buffer.concat([
      pushData(secretBytes),
      Buffer.from([OPCODES.OP_HASH160, OPCODES.OP_IF]),
      pushData(pkBytes),
      Buffer.from([OPCODES.OP_CHECKSIGVERIFY, OPCODES.OP_ENDIF])
    ]).toString('hex')

    const decompiled = decompileMescal(rawCppScript)
    assert.equal(decompiled.valid, true, decompiled.error)
    assert.equal(decompiled.contract?.actions.length, 1)
    const condAction = decompiled.contract?.actions[0]
    assert.equal(condAction.role, 'if-condition')
    assert.equal(condAction.expressions.length, 1)
    assert.equal(condAction.expressions[0].role, 'hash160')
    assert.equal(condAction.true[0].role, 'check-signature-verification')
    assert.equal(condAction.true[0].verify, true)

    // Re-compiling legacy cpp-push-hash160 inside if-condition is rejected under Core v1.6.0.0 inConditionExpr rules
    const legacyRecompile = compileMescal(decompiled.contract, 'testnet')
    assert.equal(legacyRecompile.valid, false)

    // Standard HTLC expression (OP_HASH160 <20B> OP_EQUAL) round-trips identically
    const htlcIfScript = Buffer.concat([
      Buffer.from([OPCODES.OP_HASH160]),
      pushData(Buffer.from(DEMO_KEYS.secretHash160, 'hex')),
      Buffer.from([OPCODES.OP_EQUAL, OPCODES.OP_IF]),
      pushData(pkBytes),
      Buffer.from([OPCODES.OP_CHECKSIGVERIFY, OPCODES.OP_ENDIF])
    ]).toString('hex')
    const decompiledHtlc = decompileMescal(htlcIfScript)
    assert.equal(decompiledHtlc.valid, true, decompiledHtlc.error)
    const recompiledHtlc = compileMescal(decompiledHtlc.contract, 'testnet')
    assert.equal(recompiledHtlc.valid, true, recompiledHtlc.error)
    assert.equal(recompiledHtlc.scriptHex, htlcIfScript)
  })

  it('4. uses KristaTech Core default RPC ports (Mainnet: 27979, Testnet: 27919, Regtest: 27929)', () => {
    const prevConf = process.env.KRISTA_CONF_PATH
    process.env.KRISTA_CONF_PATH = '/dev/null'
    try {
      assert.equal(DEFAULT_KRISTA_RPC_PORTS.mainnet, '27979')
      assert.equal(DEFAULT_KRISTA_RPC_PORTS.testnet, '27919')
      assert.equal(DEFAULT_KRISTA_RPC_PORTS.regtest, '27929')

      assert.equal(getRpcConfig('mainnet').port, '27979')
      assert.equal(getRpcConfig('testnet').port, '27919')
      assert.equal(getRpcConfig('regtest').port, '27929')
    } finally {
      if (prevConf === undefined) delete process.env.KRISTA_CONF_PATH
      else process.env.KRISTA_CONF_PATH = prevConf
    }
  })

  it('5. appends Taproot leafScript + 33-byte controlBlock and signs SignatureHash with WIF/PrivKey in buildAndSignUnlockTransaction', () => {
    const compiled = compileMescal({
      type: 'contract',
      actions: [
        { type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    }, 'testnet')

    const signed = buildAndSignUnlockTransaction({
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      destinationAddress: compiled.taproot.address,
      spendAmount: 100,
      lockTime: 0,
      leafScriptHex: compiled.scriptHex,
      controlBlockHex: compiled.taproot.controlBlock,
      appendTaprootScriptPath: true,
      privateKeyWif: '0000000000000000000000000000000000000000000000000000000000000001',
      stackItems: [
        { type: 'signature', value: '' },
        { type: 'preimage_text', value: 'KRISTA2026' }
      ],
      network: 'testnet'
    })

    assert.equal(signed.signingError, null)
    assert.ok(signed.sighashHex && signed.sighashHex.length === 64)
    assert.ok(signed.signatureHex && signed.signatureHex.startsWith('30') && signed.signatureHex.endsWith('01'))
    assert.equal(signed.signerPubkey, DEMO_KEYS.alicePub)
    assert.equal(signed.unlockData.taprootScriptPathAppended, true)
    assert.equal(signed.unlockData.controlBlockHex, compiled.taproot.controlBlock)
    assert.ok(signed.unlockData.scriptSigHex.includes(compiled.scriptHex))
    assert.ok(signed.unlockData.scriptSigHex.endsWith(compiled.taproot.controlBlock))
    assert.ok(signed.signedRawTxHex.length > signed.unsignedRawTxHex.length)
    assert.equal(signed.computedTxid.length, 64)
  })

  it('6. satisfies strict C++ CMescal::Compile requirements (root contract key, action name, Signatures array, hex nonce, and P2PKH equalverify-checksig)', () => {
    const multiAndPow = compileMescal({
      type: 'contract',
      name: 'StrictCppCompatibilityTest',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 2,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
        },
        { type: 'basic', role: 'drop' },
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: 1024,
          challenge: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90',
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    }, 'testnet')

    assert.equal(multiAndPow.valid, true, multiAndPow.error)
    // Root "contract" key must exist for C++ CMescal::Compile
    assert.ok(multiAndPow.normalizedJson.contract && typeof multiAndPow.normalizedJson.contract === 'object')
    assert.ok(Array.isArray(multiAndPow.normalizedJson.contract.actions))

    // Every action must have a string "name" field
    for (const act of multiAndPow.normalizedJson.actions) {
      assert.equal(typeof act.name, 'string')
      assert.ok(act.name.length > 0)
    }

    // multi-signature inputs must contain { name: "Signatures", type: "array", value: [...] }
    const msAction = multiAndPow.normalizedJson.actions[0]
    const sigArrInput = msAction.inputs.find((inp: any) => inp.name === 'Signatures' && inp.type === 'array')
    assert.ok(sigArrInput)
    assert.deepEqual(sigArrInput.value, [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub])

    // pow-miner inputs[0] ("nonce") must have a string hex value for C++ ParseHex(inputs[0]["value"].get_str())
    const powAction = multiAndPow.normalizedJson.actions[2]
    assert.equal(powAction.inputs[0].name, 'nonce')
    assert.equal(typeof powAction.inputs[0].value, 'string')
    assert.equal(isHex(powAction.inputs[0].value), true)

    // C++ decompilemescal output with check-signature-verification + 20-byte pubkey-hash compiles to P2PKH and normalizes to equalverify-checksig
    const cppDecompiledP2pkh = compileMescal({
      contract: {
        name: 'CppDecompiledP2PKH',
        actions: [
          {
            name: 'p2pkh',
            type: 'basic',
            role: 'check-signature-verification',
            inputs: [{ name: 'pubkey-hash', type: 'string', value: DEMO_KEYS.aliceHash160 }]
          }
        ]
      }
    }, 'testnet')
    assert.equal(cppDecompiledP2pkh.valid, true, cppDecompiledP2pkh.error)
    assert.equal(cppDecompiledP2pkh.normalizedJson.actions[0].role, 'equalverify-checksig')
    assert.match(cppDecompiledP2pkh.asm, /^OP_DUP OP_HASH160 .+ OP_EQUALVERIFY OP_CHECKSIG$/)

    // HTLC hash160 and OP_CHECKSIG check-signature-verification emit explicit mode: 'htlc-equal' and verify: false for C++ mescal.cpp parity
    const htlcAndSig = compileMescal({
      type: 'contract',
      name: 'HtlcAndCheckSigParity',
      actions: [
        { type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 },
        { type: 'basic', role: 'drop' },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    }, 'testnet')
    assert.equal(htlcAndSig.valid, true, htlcAndSig.error)
    assert.equal(htlcAndSig.normalizedJson.actions[0].mode, 'htlc-equal')
    assert.equal(htlcAndSig.normalizedJson.actions[0].inputs[0].name, 'hash160')
    assert.equal(htlcAndSig.normalizedJson.actions[0].inputs[0].type, 'hash160')
    assert.equal(htlcAndSig.normalizedJson.actions[2].verify, false)
  })
})

describe('11. KristaTech Core v1.6.0.0 (Protocol 70984) Sync & Consensus Hardening', () => {
  it('recognizes SEC-10 disabled legacy opcodes in ASM and rejects them during decompilation', () => {
    // 0xc9 = OP_PUBLISH, 0xca = OP_RUN, 0xc4 = OP_MLOAD
    assert.equal(scriptToAsm('51c9'), 'OP_1 OP_PUBLISH')
    assert.equal(scriptToAsm('51ca'), 'OP_1 OP_RUN')
    assert.equal(scriptToAsm('c4'), 'OP_MLOAD')

    const decPublish = decompileMescal('51c9')
    assert.equal(decPublish.valid, false)
    assert.match(decPublish.error || '', /SEC-10/i)
    assert.match(decPublish.error || '', /OP_PUBLISH/)
  })

  it('encodes pow-miner integer nonce as 4-byte uint32 LE and uses 32-byte challenge in templates', () => {
    const res = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: 1024,
          challenge: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90',
          pubkey: DEMO_KEYS.alicePub,
          time: 2900,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(res.valid, true, res.error)
    // 1024 (0x400) as uint32 little-endian = 00040000 (4 bytes = 8 hex chars)
    assert.equal(res.normalizedJson.actions[0].nonce, '00040000')
    assert.equal(res.normalizedJson.actions[0].challenge.length, 64)

    const tplPow = MESCAL_TEMPLATES.find(t => t.id === 'pow-lock-miner')
    assert.ok(tplPow)
    const tplJson = applyTemplateParams('pow-lock-miner', {})
    const tplCompiled = compileMescal(tplJson, 'testnet')
    assert.equal(tplCompiled.valid, true, tplCompiled.error)
    assert.equal(tplCompiled.normalizedJson.actions[0].nonce, '00000000')
    assert.equal(tplCompiled.normalizedJson.actions[0].challenge.length, 64)
    assert.equal(tplCompiled.warnings.some(w => w.code === 'NO_SIG_IN_BRANCH'), false)
    assert.equal(tplCompiled.warnings[0]?.code, 'AUDIT_PASSED')
  })

  it('audits v1.6.0.0 miner registration consensus rules (compressed pubkey, pubkey-hash match, block-height locktime, 4B nonce, 32B challenge)', () => {
    const badMiner = analyzeMescalJson({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: '0004',
          challenge: '00000000ffff0000',
          pubkey: DEMO_KEYS.alicePub,
          time: 1800000000,
          'pubkey-hash': DEMO_KEYS.secretHash160
        },
        {
          type: 'basic',
          role: 'coin-lock-miner',
          pubkey:
            '0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8',
          time: 2900,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })

    const codes = badMiner.warnings.map(w => w.code)
    assert.ok(codes.includes('POW_MINER_NONCE_SIZE'))
    assert.ok(codes.includes('POW_MINER_CHALLENGE_SIZE'))
    assert.ok(codes.includes('MINER_LOCKTIME_NOT_BLOCK_HEIGHT'))
    assert.ok(codes.includes('MINER_PUBKEY_HASH_MISMATCH'))
    assert.ok(codes.includes('MINER_UNCOMPRESSED_PUBKEY'))
  })

  it('tracks KRISTA v2.6.0.0 protocol version & removes fictional 0xb4/0xb5 opcode claims from guides', () => {
    assert.equal(KRISTA_PROTOCOL_VERSION, 71013)
    assert.equal(KRISTA_CORE_SUBVERSION, '/KristaTech Core:2.6.0/')

    const guideJson = JSON.stringify(SERVICE_HOWTO_GUIDES)
    assert.equal(guideJson.includes('OP_COINLOCKMINER'), false)
    assert.equal(guideJson.includes('OP_POWMINER'), false)
  })

  it('compiles & decompiles standalone hash-equalverify (OP_HASH160 <20B> OP_EQUALVERIFY) without swallowing into OP_IF', () => {
    const hashHex = DEMO_KEYS.secretHash160
    const compiled = compileMescal({
      type: 'contract',
      actions: [
        { type: 'basic', role: 'hash160', mode: 'hash-equalverify', hash: hashHex },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    })
    assert.equal(compiled.valid, true, compiled.error)
    assert.ok(compiled.scriptHex.startsWith(`a914${hashHex}88`), compiled.scriptHex)

    const dec = decompileMescal(compiled.scriptHex)
    assert.equal(dec.valid, true, dec.error)
    assert.equal(dec.contract.actions[0].role, 'hash160')
    assert.equal(dec.contract.actions[0].mode, 'hash-equalverify')

    // Following OP_IF must not absorb standalone hash-equalverify into expressions
    const withIf = compileMescal({
      type: 'contract',
      actions: [
        { type: 'basic', role: 'hash160', mode: 'hash-equalverify', hash: hashHex },
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub, verify: false }],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }]
        }
      ]
    })
    assert.equal(withIf.valid, true, withIf.error)
    const decIf = decompileMescal(withIf.scriptHex)
    assert.equal(decIf.valid, true, decIf.error)
    assert.equal(decIf.contract.actions.length, 2)
    assert.equal(decIf.contract.actions[0].mode, 'hash-equalverify')
    assert.equal(decIf.contract.actions[1].expressions.length, 1)
    assert.equal(decIf.contract.actions[1].expressions[0].role, 'check-signature-verification')
  })

  it('enforces inConditionExpr & strict 32-bit integer lock-time bounds matching Core v1.6.0.0 C++', () => {
    // Disallow non-boolean roles or verify:true inside if-condition expressions
    const invalidExprs: any[] = [
      { type: 'basic', role: 'hash160', mode: 'hash-equalverify', hash: DEMO_KEYS.secretHash160 },
      { type: 'basic', role: 'hash160', mode: 'cpp-push-hash160', hash: 'secret' },
      { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub, verify: true },
      { type: 'basic', role: 'lock-time', time: 100 },
      { type: 'basic', role: 'drop' },
      { type: 'basic', role: 'coin-lock-miner', pubkey: DEMO_KEYS.alicePub, time: 2900, 'pubkey-hash': DEMO_KEYS.aliceHash160 },
      { type: 'basic', role: 'pow-miner', nonce: '00000000', challenge: '00'.repeat(32), pubkey: DEMO_KEYS.alicePub, time: 2900, 'pubkey-hash': DEMO_KEYS.aliceHash160 }
    ]
    for (const expr of invalidExprs) {
      const res = compileMescal({
        type: 'contract',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [expr],
            true: [{ type: 'basic', role: 'number', value: 1 }]
          }
        ]
      })
      assert.equal(res.valid, false, `Expected failure for inConditionExpr role ${expr.role} mode ${expr.mode}`)
    }

    // Strict integer 32-bit lock-time bounds
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'lock-time', time: 100.5 }] }).valid, false)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'lock-time', time: -1 }] }).valid, false)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'lock-time', time: 4294967296 }] }).valid, false)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'lock-time', time: 0 }] }).valid, true)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'lock-time', time: 4294967295 }] }).valid, true)
  })
})

describe('12. KristaTech Core v1.6.0.0+ Faz 2/3 Hardening, BIP-342 Tapscript & KTDIP3 Sync', () => {
  it('recognizes BIP-342 OP_CODESEPARATOR (0xab), OP_CHECKSIGADD (0xba), and 520-byte leaf constant', () => {
    assert.equal(OPCODES.OP_CODESEPARATOR, 0xab)
    assert.equal(OPCODES.OP_CHECKSIGADD, 0xba)
    assert.equal(MAX_SCRIPT_ELEMENT_SIZE, 520)
    assert.equal(scriptToAsm('abba'), 'OP_CODESEPARATOR OP_CHECKSIGADD')
  })

  it('enforces Faz 2 compiler rejections (off-curve pubkeys, 4B CScriptNum bounds, non-empty expressions/branches/actions, verify boolean, 1..20 multisig)', () => {
    // Off-curve pubkey rejected
    assert.equal(
      compileMescal({
        type: 'contract',
        actions: [
          {
            type: 'basic',
            role: 'check-signature-verification',
            pubkey: '03de76ef1234a567bcde0123ef5678cd12345678ab12345678cd12345678ef1237'
          }
        ]
      }).valid,
      false
    )

    // 4-byte CScriptNum range [-2147483647, 2147483647]
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'number', value: 2147483648 }] }).valid, false)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'number', value: -2147483648 }] }).valid, false)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'number', value: 2147483647 }] }).valid, true)
    assert.equal(compileMescal({ type: 'contract', actions: [{ type: 'basic', role: 'number', value: -2147483647 }] }).valid, true)

    // Empty actions / empty expressions / empty true+false / non-boolean verify rejected
    assert.equal(compileMescal({ type: 'contract', actions: [] }).valid, false)
    assert.equal(
      compileMescal({
        type: 'contract',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [],
            true: [{ type: 'basic', role: 'number', value: 1 }]
          }
        ]
      }).valid,
      false
    )
    assert.equal(
      compileMescal({
        type: 'contract',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'number', value: 1 }],
            true: [],
            false: []
          }
        ]
      }).valid,
      false
    )
    assert.equal(
      compileMescal({
        type: 'contract',
        actions: [
          {
            type: 'basic',
            role: 'check-signature-verification',
            verify: 'yes',
            pubkey: DEMO_KEYS.alicePub
          }
        ]
      }).valid,
      false
    )

    // multi-signature supports 1 <= m <= n <= 20 and rejects n = 21
    const keys17 = Array.from({ length: 17 }, (_, idx) =>
      idx % 2 === 0 ? DEMO_KEYS.alicePub : DEMO_KEYS.bobPub
    )
    const ms17 = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'multi-signature', m: 2, n: 17, pubkeys: keys17 }]
    })
    assert.equal(ms17.valid, true, ms17.error)
    const dec17 = decompileMescal(ms17.scriptHex)
    assert.equal(dec17.valid, true, dec17.error)
    assert.equal(dec17.contract?.actions[0]?.role, 'multi-signature')
    assert.equal(dec17.contract?.actions[0]?.n, 17)

    const keys21 = Array.from({ length: 21 }, () => DEMO_KEYS.alicePub)
    assert.equal(
      compileMescal({
        type: 'contract',
        actions: [{ type: 'basic', role: 'multi-signature', m: 2, n: 21, pubkeys: keys21 }]
      }).valid,
      false
    )
  })

  it('enforces BIP-342 Tapscript OP_CHECKSIGADD spendability for multisig & P2SH fallback for legacy/oversized scripts', () => {
    const htlcJson = applyTemplateParams('htlc-atomic-swap', {})
    const htlcRes = compileMescal(htlcJson, 'testnet')
    assert.equal(htlcRes.valid, true, htlcRes.error)
    assert.equal(htlcRes.taproot.spendable, true)
    assert.equal(htlcRes.recommendedAddressType, 'taproot')

    const dmsJson = applyTemplateParams('dead-mans-switch', {})
    const dmsRes = compileMescal(dmsJson, 'testnet')
    assert.equal(dmsRes.valid, true, dmsRes.error)
    assert.equal(dmsRes.taproot.spendable, true)
    assert.equal(dmsRes.recommendedAddressType, 'taproot')

    // v2.6.0.0: multi-signature automatically compiles to Tapscript OP_CHECKSIGADD for P2TR while keeping legacy OP_CHECKMULTISIG in scriptHex
    const boardJson = applyTemplateParams('board-multisig', {})
    const boardRes = compileMescal(boardJson, 'testnet')
    assert.equal(boardRes.valid, true, boardRes.error)
    assert.equal(boardRes.taproot.spendable, true)
    assert.equal(boardRes.recommendedAddressType, 'taproot')
    assert.ok(boardRes.taprootAsm.includes('OP_CHECKSIGADD'))
    assert.ok(boardRes.asm.includes('OP_CHECKMULTISIG'))
    assert.ok(boardRes.taproot.leafScript.includes('ba'))
    assert.ok(boardRes.scriptHex.endsWith('55ae'))

    // Explicit "target": "legacy" stays restricted to Legacy P2SH
    const boardLegacyRes = compileMescal({ ...boardJson, target: 'legacy' }, 'testnet')
    assert.equal(boardLegacyRes.valid, true, boardLegacyRes.error)
    assert.equal(boardLegacyRes.taproot.spendable, false)
    assert.equal(boardLegacyRes.recommendedAddressType, 'p2sh')
    assert.match(boardLegacyRes.taproot.unsupportedReason || '', /legacy/i)
    assert.ok(boardLegacyRes.warnings.some(w => w.code === 'TAPSCRIPT_LEGACY_TARGET_P2SH_REQUIRED'))

    // 16 x check-signature-verification = 16 * 35 = 560 bytes > 520-byte BIP-342 leaf limit
    const oversized = compileMescal({
      type: 'contract',
      actions: Array.from({ length: 16 }, () => ({
        type: 'basic',
        role: 'check-signature-verification',
        verify: false,
        pubkey: DEMO_KEYS.alicePub
      }))
    })
    assert.equal(oversized.valid, true, oversized.error)
    assert.ok(oversized.byteSize > 520)
    assert.equal(oversized.taproot.spendable, false)
    assert.equal(oversized.recommendedAddressType, 'p2sh')
    assert.match(oversized.taproot.unsupportedReason || '', /520 bytes/)
    assert.ok(oversized.warnings.some(w => w.code === 'TAPSCRIPT_MAX_ELEMENT_SIZE'))
  })

  it('verifies all 24 MESCAL_TEMPLATES use non-empty if-condition expressions and compile/decompile cleanly', () => {
    function assertNoEmptyIfExpressions(node: any, ctx: string) {
      if (!node || typeof node !== 'object') return
      if (Array.isArray(node)) {
        for (const item of node) assertNoEmptyIfExpressions(item, ctx)
        return
      }
      if (node.type === 'condition' && node.role === 'if-condition') {
        assert.ok(Array.isArray(node.expressions) && node.expressions.length > 0, `Empty expressions in ${ctx}`)
      }
      if (node.actions) assertNoEmptyIfExpressions(node.actions, ctx)
      if (node.true) assertNoEmptyIfExpressions(node.true, ctx)
      if (node.false) assertNoEmptyIfExpressions(node.false, ctx)
    }

    assert.equal(MESCAL_TEMPLATES.length, 24)
    for (const tpl of MESCAL_TEMPLATES) {
      assertNoEmptyIfExpressions(tpl.mescalJson, `tpl.mescalJson:${tpl.id}`)
      const applied = applyTemplateParams(tpl.id, {})
      assertNoEmptyIfExpressions(applied, `applyTemplateParams:${tpl.id}`)
      const compiled = compileMescal(applied, 'testnet')
      assert.equal(compiled.valid, true, `Compile failed for ${tpl.id}: ${compiled.error}`)
      const dec = decompileMescal(compiled.scriptHex)
      assert.equal(dec.valid, true, `Decompile failed for ${tpl.id}: ${dec.error}`)
    }
  })

  it('exposes consolidated v2.6.0.0 3-gate upgrade schedule (ModelD, ADAM Quorum Enforcement, Treasury Governance) with zero spork references', () => {
    for (const net of ['mainnet', 'testnet', 'regtest'] as const) {
      const gates = KRISTA_CONSENSUS_UPGRADES_DEFAULT[net]
      const byName = new Map(gates.map(g => [g.name, g]))
      assert.equal(gates.length, 3, `Expected consolidated 3 gates on ${net}`)
      assert.equal(byName.get('ModelD')?.activationHeight, 200, `Expected ModelD=200 on ${net}`)
      assert.ok(byName.has('ADAM Quorum Enforcement'), `Expected ADAM Quorum Enforcement on ${net}`)
      assert.ok(byName.has('Treasury Governance'), `Expected Treasury Governance on ${net}`)
      for (const g of gates) {
        assert.equal(/spork/i.test(`${g.name} ${g.info}`), false, `Unexpected spork ref in ${net}/${g.name}`)
      }
    }
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.mainnet.map(g => [g.name, g])).get('ADAM Quorum Enforcement')?.activationHeight, 200)
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.testnet.map(g => [g.name, g])).get('ADAM Quorum Enforcement')?.activationHeight, 0)
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.regtest.map(g => [g.name, g])).get('ADAM Quorum Enforcement')?.activationHeight, 0)
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.mainnet.map(g => [g.name, g])).get('Treasury Governance')?.activationHeight, 200)
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.testnet.map(g => [g.name, g])).get('Treasury Governance')?.activationHeight, 200)
    assert.equal(new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT.regtest.map(g => [g.name, g])).get('Treasury Governance')?.activationHeight, 100)
  })
})

// ---------------------------------------------------------------------------
// 13. Core Hardening v4 Parity, BIP-341 Tapscript ECDSA Sighash & @noble/curves
// ---------------------------------------------------------------------------
describe('MESCAL V4 Hardening, BIP-341 Tapscript ECDSA & @noble/curves migration', () => {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

  it('has zero elliptic references in package.json and server/utils/mescal.ts and uses @noble/curves', () => {
    const pkgText = readFileSync(resolve(repoRoot, 'package.json'), 'utf8')
    const pkg = JSON.parse(pkgText)
    assert.equal(pkg.dependencies?.elliptic, undefined)
    assert.ok(pkg.dependencies?.['@noble/curves'])
    assert.equal(pkgText.includes('elliptic'), false)

    const mescalSrc = readFileSync(resolve(repoRoot, 'server/utils/mescal.ts'), 'utf8')
    assert.equal(/\belliptic\b/i.test(mescalSrc), false)
    assert.ok(mescalSrc.includes("from '@noble/curves/secp256k1'"))
  })

  it('computes BIP-341 Tapscript ECDSA sighash committing to spent amount, prevScriptPubKey, and tapleaf_hash', () => {
    const compiledA = compileMescal(
      {
        type: 'contract',
        actions: [
          { type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 },
          { type: 'basic', role: 'drop' },
          { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
        ]
      },
      'testnet'
    )
    assert.equal(compiledA.valid, true)

    const compiledB = compileMescal(
      {
        type: 'contract',
        actions: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }]
      },
      'testnet'
    )
    assert.equal(compiledB.valid, true)

    const privKeyHex = '0000000000000000000000000000000000000000000000000000000000000001'
    const baseParams = {
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      destinationAddress: compiledA.taproot.address,
      spendAmount: 50,
      inputAmountSats: 10_000_000_000n,
      prevScriptPubKeyHex: compiledA.taproot.scriptPubKey,
      lockTime: 0,
      leafScriptHex: compiledA.scriptHex,
      controlBlockHex: compiledA.taproot.controlBlock,
      appendTaprootScriptPath: true,
      privateKeyWif: privKeyHex,
      stackItems: [
        { type: 'signature' as const, value: '' },
        { type: 'preimage_text' as const, value: 'KRISTA2026' }
      ],
      network: 'testnet' as const
    }

    const sigAmt100 = buildAndSignUnlockTransaction(baseParams)
    const sigAmt200 = buildAndSignUnlockTransaction({
      ...baseParams,
      inputAmountSats: 20_000_000_000n
    })
    assert.equal(sigAmt100.signingError, null)
    assert.equal(sigAmt200.signingError, null)
    assert.equal(sigAmt100.sigVersion, 'SIGVERSION_TAPSCRIPT')
    assert.equal(sigAmt200.sigVersion, 'SIGVERSION_TAPSCRIPT')
    // Different spent amount with identical output must produce different BIP-341 TapSighash and DER signature
    assert.notEqual(sigAmt100.sighashHex, sigAmt200.sighashHex)
    assert.notEqual(sigAmt100.signatureHex, sigAmt200.signatureHex)

    // Verify low-S DER ECDSA signature against computed BIP-341 sighash with Alice's compressed pubkey
    assert.ok(sigAmt100.signatureHex && sigAmt100.signatureHex.endsWith('01'))
    const derNoHashTypeHex = sigAmt100.signatureHex!.slice(0, -2)
    assert.equal(
      secp256k1.verify(
        secp256k1.Signature.fromDER(derNoHashTypeHex).toCompactRawBytes(),
        Buffer.from(sigAmt100.sighashHex, 'hex'),
        Buffer.from(DEMO_KEYS.alicePub, 'hex')
      ),
      true
    )

    // Different prevScriptPubKey must yield a different BIP-341 TapSighash
    const sigOtherSpk = buildAndSignUnlockTransaction({
      ...baseParams,
      prevScriptPubKeyHex: compiledB.taproot.scriptPubKey
    })
    assert.notEqual(sigAmt100.sighashHex, sigOtherSpk.sighashHex)

    // Different tapleaf script in computeTaprootSighash must yield different TapSighash
    const shLeafA = computeTaprootSighash({
      version: 1,
      lockTime: 0,
      inputs: [
        {
          txid: baseParams.txid,
          vout: 0,
          sequence: 0xffffffff,
          spentAmountSats: 10_000_000_000n,
          spentScriptPubKey: Buffer.from(compiledA.taproot.scriptPubKey, 'hex')
        }
      ],
      outputs: [{ amountSats: 4_999_900_000n, scriptPubKey: Buffer.from(compiledA.taproot.scriptPubKey, 'hex') }],
      inputIndex: 0,
      hashType: 0x01,
      leafScript: Buffer.from(compiledA.scriptHex, 'hex')
    })
    const shLeafB = computeTaprootSighash({
      version: 1,
      lockTime: 0,
      inputs: [
        {
          txid: baseParams.txid,
          vout: 0,
          sequence: 0xffffffff,
          spentAmountSats: 10_000_000_000n,
          spentScriptPubKey: Buffer.from(compiledA.taproot.scriptPubKey, 'hex')
        }
      ],
      outputs: [{ amountSats: 4_999_900_000n, scriptPubKey: Buffer.from(compiledA.taproot.scriptPubKey, 'hex') }],
      inputIndex: 0,
      hashType: 0x01,
      leafScript: Buffer.from(compiledB.scriptHex, 'hex')
    })
    assert.notEqual(shLeafA.toString('hex'), shLeafB.toString('hex'))
    assert.equal(shLeafA.toString('hex'), sigAmt100.sighashHex)

    // Legacy P2SH (appendTaprootScriptPath=false) keeps SIGVERSION_BASE double-SHA256 sighash
    const legacySig = buildAndSignUnlockTransaction({
      ...baseParams,
      appendTaprootScriptPath: false
    })
    assert.equal(legacySig.sigVersion, 'SIGVERSION_BASE')
    assert.notEqual(legacySig.sighashHex, sigAmt100.sighashHex)
  })

  it('supports V4 <48B blsPubKey> <96B blsPoP> OP_2DROP miner registration decompile and recompile round-trip', () => {
    const blsPubKeyHex = 'aa'.repeat(48)
    const blsPoPHex = 'bb'.repeat(96)
    const challengeHex = '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90'

    const rawCoinLockV4 = Buffer.concat([
      pushData(Buffer.from(blsPubKeyHex, 'hex')),
      pushData(Buffer.from(blsPoPHex, 'hex')),
      Buffer.from([OPCODES.OP_2DROP]),
      pushData(Buffer.from(DEMO_KEYS.alicePub, 'hex')),
      Buffer.from([OPCODES.OP_DROP]),
      pushInt64(250000),
      Buffer.from([OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP, OPCODES.OP_DUP, OPCODES.OP_HASH160]),
      pushData(Buffer.from(DEMO_KEYS.aliceHash160, 'hex')),
      Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG])
    ]).toString('hex')

    const decCoin = decompileMescal(rawCoinLockV4)
    assert.equal(decCoin.valid, true, decCoin.error)
    assert.equal(decCoin.contract?.actions.length, 1)
    assert.equal(decCoin.contract?.actions[0].role, 'coin-lock-miner')
    assert.equal(decCoin.contract?.actions[0].blsPubKey, blsPubKeyHex)
    assert.equal(decCoin.contract?.actions[0].blsPoP, blsPoPHex)
    const recompCoin = compileMescal(decCoin.contract, 'testnet')
    assert.equal(recompCoin.valid, true, recompCoin.error)
    assert.equal(recompCoin.scriptHex, rawCoinLockV4)

    const rawPowLockV4 = Buffer.concat([
      pushData(Buffer.from(blsPubKeyHex, 'hex')),
      pushData(Buffer.from(blsPoPHex, 'hex')),
      Buffer.from([OPCODES.OP_2DROP]),
      pushData(Buffer.from('01020304', 'hex')),
      pushData(Buffer.from(challengeHex, 'hex')),
      pushData(Buffer.from(DEMO_KEYS.alicePub, 'hex')),
      Buffer.from([OPCODES.OP_DROP, OPCODES.OP_DROP, OPCODES.OP_DROP]),
      pushInt64(250000),
      Buffer.from([OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP, OPCODES.OP_DUP, OPCODES.OP_HASH160]),
      pushData(Buffer.from(DEMO_KEYS.aliceHash160, 'hex')),
      Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG])
    ]).toString('hex')

    const decPow = decompileMescal(rawPowLockV4)
    assert.equal(decPow.valid, true, decPow.error)
    assert.equal(decPow.contract?.actions.length, 1)
    assert.equal(decPow.contract?.actions[0].role, 'pow-miner')
    assert.equal(decPow.contract?.actions[0].blsPubKey, blsPubKeyHex)
    assert.equal(decPow.contract?.actions[0].blsPoP, blsPoPHex)
    const recompPow = compileMescal(decPow.contract, 'testnet')
    assert.equal(recompPow.valid, true, recompPow.error)
    assert.equal(recompPow.scriptHex, rawPowLockV4)
  })

  it('supports stack-input compile/decompile round-trip and ctr-antitheft-cold store round-trip', () => {
    const outsideExpr = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'stack-input' }]
    })
    assert.equal(outsideExpr.valid, false)
    assert.match(outsideExpr.error || '', /inside an if-condition expression/i)

    const vaultContract = {
      type: 'contract',
      name: 'StackInputVault',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ name: 'stack-input', type: 'basic', role: 'stack-input' }],
          true: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 2,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
            }
          ],
          false: [
            { type: 'basic', role: 'lock-time', time: 1790000000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
    const compiled = compileMescal(vaultContract, 'testnet')
    assert.equal(compiled.valid, true, compiled.error)
    assert.ok(compiled.scriptHex.startsWith('63')) // Starts directly with OP_IF (stack-input emits 0 bytes)
    const decompiled = decompileMescal(compiled.scriptHex)
    assert.equal(decompiled.valid, true, decompiled.error)
    assert.equal(decompiled.contract?.actions[0].expressions[0].role, 'stack-input')
    const recompiled = compileMescal(decompiled.contract, 'testnet')
    assert.equal(recompiled.valid, true, recompiled.error)
    assert.equal(recompiled.scriptHex, compiled.scriptHex)

    // Verify tracked store contract ctr-antitheft-cold round-trips cleanly
    const storeRaw = readFileSync(resolve(repoRoot, '.data/mescal-store.json'), 'utf8')
    const store = JSON.parse(storeRaw)
    const coldCtr = store.contracts.find((c: any) => c.id === 'ctr-antitheft-cold')
    assert.ok(coldCtr, 'Expected ctr-antitheft-cold in .data/mescal-store.json')
    const storeCompiled = compileMescal(coldCtr.mescalJson, 'testnet')
    assert.equal(storeCompiled.valid, true, storeCompiled.error)
    const storeDecompiled = decompileMescal(storeCompiled.scriptHex)
    assert.equal(storeDecompiled.valid, true, storeDecompiled.error)
    const storeRecompiled = compileMescal(storeDecompiled.contract, 'testnet')
    assert.equal(storeRecompiled.valid, true, storeRecompiled.error)
    assert.equal(storeRecompiled.scriptHex, storeCompiled.scriptHex)
  })

  it('enforces V4 520B hash160 bound, miner pubkey/challenge/nonce rules, OP_NOTIF/duplicate OP_ELSE errors, and Hardening v3/v4 upgrades', () => {
    const over520Hash = compileMescal({
      type: 'contract',
      actions: [{ type: 'basic', role: 'hash160', mode: 'cpp-push-hash160', value: 'aa'.repeat(521) }]
    })
    assert.equal(over520Hash.valid, false)
    assert.match(over520Hash.error || '', /520/)

    // 65-byte uncompressed pubkey generated from private key 1
    const uncompressedAlice = Buffer.from(
      secp256k1.getPublicKey(Buffer.from('0000000000000000000000000000000000000000000000000000000000000001', 'hex'), false)
    ).toString('hex')
    const coinLockUncomp = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'coin-lock-miner',
          pubkey: uncompressedAlice,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(coinLockUncomp.valid, false)

    const powUncomp = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: '01020304',
          challenge: '00'.repeat(32),
          pubkey: uncompressedAlice,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(powUncomp.valid, false)

    const powShortChallenge = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: '01020304',
          challenge: '00000000ffff0000',
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(powShortChallenge.valid, false)

    const powOddNonce = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: 'abc',
          challenge: '00'.repeat(32),
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(powOddNonce.valid, false)

    const powOver520Nonce = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'basic',
          role: 'pow-miner',
          nonce: 'aa'.repeat(521),
          challenge: '00'.repeat(32),
          pubkey: DEMO_KEYS.alicePub,
          time: 250000,
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    })
    assert.equal(powOver520Nonce.valid, false)

    // OP_NOTIF (0x64) and duplicate OP_ELSE (0x67 ... 0x67 ... 0x68)
    const notifRes = decompileMescal('51645168')
    assert.equal(notifRes.valid, false)
    assert.equal(notifRes.error, 'OP_NOTIF is not supported in MESCAL contracts')

    const dupElseRes = decompileMescal('5163516752675368')
    assert.equal(dupElseRes.valid, false)
    assert.equal(dupElseRes.error, 'Duplicate OP_ELSE in MESCAL contract')

    // Consolidated v2.6.0.0 upgrade gates in KRISTA_CONSENSUS_UPGRADES_DEFAULT
    for (const net of ['mainnet', 'testnet', 'regtest'] as const) {
      const byName = new Map(KRISTA_CONSENSUS_UPGRADES_DEFAULT[net].map(g => [g.name, g]))
      assert.equal(byName.get('ModelD')?.activationHeight, 200, `Expected ModelD=200 on ${net}`)
      assert.ok(byName.has('ADAM Quorum Enforcement'), `Expected ADAM Quorum Enforcement on ${net}`)
      assert.ok(byName.has('Treasury Governance'), `Expected Treasury Governance on ${net}`)
    }
  })
})

describe('14. KristaTech Core v2.6.0.0 (Protocol 71013) — Tapscript OP_CHECKSIGADD, CTV/P2A, Decompiler Hardening & Native SegWit', () => {
  it('compiles & decompiles Tapscript multi-signature (OP_CHECKSIGADD + OP_NUMEQUAL) with x-only and compressed keys', () => {
    const aliceX = DEMO_KEYS.alicePub.slice(2)
    const bobX = DEMO_KEYS.bobPub.slice(2)
    const charlieX = DEMO_KEYS.charliePub.slice(2)

    assert.equal(isValidXOnlyPubkeyHex(aliceX), true)
    assert.equal(isValidXOnlyPubkeyHex('00'.repeat(32)), false)
    assert.equal(isValidXOnlyPubkeyHex(DEMO_KEYS.alicePub), false)

    // 32-byte x-only keys must be rejected in legacy mode
    const legacyXOnlyErr = compileMescal({
      type: 'contract',
      actions: [
        { type: 'basic', role: 'multi-signature', m: 2, n: 3, pubkeys: [aliceX, bobX, charlieX] }
      ]
    })
    assert.equal(legacyXOnlyErr.valid, false)

    // With target: "tapscript", x-only multi-signature compiles to <pk0> OP_CHECKSIG <pk1> OP_CHECKSIGADD <pk2> OP_CHECKSIGADD 2 OP_NUMEQUAL
    const tapXOnly = compileMescal({
      type: 'contract',
      target: 'tapscript',
      actions: [
        { type: 'basic', role: 'multi-signature', m: 2, n: 3, pubkeys: [aliceX, bobX, charlieX] }
      ]
    })
    assert.equal(tapXOnly.valid, true, tapXOnly.error)
    assert.equal(tapXOnly.target, 'tapscript')
    assert.equal(tapXOnly.taproot.spendable, true)
    assert.ok(tapXOnly.asm.includes('OP_CHECKSIG'))
    assert.ok(tapXOnly.asm.includes('OP_CHECKSIGADD'))
    assert.ok(tapXOnly.asm.includes('OP_NUMEQUAL'))
    assert.equal(tapXOnly.asm.includes('OP_CHECKMULTISIG'), false)

    const decXOnly = decompileMescal(tapXOnly.scriptHex)
    assert.equal(decXOnly.valid, true, decXOnly.error)
    assert.equal(decXOnly.target, 'tapscript')
    assert.equal(decXOnly.contract?.target, 'tapscript')
    assert.equal(decXOnly.contract?.actions[0].role, 'multi-signature')
    assert.equal(decXOnly.contract?.actions[0].m, 2)
    assert.equal(decXOnly.contract?.actions[0].n, 3)
    const recompXOnly = compileMescal(decXOnly.contract!)
    assert.equal(recompXOnly.valid, true, recompXOnly.error)
    assert.equal(recompXOnly.scriptHex, tapXOnly.scriptHex)

    // Nested OP_IF + Tapscript multisig with 33-byte compressed ECDSA pubkeys preserves target: "tapscript"
    const nestedTap = compileMescal({
      type: 'contract',
      target: 'tapscript',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'stack-input' }],
          true: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 2,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
            }
          ],
          false: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.charliePub }]
        }
      ]
    })
    assert.equal(nestedTap.valid, true, nestedTap.error)
    const decNested = decompileMescal(nestedTap.scriptHex)
    assert.equal(decNested.valid, true, decNested.error)
    assert.equal(decNested.contract?.target, 'tapscript')
    assert.equal(decNested.contract?.actions[0].true[0].role, 'multi-signature')
    const recompNested = compileMescal(decNested.contract!)
    assert.equal(recompNested.valid, true, recompNested.error)
    assert.equal(recompNested.scriptHex, nestedTap.scriptHex)

    // Explicit target: "legacy" is incompatible with targetOverride="tapscript" and invalid targets fail
    const badTarget = compileMescal({
      type: 'contract',
      target: 'unknown',
      actions: [{ type: 'basic', role: 'number', value: 1 }]
    })
    assert.equal(badTarget.valid, false)

    const mismatchTarget = compileMescal(
      {
        type: 'contract',
        target: 'legacy',
        actions: [{ type: 'basic', role: 'number', value: 1 }]
      },
      'testnet',
      DEFAULT_TAPROOT_INTERNAL_KEY,
      'tapscript'
    )
    assert.equal(mismatchTarget.valid, false)
    assert.match(mismatchTarget.error || '', /incompatible with Tapscript/i)
  })

  it('rejects 15-of-15 Tapscript multisig over 520-byte leaf limit from Taproot spendability', () => {
    const keys15 = Array.from({ length: 15 }, (_, idx) =>
      idx % 2 === 0 ? DEMO_KEYS.alicePub : DEMO_KEYS.bobPub
    )
    const res15 = compileMescal({
      type: 'contract',
      target: 'tapscript',
      actions: [{ type: 'basic', role: 'multi-signature', m: 15, n: 15, pubkeys: keys15 }]
    })
    assert.equal(res15.valid, true, res15.error)
    assert.ok(res15.byteSize > MAX_SCRIPT_ELEMENT_SIZE)
    assert.equal(res15.taproot.spendable, false)
    assert.equal(res15.recommendedAddressType, 'p2sh')
    assert.ok(res15.warnings.some(w => w.code === 'TAPSCRIPT_MAX_ELEMENT_SIZE'))
  })

  it('serializes Native SegWit BIP-144 witness Taproot spend TXs (empty scriptSig, distinct WTXID) and supports BIP-340 Schnorr signing', () => {
    const privHex = '0000000000000000000000000000000000000000000000000000000000000001'
    const xOnlyAlice = DEMO_KEYS.alicePub.slice(2)
    const tapCompiled = compileMescal(
      {
        type: 'contract',
        target: 'tapscript',
        actions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: xOnlyAlice }]
      },
      'testnet'
    )
    assert.equal(tapCompiled.valid, true, tapCompiled.error)

    const schnorrTx = buildAndSignUnlockTransaction({
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      destinationAddress: tapCompiled.taproot.address,
      spendAmount: 50,
      inputAmountSats: 10_000_000_000n,
      prevScriptPubKeyHex: tapCompiled.taproot.scriptPubKey,
      lockTime: 0,
      leafScriptHex: tapCompiled.taproot.leafScript,
      controlBlockHex: tapCompiled.taproot.controlBlock,
      appendTaprootScriptPath: true,
      privateKeyWif: privHex,
      signatureScheme: 'schnorr',
      stackItems: [{ type: 'signature', value: '' }],
      network: 'testnet'
    })

    assert.equal(schnorrTx.signingError, null)
    assert.equal(schnorrTx.isSegWitWitness, true)
    assert.equal(schnorrTx.signerPubkey, xOnlyAlice)
    assert.equal(schnorrTx.signatureHex?.length, 128) // 64-byte BIP-340 Schnorr SIGHASH_DEFAULT
    assert.notEqual(schnorrTx.computedWtxid, schnorrTx.computedTxid)
    // BIP-144 header: nVersion (01000000) + marker (00) + flag (01) + vin count (01) + 36B outpoint + empty scriptSig (00)
    assert.ok(schnorrTx.signedRawTxHex.startsWith('01000000000101'))
    const rawBytes = Buffer.from(schnorrTx.signedRawTxHex, 'hex')
    assert.equal(rawBytes[4], 0x00)
    assert.equal(rawBytes[5], 0x01)
    assert.equal(rawBytes[43], 0x00) // empty scriptSig length byte on wire

    // Verify BIP-340 Schnorr signature against sighashHex and 32-byte x-only pubkey
    assert.equal(
      schnorr.verify(
        Buffer.from(schnorrTx.signatureHex!, 'hex'),
        Buffer.from(schnorrTx.sighashHex, 'hex'),
        Buffer.from(xOnlyAlice, 'hex')
      ),
      true
    )

    // Legacy P2SH keeps non-witness serialization where computedWtxid === computedTxid
    const legacyTx = buildAndSignUnlockTransaction({
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      destinationAddress: tapCompiled.p2shAddress,
      spendAmount: 50,
      lockTime: 0,
      leafScriptHex: tapCompiled.scriptHex,
      appendTaprootScriptPath: false,
      privateKeyWif: privHex,
      stackItems: [{ type: 'signature', value: '' }],
      network: 'testnet'
    })
    assert.equal(legacyTx.isSegWitWitness, false)
    assert.equal(legacyTx.computedWtxid, legacyTx.computedTxid)
    assert.equal(legacyTx.signedRawTxHex.startsWith('010000000001'), false)
  })

  it('supports SegWit v0 Bech32 (kt1q / tk1q) decoding in addressToScriptPubKey', () => {
    const p2wpkhProg = Buffer.from(DEMO_KEYS.aliceHash160, 'hex')
    const segwitV0Main = encodeBech32Address('kt', 0, p2wpkhProg)
    const segwitV0Test = encodeBech32Address('tk', 0, p2wpkhProg)
    assert.ok(segwitV0Main.startsWith('kt1q'))
    assert.ok(segwitV0Test.startsWith('tk1q'))

    const decoded = decodeBech32mAddress(segwitV0Main)
    assert.ok(decoded)
    assert.equal(decoded.witnessVersion, 0)
    assert.deepEqual(decoded.program, p2wpkhProg)

    const spk = addressToScriptPubKey(segwitV0Main)
    assert.ok(spk)
    assert.equal(spk.toString('hex'), `0014${DEMO_KEYS.aliceHash160}`)
  })

  it('rejects nested condition inside expressions, >2048 compile steps, and emits BARE_MESCAL_POLICY_LIMIT warnings', () => {
    // Nested condition inside if-condition expressions must fail (matches Core mescal.cpp:443)
    const nestedCondExpr = compileMescal({
      type: 'contract',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'condition',
              role: 'if-condition',
              expressions: [{ type: 'basic', role: 'number', value: 1 }],
              true: [{ type: 'basic', role: 'number', value: 1 }]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }]
        }
      ]
    })
    assert.equal(nestedCondExpr.valid, false)
    assert.match(nestedCondExpr.error || '', /Nested condition/i)

    // Complexity cap (>2048 compile steps)
    const deepActions = Array.from({ length: MAX_MESCAL_COMPILE_STEPS + 1 }, () => ({
      type: 'basic',
      role: 'number',
      value: 1
    }))
    const tooComplex = compileMescal({ type: 'contract', actions: deepActions })
    assert.equal(tooComplex.valid, false)
    assert.match(tooComplex.error || '', /complexity/i)

    // Bare MESCAL policy: >15 accurate sigops triggers BARE_MESCAL_POLICY_LIMIT
    assert.equal(MAX_STANDARD_BARE_MESCAL_SIZE, 1650)
    assert.equal(MAX_STANDARD_BARE_MESCAL_SIGOPS, 15)
    const sigHeavy = compileMescal({
      type: 'contract',
      actions: Array.from({ length: 16 }, () => ({
        type: 'basic',
        role: 'check-signature-verification',
        verify: false,
        pubkey: DEMO_KEYS.alicePub
      }))
    })
    assert.equal(sigHeavy.valid, true, sigHeavy.error)
    assert.equal(sigHeavy.sigOpCount, 16)
    assert.equal(computeAccurateSigOpCount(Buffer.from(sigHeavy.scriptHex, 'hex')), 16)
    assert.ok(sigHeavy.warnings.some(w => w.code === 'BARE_MESCAL_POLICY_LIMIT'))
  })

  it('generates browser-local keypairs, signs Taproot/ECDSA sighashes locally, and enforces server key/wallet isolation guards', () => {
    const kpMain = generateClientKeypair('mainnet')
    const kpTest = generateClientKeypair('testnet')
    assert.ok(kpMain.address.startsWith('KT'))
    assert.ok(kpTest.address.startsWith('kt'))
    assert.equal(kpMain.publicKeyCompressed.length, 66)
    assert.equal(kpMain.xOnlyPubkey.length, 64)
    assert.equal(kpMain.pubkeyHash160.length, 40)

    const compiled = compileMescal(
      {
        type: 'contract',
        target: 'tapscript',
        actions: [{ type: 'basic', role: 'check-signature-verification', verify: true, pubkey: kpMain.xOnlyPubkey }]
      },
      'mainnet'
    )
    assert.equal(compiled.valid, true, compiled.error)

    const preview = buildAndSignUnlockTransaction({
      txid: '8f3e4c91a72d0b6e5c4a19f2e3b8d7c6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0',
      vout: 0,
      destinationAddress: compiled.taproot.address,
      spendAmount: 50,
      lockTime: 0,
      leafScriptHex: compiled.scriptHex,
      appendTaprootScriptPath: true,
      signatureScheme: 'schnorr',
      stackItems: [{ type: 'signature', value: '' }],
      network: 'mainnet'
    })
    assert.equal(preview.signatureHex, null)

    const schnorrSig = signSighashLocally(preview.sighashHex, kpMain.wif, 'schnorr')
    assert.equal(schnorrSig.valid, true)
    assert.equal(schnorrSig.signatureHex?.length, 128)
    assert.equal(
      schnorr.verify(
        Buffer.from(schnorrSig.signatureHex!, 'hex'),
        Buffer.from(preview.sighashHex, 'hex'),
        Buffer.from(kpMain.xOnlyPubkey, 'hex')
      ),
      true
    )

    const ecdsaSig = signSighashLocally(preview.sighashHex, kpMain.privateKeyHex, 'ecdsa')
    assert.equal(ecdsaSig.valid, true)
    assert.ok(ecdsaSig.signatureHex!.endsWith('01'))

    // Verify server API handlers enforce keypair 410 & privateKeyWif 400 rejection & no fundViaRpc
    const here = dirname(fileURLToPath(import.meta.url))
    const cryptoApiSrc = readFileSync(resolve(here, '../server/api/crypto.ts'), 'utf8')
    const contractsApiSrc = readFileSync(resolve(here, '../server/api/contracts.ts'), 'utf8')
    assert.ok(cryptoApiSrc.includes('statusCode: 410'))
    assert.ok(contractsApiSrc.includes('Private keys must never be sent to the server'))
    assert.equal(contractsApiSrc.includes('sendtoaddress'), false)
  })

  it('recognizes BIP-119 OP_CHECKTEMPLATEVERIFY (0xb3), Pay-to-Anchor (P2A), and BIP-352 Silent Payment HRPs', () => {
    assert.equal(OPCODES.OP_CHECKTEMPLATEVERIFY, 0xb3)
    assert.equal(OPCODES.OP_NOP4, 0xb3)
    assert.equal(scriptToAsm('b3'), 'OP_CHECKTEMPLATEVERIFY')

    assert.equal(PAY_TO_ANCHOR_SCRIPT_HEX, '51024e73')
    assert.equal(isPayToAnchorScript('51024e73'), true)
    assert.equal(isPayToAnchorScript(Buffer.from('51024e73', 'hex')), true)
    assert.equal(isPayToAnchorScript('5120' + '00'.repeat(32)), false)

    assert.deepEqual(SILENT_PAYMENT_HRPS, {
      mainnet: 'ktsp',
      testnet: 'tksp',
      regtest: 'ktrtsp'
    })
  })

  it('enforces MAX_MESCAL_EC_PUBKEY_CHECKS = 64 DoS cap during decompilation', () => {
    assert.equal(MAX_MESCAL_EC_PUBKEY_CHECKS, 64)
    const aliceXOnly = DEMO_KEYS.alicePub.slice(2)
    const singleCheckHex = `20${aliceXOnly}ad` // <32B x-only pk> OP_CHECKSIGVERIFY

    const ok64 = decompileMescal(singleCheckHex.repeat(64))
    assert.equal(ok64.valid, true, ok64.error)
    assert.equal(ok64.target, 'tapscript')
    assert.equal(ok64.contract?.actions.length, 64)

    const err65 = decompileMescal(singleCheckHex.repeat(65))
    assert.equal(err65.valid, false)
    assert.equal(err65.error, 'Exceeded maximum EC pubkey parses in MESCAL script')
  })

  it('enforces strict minimal non-negative locktime decoding (DecodeLockTimeSlot parity)', () => {
    // Valid minimal locktimes
    const lt0 = decompileMescal('00b175')
    assert.equal(lt0.valid, true, lt0.error)
    assert.equal(lt0.contract?.actions[0].role, 'lock-time')
    assert.equal(lt0.contract?.actions[0].time, 0)

    const lt5 = decompileMescal('55b175')
    assert.equal(lt5.valid, true, lt5.error)
    assert.equal(lt5.contract?.actions[0].role, 'lock-time')
    assert.equal(lt5.contract?.actions[0].time, 5)

    const ltMaxUint32 = decompileMescal('05ffffffff00b175')
    assert.equal(ltMaxUint32.valid, true, ltMaxUint32.error)
    assert.equal(ltMaxUint32.contract?.actions[0].role, 'lock-time')
    assert.equal(ltMaxUint32.contract?.actions[0].time, 4294967295)

    // Non-minimal, negative, and >5-byte locktimes must be rejected
    const invalidLockTimes = [
      '0100b175', // non-minimal 1-byte 0x00
      '0105b175', // non-minimal 1-byte 0x05
      '0110b175', // non-minimal 1-byte 0x10
      '0180b175', // negative zero 0x80
      '0181b175', // negative -1
      '020500b175', // non-minimal trailing 0x00
      '06010203040506b175' // 6-byte push
    ]
    for (const hex of invalidLockTimes) {
      const res = decompileMescal(hex)
      assert.equal(res.valid, false, `Expected invalid locktime rejection for ${hex}`)
    }

    // Non-minimal locktime (0105) inside coin-lock-miner script must also be rejected
    const badCoinLock = `${Buffer.concat([
      pushData(Buffer.from(DEMO_KEYS.alicePub, 'hex')),
      Buffer.from([OPCODES.OP_DROP, 0x01, 0x05, OPCODES.OP_CHECKLOCKTIMEVERIFY, OPCODES.OP_DROP, OPCODES.OP_DUP, OPCODES.OP_HASH160]),
      pushData(Buffer.from(DEMO_KEYS.aliceHash160, 'hex')),
      Buffer.from([OPCODES.OP_EQUALVERIFY, OPCODES.OP_CHECKSIG])
    ]).toString('hex')}`
    assert.equal(decompileMescal(badCoinLock).valid, false)
  })
})
