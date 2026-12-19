# Sürüm notları

## Yayınlanmamış · 19 Aralık 2026 (kullanıcı kararları)

- **Taslak kalıcı.** Kurduğun kurallar ve ekip tip sayıları bu tarayıcıda saklanır; sayfayı yenileyince kaybolmaz. Döküm (kişi adları) saklanmaz: yenileyince ekip tip sayılarına döner. Alt bilgideki gizlilik notu bunu söylüyor.
- **Test.** `tests/kalicilik_test.py` (yenileme, dökümün saklanmaması, bozuk saklı veri) ve ekran testinde yenileme taslağı CI'da koşuyor.

## Yayınlanmamış · 18 Aralık 2026 (gece ön testi)

- **Tekerlek.** Sayı alanı seçiliyken sayfa kaydırılınca taban ücret, prim ve kişi sayısı artık değişmiyor (önce 30.000 → 29.500 ₺ oluyor, sonuç sessizce değişiyordu).
- **Geçersiz değer.** Sınır dışı ya da boş sayı (taban −1, tutar 1e308, 5 saat) alanı bırakınca hesapta kullanılan değere döner ve durum satırı "Geçersiz değer: hesapta … kullanılıyor" der; önce alan yazılanı gösterirken hesap başka değerle yapılıyordu.
- **CSV.** Eksi ve rakamla başlayan formül (`-2+3+cmd|…`) de kesme işareti alır; gerçek sayılar aynen kalır.
- **Telefon.** Ekip sekmesi (parametre tablosu açıkken) ve uzun kural adı 360 px'te yana taşmıyor.
- **Ekran testleri.** `tests/ekran` eklendi, CI'da koşuyor.

## 0.1.1 · 8 Aralık 2026 (ortak arayüz)

- **Klavye.** Yana kayan ekip ve parametre tabloları klavyeyle odaklanıp kaydırılabiliyor (axe: scrollable-region-focusable).
- **Dokunma alanı.** Başlık bağlantıları telefonda 44 px.

## 0.1.0 · Kasım 2026 (ilk sürüm)

- Kural blokları: adet, eşik, kademe, ekip (eşit / katkıya göre), sıralama, kalite kapısı, hata kesintisi (primden / ücretten), tavan, hedef yükseltme, denetim; satır ya da zorluğa göre ağırlıklı sayım; düz Türkçe/İngilizce okunuş.
- Beş çalışan tipi (Hızlı, Titiz, Ortalama, Bedavacı, Yeni başlayan) ve tohumlu kişi farkları; dökümden kalibrasyon (CSV / .xlsx, takma ad varsayılan).
- Davranışlar: efor, özen, kolay iş seçme, yardım, hata gizleme, iş kaydırma; hedef yükseltmede gelecek ayın hesaba katılması; ekip priminde karşılıklılık; akılcılık ayarı.
- Denge: koordinat + ortak arama ile en iyi tepki, Nash doğrulaması (tam ızgara), beklenen ücretin kapalı biçimde hesabı, rastgele aylarla aralıklar.
- Açık bulucu: 15 bulgu türü, düzeltme yamaları ve "Öneriyi dene" (önce/sonra); İş Kanunu md. 38 ve İSG notları.
- Arayüz: Kural, Ekip, Sonuç, Açıklar, Karşılaştır; TR/EN, koyu tema, telefona uygun grafikler; rapor (.md), kişi tablosu (.csv), tarif (.json).
- MCP: `sablonlari_listele`, `kurali_dene`, `aciklari_bul`, `kurallari_karsilastir`, `dokumden_kalibre_et`, `rapor_kaydet`.
- Testler: bedavacılık, eşikte kümelenme, kolay iş seçimi, hedef yükseltme, hata gizleme (kuramın bilinen sonuçları); 8 hazır kuralda Nash doğrulaması ve beklenen = gerçekleşen; tekrar üretilebilirlik; kalibrasyon; md. 38; düzeltmelerin etkisi; kural doğrulama; Türkçe ekler; rapor ve CSV güvenliği; hız (60 kişi × 4 kural < 3 sn); MCP korumaları.
