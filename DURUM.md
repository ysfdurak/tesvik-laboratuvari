# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.2.0 |
| **Son doğrulama** | 2026-12-28 · 0.2.0: `npm test` 43; 0.1.4 ile yan yana üç döküm (`12,500`, `250-`, `1,234,567`) · önceki: 2026-12-24 · MCP araç açıklamaları İngilizce; sürüm altı yerde testle eşit · önceki: 2026-12-24 · ücretler "brüt" diye yazıyor, isteğe bağlı işveren maliyet katsayısı (`tests/ucret.test.mjs`); MCP'de `kisi_sayisi` → `tabloda_goster`; asgari ücret notu ÇSGB 2026 ve 2027 cetvellerinden (33.030 ₺, 42.966 ₺) · önceki: 2026-12-20 · açılış kayması: telefonda yavaş ağda CLS 0,253 → 0,017 (giriş metni ve sekmeler HTML'de, sonuç alanı ilk sonuca kadar yer tutuyor); `tests/ekran/kayma_testi.py` eklendi, eski kodda kırmızı · önceki: 2026-12-19 · kullanıcı kararı: kural ve tip sayıları tarayıcıda saklanıyor, döküm saklanmıyor (`tests/kalicilik_test.py`, eski kodda kırmızı); ekran testine yenileme taslağı eklendi · önceki: 2026-12-19 · tur 2 (kötü niyetli dosya): HTML, formül, 1e308 ve eksi değerli tarif ve döküm içe alındı; beş sekmede HTML öğe yok, değerler sınırlandı, CSV'de formül kesmeyle korundu, rapor .md'de açılı ayraç silindi; maymun (tohum 20261219) sonuç ekranında uzun kural adı taşmasını buldu, düzeltildi · önceki: 2026-12-18 · gece ön testi: tekerlek, geçersiz değer, CSV formül koruması, telefonda taşma düzeltildi; ekran testleri eklendi (16 denetim), 18 test, hoyrat dosya/yazı/maymun (tohum 18) · önceki: 2026-12-08 · kaydırılan tablolar klavyeyle odaklanabiliyor, başlık bağlantıları telefonda 44 px; ortak ajan (gezgin, telefon, erişilebilirlik) 0 bulgu; 16 test · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` (duyarlılık analizi dahil) · `python3 tests/ekran/ekran_testleri.py --adres … --ayar tests/ekran/ekran.json` (CI'da) · `python3 tests/ekran/kayma_testi.py <adres>` (CI'da; açılış CLS/LCP, yavaş ağ) |
| **Demo** | https://tesvik.ysfdurak.com/ |
| **Yayın** | Cloudflare Workers (statik varlık, `cf-derleme.yml`) |
| **Bilinen sınır** | Örnek taban (30.000 ₺) 2026 ve 2027 brüt asgari ücretinin altındadır, alanın altında yazar. Asgari ücret notu 2027 sonuna kadar dolu (`web/js/model.js` → `ASGARI_BRUT`); sonrasında kendiliğinden gizlenir. Varsayımlar örnek; mevzuat değişikliklerini kendiliğinden izlemez. Dökümde iki anlamlı sayı (`12,500`, `12.500`) arayüz diline göre okunur ve sorulur; seçilene kadar toplam "kesin değil"dir. Aynı sütunda iki yazım karışıksa araç ayıramaz, yalnız uyarır. |
| **Sonraki adım** | Belirli bir iş yok; haftalık güncellik taramasında gözden geçirilir. |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.
