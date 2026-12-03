export interface TemplateParamField {
  key: string
  labelTr: string
  labelEn: string
  type: 'pubkey' | 'pubkey_hash' | 'hash160' | 'locktime' | 'number' | 'pubkey_list' | 'text'
  defaultValue: any
  helpTr?: string
  helpEn?: string
}

export interface MescalTemplateItem {
  id: string
  category:
    | 'security'
    | 'defi'
    | 'commerce'
    | 'dao'
    | 'gaming'
    | 'iot'
    | 'mining'
  categoryLabelTr: string
  categoryLabelEn: string
  icon: string
  nameTr: string
  nameEn: string
  badgeTr: string
  badgeEn: string
  descTr: string
  descEn: string
  problemTr: string
  problemEn: string
  solutionTr: string
  solutionEn: string
  unlockGuideTr: string
  unlockGuideEn: string
  cscriptPattern: string
  parameters: TemplateParamField[]
  mescalJson: Record<string, any>
}

// Deterministic clean sample keys for out-of-the-box valid compilation
export const DEMO_KEYS = {
  alicePub: '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798',
  bobPub: '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5',
  charliePub: '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
  davePub: '03dff1d77f2a671c5f36183726db2341be58feae1da2deced843240f7b502ba659',
  erinPub: '02352bbf4a4cdd12564f93fa332ce333301d9ad40271f8107181340aef25be59d5',
  aliceHash160: '751e76e8199196d454941c45d1b3a323f1433bd6',
  secretHash160: 'b472a266d0bd89c13706a4132ccfb16f7c3b9fcb', // HASH160("KRISTA2026")
  cancelHash160: '3a4f9e2b1d8c7a6e5f4b3c2d1e0f9a8b7c6d5e4f'
}

