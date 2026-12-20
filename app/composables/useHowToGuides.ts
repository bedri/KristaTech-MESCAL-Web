export interface HowToStep {
  stepNumber: number
  titleTr: string
  titleEn: string
  descTr: string
  descEn: string
  tipTr?: string
  tipEn?: string
  codeSample?: string
}

export interface ServiceHowToGuide {
  id: string
  category: 'core' | 'advanced' | 'cli'
  icon: string
  badgeTr: string
  badgeEn: string
  readTime: string
  titleTr: string
  titleEn: string
  summaryTr: string
  summaryEn: string
  targetTab: 'builder' | 'inspector' | 'unlock' | 'toolkit'
  targetBuilderMode?: 'wizard' | 'blocks' | 'code'
  targetTemplateId?: string
  actionLabelTr: string
  actionLabelEn: string
  steps: HowToStep[]
  notesTr: string[]
  notesEn: string[]
}

export interface PracticalRecipe {
  id: string
  emoji: string
  templateId: string
  titleTr: string
  titleEn: string
  scenarioTr: string
  scenarioEn: string
  setupStepsTr: string[]
  setupStepsEn: string[]
  spendStepsTr: string[]
  spendStepsEn: string[]
}

export interface TabQuickGuide {
  tabId: 'builder' | 'inspector' | 'unlock' | 'toolkit'
  titleTr: string
  titleEn: string
  subtitleTr: string
  subtitleEn: string
  steps: Array<{
    num: number
    titleTr: string
    titleEn: string
    descTr: string
    descEn: string
  }>
}

export const TAB_QUICK_GUIDES: Record<string, TabQuickGuide> = {
  builder: {
    tabId: 'builder',
    titleTr: 'Kontrat Oluşturucu Nasıl Kullanılır?',
    titleEn: 'How to Use the Contract Builder',
    subtitleTr: 'Hiç kod yazmadan 4 adımda Layer-1 Taproot (P2TR) ve P2SH akıllı kontratınızı üretin:',
    subtitleEn: 'Create your Layer-1 Taproot (P2TR) and P2SH smart contract in 4 steps without writing code:',
    steps: [
      {
        num: 1,
        titleTr: 'Şablon Seçin',
        titleEn: 'Pick a Template',
        descTr: 'Sol menüdeki 24 hazır şablondan veya üstteki "Popüler Senaryolar" çubuğundan ihtiyacınıza uygun kontratı seçin.',
        descEn: 'Select a contract from the 24 templates in the left sidebar or from the "Quick Start" bar at the top.'
      },
      {
        num: 2,
        titleTr: 'Kişi, Sır ve Süreleri Girin',
        titleEn: 'Set Keys, Secrets & Timelocks',
        descTr: 'Orta panelde "👤 Alice / Bob / Hakem" veya "Yeni Üret" ile anahtarları atayın, "Gizli Kelime Belirle" ile şifreyi ve takvimden kilit süresini seçin.',
        descEn: 'Assign keys using "Alice / Bob / Arbiter" or "New Key", set a secret word for HASH160, and pick an unlock date from the calendar.'
      },
      {
        num: 3,
        titleTr: 'Üretilen Adresi Alın ve Fonlayın (Taproot P2TR / Legacy P2SH)',
        titleEn: 'Copy Contract Address & Fund (Taproot P2TR / Legacy P2SH)',
        descTr: 'Tek imza, HTLC, zaman kilidi ve (v2.6.0.0’da OP_CHECKSIGADD ile) <=520B çoklu imza kontratlarında üretilen tk1p... / kt1p... Taproot (P2TR) adresini kopyalayın; açıkça "target": "legacy" seçilmiş veya >520 baytlık betiklerde ise Legacy P2SH adresine KRISTA gönderin.',
        descEn: 'Copy the generated tk1p... / kt1p... Taproot (P2TR) address for single-sig, HTLC, timelock, AND <=520B multisig contracts (via BIP-342 OP_CHECKSIGADD in v2.6.0.0); use Legacy P2SH for explicit target:"legacy" or >520B scripts.'
      },
      {
        num: 4,
        titleTr: 'Kaydedin veya Harcamayı Simüle Edin',
        titleEn: 'Save or Simulate Spending',
        descTr: 'Sağ alttan kontratı Kayıt Defterine ekleyin veya "Simüle Et →" butonuyla kontratın nasıl açıldığını hemen test edin.',
        descEn: 'Save the contract to the Registry at the bottom right or click "Simulate →" to test unlocking any branch immediately.'
      }
    ]
  },
  inspector: {
    tabId: 'inspector',
    titleTr: 'On-Chain Sorgulama & Çözücü (Decompiler) Nasıl Kullanılır?',
    titleEn: 'How to Use the On-Chain Inspector & Decompiler',
    subtitleTr: 'Blokzincir üzerindeki bir kontratın veya ham CScript bayt kodunun ne iş yaptığını 3 adımda çözümleyin:',
    subtitleEn: 'Decode what an on-chain contract or raw CScript bytecode does in 3 easy steps:',
    steps: [
      {
        num: 1,
        titleTr: 'TXID, Adres veya Script Hex Girin',
        titleEn: 'Enter TXID, Address, or Script Hex',
        descTr: 'Arama kutusuna bir işlem kimliği (TXID), kontrat adresi veya CScript Hex yapıştırın (veya alttaki hazır kayıtlı kontratlardan birine tıklayın).',
        descEn: 'Paste a TXID, contract address, or CScript Hex into the search box (or click one of the tracked contracts below it).'
      },
      {
        num: 2,
        titleTr: 'Zaman Kilidi (CLTV) ve Dalları İnceleyin',
        titleEn: 'Check Timelock Maturity & Branches',
        descTr: 'Sol panelde kontratın UTXO durumu, OP_CHECKLOCKTIMEVERIFY süresinin dolup dolmadığı ve tüm harcama yolları (IF / ELSE) listelenir.',
        descEn: 'Review UTXO status, OP_CHECKLOCKTIMEVERIFY maturity countdown, and all execution branches (IF / ELSE) on the left panel.'
      },
      {
        num: 3,
        titleTr: 'Kodu Düzenleyin veya Harcama Adımına Geçin',
        titleEn: 'Edit in Builder or Proceed to Spend',
        descTr: 'Sağ panelden çözümlenen MESCAL JSON/YAML kodunu "Oluşturucuda Aç →" ile düzenleyebilir veya herhangi bir daldaki "Bu Dalla Harca →" butonuna basabilirsiniz.',
        descEn: 'Click "Open in Builder →" on the right panel to edit the decompiled MESCAL code, or click "Spend This Branch →" on any branch.'
      }
    ]
  },
  unlock: {
    tabId: 'unlock',
    titleTr: 'Kontrat Çalıştır & Harca (Unlock Sihirbazı) Nasıl Kullanılır?',
    titleEn: 'How to Use the Contract Unlock & Spend Wizard',
    subtitleTr: 'Kilitli bir kontrat içerisindeki KRISTA fonlarını uygun harcama koşulunu sağlayarak 3 adımda çözün:',
    subtitleEn: 'Unlock and spend KRISTA funds from a contract by satisfying its branch conditions in 3 steps:',
    steps: [
      {
        num: 1,
        titleTr: 'Kontratı ve Harcama Yolunu Seçin',
        titleEn: 'Select Contract & Spend Path',
        descTr: 'Listeden harcamak istediğiniz kontratı seçin ve sağ üstteki "Yol 1 (IF)" veya "Yol 2 (ELSE)" butonuna tıklayarak gerekli yığın (stack) alanlarını otomatik doldurun.',
        descEn: 'Choose the contract and click "Path 1 (IF)" or "Path 2 (ELSE)" at the top right to auto-populate the required witness/stack items.'
      },
      {
        num: 2,
        titleTr: 'Alıcı Adresini, İmzayı ve Sırrı Doğrulayın',
        titleEn: 'Verify Destination, Signature & Secret',
        descTr: 'Fonların aktarılacağı hedef adresi (tk1p.../kt1p...), UTXO TXID bilgisini, dijital imzayı ve varsa gizli kelimeyi (örn. KRISTA2026) kontrol edin.',
        descEn: 'Check the destination address, UTXO TXID, digital signature, and secret preimage (e.g. KRISTA2026) if required by the branch.'
      },
      {
        num: 3,
        titleTr: 'Witness / scriptSig Üretin ve Yayınlayın',
        titleEn: 'Build Witness / scriptSig & Broadcast',
        descTr: '"Kilit Açma Scripti Üret" ile ham scriptSig/Witness bayt kodunu ve kristatech-cli komut dizisini üretin veya "RPC ile Ağa Yayınla" ile düğüme gönderin.',
        descEn: 'Click "Build Unlock Script" to generate the raw scriptSig/Witness hex and CLI pipeline, or "Broadcast via RPC" to send to the node.'
      }
    ]
  },
  toolkit: {
    tabId: 'toolkit',
    titleTr: 'Kripto Araçlar & L-1 Opcode Referansı Nasıl Kullanılır?',
    titleEn: 'How to Use the Crypto Toolkit & L-1 Reference',
    subtitleTr: 'Kontratlarda kullanacağınız kriptografik anahtarları ve HASH160 özetlerini saniyeler içinde üretin:',
    subtitleEn: 'Generate cryptographic keypairs and HASH160 digests for your contracts in seconds:',
    steps: [
      {
        num: 1,
        titleTr: 'Yeni Anahtar Çifti (PubKey & WIF) Üretin',
        titleEn: 'Generate Keypairs (PubKey & WIF)',
        descTr: 'Sol karttaki "Yeni Anahtar Çifti Üret" butonuyla 33-bayt Sıkıştırılmış PubKey (checksig/multisig için), 32-bayt Taproot x-only PubKey ve WIF özel anahtar üretin.',
        descEn: 'Click "Generate Keypair" on the left card to create a 33-byte Compressed PubKey, 32-byte Taproot x-only PubKey, and WIF private key.'
      },
      {
        num: 2,
        titleTr: 'Gizli Kelimeden HASH160 Hesaplayın',
        titleEn: 'Calculate HASH160 from Secret Text',
        descTr: 'Sağ karttaki kutuya gizli parolanızı (örn. KRISTA2026) yazarak HTLC ve hash kilitlerinde kullanılan 20-bayt RIPEMD160(SHA256) özetini canlı üretin.',
        descEn: 'Type your secret phrase (e.g. KRISTA2026) in the right card to compute the 20-byte RIPEMD160(SHA256) digest used in HTLC and hash locks.'
      },
      {
        num: 3,
        titleTr: 'MESCAL L-1 Opcode Tablosunu İnceleyin',
        titleEn: 'Consult the MESCAL L-1 Opcode Table',
        descTr: 'Alt kısımdaki referans tablosundan her MESCAL rolünün (lock-time, multi-signature, coin-lock-miner, pow-miner vb.) ürettiği CScript karşılığını görün.',
        descEn: 'Check the bottom table to see the exact CScript opcodes emitted by each MESCAL role (lock-time, multi-signature, coin-lock-miner, etc.).'
      }
    ]
  }
}

