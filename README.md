# KristaTech MESCAL L-1 Smart Contract Studio

**KristaTech Coin** blokzincirinin yerleşik **MESCAL (Minimalistically Envisioned Smart Contract Assembling Language v1.0.0)** Katman-1 (L-1) akıllı kontrat sistemi için geliştirilmiş kullanıcı dostu **Nuxt 4** kontrol, oluşturma, Taproot (P2TR) derleme ve on-chain çözümleme uygulaması.

## Öne Çıkan Özellikler

1. **24 Kurumsal & Kişisel L-1 Kontrat Şablonu**:
   - **Kişisel Güvenlik & Miras**: Vadeli Mevduat (`Time-Locked Deposit`), Hırsızlık Önleyici Sıcak/Soğuk Kasa (`Anti-Theft Vault`), 2/3 Vasi Sosyal Kurtarma (`Social Recovery`), Dijital Miras (`Dead Man's Switch`), İki Faktörlü Cüzdan (`2FA`).
   - **DeFi & Kurumsal Finans**: Kademeli Hak Ediş (`Milestone Vesting`), Teminatlı Kredi & Likidasyon, Zincirler Arası Atomik Takas (`HTLC`), Çift Depozitolu P2P Takas.
   - **E-Ticaret & Gayrimenkul**: Kargo Teslimatında Ödeme (`Pay-on-Delivery`), Abonelik/Maaş Çekim Yetkisi (`Subscription Pull`), Noter Hakemli Gayrimenkul Tapu Takası, Kira Depozitosu Kasası.
   - **DAO, Yönetişim & Denetim**: 3-of-5 Yönetim Kurulu Hazinesi, Ağırlıklı Oylama (`Weighted Voting`), DAO Çıkış Hakkı (`Ragequit`), Denetçi Onaylı Bütçe.
   - **Oyun, Espor & IoT/Sigorta**: P2P Tahmin Piyasası, Espor Turnuva Ödül Havuzu, Elektrikli Araç Şarj Mikro-Ödeme, Parametrik Uçuş Rötar Sigortası.
   - **KristaTech v1.5.9.0+ Dual-Track & KTDIP3**: `coin-lock-miner` (`TX_ADAM_COINLOCK` • 250 KRISTA, 33-bayt sıkıştırılmış anahtar, blok CLTV) ve `pow-miner` (`TX_ADAM_POWLOCK` • 240-anahtar 15-bit `HashX11KVS`, 4B Nonce, 32B Challenge); `wallet.dat` (`mnmeta`) tabanlı KTDIP3 (`masternode.conf` emekli) ve canlı `getblockchaininfo` yükseltme geçitleri.
2. **Hibrit L-1 Derleyici & BIP-341/BIP-342 Taproot / BIP-350 Bech32m Motoru (KRISTA Protokol 70983)**:
   - KristaTech düğümü (`kristatechd` v1.5.9.0+) çevrimiçiyken canlı RPC (`compilemescal`, `compilemescaltotaproot`, `decompilemescal`) doğrulaması yapar; düğüm çevrimdışıyken bile %100 uyumlu yerleşik TypeScript `CMescal` motoru, Faz 2/3 doğrulamaları (`secp256k1` eğri noktası denetimi, 4-bayt `CScriptNum`, zorunlu boş-olmayan `if-condition` ifadeleri, `1<=m<=n<=20`), BIP-342 Tapscript harcanabilirlik koruyucusu (`1..520B` yaprak sınırı + `OP_CHECKMULTISIG` için P2SH yönlendirmesi), BIP-350 Bech32m (`0x2bc830a3`, `kt1p...` / `tk1p...` / `ktrt1p...`) ve `SEC-10..SEC-13` kurallarıyla kesintisiz çalışır.
3. **On-Chain Kontrat Sorgulama & Görsel Dal (Branch) Analizi**:
   - TXID, UTXO, Taproot/P2SH adresi veya ham `scriptPubKey` hex kodunu çözümleyerek `IF` / `ELSE` harcama dallarını, `OP_CHECKLOCKTIMEVERIFY` kilit olgunluğunu ve gerekli imza/sır koşullarını görselleştirir.
4. **Kontrat Çalıştırma & Harcama (Unlock / Witness) Sihirbazı**:
   - Seçilen harcama dalına göre gerekli `scriptSig` / Witness yığınını ve `kristatech-cli` (`createrawtransaction`, `signrawtransaction`, `sendrawtransaction`) komutlarını üretir.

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
