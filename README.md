# KristaTech MESCAL L-1 Smart Contract Studio

**KristaTech Coin** blokzincirinin yerleşik **MESCAL (Minimalistically Envisioned Smart Contract Assembling Language v1.0.0)** Katman-1 (L-1) akıllı kontrat sistemi için geliştirilmiş kullanıcı dostu **Nuxt 4** kontrol, oluşturma, Taproot (P2TR) derleme ve on-chain çözümleme uygulaması.

## Öne Çıkan Özellikler

1. **24 Kurumsal & Kişisel L-1 Kontrat Şablonu**:
   - **Kişisel Güvenlik & Miras**: Vadeli Mevduat (`Time-Locked Deposit`), Hırsızlık Önleyici Sıcak/Soğuk Kasa (`Anti-Theft Vault`), 2/3 Vasi Sosyal Kurtarma (`Social Recovery`), Dijital Miras (`Dead Man's Switch`), İki Faktörlü Cüzdan (`2FA`).
   - **DeFi & Kurumsal Finans**: Kademeli Hak Ediş (`Milestone Vesting`), Teminatlı Kredi & Likidasyon, Zincirler Arası Atomik Takas (`HTLC`), Çift Depozitolu P2P Takas.
   - **E-Ticaret & Gayrimenkul**: Kargo Teslimatında Ödeme (`Pay-on-Delivery`), Abonelik/Maaş Çekim Yetkisi (`Subscription Pull`), Noter Hakemli Gayrimenkul Tapu Takası, Kira Depozitosu Kasası.
   - **DAO, Yönetişim & Denetim**: 3-of-5 Yönetim Kurulu Hazinesi, Ağırlıklı Oylama (`Weighted Voting`), DAO Çıkış Hakkı (`Ragequit`), Denetçi Onaylı Bütçe.
   - **Oyun, Espor & IoT/Sigorta**: P2P Tahmin Piyasası, Espor Turnuva Ödül Havuzu, Elektrikli Araç Şarj Mikro-Ödeme, Parametrik Uçuş Rötar Sigortası.
   - **KristaTech Core v2.6.0.0 (KTIP-0016 & KTIP-0015)**: `coin-lock-miner` (`TX_ADAM_COINLOCK` • 250 KRISTA, 5/10 koltuk, 33B sıkıştırılmış `02/03` anahtar, blok CLTV) ve `pow-miner` (`TX_ADAM_POWLOCK` • 0 KRISTA Free Entry, 5/10 koltuk, 150 tavan, adaptif `15–19 bit` Mainnet / `12–16 bit` Testnet / `8–12 bit` Regtest `HashX11KVS`, `<=20` blok Challenge tazeliği; `10 KRISTA` Fonlu PoW-Lock kaldırılmıştır) + opsiyonel V4 BLS öneki (`<48B blsPubKey> <96B blsPoP> OP_2DROP`); KTIP-0016 3-Katmanlı Rol Ayrımı (`ModelD` `45/35/20` + `M < 25` erken MN LLMQ kademeli geçişi: %10 Pasif MN / %35'e kadar İmzacı LLMQ lag-1 `"KTLQ"` [`4/5–11/15`] / %35+ 10-koltuk ADAM [%3,50/koltuk denge] / %20 Üretici [%17 Staker `PoL` + %3 Koord.]), KTIP-0015 deterministik `rewarddb`, `wallet.dat` (`mnmeta`) tabanlı KTDIP3, Qt **`MORE ▾ -> Smart Contracts`** erişimi ve 3-dönemli (`ModelD`, `ADAM Quorum Enforcement`, `Treasury Governance`) canlı `getblockchaininfo` yükseltme geçitleri.
2. **Hibrit L-1 Derleyici & Tam SegWit / BIP-342 `OP_CHECKSIGADD` / BIP-119 `CTV` Taproot Motoru (KRISTA Protokol 71013)**:
   - KristaTech düğümü (`kristatechd` v2.6.0.0+) çevrimiçiyken canlı RPC (`compilemescal`, `compilemescaltotaproot`, `decompilemescal`, portlar `27979 / 27919 / 27929`) doğrulaması yapar; düğüm çevrimdışıyken bile %100 uyumlu yerleşik TypeScript `CMescal` motoru + `@noble/curves` secp256k1/Schnorr, `target: "legacy" | "tapscript"` desteği (`multi-signature` Tapscript için otomatik `OP_CHECKSIG`/`OP_CHECKSIGADD` + `<m> OP_NUMEQUAL` derlemesi ve `32B x-only` açık anahtar kabulü), `OP_CHECKTEMPLATEVERIFY` (`0xb3`, KTIP-0013 Paylaşımlı MN / MuSig2 / P2P `shmnoffer`/`shmnjoin`/`shmnocancel`), `MAX_MESCAL_EC_PUBKEY_CHECKS = 64` DoS sınırı ve sıkı minimal negatif-olmayan CLTV decompiler sertleştirmesi, `stack-input` koşul tüketimi, `520B` `hash160` (`cpp-push-hash160`) sınırı, `1<=m<=n<=20`, `2048` derleme adım sınırı, iç içe `condition` reddi, `OP_NOTIF` / çift `OP_ELSE` reddi, çıplak MESCAL mempool politika uyarısı (`1650 B` / `15 sigop`), zorunlu `SCRIPT_VERIFY_NULLDUMMY` & `SCRIPT_VERIFY_CHECKTEMPLATEVERIFY`, Pay-to-Anchor `P2A` (`OP_1 0x4e73`, TRUC v3 / 1P1C / RBF), BIP-173/350 Bech32/Bech32m (`kt1q...` / `kt1p...` / `tk1p...` / `ktrt1p...`), BIP-352 Silent Payments (`ktsp1` / `tksp1` / `ktrtsp1`), yükseklik geçitleri (`#6500` / `#12165` / `#16600`), SQLite3/Descriptors/HWI/BIP-322/AssumeUTXO/Erlay ve `MAX_OP_RETURN_RELAY = 83 B` (`ProTx <= 640 B`) kurallarıyla kesintisiz çalışır.
3. **On-Chain Kontrat Sorgulama & Görsel Dal (Branch) Analizi**:
   - TXID, UTXO, Taproot/P2SH adresi veya ham `scriptPubKey` hex kodunu çözümleyerek `IF` / `ELSE` harcama dallarını, `target: "tapscript"` (`OP_CHECKSIGADD`) çoklu imzalarını, `stack-input` koşul öğelerini, V4 BLS-pinlenmiş madenci öneklerini, `OP_CHECKLOCKTIMEVERIFY` kilit olgunluğunu ve gerekli imza/sır koşullarını görselleştirir.
4. **Kontrat Çalıştırma & Harcama (Native SegWit Witness / Legacy ScriptSig) Sihirbazı**:
   - Taproot (`P2TR`) harcamalarında boş `scriptSig` ile BIP-141/144 Native SegWit Witness (`0x00 0x01`, `txinwitness`, ayrı `TXID`/`WTXID`), BIP-341 Tapscript ECDSA (`SIGHASH_ALL` `0x01`) veya BIP-340 Schnorr (`SIGHASH_DEFAULT` `0x00`) imzası ve `OP_CHECKSIGADD` tanık yığını; Legacy P2SH harcamalarında ise `SIGHASH_ALL` imzası ile `kristatech-cli` (`createrawtransaction`, `signrawtransaction`, `sendrawtransaction`) komutlarını üretir.
   - Resmi Portal: https://krista.kristalteknoloji.com • Explorer: https://explorer.kristalteknoloji.com

## Kurulum ve Çalıştırma

```bash
# Geliştirme sunucusunu başlatmak için (Varsayılan Port: 27779)
./start.sh
# veya
npm run dev
```

Üretim derlemesi almak için:

```bash
npm run build
```