export const SERVICE_HOWTO_GUIDES: ServiceHowToGuide[] = [
  {
    id: 'guide-nocode-wizard',
    category: 'core',
    icon: 'i-lucide-wand-sparkles',
    badgeTr: 'Başlangıç • 2 Dk',
    badgeEn: 'Beginner • 2 Min',
    readTime: '2 dk',
    titleTr: '1. Şablon Sihirbazı ile Kodsuz (No-Code) Kontrat Oluşturma',
    titleEn: '1. Creating a No-Code Smart Contract with the Template Wizard',
    summaryTr: '24 hazır sektörel şablondan birini seçip sadece form alanlarını doldurarak BIP-341 Taproot (P2TR) ve P2SH kontrat adresi üretme rehberi.',
    summaryEn: 'Step-by-step guide to generating a BIP-341 Taproot (P2TR) and P2SH contract address by filling out simple form fields from 24 templates.',
    targetTab: 'builder',
    targetBuilderMode: 'wizard',
    targetTemplateId: 'htlc-atomic-swap',
    actionLabelTr: 'Şablon Sihirbazını Aç',
    actionLabelEn: 'Open Template Wizard',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Kategori veya Senaryo Seçin',
        titleEn: 'Choose a Category or Scenario',
        descTr: 'Üstteki "1. Şablon Sihirbazı & Oluşturucu" sekmesine gelin. Sol panelden bir kategori (Güvenlik, DeFi, Ticaret, DAO, Oyun, IoT, Madencilik) filtreleyin veya arama kutusuna örn. "Miras", "Escrow", "Kira" yazıp şablona tıklayın.',
        descEn: 'Go to Tab 1 (Builder). Filter by category in the left sidebar or search for keywords like "Escrow", "Inheritance", or "Rent" and click a template.'
      },
      {
        stepNumber: 2,
        titleTr: 'Açık Anahtarları (PubKey) Tek Tıkla Atayın',
        titleEn: 'Assign Public Keys with One Click',
        descTr: 'Orta paneldeki pubkey alanlarında 66 karakterlik hex kodu elle yazmak yerine alanın sağ üstündeki "👤 Alice", "👤 Bob", "⚖️ Hakem" test cüzdanlarına veya "✨ Yeni Üret" butonuna tıklayın.',
        descEn: 'Instead of typing 66-char hex keys manually, click the "👤 Alice", "👤 Bob", "⚖️ Arbiter" preset chips or "✨ New Key" on any pubkey field.',
        tipTr: 'Kendi gerçek cüzdan anahtarınızı kullanmak isterseniz kristatech-cli getaddressinfo <adres> komutundaki pubkey değerini yapıştırabilirsiniz.',
        tipEn: 'To use your own wallet key, paste the pubkey field from kristatech-cli getaddressinfo <address>.'
      },
      {
        stepNumber: 3,
        titleTr: 'Gizli Kelime (HASH160) ve Zaman Kilidi (CLTV) Ayarlayın',
        titleEn: 'Set Secret Word (HASH160) & Timelock (CLTV)',
        descTr: 'Kontratta şifre kilidi varsa "🔑 Gizli Kelime Belirle" butonuna tıklayıp parolanızı (örn. KRISTA2026) yazın; sistem RIPEMD160(SHA256) özetini otomatik hesaplar. Zaman kilidi alanlarında ise takvim ikonundan tarih seçin veya "+1 Gün / +7 Gün / +30 Gün" butonlarını kullanın.',
        descEn: 'Click "🔑 Set Secret Word" on hash160 fields to type a password (e.g. KRISTA2026) and auto-compute RIPEMD160(SHA256). Use the calendar picker or "+1d / +7d / +30d" chips for lock-time fields.'
      },
      {
        stepNumber: 4,
        titleTr: 'Canlı Taproot Adresini Kopyalayın',
        titleEn: 'Copy the Live Taproot Address',
        descTr: 'Sağ panelde kontratınız anında derlenir. "Taproot Adresini Kopyala" butonuna basarak tk1p... (Testnet) veya kt1p... (Mainnet) adresini alın.',
        descEn: 'Your contract compiles live on the right panel. Click "Copy Taproot Address" to copy the tk1p... (Testnet) or kt1p... (Mainnet) address.'
      }
    ],
    notesTr: [
      'Ağ seçiminizi (Testnet / Mainnet / Regtest) en üst bardan değiştirdiğinizde kontrat adresi otomatik olarak ilgili ağın önekine (tk1p / kt1p / ktrt1p) güncellenir.',
      'Sağ paneldeki "Nasıl Harcanır?" sekmesi, oluşturduğunuz kontratın hangi koşullarla açılabileceğini sade Türkçe ile özetler.'
    ],
    notesEn: [
      'Switching networks (Testnet / Mainnet / Regtest) in the top bar automatically updates the Bech32m address prefix (tk1p / kt1p / ktrt1p).',
      'The "How to Spend" tab in the right panel summarizes every spending branch in plain language.'
    ]
  },
  {
    id: 'guide-visual-blocks',
    category: 'core',
    icon: 'i-lucide-blocks',
    badgeTr: 'Orta Seviye • 3 Dk',
    badgeEn: 'Intermediate • 3 Min',
    readTime: '3 dk',
    titleTr: '2. Görsel Aksiyon Blokları (Blok Tasarımcısı) ile Özel Kontrat Kurma',
    titleEn: '2. Building Custom Contracts with the Visual Block Designer',
    summaryTr: 'Hazır şablonların ötesine geçerek MESCAL L-1 opcode bloklarını istediğiniz sırada ekleyip çıkararak özel kontrat akışı oluşturma.',
    summaryEn: 'Go beyond templates by adding, reordering, and removing MESCAL L-1 opcode action blocks visually.',
    targetTab: 'builder',
    targetBuilderMode: 'blocks',
    targetTemplateId: 'time-locked-deposit',
    actionLabelTr: 'Blok Tasarımcısını Aç',
    actionLabelEn: 'Open Visual Block Designer',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Orta Panelde "Blok Tasarımcısı" Moduna Geçin',
        titleEn: 'Switch to "Visual Blocks" Mode',
        descTr: 'Kontrat Oluşturucu ekranında orta panelin sağ üstündeki mod seçiciden "Blok Tasarımcısı" (Visual Blocks) butonuna tıklayın.',
        descEn: 'In the center panel header of the Builder, click the "Visual Blocks" mode button.'
      },
      {
        stepNumber: 2,
        titleTr: 'Yeni MESCAL Rolü Seçip Ekleyin',
        titleEn: 'Select and Add a MESCAL Role',
        descTr: 'Açılır listeden eklemek istediğiniz L-1 rolünü seçin (örn. lock-time, check-signature-verification, multi-signature, hash160, coin-lock-miner, pow-miner) ve "+ Blok Ekle" butonuna basın.',
        descEn: 'Pick an L-1 role from the dropdown (e.g. lock-time, check-signature-verification, multi-signature, coin-lock-miner, pow-miner) and click "+ Add Block".'
      },
      {
        stepNumber: 3,
        titleTr: 'Blok Sırasını Yukarı/Aşağı Oklarla Düzenleyin',
        titleEn: 'Reorder Blocks with Up/Down Arrows',
        descTr: 'Bitcoin/KristaTech CScript yığın (stack) tabanlı çalıştığı için zaman kilitleri (lock-time) imza doğrulamasından (check-signature-verification) önce gelmelidir. Ok butonlarıyla sıralamayı ayarlayın.',
        descEn: 'Because CScript is stack-based, timelocks (lock-time) should precede signature checks (check-signature-verification). Use the arrow buttons to reorder.'
      }
    ],
    notesTr: [
      'Bir kontratın son aksiyonu mutlaka yığında DOĞRU (TRUE / 1) bırakan bir doğrulama (checksig, multisig, hash160 veya num-equal) olmalıdır; aksi halde Statik Güvenlik Denetimi sizi uyarır.'
    ],
    notesEn: [
      'The final action of a contract should be a verification opcode (checksig, multisig, hash160, or num-equal); otherwise the Static Security Audit will warn you.'
    ]
  },
  {
    id: 'guide-json-yaml-editor',
    category: 'advanced',
    icon: 'i-lucide-cpu',
    badgeTr: 'Geliştirici • 2 Dk',
    badgeEn: 'Developer • 2 Min',
    readTime: '2 dk',
    titleTr: '3. MESCAL JSON / YAML Kod Editörü ve Statik Güvenlik Denetimi',
    titleEn: '3. Raw MESCAL JSON / YAML Editor & Static Security Audit',
    summaryTr: 'KristaTech C++ çekirdeğindeki compilemescal RPC spesifikasyonuyla birebir uyumlu JSON ve YAML kontrat kodu yazma ve denetleme.',
    summaryEn: 'Write and audit raw MESCAL JSON or YAML source code 100% compatible with the KristaTech C++ core compilemescal RPC.',
    targetTab: 'builder',
    targetBuilderMode: 'code',
    targetTemplateId: 'htlc-atomic-swap',
    actionLabelTr: 'JSON / YAML Editörünü Aç',
    actionLabelEn: 'Open JSON / YAML Editor',
    steps: [
      {
        stepNumber: 1,
        titleTr: '"JSON / YAML" Sekmesine Tıklayın',
        titleEn: 'Switch to "JSON / YAML" Mode',
        descTr: 'Orta panelin sağ üstünden "JSON / YAML" moduna geçin. Kod editörünün üstündeki "JSON" ve "YAML" butonlarıyla iki format arasında anında dönüşüm yapabilirsiniz.',
        descEn: 'Click "JSON / YAML" in the center panel header. Toggle between JSON and YAML formats anytime using the top-left buttons.'
      },
      {
        stepNumber: 2,
        titleTr: 'Kodu Düzenleyin ve Canlı Derlemeyi İzleyin',
        titleEn: 'Edit Code & Watch Live Compilation',
        descTr: 'Siz kodu yazarken 260ms içinde otomatik derlenir (veya "Şimdi Derle" butonuna basabilirsiniz). Sözdizimi veya hex uzunluğu hatası varsa kırmızı hata kutusunda tam nedeni gösterilir.',
        descEn: 'As you type, the compiler runs automatically within 260ms. Any syntax or hex-length error is immediately reported in the alert box.',
        codeSample: `{\n  "type": "contract",\n  "name": "SimpleTimeVault",\n  "actions": [\n    { "type": "basic", "role": "lock-time", "time": 1798761600 },\n    { "type": "basic", "role": "check-signature-verification", "pubkey": "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798" }\n  ]\n}`
      },
      {
        stepNumber: 3,
        titleTr: 'ASM, CScript Hex ve CLI Çıktılarını Alın',
        titleEn: 'Export ASM, CScript Hex & CLI Commands',
        descTr: 'Sağ paneldeki "ASM & Hex" ve "CLI" alt sekmelerine tıklayarak derlenen leaf_script hex kodunu, Taproot Merkle kökünü ve hazır kristatech-cli komutlarını kopyalayın.',
        descEn: 'Click the "ASM & Hex" and "CLI" sub-tabs on the right panel to copy the compiled leaf_script hex, Taproot Merkle root, and ready-to-run kristatech-cli commands.'
      }
    ],
    notesTr: [
      'Statik denetleyici; 500.000.000 sınırına göre blok yüksekliği / UNIX zaman damgası ayrımını, 33/65 bayt sıkıştırılmış/sıkıştırılmamış anahtar formatlarını ve m-of-n multisig sınırlarını (1..20) otomatik kontrol eder.'
    ],
    notesEn: [
      'The static auditor automatically checks the 500,000,000 block-vs-timestamp threshold, 33/65-byte pubkey formats, and m-of-n multisig bounds (1..20).'
    ]
  },
  {
    id: 'guide-funding-contract',
    category: 'core',
    icon: 'i-lucide-bookmark-plus',
    badgeTr: 'Temel İşlem • 2 Dk',
    badgeEn: 'Core Workflow • 2 Min',
    readTime: '2 dk',
    titleTr: '4. Kontrata KRISTA Gönderme (Fonlama) ve Kayıt Defterine Kaydetme',
    titleEn: '4. Funding a Contract with KRISTA & Saving to the Registry',
    summaryTr: 'Derlenen kontrat adresine nasıl KRISTA yatırılacağı ve kontratın daha sonra kolayca takip edilip harcanabilmesi için Kayıt Defterine nasıl ekleneceği.',
    summaryEn: 'How to lock KRISTA into your compiled contract address and save it to the Registry for tracking and future spending.',
    targetTab: 'builder',
    targetBuilderMode: 'wizard',
    targetTemplateId: 'board-multisig',
    actionLabelTr: 'Kontrat Oluştur ve Kaydet',
    actionLabelEn: 'Create & Save Contract',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Taproot (P2TR) veya P2SH Adresini Kopyalayın',
        titleEn: 'Copy the Taproot (P2TR) or P2SH Address',
        descTr: 'Sağ paneldeki "Taproot Adresini Kopyala" butonuyla tk1p... (Testnet) veya kt1p... (Mainnet) adresini kopyalayın (veya "QR Kod" butonuna basıp mobil/masaüstü cüzdanınızla okutun).',
        descEn: 'Click "Copy Taproot Address" on the right panel to get the tk1p... or kt1p... address (or scan the QR code with your wallet).'
      },
      {
        stepNumber: 2,
        titleTr: 'Cüzdanınızdan veya CLI Üzerinden KRISTA Gönderin',
        titleEn: 'Send KRISTA from Wallet or CLI',
        descTr: 'Herhangi bir standart KristaTech transferi yapar gibi bu adrese KRISTA gönderin. Terminal kullanıyorsanız sağ panelin "CLI" sekmesindeki sendtoaddress komutunu doğrudan çalıştırabilirsiniz.',
        descEn: 'Send KRISTA to this address just like a normal transfer, or copy the sendtoaddress command from the "CLI" sub-tab.',
        codeSample: `kristatech-cli -testnet sendtoaddress "tk1p..." 1000`
      },
      {
        stepNumber: 3,
        titleTr: 'Kontratı Kayıt Defterine (Registry) Kaydedin',
        titleEn: 'Save the Contract to the Studio Registry',
        descTr: 'Sağ panelin en altındaki kutuya kontratınız için hatırlayacağınız bir başlık (örn. "Ekim Kira Depozitosu") ve KRISTA miktarını yazıp "Kayıt Defterine Kaydet" butonuna tıklayın.',
        descEn: 'Enter a memorable title and KRISTA amount at the bottom of the right panel and click "Save to Registry".'
      }
    ],
    notesTr: [
      'ÖNEMLİ: Taproot veya P2SH kontrat adresine fon gönderdiğinizde, harcama zamanı geldiğinde kontratın içindeki scriptHex (leaf_script) ve Control Block bilgisine ihtiyacınız olacaktır. Bu yüzden kontratınızı mutlaka Kayıt Defterine kaydedin veya JSON/Hex çıktısını yedekleyin.'
    ],
    notesEn: [
      'IMPORTANT: When spending from a P2TR or P2SH contract later, you will need the leaf_script (CScript Hex) and Control Block. Always save your contract to the Registry or back up its JSON/Hex.'
    ]
  },
  {
    id: 'guide-inspector-decompiler',
    category: 'core',
    icon: 'i-lucide-search-code',
    badgeTr: 'Analiz & Denetim • 2 Dk',
    badgeEn: 'Inspection & Audit • 2 Min',
    readTime: '2 dk',
    titleTr: '5. On-Chain Kontrat Sorgulama ve Bayt Koddan MESCAL Çözümleme (Decompile)',
    titleEn: '5. Inspecting On-Chain Contracts & Decompiling Bytecode to MESCAL',
    summaryTr: 'Karşı tarafın size gönderdiği bir kontratın veya blokzincirdeki bir işlemin (TXID) gerçekten hangi koşulları içerdiğini doğrulama rehberi.',
    summaryEn: 'Verify the exact spending rules, timelocks, and authorized keys inside any TXID, contract address, or raw CScript hex.',
    targetTab: 'inspector',
    actionLabelTr: 'Sorgulama & Çözücüye Git',
    actionLabelEn: 'Go to Inspector & Decompiler',
    steps: [
      {
        stepNumber: 1,
        titleTr: '"2. On-Chain Sorgulama & Çözücü" Sekmesini Açın',
        titleEn: 'Open Tab 2: On-Chain Inspector & Decompiler',
        descTr: 'Üst menüden 2 numaralı sekmeye tıklayın. Hızlıca denemek için arama çubuğunun altındaki "Hızlı Seçim" kontrat etiketlerinden birine tıklayabilirsiniz.',
        descEn: 'Click Tab 2 in the top navigation bar. To test immediately, click any of the "Quick Select" contract chips below the search input.'
      },
      {
        stepNumber: 2,
        titleTr: 'Zaman Kilidi (CLTV) Olgunluk Durumunu Kontrol Edin',
        titleEn: 'Check CLTV Timelock Maturity Status',
        descTr: 'Kontratta OP_CHECKLOCKTIMEVERIFY varsa sistem şu anki blok yüksekliği/zamanı ile hedef tarihi karşılaştırır ve "KİLİT SÜRESİ DOLDU (HARCANABİLİR)" veya kalan gün/blok sayısını gösterir.',
        descEn: 'If the contract contains OP_CHECKLOCKTIMEVERIFY, the inspector compares it against current time/block height and shows whether it is MATURE or how many days/blocks remain.'
      },
      {
        stepNumber: 3,
        titleTr: 'Yürütme Dallarını ve Decompiled MESCAL Kodunu İnceleyin',
        titleEn: 'Inspect Execution Branches & Decompiled MESCAL Code',
        descTr: 'Sol panelde kontratın tüm harcama dallarını (MAIN, IF, ELSE), sağ panelde ise bayt koddan geri üretilmiş (decompilemescal) JSON ve YAML kaynak kodunu inceleyin.',
        descEn: 'Review all execution branches on the left and the decompiled MESCAL JSON/YAML source code on the right.'
      }
    ],
    notesTr: [
      'Bir kontrata para göndermeden önce karşı taraftan CScript Hex veya MESCAL JSON kodunu isteyip bu ekranda sorgulayarak içinde gizli bir harcama dalı olmadığından emin olabilirsiniz.'
    ],
    notesEn: [
      'Before funding a counterparty contract, always paste their CScript Hex here to verify there are no hidden backdoors or unexpected branches.'
    ]
  },
  {
    id: 'guide-unlock-spend',
    category: 'core',
    icon: 'i-lucide-key-round',
    badgeTr: 'Harcama & İmza • 3 Dk',
    badgeEn: 'Spending & Witness • 3 Min',
    readTime: '3 dk',
    titleTr: '6. Kontrat Kilidini Açma, Harcama (Unlock / Witness) ve Ağa Yayınlama',
    titleEn: '6. Unlocking, Spending & Broadcasting a Contract Transaction',
    summaryTr: 'Kontrattaki KRISTA fonlarını çekmek için doğru harcama dalını (IF / ELSE) seçip gerekli imza, gizli kelime ve nLockTime ile scriptSig / Witness üretme.',
    summaryEn: 'Select the appropriate execution branch (IF / ELSE), supply signatures, preimages, and nLockTime, and build the unlocking scriptSig / Witness.',
    targetTab: 'unlock',
    actionLabelTr: 'Harcama Sihirbazını Aç',
    actionLabelEn: 'Open Unlock Wizard',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Kontratı ve Harcama Yolunu (Yol 1 / Yol 2) Seçin',
        titleEn: 'Select Contract & Branch Path (Path 1 / Path 2)',
        descTr: '"3. Kontrat Çalıştır & Harca" sekmesinde sol üstten kontratınızı seçin. Kontratın birden fazla yolu varsa (örn. IF Normal Harcama veya ELSE Zaman Aşımı İadesi), sağ üstteki "Yol 1" veya "Yol 2" butonuna tıklayın.',
        descEn: 'In Tab 3 (Unlock), select your contract. If it has multiple branches (e.g. IF Primary vs ELSE Refund), click "Path 1" or "Path 2" at the top right.'
      },
      {
        stepNumber: 2,
        titleTr: 'Otomatik Hazırlanan Yığın (Stack) Elemanlarını Girin',
        titleEn: 'Fill Out the Auto-Populated Stack Items',
        descTr: 'Seçtiğiniz yola göre gerekli yığın elemanları (ECDSA/Schnorr İmzası, Gizli Kelime Metni, Dal Seçimi TRUE/FALSE, nLockTime) otomatik dizilir. Fonların gideceği "Hedef Alıcı Adresi"ni (tk1p.../kt1p...) girin.',
        descEn: 'The wizard automatically arranges the required stack items (Signatures, Secret Preimage Text, Branch Selector TRUE/FALSE, and nLockTime). Enter your destination address.'
      },
      {
        stepNumber: 3,
        titleTr: 'Kilit Açma Scriptini Üretin veya RPC ile Yayınlayın',
        titleEn: 'Build Unlock Script or Broadcast via RPC',
        descTr: '"Kilit Açma Scripti Üret" butonuna bastığınızda sağ panelde hem ham scriptSig/Witness bayt kodu hem de kristatech-cli (createrawtransaction -> signrawtransactionwithkey -> sendrawtransaction) komutları üretilir.',
        descEn: 'Click "Build Unlock Script" to generate the scriptSig/Witness hex and the complete kristatech-cli raw transaction signing and broadcast pipeline.'
      }
    ],
    notesTr: [
      'Zaman kilitli (OP_CHECKLOCKTIMEVERIFY) bir dalı harcarken işlemin nLockTime alanı mutlaka kontrattaki kilit zamanına eşit veya daha büyük olmalıdır; sihirbaz bunu otomatik olarak doldurur.'
    ],
    notesEn: [
      'When spending a timelocked (OP_CHECKLOCKTIMEVERIFY) branch, the transaction nLockTime must be >= the contract lock-time; the wizard sets this automatically.'
    ]
  },
  {
    id: 'guide-crypto-toolkit',
    category: 'core',
    icon: 'i-lucide-wrench',
    badgeTr: 'Yardımcı Araçlar • 1 Dk',
    badgeEn: 'Utilities • 1 Min',
    readTime: '1 dk',
    titleTr: '7. Kripto Araçlar: Anahtar Çifti (PubKey/WIF) ve HASH160 Hesaplayıcı',
    titleEn: '7. Crypto Toolkit: Keypair (PubKey/WIF) & HASH160 Calculator',
    summaryTr: 'Kontrat testleri veya soğuk cüzdan kurulumları için secp256k1 anahtar çifti üretme ve gizli metinlerden RIPEMD160(SHA256) özet çıkarma.',
    summaryEn: 'Generate secp256k1 keypairs for contract testing and compute RIPEMD160(SHA256) digests from secret preimages.',
    targetTab: 'toolkit',
    actionLabelTr: 'Kripto Araçları Aç',
    actionLabelEn: 'Open Crypto Toolkit',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Tarayıcı Belleğinde Yerel Anahtar Üretin (5 Format)',
        titleEn: 'Generate Keys Locally in Browser Memory (5 Formats)',
        descTr: '"4. Kripto Araçlar" sekmesinde "Yeni Anahtar Çifti Üret" butonuna basın. Tarayıcınızın yerel Web Crypto (CSPRNG) motoruyla sunucuya veri göndermeden P2PKH Adresi, 33-bayt Compressed PubKey, 32-bayt Taproot x-only PubKey, 20-bayt PubKeyHash160 ve WIF Özel Anahtar anında üretilir.',
        descEn: 'In Tab 4, click "Generate Keypair" to derive a P2PKH Address, 33-byte Compressed PubKey, 32-byte Taproot x-only PubKey, 20-byte PubKeyHash160, and WIF Private Key locally using Web Crypto CSPRNG — nothing touches the server.'
      },
      {
        stepNumber: 2,
        titleTr: 'Preimage → HASH160 ve SHA256 Hesaplayın',
        titleEn: 'Compute Preimage → HASH160 & SHA256',
        descTr: 'Sağdaki kutuya istediğiniz metni yazın; MESCAL hash160 rolünde kullanılan 40 karakterlik (20 bayt) hex özeti ve Preimage Hex karşılığı anında hesaplanır.',
        descEn: 'Type any secret phrase in the right card to compute the 40-char (20-byte) HASH160 hex digest and its raw Preimage Hex.'
      }
    ],
    notesTr: [
      'Anahtarlar ve harcama imzaları yalnızca tarayıcı belleğinizde üretilir; yüksek Mainnet tutarları için soğuk masaüstü (KristaTech Qt) veya donanım cüzdanı kullanmanız önerilir.'
    ],
    notesEn: [
      'Keys and spend signatures are generated strictly inside browser memory; for high-value Mainnet holdings, prefer an offline desktop (KristaTech Qt) or hardware wallet.'
    ]
  },
  {
    id: 'guide-mining-opcodes',
    category: 'advanced',
    icon: 'i-lucide-pickaxe',
    badgeTr: 'KristaTech v2.6.0.0 • KTIP-0016 • 3 Dk',
    badgeEn: 'KristaTech v2.6.0.0 • KTIP-0016 • 3 Min',
    readTime: '3 dk',
    titleTr: '8. KristaTech KTIP-0016 Madencilik Kilitleri: TX_ADAM_COINLOCK ve TX_ADAM_POWLOCK',
    titleEn: '8. KristaTech KTIP-0016 Miner Locks: TX_ADAM_COINLOCK & TX_ADAM_POWLOCK',
    summaryTr: 'KRISTA v2.6.0.0 (Protokol 71013, KTIP-0016 3-Katmanlı Rol Ayrımı, 45/35/20 Model D [M < 25 kademeli LLMQ geçişi] & KTIP-0015 rewarddb) 10 koltuklu ADAM komitesi (5 Coin-Lock + 5 Free Entry) için standart ve V4 BLS-pinlenmiş (<48B> <96B> OP_2DROP) CScript madenci kayıt kontratları.',
    summaryEn: 'How to build standard & V4 BLS-pinned (<48B> <96B> OP_2DROP) CScript miner registration contracts compatible with KRISTA v2.6.0.0 (Protocol 71013, KTIP-0016 3-Tier Role Separation, 45/35/20 Model D with M < 25 LLMQ ramp-in & KTIP-0015 rewarddb) for the 10-seat ADAM committee (5 Coin-Lock + 5 Free Entry).',
    targetTab: 'builder',
    targetBuilderMode: 'wizard',
    targetTemplateId: 'coin-lock-miner',
    actionLabelTr: 'Madenci Teminat Şablonunu Aç',
    actionLabelEn: 'Open Miner Collateral Template',
    steps: [
      {
        stepNumber: 1,
        titleTr: 'Madencilik & Konsensüs Kategorisini Seçin',
        titleEn: 'Select the Mining & Consensus Category',
        descTr: 'Kontrat Oluşturucu sol menüsünden (veya Qt cüzdanda MORE ▾ -> Smart Contracts üzerinden açılan stüdyoda) "Madencilik & Konsensüs Kilitleri" kategorisini seçin. Burada "TX_ADAM_COINLOCK (250 KRISTA • 5 Koltuk)" ve "TX_ADAM_POWLOCK (0 KRISTA Free Entry • 5 Koltuk)" şablonları yer alır (10 KRISTA Fonlu PoW-Lock v2.3+ sürümde kaldırılmıştır).',
        descEn: 'Filter by "Mining & Consensus Locks" in the Builder left sidebar (also accessible from Qt via MORE ▾ -> Smart Contracts) for "TX_ADAM_COINLOCK (250 KRISTA • 5 Seats)" and "TX_ADAM_POWLOCK (0 KRISTA Free Entry • 5 Seats)" (legacy 10 KRISTA Funded PoW-Lock is deprecated in v2.3+).'
      },
      {
        stepNumber: 2,
        titleTr: '33-Bayt Sıkıştırılmış Anahtar, Blok Yüksekliği CLTV, Opsiyonel V4 BLS & PoW Kanıtını Ayarlayın',
        titleEn: 'Set 33-Byte Compressed PubKey, Block-Height CLTV, Optional V4 BLS & PoW Proof',
        descTr: 'Her iki şablonda da 33-bayt sıkıştırılmış açık anahtar (02/03), buna eşit PubKeyHash ve blok yüksekliği tabanlı (< 500.000.000, Coin-Lock +2880..+5760 blok / Free Entry 240 blok kira) CLTV kilidi girin; opsiyonel 48B BLS PubKey + 96B BLS PoP öneki (<48B> <96B> OP_2DROP) ekleyebilirsiniz. pow-miner için 1..520B çift-hex (veya 4B LE) Nonce ve <=20 blok taze 32B blok hash Challenge (64 hex) sağlayın.',
        descEn: 'Both tracks require a 33-byte compressed PubKey (02/03), matching PubKeyHash, and block-height CLTV (< 500,000,000; Coin-Lock +2880..+5760 / Free Entry 240-block lease), plus optional 48B BLS PubKey + 96B BLS PoP (<48B> <96B> OP_2DROP). pow-miner also requires an even-hex (or 4B LE) Nonce and a <=20-block fresh 32-byte block hash Challenge (64 hex chars).'
      }
    ],
    notesTr: [
      'KRISTA v2.6.0.0 (Protokol 71013) 0xb4/0xb5 özel opcode kullanmaz (OP_NOP5/OP_NOP6); coin-lock-miner ve pow-miner opsiyonel V4 BLS öneki [<48B blsPubKey> <96B blsPoP> OP_2DROP] ardından standart <PubKey> OP_DROP / 3xOP_DROP + CLTV + P2PKH dizisine derlenir.',
      'KTIP-0016 3-Katmanlı Rol Ayrımı & Model D 45/35/20: Masternode’lar (4.200 KRISTA) ADAM komitesi dışında yalnızca LLMQ [4/5–11/15, M < 25 iken M/25 kademeli geçiş, lag-1 "KTLQ" makbuzu] ve Koordinatörlük yapar; 10 koltuklu ADAM komitesi = 5 Coin-Lock (250 KRISTA, 100-blok olgunluk) + 5 Free Entry (0 KRISTA, adaptif HashX11KVS 15–19b Mainnet / 12–16b Testnet / 8–12b Regtest, tavan 150, eşik 5->3). Net %93 (+ %7 240-blokluk Hazine): %10 Pasif MN / %35’e kadar İmzacı LLMQ / %35+ ADAM (%3,50/koltuk denge) / %20 Üretici (%17 Staker PoL 1x–3x + %3 PoS Koord.).',
      'v2.1–v2.6.0 Yenilikleri: KTIP-0013 Paylaşımlı MN (BIP-119 OP_CHECKTEMPLATEVERIFY 0xb3, BIP-327 MuSig2, BIP-371/373 PSBT, P2P shmnoffer/shmnjoin/shmnocancel); yükseklik geçitleri (#6500 Zero-Coin Owner Auth, #12165 ADAM Acil Canlılık, #16600 LLMQ Dönem İçi Devir & Yasaklı MN Dışlama); MAX_MESCAL_EC_PUBKEY_CHECKS = 64 & sıkı minimal CLTV decompiler sertleştirmesi; Pay-to-Anchor P2A (OP_1 0x4e73, TRUC v3 / 1P1C / RBF), BIP-352 Silent Payments (ktsp1/tksp1/ktrtsp1), SQLite3 cüzdan, BIP-380..390 Descriptors, HWI, AssumeUTXO, Erlay ve MAX_OP_RETURN_RELAY = 83 B (ProTx <=640 B).'
    ],
    notesEn: [
      'KRISTA v2.6.0.0 (Protocol 71013) does NOT use custom 0xb4/0xb5 opcodes (those are OP_NOP5/OP_NOP6); coin-lock-miner and pow-miner compile to optional V4 BLS prefix [<48B blsPubKey> <96B blsPoP> OP_2DROP] + standard <PubKey> OP_DROP / 3xOP_DROP + CLTV + P2PKH CScripts.',
      'KTIP-0016 3-Tier Separation & Model D 45/35/20: Masternodes (4,200 KRISTA) handle LLMQ [4/5–11/15, M/25 ramp when M < 25, lag-1 "KTLQ" receipts] & Coordinator duties outside ADAM; the 10-seat non-MN ADAM committee = 5 Coin-Lock (250 KRISTA, 100-conf) + 5 Free Entry (0 KRISTA, adaptive HashX11KVS 15–19b Mainnet / 12–16b Testnet / 8–12b Regtest, cap 150, quorum 5->3). 93% Net (+ 7% 240-blk Treasury): 10% Passive MN / up to 35% Signer LLMQ / 35%+ ADAM (3.50%/seat steady-state) / 20% Producer (17% Staker PoL 1x–3x + 3% Coordinator).',
      'v2.1–v2.6.0 Upgrades: KTIP-0013 Shared Masternodes (BIP-119 OP_CHECKTEMPLATEVERIFY 0xb3, BIP-327 MuSig2, BIP-371/373 PSBT, P2P shmnoffer/shmnjoin/shmnocancel); height gates (#6500 Zero-Coin Owner Auth, #12165 ADAM Emergency Liveness, #16600 LLMQ Mid-Epoch Turnover & Banned MN Exclusion); MAX_MESCAL_EC_PUBKEY_CHECKS = 64 & strict minimal CLTV decompiler hardening; Pay-to-Anchor P2A (OP_1 0x4e73, TRUC v3 / 1P1C / RBF), BIP-352 Silent Payments (ktsp1/tksp1/ktrtsp1), SQLite3 wallet, BIP-380..390 Descriptors, HWI, AssumeUTXO, Erlay, and MAX_OP_RETURN_RELAY = 83 B (ProTx <=640 B).'
    ]
  }
]

