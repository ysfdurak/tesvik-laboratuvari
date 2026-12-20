# Durum

Bu tablo projenin şu anki gerçek durumudur; ayrıntı `docs/` altındaki proje rehberindedir.
Her sürümde ya da doğrulamada güncellenir; `tools/durum-kontrol.mjs` CI'da tutarlılığını denetler (şablon: ysfdurak.com/sablonlar/durum).

| Alan | Değer |
|---|---|
| **Sürüm** | 0.1.1 |
| **Son doğrulama** | 2026-12-20 · açılış kayması: telefonda yavaş ağda CLS 0,253 → 0,017 (giriş metni ve sekmeler HTML'de, sonuç alanı ilk sonuca kadar yer tutuyor); `tests/ekran/kayma_testi.py` eklendi, eski kodda kırmızı · önceki: 2026-12-19 · kullanıcı kararı: kural ve tip sayıları tarayıcıda saklanıyor, döküm saklanmıyor (`tests/kalicilik_test.py`, eski kodda kırmızı); ekran testine yenileme taslağı eklendi · önceki: 2026-12-19 · tur 2 (kötü niyetli dosya): HTML, formül, 1e308 ve eksi değerli tarif ve döküm içe alındı; beş sekmede HTML öğe yok, değerler sınırlandı, CSV'de formül kesmeyle korundu, rapor .md'de açılı ayraç silindi; maymun (tohum 20261219) sonuç ekranında uzun kural adı taşmasını buldu, düzeltildi · önceki: 2026-12-18 · gece ön testi: tekerlek, geçersiz değer, CSV formül koruması, telefonda taşma düzeltildi; ekran testleri eklendi (16 denetim), 18 test, hoyrat dosya/yazı/maymun (tohum 18) · önceki: 2026-12-08 · kaydırılan tablolar klavyeyle odaklanabiliyor, başlık bağlantıları telefonda 44 px; ortak ajan (gezgin, telefon, erişilebilirlik) 0 bulgu; 16 test · önceki: 2026-12-01 · GitHub proje denetim kaydı (GH-001…038) gözden geçirmesi, CI yeşil |
| **Test** | `npm test` (duyarlılık analizi dahil) · `python3 tests/ekran/ekran_testleri.py --adres … --ayar tests/ekran/ekran.json` (CI'da) · `python3 tests/ekran/kayma_testi.py <adres>` (CI'da; açılış CLS/LCP, yavaş ağ) |
| **Demo** | https://tesvik.ysfdurak.com/ |
| **Yayın** | Cloudflare Workers (statik varlık, `cf-derleme.yml`) |
| **Bilinen sınır** | Varsayımlar örnek; mevzuat değişikliklerini kendiliğinden izlemez. |
| **Sonraki adım** | Belirli bir iş yok; haftalık güncellik taramasında gözden geçirilir. |

Commit bilgisi bilerek bu tabloda yok: belge kendi commit'ini yazamaz; doğrulanan commit, CI çalıştırmasının özetinde görünür.