export const MESCAL_TEMPLATES: MescalTemplateItem[] = [
  // ==================== 1. PERSONAL SECURITY & INHERITANCE ====================
  {
    id: 'time-locked-deposit',
    category: 'security',
    categoryLabelTr: 'Kişisel Güvenlik & Miras',
    categoryLabelEn: 'Personal Security & Inheritance',
    icon: 'i-lucide-clock',
    nameTr: 'Vadeli Mevduat (Time-Locked Deposit)',
    nameEn: 'Time-Locked Deposit Vault',
    badgeTr: 'CLTV + Tek İmza',
    badgeEn: 'CLTV + Single Sig',
    descTr: 'Belirlenen blok yüksekliği veya UNIX zaman damgasına kadar harcanamayan kişisel tasarruf kasası.',
    descEn: 'Personal savings vault that cannot be spent until a specific block height or UNIX timestamp is reached.',
    problemTr: 'Kullanıcı birikimlerini panik satışlarından korumak veya belirli bir tarihe kadar dokunulmaz kılmak istiyor.',
    problemEn: 'The user wants to protect savings from panic selling or lock funds until a target date.',
    solutionTr: 'OP_CHECKLOCKTIMEVERIFY (lock-time) ile zaman kilidi imza doğrulamasından önce uygulanır; süre dolmadan hiçbir işlem blokzincir tarafından kabul edilmez.',
    solutionEn: 'Enforces OP_CHECKLOCKTIMEVERIFY before signature verification; the L-1 consensus rejects any spend transaction before maturity.',
    unlockGuideTr: 'Harcama işleminin nLockTime alanı kilit süresine eşit/büyük ayarlanır ve <Owner_Signature> yığına (stack) eklenir.',
    unlockGuideEn: 'Set transaction nLockTime >= lock time and push <Owner_Signature> onto the scriptSig stack.',
    cscriptPattern: '<Timestamp> OP_CHECKLOCKTIMEVERIFY OP_DROP <Owner_PubKey> OP_CHECKSIG',
    parameters: [
      {
        key: 'unlockTime',
        labelTr: 'Kilit Açılış Zamanı (Blok veya UNIX Timestamp)',
        labelEn: 'Unlock Time (Block Height or UNIX Timestamp)',
        type: 'locktime',
        defaultValue: 1798761600,
        helpTr: '500.000.000 altı değerler Blok Yüksekliği, üstü değerler UNIX Saniye olarak yorumlanır.',
        helpEn: 'Values < 500,000,000 are interpreted as Block Height; >= 500,000,000 as UNIX Timestamp.'
      },
      {
        key: 'ownerPubkey',
        labelTr: 'Kasa Sahibi Açık Anahtarı (Compressed PubKey)',
        labelEn: 'Vault Owner Compressed Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'TimeLockedDeposit',
      actions: [
        { type: 'basic', role: 'lock-time', time: 1798761600 },
        { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
      ]
    }
  },
  {
    id: 'anti-theft-vault',
    category: 'security',
    categoryLabelTr: 'Kişisel Güvenlik & Miras',
    categoryLabelEn: 'Personal Security & Inheritance',
    icon: 'i-lucide-shield-alert',
    nameTr: 'Hırsızlık Önleyici Kasa (Anti-Theft Vault)',
    nameEn: 'Anti-Theft Hot/Cold Vault',
    badgeTr: 'IF/ELSE + Soğuk Kurtarma',
    badgeEn: 'IF/ELSE + Cold Override',
    descTr: 'Soğuk cüzdan+Sıcak cüzdan (2/2) ile anında harcama veya yalnızca Sıcak cüzdan ile 7 gün gecikmeli harcama sağlar.',
    descEn: 'Allows instant spending with Cold+Hot keys (2-of-2), or delayed spending with Hot key alone after a cooldown.',
    problemTr: 'Günlük kullanılan sıcak cüzdan çalınırsa saldırgan tüm fonları saniyeler içinde boşaltabilir.',
    problemEn: 'If a daily hot wallet key is compromised, an attacker can drain all funds immediately.',
    solutionTr: 'IF koşulu 2-of-2 (Sıcak + Soğuk) imza ile anında çekimi doğrular (OP_1). ELSE dalında tek sıcak anahtar 7 gün beklemek zorundadır; KristaTech Core v2.3.1.0 multi-signature kuralını Taproot (P2TR) için otomatik OP_CHECKSIGADD zincirine (<=520B) ve P2SH için OP_CHECKMULTISIG’e derler.',
    solutionEn: 'IF condition verifies 2-of-2 (Hot+Cold) signatures for instant spending (OP_1). ELSE branch enforces a time-lock for the Hot key alone; KristaTech Core v2.3.1.0 compiles multi-signature automatically to BIP-342 OP_CHECKSIGADD for Taproot (P2TR, <=520B) and OP_CHECKMULTISIG for P2SH.',
    unlockGuideTr: 'Anında çekim (Taproot P2TR / OP_CHECKSIGADD): <Cold_Sig> <Hot_Sig> | (Legacy P2SH): OP_0 <Hot_Sig> <Cold_Sig>. Gecikmeli sıcak çekim: <Hot_Sig> (IF=FALSE) + nLockTime >= Kilit.',
    unlockGuideEn: 'Instant spend (Taproot P2TR / OP_CHECKSIGADD): <Cold_Sig> <Hot_Sig> | (Legacy P2SH): OP_0 <Hot_Sig> <Cold_Sig>. Delayed hot spend: <Hot_Sig> (ELSE branch) with nLockTime >= Lock.',
    cscriptPattern: '2 <Hot_PK> <Cold_PK> 2 OP_CHECKMULTISIG OP_IF OP_1 OP_ELSE <Delay> OP_CLTV OP_DROP <Hot_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'hotPubkey',
        labelTr: 'Sıcak Cüzdan Açık Anahtarı (Hot Key)',
        labelEn: 'Hot Wallet Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'coldPubkey',
        labelTr: 'Soğuk Cüzdan Açık Anahtarı (Cold Key)',
        labelEn: 'Cold Recovery Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'delayTime',
        labelTr: 'Sıcak Cüzdan Güvenlik Bekleme Süresi (Timestamp/Blok)',
        labelEn: 'Hot Wallet Cooldown Time (Timestamp/Block)',
        type: 'locktime',
        defaultValue: 1790000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'AntiTheftVault',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 2,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1790000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'social-recovery',
    category: 'security',
    categoryLabelTr: 'Kişisel Güvenlik & Miras',
    categoryLabelEn: 'Personal Security & Inheritance',
    icon: 'i-lucide-users-round',
    nameTr: 'Sosyal Kurtarma Cüzdanı (Social Recovery)',
    nameEn: 'Social Recovery Wallet (Guardians)',
    badgeTr: 'Tek İmza + 2/3 Vasi',
    badgeEn: 'Single Sig + 2/3 Guardians',
    descTr: 'Anahtarınızı kaybederseniz, atadığınız 3 güvenilir vasiden 2’sinin onayı ve zaman kilidi sonrasında fonlarınızı kurtarın.',
    descEn: 'Spend anytime with your primary key, or recover funds via 2-of-3 trusted guardians after a safety time-lock.',
    problemTr: 'Kullanıcı seed kelimelerini kaybederse fonlar sonsuza dek kaybolur; ancak vasilere anında harcama yetkisi vermek de risklidir.',
    problemEn: 'Losing a seed phrase permanently locks funds, yet granting guardians immediate spending power is risky.',
    solutionTr: 'IF koşulu sahibinin imzasını (OP_CHECKSIG) doğrudan sınar ve geçerse OP_1 ile onaylar. ELSE dalı ise zaman kilidi sonrası 2-of-3 vasi imzası gerektirir; Core v2.3.1.0 çoklu imzayı Taproot (P2TR) için OP_CHECKSIGADD’e, P2SH için OP_CHECKMULTISIG’e derler.',
    solutionEn: 'IF condition evaluates the owner OP_CHECKSIG and yields OP_1 on match. ELSE branch requires a time-lock expiration plus 2-of-3 guardian signatures; Core v2.3.1.0 compiles multisig to OP_CHECKSIGADD for Taproot (P2TR) and OP_CHECKMULTISIG for Legacy P2SH.',
    unlockGuideTr: 'Normal harcama: <Owner_Sig>. Vasi kurtarması: Taproot’ta (OP_CHECKSIGADD) <G3_empty_or_Sig> <G2_Sig> <G1_Sig> <Owner_empty>; P2SH’ta OP_0 <G1_Sig> <G2_Sig> OP_0 (nLockTime >= Kurtarma Zamanı).',
    unlockGuideEn: 'Owner spend: <Owner_Sig>. Guardian recovery: on Taproot (OP_CHECKSIGADD) reverse witness slots + empty Owner slot; on P2SH OP_0 <G1_Sig> <G2_Sig> OP_0 (with nLockTime >= Recovery Time).',
    cscriptPattern: '<Owner_PK> OP_CHECKSIG OP_IF OP_1 OP_ELSE <LockTime> OP_CLTV OP_DROP 2 <G1> <G2> <G3> 3 OP_CHECKMULTISIG OP_ENDIF',
    parameters: [
      {
        key: 'ownerPubkey',
        labelTr: 'Cüzdan Sahibi Açık Anahtarı',
        labelEn: 'Wallet Owner Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'recoveryLockTime',
        labelTr: 'Vasi Kurtarma Zaman Kilidi',
        labelEn: 'Guardian Recovery Time-Lock',
        type: 'locktime',
        defaultValue: 1795000000
      },
      {
        key: 'guardian1',
        labelTr: '1. Vasi Açık Anahtarı (Guardian 1)',
        labelEn: 'Guardian 1 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'guardian2',
        labelTr: '2. Vasi Açık Anahtarı (Guardian 2)',
        labelEn: 'Guardian 2 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      },
      {
        key: 'guardian3',
        labelTr: '3. Vasi Açık Anahtarı (Guardian 3)',
        labelEn: 'Guardian 3 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.davePub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'SocialRecoveryVault',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1795000000 },
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 3,
              pubkeys: [DEMO_KEYS.bobPub, DEMO_KEYS.charliePub, DEMO_KEYS.davePub]
            }
          ]
        }
      ]
    }
  },
  {
    id: 'dead-mans-switch',
    category: 'security',
    categoryLabelTr: 'Kişisel Güvenlik & Miras',
    categoryLabelEn: 'Personal Security & Inheritance',
    icon: 'i-lucide-heart-handshake',
    nameTr: 'Dijital Miras (Dead Man’s Switch)',
    nameEn: 'Digital Inheritance (Dead Man’s Switch)',
    badgeTr: 'Miras & Vasiyet',
    badgeEn: 'Inheritance',
    descTr: 'Sahibi hayattayken tek imzayla dilediği an yenileyebilir; belirlenen süre boyunca yenilenmezse mirasçı tek imzayla devralır.',
    descEn: 'Owner can spend or refresh anytime; if inactive past the heartbeat timestamp, the beneficiary can claim.',
    problemTr: 'Kripto varlıkların vefat veya kaza durumunda aile bireylerine güvenli ve aracısız devredilmesi.',
    problemEn: 'Passing crypto assets to family members trustlessly in the event of incapacitation or death.',
    solutionTr: 'IF koşulu kasa sahibinin OP_CHECKSIG imzasını doğrudan değerlendirir ve OP_1 ile onaylar. ELSE dalı ise zaman kilidi dolduktan sonra mirasçıya yetki verir; tam Taproot (P2TR) uyumludur.',
    solutionEn: 'IF condition evaluates owner OP_CHECKSIG directly and yields OP_1. ELSE branch unlocks for the heir after the inheritance timestamp; fully Taproot (P2TR) compatible.',
    unlockGuideTr: 'Sahip harcaması: <Owner_Sig>. Mirasçı talebi: <Heir_Sig> OP_0 (nLockTime >= Miras Tarihi).',
    unlockGuideEn: 'Owner spend: <Owner_Sig>. Heir claim: <Heir_Sig> OP_0 (with nLockTime >= Inheritance Date).',
    cscriptPattern: '<Owner_PK> OP_CHECKSIG OP_IF OP_1 OP_ELSE <HeartbeatTime> OP_CLTV OP_DROP <Heir_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'ownerPubkey',
        labelTr: 'Miras Bırakan Açık Anahtarı (Owner)',
        labelEn: 'Owner Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'heirPubkey',
        labelTr: 'Mirasçı Açık Anahtarı (Heir)',
        labelEn: 'Heir / Beneficiary Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'inheritanceTime',
        labelTr: 'Miras Aktivasyon Tarihi (UNIX Timestamp / Blok)',
        labelEn: 'Inheritance Activation Time',
        type: 'locktime',
        defaultValue: 1800000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'DeadMansSwitch',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1800000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },
  {
    id: 'two-factor-wallet',
    category: 'security',
    categoryLabelTr: 'Kişisel Güvenlik & Miras',
    categoryLabelEn: 'Personal Security & Inheritance',
    icon: 'i-lucide-smartphone-nfc',
    nameTr: 'İki Faktörlü (2FA / MFA) Harcama Kasası',
    nameEn: 'Two-Factor (2FA / Multi-Device) Vault',
    badgeTr: '2-of-2 Çoklu Cihaz',
    badgeEn: '2-of-2 Multi-Device',
    descTr: 'Bilgisayar ve mobil cihaz (veya donanım cüzdanı) olmak üzere iki ayrı cihazın ortak imzası olmadan harcama yapılamaz.',
    descEn: 'Requires both Desktop and Mobile/Hardware device signatures (2-of-2) to authorize any transaction.',
    problemTr: 'Tek bir cihazdaki zararlı yazılımın fonları tek başına transfer etmesini engellemek.',
    problemEn: 'Prevent malware on a single computer from stealing funds without secondary hardware/mobile approval.',
    solutionTr: 'L-1 seviyesinde 2-of-2 çoklu imza zorunluluğu getirir; Taproot (P2TR) derlemesinde BIP-342 OP_CHECKSIG / OP_CHECKSIGADD + 2 OP_NUMEQUAL, Legacy P2SH’ta OP_CHECKMULTISIG kullanılır.',
    solutionEn: 'Enforces on-chain 2-of-2 multisig so both independent keys must sign every spend (BIP-342 OP_CHECKSIG / OP_CHECKSIGADD + 2 OP_NUMEQUAL in Taproot; OP_CHECKMULTISIG in Legacy P2SH).',
    unlockGuideTr: 'Taproot (OP_CHECKSIGADD): <Device2_Sig> <Device1_Sig> (Native SegWit Witness). Legacy P2SH: OP_0 <Device1_Sig> <Device2_Sig>.',
    unlockGuideEn: 'Taproot (OP_CHECKSIGADD): <Device2_Sig> <Device1_Sig> (Native SegWit Witness). Legacy P2SH: OP_0 <Device1_Sig> <Device2_Sig>.',
    cscriptPattern: '2 <Desktop_PK> <Mobile_PK> 2 OP_CHECKMULTISIG',
    parameters: [
      {
        key: 'device1Pubkey',
        labelTr: '1. Cihaz (Masaüstü) Açık Anahtarı',
        labelEn: 'Device 1 (Desktop) Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'device2Pubkey',
        labelTr: '2. Cihaz (Mobil / Donanım) Açık Anahtarı',
        labelEn: 'Device 2 (Mobile / Hardware) Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'TwoFactorWallet',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 2,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
        }
      ]
    }
  },

  // ==================== 2. DEFI & CORPORATE FINANCE ====================
  {
    id: 'milestone-vesting',
    category: 'defi',
    categoryLabelTr: 'DeFi & Kurumsal Finans',
    categoryLabelEn: 'DeFi & Corporate Finance',
    icon: 'i-lucide-milestone',
    nameTr: 'Kademeli Hak Ediş (Milestone Vesting)',
    nameEn: 'Milestone Token Vesting',
    badgeTr: 'Yatırımcı + Geliştirici',
    badgeEn: 'Investor + Team',
    descTr: 'Proje hedefi tamamlandığında Yatırımcı+Geliştirici imzasıyla ödenir; süre aşılırsa yatırımcı fonunu geri çeker.',
    descEn: 'Releases funds to developer with Investor+Dev approval, or refunds investor after deadline.',
    problemTr: 'Yatırımcılar fonu peşin verdiğinde projenin terk edilmesi riski; geliştiricinin ise ödeme alamama endişesi.',
    problemEn: 'Investors risk rug-pulls when paying upfront, while developers need guaranteed escrowed funds.',
    solutionTr: 'IF koşulu Yatırımcı ve Geliştiricinin 2-of-2 onayını doğrular ve OP_1 üretir. ELSE dalı teslim tarihi geçerse yatırımcıya iade hakkı tanır; Core v2.3.1.0 Taproot (P2TR) için OP_CHECKSIGADD, P2SH için OP_CHECKMULTISIG derler.',
    solutionEn: 'IF condition verifies 2-of-2 (Dev+Investor) approval and yields OP_1. ELSE branch refunds the Investor after the deadline; Core v2.3.1.0 compiles multisig to OP_CHECKSIGADD for Taproot (P2TR) and OP_CHECKMULTISIG for Legacy P2SH.',
    unlockGuideTr: 'Milestone onayı (Taproot OP_CHECKSIGADD): <Inv_Sig> <Dev_Sig> | (Legacy P2SH): OP_0 <Dev_Sig> <Inv_Sig>. Yatırımcı iadesi: <Inv_Sig> + ELSE (nLockTime >= Deadline).',
    unlockGuideEn: 'Milestone release (Taproot OP_CHECKSIGADD): <Inv_Sig> <Dev_Sig> | (Legacy P2SH): OP_0 <Dev_Sig> <Inv_Sig>. Investor refund: <Inv_Sig> via ELSE branch (nLockTime >= Deadline).',
    cscriptPattern: '2 <Dev_PK> <Inv_PK> 2 OP_CHECKMULTISIG OP_IF OP_1 OP_ELSE <Deadline> OP_CLTV OP_DROP <Inv_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'devPubkey',
        labelTr: 'Geliştirici Açık Anahtarı (Developer)',
        labelEn: 'Developer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'investorPubkey',
        labelTr: 'Yatırımcı Açık Anahtarı (Investor)',
        labelEn: 'Investor Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'deadlineTime',
        labelTr: 'Teslim Tarihi Zaman Kilidi (Deadline)',
        labelEn: 'Milestone Deadline Time-Lock',
        type: 'locktime',
        defaultValue: 1792000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'MilestoneVesting',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 2,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1792000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },
  {
    id: 'collateral-liquidation',
    category: 'defi',
    categoryLabelTr: 'DeFi & Kurumsal Finans',
    categoryLabelEn: 'DeFi & Corporate Finance',
    icon: 'i-lucide-landmark',
    nameTr: 'Teminatlı Kredi ve Likidasyon (Collateral Loan)',
    nameEn: 'Collateralized Loan & Liquidation',
    badgeTr: 'Hash160 Makbuz + Vade',
    badgeEn: 'Hash160 Receipt + Maturity',
    descTr: 'Borçlu kredisini ödeyip ödeme sırrını (preimage) alarak teminatını geri çeker; vade dolarsa Borç Veren teminatı likide eder.',
    descEn: 'Borrower reclaims collateral by revealing the repayment receipt preimage, or Lender liquidates after maturity.',
    problemTr: 'Merkezi bir aracı olmadan L-1 üzerinde teminat kilitleme ve vade sonunda otomatik likidasyon sağlama.',
    problemEn: 'Locking loan collateral trustlessly on L-1 with automatic lender liquidation if unpaid by maturity.',
    solutionTr: 'IF dalı ödeme makbuzu sırrını (HASH160) ve Borçlu imzasını doğrular. ELSE dalı vade dolduğunda Borç Verenin imzasıyla teminatı likide eder.',
    solutionEn: 'IF branch checks the repayment preimage (HASH160) + Borrower signature. ELSE branch lets the Lender claim after the loan maturity.',
    unlockGuideTr: 'Teminat geri alma: <Borrower_Sig> <Repayment_Preimage> OP_1. Likidasyon: <Lender_Sig> OP_0 (nLockTime >= Vade).',
    unlockGuideEn: 'Collateral reclaim: <Borrower_Sig> <Repayment_Preimage> OP_1. Liquidation: <Lender_Sig> OP_0 (nLockTime >= Maturity).',
    cscriptPattern: 'OP_HASH160 <Receipt_Hash> OP_EQUAL OP_IF <Borrower_PK> OP_CHECKSIG OP_ELSE <Maturity> OP_CLTV OP_DROP <Lender_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'receiptHash160',
        labelTr: 'Ödeme Makbuzu Özeti (HASH160 - 40 Hex)',
        labelEn: 'Repayment Receipt HASH160 (40 Hex)',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'borrowerPubkey',
        labelTr: 'Borçlu Açık Anahtarı (Borrower)',
        labelEn: 'Borrower Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'lenderPubkey',
        labelTr: 'Borç Veren Açık Anahtarı (Lender)',
        labelEn: 'Lender Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'maturityTime',
        labelTr: 'Kredi Vade Sonu (Likidasyon Zamanı)',
        labelEn: 'Loan Maturity Time-Lock',
        type: 'locktime',
        defaultValue: 1796000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'CollateralLoanLiquidation',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1796000000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },
  {
    id: 'htlc-atomic-swap',
    category: 'defi',
    categoryLabelTr: 'DeFi & Kurumsal Finans',
    categoryLabelEn: 'DeFi & Corporate Finance',
    icon: 'i-lucide-arrow-left-right',
    nameTr: 'Zincirler Arası Atomik Takas (HTLC Atomic Swap)',
    nameEn: 'Cross-Chain HTLC Atomic Swap',
    badgeTr: 'Standart HTLC',
    badgeEn: 'Standard HTLC',
    descTr: 'Kriptografik sır (Preimage) + Alıcı imzası ile anında çekim veya zaman aşımı sonrasında Göndericiye otomatik iade.',
    descEn: 'Hashed Time-Locked Contract: Receiver claims by revealing the secret preimage + signature, or Sender refunds after timeout.',
    problemTr: 'İki farklı blokzincir arasında merkezi borsa kullanmadan güvene dayalı olmayan (trustless) coin takası yapmak.',
    problemEn: 'Swapping coins across two blockchains without a centralized exchange or counterparty risk.',
    solutionTr: 'IF dalı HASH160(Preimage) ve Alıcı imzasını birlikte zorunlu tutar. ELSE dalı ise zaman kilidi dolduğunda Göndericiye iade yetkisi verir.',
    solutionEn: 'IF branch verifies HASH160(Preimage) and Receiver signature. ELSE branch unlocks for the Sender after the timeout.',
    unlockGuideTr: 'Alıcı çekimi: <Receiver_Sig> <Secret_Preimage> (İfade zaten TRUE ürettiği için doğrudan IF dalına girer). İade: <Sender_Sig> <Yanlış_ÖnGörüntü_OP_0> (nLockTime >= Timeout).',
    unlockGuideEn: 'Receiver claim: <Receiver_Sig> <Secret_Preimage>. Sender refund: <Sender_Sig> OP_0 (with nLockTime >= Timeout).',
    cscriptPattern: 'OP_HASH160 <Secret_Hash> OP_EQUAL OP_IF <Receiver_PK> OP_CHECKSIG OP_ELSE <Timeout> OP_CLTV OP_DROP <Sender_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'secretHash',
        labelTr: 'Gizli Sır Özeti (HASH160)',
        labelEn: 'Secret Preimage HASH160',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'receiverPubkey',
        labelTr: 'Alıcı Açık Anahtarı (Receiver)',
        labelEn: 'Receiver Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'senderPubkey',
        labelTr: 'Gönderici Açık Anahtarı (Refund)',
        labelEn: 'Sender Public Key (Refund)',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'timeout',
        labelTr: 'İade Zaman Aşımı (Timeout)',
        labelEn: 'Refund Timeout (CLTV)',
        type: 'locktime',
        defaultValue: 1791000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'HTLCAtomicSwap',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', mode: 'htlc-equal', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.bobPub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1791000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'double-deposit-escrow',
    category: 'defi',
    categoryLabelTr: 'DeFi & Kurumsal Finans',
    categoryLabelEn: 'DeFi & Corporate Finance',
    icon: 'i-lucide-handshake',
    nameTr: 'Çift Taraflı Güvenli Takas (Double-Deposit P2P)',
    nameEn: 'Double-Deposit Mutual P2P Escrow',
    badgeTr: '2-of-2 Oyun Teorisi',
    badgeEn: '2-of-2 Game Theory',
    descTr: 'Hem alıcının hem satıcının teminat yatırdığı, yalnızca her iki tarafın uzlaşmasıyla (2-of-2) çözülen hakemsiz P2P takas kasası.',
    descEn: 'Mediator-free P2P trade escrow where both Buyer and Seller lock collateral and release via 2-of-2 mutual agreement.',
    problemTr: 'Üçüncü taraf hakeme komisyon ödemeden her iki tarafı da dürüst davranmaya zorlayan P2P ticaret.',
    problemEn: 'Enforcing honest P2P settlement without paying a third-party arbitrator.',
    solutionTr: 'Her iki tarafın ortak 2-of-2 imzası olmadan hiçbir taraf teminatını geri alamaz; Taproot (P2TR) için OP_CHECKSIGADD, Legacy P2SH için OP_CHECKMULTISIG kullanılır.',
    solutionEn: 'Requires 2-of-2 signatures from Buyer and Seller to release the combined deposit (BIP-342 OP_CHECKSIGADD in Taproot; OP_CHECKMULTISIG in Legacy P2SH).',
    unlockGuideTr: 'Taproot (OP_CHECKSIGADD): <Seller_Sig> <Buyer_Sig>. Legacy P2SH: OP_0 <Buyer_Sig> <Seller_Sig>.',
    unlockGuideEn: 'Taproot (OP_CHECKSIGADD): <Seller_Sig> <Buyer_Sig>. Legacy P2SH: OP_0 <Buyer_Sig> <Seller_Sig>.',
    cscriptPattern: '2 <Buyer_PK> <Seller_PK> 2 OP_CHECKMULTISIG',
    parameters: [
      {
        key: 'buyerPubkey',
        labelTr: 'Alıcı Açık Anahtarı (Buyer)',
        labelEn: 'Buyer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'sellerPubkey',
        labelTr: 'Satıcı Açık Anahtarı (Seller)',
        labelEn: 'Seller Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'DoubleDepositEscrow',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 2,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
        }
      ]
    }
  },

  // ==================== 3. E-COMMERCE, LOGISTICS & REAL ESTATE ====================
  {
    id: 'pay-on-delivery',
    category: 'commerce',
    categoryLabelTr: 'E-Ticaret & Gayrimenkul',
    categoryLabelEn: 'E-Commerce & Real Estate',
    icon: 'i-lucide-package-check',
    nameTr: 'Kargo Teslimatında Ödeme (Pay-on-Delivery)',
    nameEn: 'Pay-on-Delivery Logistics Escrow',
    badgeTr: 'Teslimat Kodu + İade',
    badgeEn: 'Delivery Code + Refund',
    descTr: 'Kurye paketi teslim ettiğinde Alıcının verdiği teslimat kodunu (Preimage) ibraz ederek ödemeyi alır; teslim edilmezse Alıcıya iade olur.',
    descEn: 'Merchant claims payment using the Buyer’s delivery secret code + signature, or Buyer reclaims if undelivered by timeout.',
    problemTr: 'E-ticarette ürün kargoya verilmeden ödeme yapma veya ürün teslim edildiği halde satıcının parasını alamama sorunu.',
    problemEn: 'Protecting buyers from non-delivery while guaranteeing merchant payment upon physical handoff.',
    solutionTr: 'IF dalı teslimat sırrı (HASH160) + Satıcı imzasıyla ödemeyi anında satıcıya aktarır. ELSE dalı kargo süresi aşılırsa Alıcıya iade yapar.',
    solutionEn: 'IF branch pays Merchant with Delivery Preimage + Merchant signature. ELSE branch refunds Buyer after shipping deadline.',
    unlockGuideTr: 'Teslimatta satıcı çekimi: <Seller_Sig> <Delivery_Code>. Teslim edilmezse alıcı iadesi: <Buyer_Sig> OP_0 (nLockTime >= Kargo Süresi).',
    unlockGuideEn: 'Merchant claim: <Seller_Sig> <Delivery_Code>. Buyer refund: <Buyer_Sig> OP_0 (with nLockTime >= Shipping Deadline).',
    cscriptPattern: 'OP_HASH160 <Delivery_Hash> OP_EQUAL OP_IF <Seller_PK> OP_CHECKSIG OP_ELSE <Deadline> OP_CLTV OP_DROP <Buyer_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'deliveryHash',
        labelTr: 'Teslimat Onay Kodu Özeti (HASH160)',
        labelEn: 'Delivery Confirmation Code HASH160',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'sellerPubkey',
        labelTr: 'Satıcı / Kargo Açık Anahtarı (Merchant)',
        labelEn: 'Merchant Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'buyerPubkey',
        labelTr: 'Alıcı Açık Anahtarı (Buyer)',
        labelEn: 'Buyer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'shippingDeadline',
        labelTr: 'Maksimum Teslimat Süresi (Zaman Kilidi)',
        labelEn: 'Maximum Shipping Deadline',
        type: 'locktime',
        defaultValue: 1791500000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'PayOnDeliveryEscrow',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1791500000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'subscription-pull',
    category: 'commerce',
    categoryLabelTr: 'E-Ticaret & Gayrimenkul',
    categoryLabelEn: 'E-Commerce & Real Estate',
    icon: 'i-lucide-calendar-clock',
    nameTr: 'Abonelik & Maaş Çekim Kasası (Subscription Pull)',
    nameEn: 'Subscription & Payroll Pull Vault',
    badgeTr: 'İptal Edilebilir Maaş/Abonelik',
    badgeEn: 'Cancellable Pull-Payment',
    descTr: 'Kullanıcı dilediği an aboneliği iptal edip bakiyeyi geri çekebilir; iptal etmezse hizmet sağlayıcı dönem başında ödemeyi tahsil eder.',
    descEn: 'Subscriber can cancel and withdraw anytime; otherwise the Service Provider can pull payment once the billing period arrives.',
    problemTr: 'Otomatik abonelik ödemelerinde kullanıcının kontrolü kaybetmesi veya maaş ödemelerinin manuel takip zorluğu.',
    problemEn: 'Allowing scheduled recurring/payroll pulls while preserving the subscriber’s unilateral right to cancel before the billing date.',
    solutionTr: 'IF koşulu abonenin OP_CHECKSIG imzasını doğrular ve OP_1 döndürür. ELSE dalı ise fatura kesim tarihi geldiğinde sağlayıcı tahsilatına izin verir; tam Taproot (P2TR) uyumludur.',
    solutionEn: 'IF condition evaluates the Subscriber OP_CHECKSIG directly and yields OP_1. ELSE branch allows the Provider to claim after the billing timestamp; fully Taproot (P2TR) compatible.',
    unlockGuideTr: 'Abone iptali: <Subscriber_Sig>. Sağlayıcı tahsilatı: <Provider_Sig> OP_0 (nLockTime >= Fatura Tarihi).',
    unlockGuideEn: 'Subscriber cancel: <Subscriber_Sig>. Provider claim: <Provider_Sig> OP_0 (with nLockTime >= Billing Date).',
    cscriptPattern: '<Subscriber_PK> OP_CHECKSIG OP_IF OP_1 OP_ELSE <BillingDate> OP_CLTV OP_DROP <Provider_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'subscriberPubkey',
        labelTr: 'Abone / İşveren Açık Anahtarı',
        labelEn: 'Subscriber / Employer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'providerPubkey',
        labelTr: 'Hizmet Sağlayıcı / Çalışan Açık Anahtarı',
        labelEn: 'Service Provider / Employee Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'billingDate',
        labelTr: 'Tahsilat / Maaş Günü (Zaman Kilidi)',
        labelEn: 'Billing / Payroll Release Timestamp',
        type: 'locktime',
        defaultValue: 1793000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'SubscriptionPullPayment',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1793000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },
  {
    id: 'real-estate-escrow',
    category: 'commerce',
    categoryLabelTr: 'E-Ticaret & Gayrimenkul',
    categoryLabelEn: 'E-Commerce & Real Estate',
    icon: 'i-lucide-building-2',
    nameTr: 'Gayrimenkul Tapu Takası (Real Estate Escrow)',
    nameEn: 'Real Estate Title & Notary Escrow',
    badgeTr: '2-of-3 Noter + İade',
    badgeEn: '2-of-3 Notary + Timeout',
    descTr: 'Alıcı, Satıcı ve Noter/Tapu memuru arasında 2-of-3 çoklu imza ile çalışır; satış gerçekleşmezse süre sonunda Alıcı parasını geri alır.',
    descEn: '2-of-3 multisig among Buyer, Seller, and Notary; automatically refundable to Buyer alone if the deal expires.',
    problemTr: 'Konut ve araç satışlarında tapu devri sırasında paranın güvenli bloke edilmesi ve işlem iptalinde alıcıyı koruma.',
    problemEn: 'Securing purchase funds during title transfer with notary arbitration and automatic buyer refund on deal expiry.',
    solutionTr: 'IF koşulu Alıcı, Satıcı ve Noterden herhangi ikisinin (2-of-3) imzasıyla OP_1 döndürür. ELSE dalı süre sonunda Alıcıya iade hakkı verir; Core v2.3.1.0 Taproot (P2TR) için OP_CHECKSIGADD, P2SH için OP_CHECKMULTISIG derler.',
    solutionEn: 'IF condition evaluates 2-of-3 (Buyer, Seller, Notary) and yields OP_1. ELSE branch refunds the Buyer after the closing deadline; Core v2.3.1.0 compiles multisig to OP_CHECKSIGADD for Taproot (P2TR) and OP_CHECKMULTISIG for Legacy P2SH.',
    unlockGuideTr: 'Tapu devri (Taproot OP_CHECKSIGADD): 3 tanık yuvasında 2 imza + 1 boş yuva. (Legacy P2SH): OP_0 <Sig1> <Sig2>. Süre sonu iade: <Buyer_Sig> + ELSE.',
    unlockGuideEn: 'Closing settlement (Taproot OP_CHECKSIGADD): 2 sigs + 1 empty slot in 3 witness slots | (Legacy P2SH): OP_0 <Sig1> <Sig2>. Expiry refund: <Buyer_Sig> via ELSE.',
    cscriptPattern: '2 <Buyer> <Seller> <Notary> 3 OP_CHECKMULTISIG OP_IF OP_1 OP_ELSE <Expiry> OP_CLTV OP_DROP <Buyer> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'buyerPubkey',
        labelTr: 'Alıcı Açık Anahtarı (Buyer)',
        labelEn: 'Buyer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'sellerPubkey',
        labelTr: 'Satıcı Açık Anahtarı (Seller)',
        labelEn: 'Seller Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'notaryPubkey',
        labelTr: 'Noter / Hakem Açık Anahtarı (Notary)',
        labelEn: 'Notary / Arbiter Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      },
      {
        key: 'expiryTime',
        labelTr: 'Tapu Devir Son Tarihi (Zaman Kilidi)',
        labelEn: 'Closing Expiry Time-Lock',
        type: 'locktime',
        defaultValue: 1794000000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'RealEstateTitleEscrow',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 3,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub, DEMO_KEYS.charliePub]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1794000000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'rental-deposit',
    category: 'commerce',
    categoryLabelTr: 'E-Ticaret & Gayrimenkul',
    categoryLabelEn: 'E-Commerce & Real Estate',
    icon: 'i-lucide-key-round',
    nameTr: 'Kira Depozitosu Kasası (Rental Security Deposit)',
    nameEn: 'Rental Security Deposit Escrow',
    badgeTr: '2-of-3 Tahkim',
    badgeEn: '2-of-3 Dispute Resolution',
    descTr: 'Kiracı, Ev Sahibi ve Bağımsız Eksper arasında 2-of-3 çoklu imzalı depozito kasası; enflasyona karşı KRISTA olarak kilitlenir.',
    descEn: '2-of-3 security deposit vault between Tenant, Landlord, and Property Inspector.',
    problemTr: 'Kira sonunda ev sahibinin keyfi depozito kesintisi yapması veya kiracının hasarı ödemeden çıkması.',
    problemEn: 'Preventing unfair deposit withholding by landlords or unpaid property damage by tenants.',
    solutionTr: 'Kiracı ve Ev Sahibi anlaşırsa 2 imzayla anında çözülür; uyuşmazlıkta Eksper hakemlik yaparak haklı tarafla birlikte imzalar (Taproot’ta OP_CHECKSIGADD, P2SH’ta OP_CHECKMULTISIG).',
    solutionEn: 'Tenant and Landlord settle directly when in agreement; otherwise the Inspector co-signs with the prevailing party (2-of-3 via OP_CHECKSIGADD in Taproot or OP_CHECKMULTISIG in Legacy P2SH).',
    unlockGuideTr: 'Taproot (OP_CHECKSIGADD): 3 anahtar sırasının tersine 2 imza + 1 boş yuva. Legacy P2SH: OP_0 <Imza_1> <Imza_2>.',
    unlockGuideEn: 'Taproot (OP_CHECKSIGADD): 2 signatures + 1 empty slot in reverse key order. Legacy P2SH: OP_0 <Signature_1> <Signature_2>.',
    cscriptPattern: '2 <Tenant_PK> <Landlord_PK> <Inspector_PK> 3 OP_CHECKMULTISIG',
    parameters: [
      {
        key: 'tenantPubkey',
        labelTr: 'Kiracı Açık Anahtarı (Tenant)',
        labelEn: 'Tenant Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'landlordPubkey',
        labelTr: 'Ev Sahibi Açık Anahtarı (Landlord)',
        labelEn: 'Landlord Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'inspectorPubkey',
        labelTr: 'Eksper / Hakem Açık Anahtarı (Inspector)',
        labelEn: 'Inspector / Mediator Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'RentalDepositEscrow',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 3,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub, DEMO_KEYS.charliePub]
        }
      ]
    }
  },

  // ==================== 4. DAO, GOVERNANCE & AUDITING ====================
  {
    id: 'board-multisig',
    category: 'dao',
    categoryLabelTr: 'DAO, Yönetişim & Denetim',
    categoryLabelEn: 'DAO, Governance & Auditing',
    icon: 'i-lucide-shield-check',
    nameTr: '3-of-5 Yönetim Kurulu Hazinesi (Board Multisig)',
    nameEn: '3-of-5 Corporate Board Treasury',
    badgeTr: '3-of-5 Kurumsal İmza',
    badgeEn: '3-of-5 Governance',
    descTr: 'Şirket veya vakıf hazinesinin harcanabilmesi için 5 yönetim kurulu üyesinden en az 3’ünün kriptografik onayını zorunlu kılar.',
    descEn: 'Requires at least 3 out of 5 board members to sign off on any corporate or foundation treasury disbursement.',
    problemTr: 'Tek bir yöneticinin şirket fonlarını zimmetine geçirmesi veya anahtarını kaybetmesi riskini sıfırlamak.',
    problemEn: 'Eliminating single-point-of-failure embezzlement or key loss in corporate treasuries.',
    solutionTr: 'L-1 üzerinde doğrudan 3-of-5 çoklu imza uygular; Taproot (P2TR) derlemesinde BIP-342 OP_CHECKSIG / OP_CHECKSIGADD + 3 OP_NUMEQUAL, Legacy P2SH’ta OP_CHECKMULTISIG kullanılır.',
    solutionEn: 'Directly enforces 3-of-5 multisig verification on Layer-1 (BIP-342 OP_CHECKSIG / OP_CHECKSIGADD + 3 OP_NUMEQUAL in Taproot; OP_CHECKMULTISIG in Legacy P2SH).',
    unlockGuideTr: 'Taproot (OP_CHECKSIGADD): 5 üye için ters sırada 3 imza + 2 boş yuva (Native SegWit Witness). Legacy P2SH: OP_0 <Sig1> <Sig2> <Sig3>.',
    unlockGuideEn: 'Taproot (OP_CHECKSIGADD): 3 signatures + 2 empty slots in reverse key order. Legacy P2SH: OP_0 <Sig1> <Sig2> <Sig3>.',
    cscriptPattern: '3 <PK1> <PK2> <PK3> <PK4> <PK5> 5 OP_CHECKMULTISIG',
    parameters: [
      {
        key: 'pk1',
        labelTr: '1. Üye Açık Anahtarı',
        labelEn: 'Board Member 1 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'pk2',
        labelTr: '2. Üye Açık Anahtarı',
        labelEn: 'Board Member 2 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'pk3',
        labelTr: '3. Üye Açık Anahtarı',
        labelEn: 'Board Member 3 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      },
      {
        key: 'pk4',
        labelTr: '4. Üye Açık Anahtarı',
        labelEn: 'Board Member 4 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.davePub
      },
      {
        key: 'pk5',
        labelTr: '5. Üye Açık Anahtarı',
        labelEn: 'Board Member 5 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.erinPub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'CorporateBoard3of5',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 3,
          n: 5,
          pubkeys: [
            DEMO_KEYS.alicePub,
            DEMO_KEYS.bobPub,
            DEMO_KEYS.charliePub,
            DEMO_KEYS.davePub,
            DEMO_KEYS.erinPub
          ]
        }
      ]
    }
  },
  {
    id: 'weighted-voting',
    category: 'dao',
    categoryLabelTr: 'DAO, Yönetişim & Denetim',
    categoryLabelEn: 'DAO, Governance & Auditing',
    icon: 'i-lucide-scale',
    nameTr: 'Ağırlıklı Oylama (Kurucu + Üyeler / Weighted Voting)',
    nameEn: 'Weighted Governance Voting (Founder + Council)',
    badgeTr: 'Ağırlıklı Oy Ağacı',
    badgeEn: 'Weighted Quorum',
    descTr: 'Kurucu + 1 Üye VEYA Kurucu olmadan 3 Üyenin tamamının (3-of-3) imzasıyla harcama yapılabilen ağırlıklı yönetişim kontratı.',
    descEn: 'Allows execution with Founder + 1 Council Member, OR all 3 Council Members (3-of-3) without the Founder.',
    problemTr: 'Kurucuya yüksek oy ağırlığı tanırken, kurucunun tek başına diktatörlük kurmasını veya projeyi kilitlemesini önlemek.',
    problemEn: 'Giving a founder higher voting weight while preventing unilateral control or deadlock if the founder is unavailable.',
    solutionTr: 'IF dalı Kurucu imzası + 3 üyeden 1’inin (1-of-3) imzasını kabul eder. ELSE dalı ise 3 üyenin tamamının (3-of-3) imzasını kabul eder.',
    solutionEn: 'IF branch requires 1-of-3 Council + Founder signature (via expressions). ELSE branch requires 3-of-3 Council signatures.',
    unlockGuideTr: 'Kurucu + 1 Üye: OP_0 <Member_Sig> <Founder_Sig>. 3 Üye (Kurucusuz): OP_0 <M1_Sig> <M2_Sig> <M3_Sig> OP_0.',
    unlockGuideEn: 'Founder + 1 Member: OP_0 <Member_Sig> <Founder_Sig>. 3 Members: OP_0 <M1_Sig> <M2_Sig> <M3_Sig> OP_0.',
    cscriptPattern: '<Founder_PK> OP_CHECKSIG OP_IF 1 <M1> <M2> <M3> 3 OP_CHECKMULTISIG OP_ELSE 3 <M1> <M2> <M3> 3 OP_CHECKMULTISIG OP_ENDIF',
    parameters: [
      {
        key: 'founderPubkey',
        labelTr: 'Kurucu Açık Anahtarı (Founder)',
        labelEn: 'Founder Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'm1Pubkey',
        labelTr: '1. Konsey Üyesi Açık Anahtarı',
        labelEn: 'Council Member 1 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'm2Pubkey',
        labelTr: '2. Konsey Üyesi Açık Anahtarı',
        labelEn: 'Council Member 2 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      },
      {
        key: 'm3Pubkey',
        labelTr: '3. Konsey Üyesi Açık Anahtarı',
        labelEn: 'Council Member 3 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.davePub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'WeightedGovernanceVoting',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }],
          true: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 1,
              n: 3,
              pubkeys: [DEMO_KEYS.bobPub, DEMO_KEYS.charliePub, DEMO_KEYS.davePub]
            }
          ],
          false: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 3,
              n: 3,
              pubkeys: [DEMO_KEYS.bobPub, DEMO_KEYS.charliePub, DEMO_KEYS.davePub]
            }
          ]
        }
      ]
    }
  },
  {
    id: 'dao-ragequit',
    category: 'dao',
    categoryLabelTr: 'DAO, Yönetişim & Denetim',
    categoryLabelEn: 'DAO, Governance & Auditing',
    icon: 'i-lucide-door-open',
    nameTr: 'Yatırım Fonu Çıkış Hakkı (DAO Ragequit)',
    nameEn: 'DAO Investor Ragequit Vault',
    badgeTr: 'DAO Yatırım Koruması',
    badgeEn: 'Investor Protection',
    descTr: 'Fon, DAO yönetimi + Yatırımcı onayıyla projeye aktarılır; DAO belirlenen sürede yatırım yapmazsa yatırımcı tek başına ayrılır.',
    descEn: 'DAO + Investor can deploy capital together, or Investor can unilaterally ragequit and withdraw after the lockup period.',
    problemTr: 'DAO hazinesine katılan yatırımcıların, fonun atıl kalması veya yanlış yönlendirilmesi durumunda çıkış garantisi.',
    problemEn: 'Guaranteeing DAO contributors an exit path if capital remains undeployed after a grace period.',
    solutionTr: 'IF koşulu 2-of-3 DAO Yöneticileri imzasını doğrular ve OP_1 üretir. ELSE dalı kilit süresi dolunca yatırımcının tek imzasıyla çıkışına izin verir; Core v2.3.1.0 Taproot (P2TR) için OP_CHECKSIGADD, P2SH için OP_CHECKMULTISIG derler.',
    solutionEn: 'IF condition verifies 2-of-3 DAO Managers and yields OP_1. ELSE branch lets the Investor withdraw solo after the lockup; Core v2.3.1.0 compiles multisig to OP_CHECKSIGADD for Taproot (P2TR) and OP_CHECKMULTISIG for Legacy P2SH.',
    unlockGuideTr: 'DAO tahsisi (Taproot OP_CHECKSIGADD): 3 yuvada 2 imza + 1 boş | (Legacy P2SH): OP_0 <DAO1_Sig> <DAO2_Sig>. Ragequit: <Investor_Sig> + ELSE (nLockTime >= Kilit).',
    unlockGuideEn: 'DAO allocation (Taproot OP_CHECKSIGADD): 2 sigs + 1 empty slot | (Legacy P2SH): OP_0 <DAO1_Sig> <DAO2_Sig>. Investor Ragequit: <Investor_Sig> via ELSE (nLockTime >= Lockup).',
    cscriptPattern: '2 <DAO1> <DAO2> <DAO3> 3 OP_CHECKMULTISIG OP_IF OP_1 OP_ELSE <GracePeriod> OP_CLTV OP_DROP <Investor_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'investorPubkey',
        labelTr: 'Yatırımcı Açık Anahtarı (Investor)',
        labelEn: 'Investor Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'dao1Pubkey',
        labelTr: 'DAO Yöneticisi 1 Açık Anahtarı',
        labelEn: 'DAO Manager 1 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'dao2Pubkey',
        labelTr: 'DAO Yöneticisi 2 Açık Anahtarı',
        labelEn: 'DAO Manager 2 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      },
      {
        key: 'dao3Pubkey',
        labelTr: 'DAO Yöneticisi 3 Açık Anahtarı',
        labelEn: 'DAO Manager 3 Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.davePub
      },
      {
        key: 'ragequitTime',
        labelTr: 'Ragequit Çıkış Zaman Kilidi',
        labelEn: 'Ragequit Unlock Timestamp',
        type: 'locktime',
        defaultValue: 1794500000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'DAORagequitVault',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 3,
              pubkeys: [DEMO_KEYS.bobPub, DEMO_KEYS.charliePub, DEMO_KEYS.davePub]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1794500000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'auditor-override',
    category: 'dao',
    categoryLabelTr: 'DAO, Yönetişim & Denetim',
    categoryLabelEn: 'DAO, Governance & Auditing',
    icon: 'i-lucide-file-check-2',
    nameTr: 'Denetçi Onaylı Kurumsal Bütçe (Auditor Cosign)',
    nameEn: 'Auditor Co-Signed Corporate Budget',
    badgeTr: 'CFO + Denetçi',
    badgeEn: 'CFO + Auditor',
    descTr: 'Departman bütçesi CFO + İç Denetçi ortak imzasıyla anında harcanabilir; denetçi yanıt vermezse bekleme süresi sonunda Yönetim Kurulu onayıyla açılır.',
    descEn: 'Spends immediately with CFO + Auditor (2-of-2), or after an audit window with CFO signature.',
    problemTr: 'Kurumsal harcamaları bağımsız denetime tabi tutarken denetçinin erişilemez olması durumunda şirketin kilitlenmesini önlemek.',
    problemEn: 'Subjecting corporate spending to independent audit while avoiding operational deadlock if the auditor goes offline.',
    solutionTr: 'IF koşulu CFO + Denetçi (2-of-2) imzasını doğrular ve OP_1 üretir. ELSE dalı denetim süresi dolduktan sonra CFO imzasına yetki verir; Core v2.3.1.0 Taproot (P2TR) için OP_CHECKSIGADD, P2SH için OP_CHECKMULTISIG derler.',
    solutionEn: 'IF condition evaluates 2-of-2 (CFO + Auditor) and yields OP_1. ELSE branch unlocks for the CFO after the review window; Core v2.3.1.0 compiles multisig to OP_CHECKSIGADD for Taproot (P2TR) and OP_CHECKMULTISIG for Legacy P2SH.',
    unlockGuideTr: 'Denetçi onaylı (Taproot OP_CHECKSIGADD): <Auditor_Sig> <CFO_Sig> | (Legacy P2SH): OP_0 <CFO_Sig> <Auditor_Sig>. Süre sonu: <CFO_Sig> + ELSE (nLockTime >= Denetim Süresi).',
    unlockGuideEn: 'Audited spend (Taproot OP_CHECKSIGADD): <Auditor_Sig> <CFO_Sig> | (Legacy P2SH): OP_0 <CFO_Sig> <Auditor_Sig>. Post-window spend: <CFO_Sig> via ELSE (nLockTime >= Audit Window).',
    cscriptPattern: '2 <CFO_PK> <Auditor_PK> 2 OP_CHECKMULTISIG OP_IF OP_1 OP_ELSE <AuditWindow> OP_CLTV OP_DROP <CFO_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'cfoPubkey',
        labelTr: 'CFO / Departman Açık Anahtarı',
        labelEn: 'CFO / Department Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'auditorPubkey',
        labelTr: 'Bağımsız Denetçi Açık Anahtarı',
        labelEn: 'Independent Auditor Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'auditWindow',
        labelTr: 'Denetim İnceleme Süresi (Zaman Kilidi)',
        labelEn: 'Audit Review Window Timestamp',
        type: 'locktime',
        defaultValue: 1792500000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'AuditorCosignedBudget',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [
            {
              type: 'basic',
              role: 'multi-signature',
              m: 2,
              n: 2,
              pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub]
            }
          ],
          true: [{ type: 'basic', role: 'number', value: 1 }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1792500000 },
            { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },

  // ==================== 5. GAMING, ESPORTS & PREDICTION MARKETS ====================
  {
    id: 'prediction-market',
    category: 'gaming',
    categoryLabelTr: 'Oyun, Espor & Tahmin Piyasaları',
    categoryLabelEn: 'Gaming, Esports & Prediction Markets',
    icon: 'i-lucide-trophy',
    nameTr: 'P2P Tahmin Piyasası ve Oracle Kontratı',
    nameEn: 'P2P Prediction Market & Oracle Escrow',
    badgeTr: 'Oracle Sonuç Sırrı',
    badgeEn: 'Oracle Hash-Lock',
    descTr: 'Oracle maç/olay sonucuna karşılık gelen sırrı açıkladığında kazanan oyuncu ödülü çeker; olay iptal olursa süre sonunda iade yapılır.',
    descEn: 'Winner claims the pot using the Oracle’s outcome preimage + Winner signature, or funds refund after event expiry.',
    problemTr: 'Merkezi bahis sitelerine güvenmeden iki katılımcının doğrulanabilir bir olay sonucu üzerinden ödül havuzu oluşturması.',
    problemEn: 'Creating a trustless P2P prize pot settled by a cryptographic oracle announcement.',
    solutionTr: 'IF dalı Oracle sonuç sırrının HASH160 özetini ve Aday A imzasını doğrular. ELSE dalı ise diğer sonuç/zaman aşımı durumunda Aday B’ye öder.',
    solutionEn: 'IF branch verifies the Oracle outcome preimage HASH160 + Player A signature. ELSE branch settles to Player B after event expiry.',
    unlockGuideTr: 'Oyuncu A kazanırsa: <PlayerA_Sig> <Oracle_Outcome_Preimage>. Süre sonu / Oyuncu B: <PlayerB_Sig> OP_0 (nLockTime >= Maç Sonu).',
    unlockGuideEn: 'Player A win: <PlayerA_Sig> <Oracle_Outcome_Preimage>. Expiry / Player B: <PlayerB_Sig> OP_0 (nLockTime >= Match End).',
    cscriptPattern: 'OP_HASH160 <OutcomeA_Hash> OP_EQUAL OP_IF <PlayerA_PK> OP_CHECKSIG OP_ELSE <MatchEnd> OP_CLTV OP_DROP <PlayerB_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'outcomeHash',
        labelTr: 'Oracle Sonuç A Özeti (HASH160)',
        labelEn: 'Oracle Outcome A HASH160',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'playerAPubkey',
        labelTr: '1. Katılımcı Açık Anahtarı (Player A)',
        labelEn: 'Player A Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'playerBPubkey',
        labelTr: '2. Katılımcı Açık Anahtarı (Player B)',
        labelEn: 'Player B Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'eventEnd',
        labelTr: 'Etkinlik Sonu Zaman Kilidi',
        labelEn: 'Event Settlement Timestamp',
        type: 'locktime',
        defaultValue: 1791200000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'PredictionMarketEscrow',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1791200000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },
  {
    id: 'tournament-prize',
    category: 'gaming',
    categoryLabelTr: 'Oyun, Espor & Tahmin Piyasaları',
    categoryLabelEn: 'Gaming, Esports & Prediction Markets',
    icon: 'i-lucide-swords',
    nameTr: 'Espor Turnuva Ödül Havuzu (Tournament Prize Pool)',
    nameEn: 'Esports Tournament Prize Pool',
    badgeTr: '2-of-3 Hakem Heyeti',
    badgeEn: '2-of-3 Referee Panel',
    descTr: 'Turnuva organizatörü, Baş Hakem ve Oyuncu Temsilcisinden en az 2’sinin imzasıyla ödül kazanan takıma aktarılır.',
    descEn: 'Prize pool locked on-chain before tournament start, released to the champion by 2-of-3 (Organizer, Head Referee, Player Rep).',
    problemTr: 'Espor turnuvalarında organizatörün ödülü ödememesi veya geciktirmesi sorununu şeffaf biçimde çözmek.',
    problemEn: 'Guaranteeing esports players that tournament prize pools are funded upfront and fairly distributed.',
    solutionTr: 'Ödül havuzu turnuva başlamadan kontrata kilitlenir; 2-of-3 çoklu imza (Taproot’ta OP_CHECKSIGADD, Legacy P2SH’ta OP_CHECKMULTISIG) ile şampiyona ödenir.',
    solutionEn: 'Locks the prize pool in a 2-of-3 multisig script (OP_CHECKSIGADD in Taproot, OP_CHECKMULTISIG in Legacy P2SH) verifiable by all participants on-chain.',
    unlockGuideTr: 'Taproot (OP_CHECKSIGADD): 3 tanık yuvasında 2 imza + 1 boş yuva. Legacy P2SH: OP_0 <Hakem1_Sig> <Hakem2_Sig>.',
    unlockGuideEn: 'Taproot (OP_CHECKSIGADD): 2 signatures + 1 empty slot in reverse key order. Legacy P2SH: OP_0 <Sig1> <Sig2>.',
    cscriptPattern: '2 <Organizer_PK> <Referee_PK> <PlayerRep_PK> 3 OP_CHECKMULTISIG',
    parameters: [
      {
        key: 'organizerPubkey',
        labelTr: 'Organizatör Açık Anahtarı',
        labelEn: 'Organizer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'refereePubkey',
        labelTr: 'Baş Hakem Açık Anahtarı',
        labelEn: 'Head Referee Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'playerRepPubkey',
        labelTr: 'Oyuncu Temsilcisi Açık Anahtarı',
        labelEn: 'Player Representative Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.charliePub
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'TournamentPrizePool',
      actions: [
        {
          type: 'basic',
          role: 'multi-signature',
          m: 2,
          n: 3,
          pubkeys: [DEMO_KEYS.alicePub, DEMO_KEYS.bobPub, DEMO_KEYS.charliePub]
        }
      ]
    }
  },

  // ==================== 6. IOT, ENERGY & PARAMETRIC INSURANCE ====================
  {
    id: 'ev-charging',
    category: 'iot',
    categoryLabelTr: 'IoT, Enerji & Sigorta',
    categoryLabelEn: 'IoT, Energy & Parametric Insurance',
    icon: 'i-lucide-zap',
    nameTr: 'Elektrikli Araç Şarj & IoT Mikro-Takas (EV Charging)',
    nameEn: 'EV Charging & IoT Meter Escrow',
    badgeTr: 'IoT Sayaç Kanıtı',
    badgeEn: 'IoT Meter Proof',
    descTr: 'Şarj istasyonu enerji aktarımını tamamladığında sayaç kanıtını (HASH160) sunarak ödemeyi alır; kesinti olursa sürücüye iade edilir.',
    descEn: 'Charging station claims payment by presenting the kWh completion token (HASH160) + signature, or Driver refunds on timeout.',
    problemTr: 'Otonom araçların ve IoT cihazların önceden üyelik açmadan güvenilir biçimde enerji/veri satın alması.',
    problemEn: 'Enabling autonomous vehicles and IoT devices to pay for energy/bandwidth trustlessly without accounts.',
    solutionTr: 'IF dalı enerji teslimat kanıtı (HASH160) + İstasyon imzasıyla çalışır. ELSE dalı şarj başlamazsa kısa zaman kilidi sonunda Sürücüye iade yapar.',
    solutionEn: 'IF branch settles to the Station with the Meter Preimage + Station signature. ELSE branch refunds the Driver after timeout.',
    unlockGuideTr: 'İstasyon tahsilatı: <Station_Sig> <Meter_Proof>. Sürücü iadesi: <Driver_Sig> OP_0 (nLockTime >= Timeout).',
    unlockGuideEn: 'Station claim: <Station_Sig> <Meter_Proof>. Driver refund: <Driver_Sig> OP_0 (with nLockTime >= Timeout).',
    cscriptPattern: 'OP_HASH160 <Meter_Hash> OP_EQUAL OP_IF <Station_PK> OP_CHECKSIG OP_ELSE <Timeout> OP_CLTV OP_DROP <Driver_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'meterHash',
        labelTr: 'IoT Sayaç Tamamlama Özeti (HASH160)',
        labelEn: 'IoT Meter Completion HASH160',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'stationPubkey',
        labelTr: 'Şarj İstasyonu Açık Anahtarı',
        labelEn: 'Charging Station Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'driverPubkey',
        labelTr: 'Araç / Sürücü Açık Anahtarı',
        labelEn: 'Vehicle / Driver Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'sessionTimeout',
        labelTr: 'Oturum Zaman Aşımı (Zaman Kilidi)',
        labelEn: 'Charging Session Timeout',
        type: 'locktime',
        defaultValue: 1790500000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'EVChargingMicroEscrow',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1790500000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }
          ]
        }
      ]
    }
  },
  {
    id: 'flight-insurance',
    category: 'iot',
    categoryLabelTr: 'IoT, Enerji & Sigorta',
    categoryLabelEn: 'IoT, Energy & Parametric Insurance',
    icon: 'i-lucide-plane-takeoff',
    nameTr: 'Parametrik Uçuş Rötar Sigortası (Flight Delay Insurance)',
    nameEn: 'Parametric Flight Delay Insurance',
    badgeTr: 'Otomatik Tazminat',
    badgeEn: 'Parametric Payout',
    descTr: 'Uçuş rötar yaparsa havacılık Oracle’ı rötar kanıtını yayınlar ve yolcu tazminatı anında çeker; uçuş zamanında inerse sigorta şirketi fonu geri alır.',
    descEn: 'Passenger claims instant payout if the aviation Oracle publishes the delay preimage; otherwise Insurer reclaims after landing date.',
    problemTr: 'Geleneksel sigortalarda evrak işleri ve aylarca süren tazminat bekleme sürelerini ortadan kaldırmak.',
    problemEn: 'Eliminating paperwork and slow claims processing for travel and weather insurance.',
    solutionTr: 'IF dalı Rötar Kanıtı (HASH160) + Yolcu imzasıyla anında tazminat öder. ELSE dalı uçuş tarihi geçtikten sonra Sigorta Şirketine iade yapar.',
    solutionEn: 'IF branch pays Passenger with Delay Preimage + Passenger signature. ELSE branch returns capital to Insurer after flight date.',
    unlockGuideTr: 'Yolcu tazminatı: <Passenger_Sig> <Delay_Preimage>. Zamanında uçuş (Sigortacı): <Insurer_Sig> OP_0 (nLockTime >= Uçuş Sonu).',
    unlockGuideEn: 'Passenger claim: <Passenger_Sig> <Delay_Preimage>. Insurer reclaim: <Insurer_Sig> OP_0 (with nLockTime >= Flight Date).',
    cscriptPattern: 'OP_HASH160 <Delay_Hash> OP_EQUAL OP_IF <Passenger_PK> OP_CHECKSIG OP_ELSE <FlightEnd> OP_CLTV OP_DROP <Insurer_PK> OP_CHECKSIG OP_ENDIF',
    parameters: [
      {
        key: 'delayHash',
        labelTr: 'Oracle Rötar Kanıtı Özeti (HASH160)',
        labelEn: 'Oracle Flight Delay HASH160',
        type: 'hash160',
        defaultValue: DEMO_KEYS.secretHash160
      },
      {
        key: 'passengerPubkey',
        labelTr: 'Yolcu Açık Anahtarı (Passenger)',
        labelEn: 'Passenger Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'insurerPubkey',
        labelTr: 'Sigorta Şirketi Açık Anahtarı (Insurer)',
        labelEn: 'Insurer Public Key',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.bobPub
      },
      {
        key: 'flightEndTime',
        labelTr: 'Uçuş Tamamlanma Tarihi (Zaman Kilidi)',
        labelEn: 'Flight Completion Timestamp',
        type: 'locktime',
        defaultValue: 1791800000
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'ParametricFlightInsurance',
      actions: [
        {
          type: 'condition',
          role: 'if-condition',
          expressions: [{ type: 'basic', role: 'hash160', hash: DEMO_KEYS.secretHash160 }],
          true: [{ type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.alicePub }],
          false: [
            { type: 'basic', role: 'lock-time', time: 1791800000 },
            { type: 'basic', role: 'check-signature-verification', pubkey: DEMO_KEYS.bobPub }
          ]
        }
      ]
    }
  },

  // ==================== 7. MINING & CONSENSUS LOCKS ====================
  {
    id: 'coin-lock-miner',
    category: 'mining',
    categoryLabelTr: 'Madencilik & Konsensüs Kilitleri',
    categoryLabelEn: 'Mining & Consensus Locks',
    icon: 'i-lucide-pickaxe',
    nameTr: 'Madenci Teminat Kilidi (TX_ADAM_COINLOCK)',
    nameEn: 'Miner Collateral Lock (TX_ADAM_COINLOCK)',
    badgeTr: 'TX_ADAM_COINLOCK • 250 KRISTA',
    badgeEn: 'TX_ADAM_COINLOCK • 250 KRISTA',
    descTr: 'KristaTech Core v2.3.1.0 (KTIP-0016 • 3-Katmanlı Rol Ayrımı) konsensüsü için standart TX_ADAM_COINLOCK (250 KRISTA, 100-blok olgunluk, +2880..+5760 blok kilidi, 33-bayt sıkıştırılmış anahtar) kontratını üretir.',
    descEn: 'Generates KristaTech Core v2.3.1.0 (KTIP-0016 • 3-Tier Role Separation) TX_ADAM_COINLOCK miner collateral script (250 KRISTA, 100-conf depth, +2880..+5760 block height lock, 33-byte compressed key).',
    problemTr: 'KTIP-0016 konsensüsünde Masternode’lar ADAM komitesi dışında yalnızca LLMQ/Koordinatörlük üstlenirken, 10 koltuklu ADAM komitesinin 5 Coin-Lock koltuğuna 250 KRISTA teminat ve 33-bayt madenci anahtarı kaydetmek.',
    problemEn: 'Registering on-chain 250 KRISTA collateral and a 33-byte compressed key for one of the 5 Coin-Lock seats in the 10-seat non-MN ADAM committee under KTIP-0016.',
    solutionTr: 'MESCAL coin-lock-miner rolü (opsiyonel V4 BLS [<48B blsPubKey> <96B blsPoP> OP_2DROP] ardından) <MinerPubKey(33B)> OP_DROP <LockBlockHeight> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG dizisini derler.',
    solutionEn: 'Compiles (optional V4 BLS prefix [<48B blsPubKey> <96B blsPoP> OP_2DROP] +) <MinerPubKey(33B)> OP_DROP <LockBlockHeight> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG.',
    unlockGuideTr: 'Kilitli blok yüksekliğine (+2900) ulaşıldığında <Miner_Sig> <Miner_PubKey> ile harcanır.',
    unlockGuideEn: 'Spend with <Miner_Sig> <Miner_PubKey> once the locked block height maturity (+2900) is reached.',
    cscriptPattern: '<MinerPubKey> OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG',
    parameters: [
      {
        key: 'minerPubkey',
        labelTr: 'Madenci Açık Anahtarı (33-Bayt Sıkıştırılmış PubKey)',
        labelEn: 'Miner Public Key (33-Byte Compressed)',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub,
        helpTr: 'MatchCoinLockRegistration için 02/03 ile başlayan 33-bayt sıkıştırılmış anahtar zorunludur.',
        helpEn: 'Must be a 33-byte compressed key (02/03...) for MatchCoinLockRegistration.'
      },
      {
        key: 'unlockBlock',
        labelTr: 'Teminat Kilit Açılış Bloğu (Blok Yüksekliği < 500M)',
        labelEn: 'Collateral Unlock Block Height (< 500M)',
        type: 'locktime',
        defaultValue: 2900,
        helpTr: 'KRISTA v2.3.1.0 kuralı: nextHeight + 2880 ile +5760 blok arasında olmalıdır (varsayılan +2900).',
        helpEn: 'KRISTA v2.3.1.0 rule: block height within nextHeight + 2880 .. +5760 (default +2900).'
      },
      {
        key: 'pubkeyHash',
        labelTr: 'Madenci PubKeyHash (20-Bayt HASH160 = HASH160(PubKey))',
        labelEn: 'Miner PubKeyHash (20-Byte HASH160 = HASH160(PubKey))',
        type: 'hash160',
        defaultValue: DEMO_KEYS.aliceHash160,
        helpTr: 'Açık anahtarın birebir HASH160 özeti ile eşleşmelidir (pubkey.GetID() == pubkeyHash).',
        helpEn: 'Must match HASH160 of the miner public key above (pubkey.GetID() == pubkeyHash).'
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'MinerCollateralLock',
      actions: [
        {
          type: 'basic',
          role: 'coin-lock-miner',
          pubkey: DEMO_KEYS.alicePub,
          time: 2900,
          'pubkey-hash': DEMO_KEYS.aliceHash160,
          inputs: [
            { name: 'public-key', type: 'pubkey', value: DEMO_KEYS.alicePub },
            { name: 'lock-time', type: 'number', value: 2900 },
            { name: 'pubkey-hash', type: 'hash160', value: DEMO_KEYS.aliceHash160 }
          ]
        }
      ]
    }
  },
  {
    id: 'pow-lock-miner',
    category: 'mining',
    categoryLabelTr: 'Madencilik & Konsensüs Kilitleri',
    categoryLabelEn: 'Mining & Consensus Locks',
    icon: 'i-lucide-cpu',
    nameTr: 'İş Kanıtı Madenci Kayıt Kilidi (TX_ADAM_POWLOCK)',
    nameEn: 'Proof-of-Work Miner Registration Lock (TX_ADAM_POWLOCK)',
    badgeTr: 'TX_ADAM_POWLOCK • 0 KRISTA Free Entry',
    badgeEn: 'TX_ADAM_POWLOCK • 0 KRISTA Free Entry',
    descTr: 'KristaTech v2.3.1.0 (KTIP-0016) 5 Free Entry (0 KRISTA, adaptif 15–19 bit Mainnet / 12–16 bit Testnet / 8–12 bit Regtest HashX11KVS, 240-blok kira, tavan 150, <=20-blok Challenge tazeliği) koltuğu için standart TX_ADAM_POWLOCK betiğini üretir. Eski 10 KRISTA Fonlu PoW-Lock kaldırılmıştır (bad-txns-powlock-deprecated).',
    descEn: 'Generates KristaTech v2.3.1.0 (KTIP-0016) TX_ADAM_POWLOCK registration script for the 5 Free Entry (0 KRISTA, adaptive 15–19 bit Mainnet / 12–16 bit Testnet / 8–12 bit Regtest HashX11KVS, 240-block lease, pool cap 150, <=20-block challenge freshness) seats. Legacy 10 KRISTA Funded PoW-Lock is deprecated (bad-txns-powlock-deprecated).',
    problemTr: 'Model D (#200) 10 koltuklu ADAM komitesinin 5 kalıcı Free Entry (0 KRISTA) koltuğu için adaptif HashX11KVS Nonce (tavan 150 kayıt) ve <=20 blok taze 32-bayt Challenge kanıtıyla zincir kaydı açmak.',
    problemEn: 'Registering for one of the 5 permanent Free Entry (0 KRISTA) seats in the 10-seat Model D (#200) ADAM committee using adaptive HashX11KVS Nonce (pool cap 150) and a <=20-block fresh 32-byte Challenge.',
    solutionTr: 'MESCAL pow-miner rolü (opsiyonel V4 BLS [<48B blsPubKey> <96B blsPoP> OP_2DROP] ardından) <Nonce> <Challenge(32B)> <MinerPubKey(33B)> 3xOP_DROP <LockBlockHeight> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG üretir.',
    solutionEn: 'Compiles (optional V4 BLS prefix [<48B blsPubKey> <96B blsPoP> OP_2DROP] +) <Nonce> <Challenge(32B)> <MinerPubKey(33B)> 3xOP_DROP <LockBlockHeight> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG.',
    unlockGuideTr: 'Free Entry 0 KRISTA kira süresi (240 blok Mainnet / 50 Testnet) dolduğunda <Miner_Sig> <Miner_PubKey> ile harcanır.',
    unlockGuideEn: 'Spend with <Miner_Sig> <Miner_PubKey> after the Free Entry 0 KRISTA lease height matures (240 Mainnet / 50 Testnet).',
    cscriptPattern: '<Nonce> <Challenge> <MinerPubKey> OP_DROP OP_DROP OP_DROP <LockTime> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG',
    parameters: [
      {
        key: 'nonce',
        labelTr: 'PoW Nonce (4-Bayt Uint32 LE Hex)',
        labelEn: 'PoW Nonce (4-Byte Uint32 LE Hex)',
        type: 'text',
        defaultValue: '00000000',
        helpTr: 'KristaTech Core v2.3.1.0 tam 4 bayt (8 hex karakter) little-endian uint32 veya 1..520B çift-hex Nonce bekler.',
        helpEn: 'KristaTech Core v2.3.1.0 expects an exact 4-byte (8 hex chars) uint32 LE or 1..520B even-hex Nonce.'
      },
      {
        key: 'challenge',
        labelTr: 'PoW Challenge (32-Bayt Blok Hash — 64 Hex)',
        labelEn: 'PoW Challenge (32-Byte Block Hash — 64 Hex)',
        type: 'text',
        defaultValue: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90',
        helpTr: 'MatchPoWLockRegistration için tam 32 bayt (64 hex) güncel blok hash (Free Entry <= 20 blok taze).',
        helpEn: 'Exact 32-byte (64 hex) recent block hash (Free Entry <= 20 blocks old).'
      },
      {
        key: 'minerPubkey',
        labelTr: 'Madenci Açık Anahtarı (33-Bayt Sıkıştırılmış PubKey)',
        labelEn: 'Miner Public Key (33-Byte Compressed)',
        type: 'pubkey',
        defaultValue: DEMO_KEYS.alicePub
      },
      {
        key: 'unlockBlock',
        labelTr: 'Teminat Kilit Açılış Bloğu (Blok Yüksekliği < 500M)',
        labelEn: 'Collateral Unlock Block Height (< 500M)',
        type: 'locktime',
        defaultValue: 2900
      },
      {
        key: 'pubkeyHash',
        labelTr: 'Madenci PubKeyHash (20-Bayt HASH160)',
        labelEn: 'Miner PubKeyHash (20-Byte HASH160)',
        type: 'hash160',
        defaultValue: DEMO_KEYS.aliceHash160
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'PoWDifficultyLock',
      actions: [
        {
          name: 'pow-miner',
          type: 'basic',
          role: 'pow-miner',
          nonce: '00000000',
          challenge: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90',
          pubkey: DEMO_KEYS.alicePub,
          time: 2900,
          'pubkey-hash': DEMO_KEYS.aliceHash160,
          inputs: [
            { name: 'nonce', type: 'string', value: '00000000' },
            { name: 'challenge', type: 'string', value: '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90' },
            { name: 'pubkey', type: 'pubkey', value: DEMO_KEYS.alicePub },
            { name: 'lock-time', type: 'int', value: 2900 },
            { name: 'pubkey-hash', type: 'string', value: DEMO_KEYS.aliceHash160 }
          ]
        }
      ]
    }
  },
  {
    id: 'standard-p2pkh',
    category: 'mining',
    categoryLabelTr: 'Madencilik & Konsensüs Kilitleri',
    categoryLabelEn: 'Mining & Consensus Locks',
    icon: 'i-lucide-key',
    nameTr: 'Standart Açık Anahtar Özeti (P2PKH / EqualVerify-CheckSig)',
    nameEn: 'Standard PubKey-Hash (P2PKH / EqualVerify-CheckSig)',
    badgeTr: 'Temel L-1 Şablonu',
    badgeEn: 'Base L-1 Pattern',
    descTr: 'Açık anahtarın kendisi yerine 20 baytlık HASH160 özetini zincire yazarak kuantum/gizlilik koruması sağlayan standart MESCAL kontratı.',
    descEn: 'Commits only the 20-byte HASH160 of the public key on-chain, revealing the full public key only when spent.',
    problemTr: 'Açık anahtarı harcama anına kadar gizli tutmak ve işlem boyutunu küçültmek.',
    problemEn: 'Keeping the raw public key unexposed on-chain until the output is spent.',
    solutionTr: 'OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG dizisini tek bir MESCAL rolüyle üretir.',
    solutionEn: 'Generates OP_DUP OP_HASH160 <PubKeyHash> OP_EQUALVERIFY OP_CHECKSIG via the equalverify-checksig role.',
    unlockGuideTr: 'Yığına <Signature> <Full_PublicKey> eklenerek harcanır.',
    unlockGuideEn: 'Push <Signature> <Full_PublicKey> onto the scriptSig stack.',
    cscriptPattern: 'OP_DUP OP_HASH160 <PubKeyHash160> OP_EQUALVERIFY OP_CHECKSIG',
    parameters: [
      {
        key: 'pubkeyHash',
        labelTr: 'Alıcı Açık Anahtar Özeti (PubKeyHash160 - 40 Hex)',
        labelEn: 'Recipient PubKeyHash160 (40 Hex)',
        type: 'pubkey_hash',
        defaultValue: DEMO_KEYS.aliceHash160
      }
    ],
    mescalJson: {
      type: 'contract',
      name: 'StandardPubKeyHashLock',
      actions: [
        {
          type: 'basic',
          role: 'equalverify-checksig',
          'pubkey-hash': DEMO_KEYS.aliceHash160
        }
      ]
    }
  }
]

export function applyTemplateParams(
  templateId: string,
  params: Record<string, any>
): Record<string, any> | null {
  const tpl = MESCAL_TEMPLATES.find(t => t.id === templateId)
  if (!tpl) return null

  const p = { ...params }
  for (const field of tpl.parameters) {
    if (p[field.key] === undefined || p[field.key] === '') {
      p[field.key] = field.defaultValue
    }
  }

  switch (templateId) {
    case 'time-locked-deposit':
      return {
        type: 'contract',
        name: 'TimeLockedDeposit',
        actions: [
          { type: 'basic', role: 'lock-time', time: Number(p.unlockTime) },
          { type: 'basic', role: 'check-signature-verification', pubkey: String(p.ownerPubkey) }
        ]
      }
    case 'anti-theft-vault':
      return {
        type: 'contract',
        name: 'AntiTheftVault',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 2,
                pubkeys: [String(p.hotPubkey), String(p.coldPubkey)]
              }
            ],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.delayTime) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.hotPubkey) }
            ]
          }
        ]
      }
    case 'social-recovery':
      return {
        type: 'contract',
        name: 'SocialRecoveryVault',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.ownerPubkey) }],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.recoveryLockTime) },
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 3,
                pubkeys: [String(p.guardian1), String(p.guardian2), String(p.guardian3)]
              }
            ]
          }
        ]
      }
    case 'dead-mans-switch':
      return {
        type: 'contract',
        name: 'DeadMansSwitch',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.ownerPubkey) }],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.inheritanceTime) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.heirPubkey) }
            ]
          }
        ]
      }
    case 'two-factor-wallet':
      return {
        type: 'contract',
        name: 'TwoFactorWallet',
        actions: [
          {
            type: 'basic',
            role: 'multi-signature',
            m: 2,
            n: 2,
            pubkeys: [String(p.device1Pubkey), String(p.device2Pubkey)]
          }
        ]
      }
    case 'milestone-vesting':
      return {
        type: 'contract',
        name: 'MilestoneVesting',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 2,
                pubkeys: [String(p.devPubkey), String(p.investorPubkey)]
              }
            ],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.deadlineTime) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.investorPubkey) }
            ]
          }
        ]
      }
    case 'collateral-liquidation':
      return {
        type: 'contract',
        name: 'CollateralLoanLiquidation',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.receiptHash160) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.borrowerPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.maturityTime) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.lenderPubkey) }
            ]
          }
        ]
      }
    case 'htlc-atomic-swap':
      return {
        type: 'contract',
        name: 'HTLCAtomicSwap',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.secretHash) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.receiverPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.timeout) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.senderPubkey) }
            ]
          }
        ]
      }
    case 'double-deposit-escrow':
      return {
        type: 'contract',
        name: 'DoubleDepositEscrow',
        actions: [
          {
            type: 'basic',
            role: 'multi-signature',
            m: 2,
            n: 2,
            pubkeys: [String(p.buyerPubkey), String(p.sellerPubkey)]
          }
        ]
      }
    case 'pay-on-delivery':
      return {
        type: 'contract',
        name: 'PayOnDeliveryEscrow',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.deliveryHash) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.sellerPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.shippingDeadline) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.buyerPubkey) }
            ]
          }
        ]
      }
    case 'subscription-pull':
      return {
        type: 'contract',
        name: 'SubscriptionPullPayment',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.subscriberPubkey) }],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.billingDate) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.providerPubkey) }
            ]
          }
        ]
      }
    case 'real-estate-escrow':
      return {
        type: 'contract',
        name: 'RealEstateTitleEscrow',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 3,
                pubkeys: [String(p.buyerPubkey), String(p.sellerPubkey), String(p.notaryPubkey)]
              }
            ],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.expiryTime) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.buyerPubkey) }
            ]
          }
        ]
      }
    case 'rental-deposit':
      return {
        type: 'contract',
        name: 'RentalDepositEscrow',
        actions: [
          {
            type: 'basic',
            role: 'multi-signature',
            m: 2,
            n: 3,
            pubkeys: [String(p.tenantPubkey), String(p.landlordPubkey), String(p.inspectorPubkey)]
          }
        ]
      }
    case 'board-multisig':
      return {
        type: 'contract',
        name: 'CorporateBoard3of5',
        actions: [
          {
            type: 'basic',
            role: 'multi-signature',
            m: 3,
            n: 5,
            pubkeys: [String(p.pk1), String(p.pk2), String(p.pk3), String(p.pk4), String(p.pk5)]
          }
        ]
      }
    case 'weighted-voting':
      return {
        type: 'contract',
        name: 'WeightedGovernanceVoting',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.founderPubkey) }],
            true: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 1,
                n: 3,
                pubkeys: [String(p.m1Pubkey), String(p.m2Pubkey), String(p.m3Pubkey)]
              }
            ],
            false: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 3,
                n: 3,
                pubkeys: [String(p.m1Pubkey), String(p.m2Pubkey), String(p.m3Pubkey)]
              }
            ]
          }
        ]
      }
    case 'dao-ragequit':
      return {
        type: 'contract',
        name: 'DAORagequitVault',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 3,
                pubkeys: [String(p.dao1Pubkey), String(p.dao2Pubkey), String(p.dao3Pubkey)]
              }
            ],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.ragequitTime) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.investorPubkey) }
            ]
          }
        ]
      }
    case 'auditor-override':
      return {
        type: 'contract',
        name: 'AuditorCosignedBudget',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [
              {
                type: 'basic',
                role: 'multi-signature',
                m: 2,
                n: 2,
                pubkeys: [String(p.cfoPubkey), String(p.auditorPubkey)]
              }
            ],
            true: [{ type: 'basic', role: 'number', value: 1 }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.auditWindow) },
              { type: 'basic', role: 'check-signature-verification', verify: false, pubkey: String(p.cfoPubkey) }
            ]
          }
        ]
      }
    case 'prediction-market':
      return {
        type: 'contract',
        name: 'PredictionMarketEscrow',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.outcomeHash) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.playerAPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.eventEnd) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.playerBPubkey) }
            ]
          }
        ]
      }
    case 'tournament-prize':
      return {
        type: 'contract',
        name: 'TournamentPrizePool',
        actions: [
          {
            type: 'basic',
            role: 'multi-signature',
            m: 2,
            n: 3,
            pubkeys: [String(p.organizerPubkey), String(p.refereePubkey), String(p.playerRepPubkey)]
          }
        ]
      }
    case 'ev-charging':
      return {
        type: 'contract',
        name: 'EVChargingMicroEscrow',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.meterHash) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.stationPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.sessionTimeout) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.driverPubkey) }
            ]
          }
        ]
      }
    case 'flight-insurance':
      return {
        type: 'contract',
        name: 'ParametricFlightInsurance',
        actions: [
          {
            type: 'condition',
            role: 'if-condition',
            expressions: [{ type: 'basic', role: 'hash160', hash: String(p.delayHash) }],
            true: [{ type: 'basic', role: 'check-signature-verification', pubkey: String(p.passengerPubkey) }],
            false: [
              { type: 'basic', role: 'lock-time', time: Number(p.flightEndTime) },
              { type: 'basic', role: 'check-signature-verification', pubkey: String(p.insurerPubkey) }
            ]
          }
        ]
      }
    case 'coin-lock-miner': {
      const minerPk = String(p.minerPubkey || DEMO_KEYS.alicePub)
      const lockBlock = Number(p.unlockBlock || 2900)
      const pkHash = String(p.pubkeyHash || DEMO_KEYS.aliceHash160)
      return {
        type: 'contract',
        name: 'MinerCollateralLock',
        actions: [
          {
            type: 'basic',
            role: 'coin-lock-miner',
            pubkey: minerPk,
            time: lockBlock,
            'pubkey-hash': pkHash,
            inputs: [
              { name: 'public-key', type: 'pubkey', value: minerPk },
              { name: 'lock-time', type: 'number', value: lockBlock },
              { name: 'pubkey-hash', type: 'hash160', value: pkHash }
            ]
          }
        ]
      }
    }
    case 'pow-lock-miner': {
      const rawNonce = p.nonce ?? '00000000'
      let nonceHex = '00000000'
      if (typeof rawNonce === 'string' && /^[0-9a-fA-F]+$/.test(rawNonce.trim()) && rawNonce.trim().length >= 2 && rawNonce.trim().length % 2 === 0) {
        nonceHex = rawNonce.trim().toLowerCase()
      } else {
        const num = Math.min(0xffffffff, Math.max(0, Math.trunc(Number(rawNonce) || 0)))
        const le4 = Buffer.alloc(4)
        le4.writeUInt32LE(num, 0)
        nonceHex = le4.toString('hex')
      }
      const challengeVal = String(
        p.challenge || '00000e861e53873b7022fd0b9acabb804bd9eb14b8efe9ab20fe94ff3d24ca90'
      ).trim()
      const minerPk = String(p.minerPubkey || DEMO_KEYS.alicePub)
      const lockBlock = Number(p.unlockBlock || 2900)
      const pkHash = String(p.pubkeyHash || DEMO_KEYS.aliceHash160)
      return {
        type: 'contract',
        name: 'PoWDifficultyLock',
        actions: [
          {
            name: 'pow-miner',
            type: 'basic',
            role: 'pow-miner',
            nonce: nonceHex,
            challenge: challengeVal,
            pubkey: minerPk,
            time: lockBlock,
            'pubkey-hash': pkHash,
            inputs: [
              { name: 'nonce', type: 'string', value: nonceHex },
              { name: 'challenge', type: 'string', value: challengeVal },
              { name: 'pubkey', type: 'pubkey', value: minerPk },
              { name: 'lock-time', type: 'int', value: lockBlock },
              { name: 'pubkey-hash', type: 'string', value: pkHash }
            ]
          }
        ]
      }
    }
    case 'standard-p2pkh':
      return {
        type: 'contract',
        name: 'StandardPubKeyHashLock',
        actions: [
          {
            type: 'basic',
            role: 'equalverify-checksig',
            'pubkey-hash': String(p.pubkeyHash)
          }
        ]
      }
    default:
      return tpl.mescalJson
  }
}