export const PRACTICAL_RECIPES: PracticalRecipe[] = [
  {
    id: 'recipe-htlc',
    emoji: '⚡',
    templateId: 'htlc-atomic-swap',
    titleTr: 'Alice ve Bob Arasında Güvenli Atomik Takas (HTLC)',
    titleEn: 'Trustless Atomic Swap (HTLC) Between Alice and Bob',
    scenarioTr: 'Alice, Bob’a "KRISTA2026" gizli kelimesini açıkladığı takdirde anında çekebileceği, açıklamazsa belirli bir tarihten sonra Alice’in geri alabileceği bir kontrat kurar.',
    scenarioEn: 'Alice locks funds so Bob can claim them immediately by revealing the secret "KRISTA2026", or Alice can refund them after a timeout.',
    setupStepsTr: [
      'Şablonlardan "HTLC Atomik Takas"ı seçin.',
      'Alıcı Anahtarı alanına "👤 Bob", İade Anahtarı alanına "👤 Alice" atayın.',
      '"Gizli Kelime Belirle" ile şifreyi KRISTA2026 yapın ve Zaman Aşımı süresini "+1 Gün" olarak seçin.',
      'Üretilen Taproot adresine KRISTA gönderin.'
    ],
    setupStepsEn: [
      'Select the "HTLC Atomic Swap" template.',
      'Assign "👤 Bob" to Recipient PubKey and "👤 Alice" to Refund PubKey.',
      'Set the secret word to KRISTA2026 and timeout to "+1 Day".',
      'Send KRISTA to the generated Taproot address.'
    ],
    spendStepsTr: [
      'Normal Çekim (Bob): "3. Kontrat Harca" sekmesinde "Yol 1 (IF)" seçilir, Bob’un imzası + "KRISTA2026" sırrı + TRUE ile anında harcanır.',
      'İade Çekimi (Alice): Süre dolduysa "Yol 2 (ELSE)" seçilir, nLockTime + Alice’in imzası + FALSE ile fonlar geri alınır.'
    ],
    spendStepsEn: [
      'Normal Claim (Bob): Select "Path 1 (IF)" in Tab 3 and spend with Bob’s signature + "KRISTA2026" preimage + TRUE.',
      'Timeout Refund (Alice): After expiry, select "Path 2 (ELSE)" and spend with nLockTime + Alice’s signature + FALSE.'
    ]
  },
  {
    id: 'recipe-inheritance',
    emoji: '⏳',
    templateId: 'dead-mans-switch',
    titleTr: 'Aile İçin Dijital Miras & Vasiyet Kasası',
    titleEn: 'Digital Inheritance & Family Will Vault',
    scenarioTr: 'Cüzdan sahibi (Alice) hayattayken fonlarını istediği an tek imzayla kullanır; ancak belirlenen tarihe kadar işlem yapmazsa mirasçısı (Bob) fonları çekebilir.',
    scenarioEn: 'The owner (Alice) can spend anytime with a single signature; if inactive past the unlock date, the heir (Bob) can claim the funds.',
    setupStepsTr: [
      'Şablonlardan "Dijital Miras & Vasiyet Kontratı"nı seçin.',
      'Miras Bırakan alanına kendi anahtarınızı, Mirasçı alanına aile üyesinin anahtarını girin.',
      'Miras Kilit Açılış Zamanı alanından gelecekteki bir tarihi (örn. 1 yıl sonrası) seçin.'
    ],
    setupStepsEn: [
      'Select the "Digital Inheritance & Will" template.',
      'Set the Owner PubKey to your key and Heir PubKey to your family member’s key.',
      'Pick a future unlock date (e.g. 1 year from now) on the calendar.'
    ],
    spendStepsTr: [
      'Sahip Harcaması (Yol 1 - IF): Zaman kilidi beklemeden doğrudan <Owner_Sig> imzasıyla harcayarak süreyi yenileyebilirsiniz (Taproot P2TR uyumludur).',
      'Mirasçı Harcaması (Yol 2 - ELSE): Belirlenen tarih geçtikten sonra mirasçı <Heir_Sig> ve OP_0 (ELSE bayrağı) + nLockTime ile fonları teslim alır.'
    ],
    spendStepsEn: [
      'Owner Spend (Path 1 - IF): Spend anytime directly with <Owner_Sig> without waiting for the timelock (fully Taproot P2TR compatible).',
      'Heir Spend (Path 2 - ELSE): After the unlock date passes, the heir claims with <Heir_Sig>, OP_0 (ELSE branch), and nLockTime.'
    ]
  },
  {
    id: 'recipe-escrow',
    emoji: '🛒',
    templateId: 'real-estate-escrow',
    titleTr: 'Alıcı, Satıcı ve Hakemli E-Ticaret Escrow Kontratı',
    titleEn: 'Buyer, Seller & Arbiter Commercial Escrow',
    scenarioTr: 'Ticari alışverişte ürün teslim edilene kadar para kontratta kilitlenir. Herhangi 2 taraf (Alıcı+Satıcı veya Hakem+Alıcı/Satıcı) anlaştığında ödeme serbest kalır (BIP-342 uyarınca 2-of-3 çoklu imza Legacy P2SH üzerinden fonlanır).',
    scenarioEn: 'Funds are locked during a trade. Any 2 of the 3 parties (Buyer+Seller, or Arbiter+Victim) can sign to release or refund the payment (funded via Legacy P2SH per BIP-342 OP_CHECKMULTISIG rules).',
    setupStepsTr: [
      'Şablonlardan "Ticari Escrow (2-of-3 + Zaman Aşımı İadesi)" şablonunu seçin.',
      'Alıcıya "👤 Alice", Satıcıya "👤 Bob", Hakeme "⚖️ Hakem" anahtarlarını atayın.',
      'Hakem bile ulaşılabilir olmazsa Alıcının parasını kurtarması için İade Zaman Kilidini (+30 Gün) ayarlayın ve üretilen Legacy P2SH adresini fonlayın.'
    ],
    setupStepsEn: [
      'Select the "Commercial Escrow (2-of-3 + Timeout Refund)" template.',
      'Assign "👤 Alice" (Buyer), "👤 Bob" (Seller), and "⚖️ Arbiter".',
      'Set the fallback refund timelock (+30 Days) so the Buyer can recover funds if everyone disappears, and fund the generated Legacy P2SH address.'
    ],
    spendStepsTr: [
      'Normal Teslimat (Yol 1 - IF, P2SH): OP_0 <Sig1> <Sig2> sunarak 2-of-3 IF koşulunu doğrudan onaylayın.',
      'Zaman Aşımı Kurtarma (Yol 2 - ELSE, P2SH): 30 gün boyunca işlem çözülmezse <Buyer_Sig> OP_0 OP_0 OP_0 (IF çoklu imza ifadesini geçmek için 3 adet OP_0) + nLockTime ile Alıcı parasını geri çeker.'
    ],
    spendStepsEn: [
      'Normal Settlement (Path 1 - IF, P2SH): Push OP_0 <Sig1> <Sig2> to satisfy the 2-of-3 IF expression directly.',
      'Timeout Recovery (Path 2 - ELSE, P2SH): After 30 days, Buyer recovers funds via <Buyer_Sig> OP_0 OP_0 OP_0 (three OP_0 items to fail-through 2-of-3 multisig under NULLFAIL) and nLockTime.'
    ]
  }
]
