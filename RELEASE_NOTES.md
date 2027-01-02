# Sürüm notları

## Yayınlanmadı

- **Aynı kişinin farklı yazımı tek kişi sayılır.** "ALİ YILMAZ", "Ali Yılmaz" ve iki boşluklu "Ali  Yılmaz" üç ayrı çalışan oluyor, hızları ayrı hesaplanıyordu. Artık birleşir ve kaç kişinin adında bu olduğu yazar. "Ali Y." ya da "Ali Yılmazer" ayrı kalır.
- **Özet cümlesinde "maliyet %0 değişmiyor" yazmıyor**; "maliyet değişmiyor" yazar.
- **Çok fazla hücreli dökümde "Dosya çok büyük" yazar**; önceden hata kodu görünüyordu.
- **English.** Different spellings of the same name (upper/lower case, extra spaces) are counted as one person, and the page says how many.
- **English.** A report with too many cells now says that the file is too large instead of showing an error code.

## 0.2.3 · 1 Ocak 2027

- **"Çalışma Dakikası" dakika okunur.** 0.2.2 bu başlığı saat sayıyordu: 4.680 dakika 4.680 saat oluyordu. Başlıkta iki birim varsa ("Süre (saat/dk)") değer saat okunur, çevrilmez ve bu yazar.
- **Adı farklı toplam satırı da ayrılır.** "Depo Toplamı", "GENEL TOPLAM (3 kişi)" çalışan sayılmaz. Adı anlaşılmayan son satır, ötekilerin toplamına tam eşitse ayrılır ve söylenir; soyadı Toplam olan kişi kalır.
- **Excel'de yüzde biçimli %100 hücresi %100 okunur.**

**Eski dosyalarında ne değişir?** "Çalışma Dakikası" ya da "Süre dakikası" başlıklı dökümü 0.2.2 ile açtıysan yeniden aç. Ötekiler aynı.

- **English.** "Work minutes" and similar headers are read as minutes (0.2.2 read some of them as hours); a header with two units is reported instead of converted. Total rows such as "Shift total" are recognised, and a percent-formatted 100% cell in Excel means 100 percent.

## 0.2.2 · 1 Ocak 2027

- **Toplam satırı çalışan sayılmaz.** Dökümün sonundaki "TOPLAM" ve Excel alt toplamları ayrılır, kaç satır olduğu söylenir.
- **"Zor %" sütununda 1, yüzde 1'dir.** Eskiden %100 zor iş sayılıyordu.
- **"Süre (dk)" dakika okunur** ve saate çevrilir.
- **Son seçtiğin döküm kalır.** Büyük dosya okunurken başkasını seçince eskisi geri gelmez.

**Eski dosyalarında ne değişir?** Toplam satırı, yüzde sütununda 1 ya da dakika sütunu olan dökümde ekip değişir; ötekiler aynı.

- **English.** Total rows are no longer counted as a person, 1 under "Hard %" means 1 percent, and a duration in minutes is converted to hours. Choosing another report while a large one is loading no longer brings the old one back.

## 0.2.1 · 28 Aralık 2026

- **Not sütunu boş dökümler okunuyor.** Son sütunu çoğunlukla boş, saati `40,5` gibi yazılmış CSV'de araç "Gerekli sütun bulunamadı" diyordu.
- **Kayan satır söylenir.** Alan sayısı başlıkla tutmayan satır (tırnaksız `1,000` gibi) eskiden uyarısız yanlış okunuyordu: 1000 satır 1 oluyordu. Artık alınmaz; kaç satır olduğu ve ilk örneğin yeri yazar, toplamın yanında "Kesin değil" çıkar.
- **Notta fazla `;` varsa** satır yine alınır, yalnız söylenir. Kapanmayan tırnak satır yutuyorsa dosya okunmaz, hangi satırda açıldığı yazar.
- **MCP:** yanıtta `okuma` (`alinmayan_satir`, `uyarilar`); hatalar ve notlar kod değil cümle.

**Eski dosyalarında ne değişir?** Kurallar, tarif dosyaları ve tip sayıları aynı sonucu verir. Aynı dökümü yeniden yüklersen yalnız kaymış satırı olan dosyada sayı değişir.

- **English.** Reports with a mostly empty last column and decimal commas now load instead of failing with "required column not found". Rows whose number of fields does not match the header are no longer read shifted: they are left out, counted and shown, and the total is marked "not certain". Saved rules and recipes give the same result.

## 0.2.0 · 28 Aralık 2026

- **Dökümde iki türlü okunabilen sayı sorulur.** `12,500` on iki buçuk mu, on iki bin beş yüz mü? Araç hangi yazımla okuduğunu söyler, iki düğmeyle değiştirirsin; seçene kadar toplamın yanında "Kesin değil" yazar. Türkçe ekranda `12.500` on iki bin beş yüz okunmaya devam eder, İngilizce ekranda varsayılan İngilizce yazımdır.
- **`1,234,567` artık okunur;** eskiden satır atlanıyordu. Aynı sütunda `12.500` ve `12,500` karışıksa uyarı çıkar.
- **Hata sütununda `250-`, `−250` ve `(250)` eksi okunur.** Eskiden uyarı vermeden 0 sayılıyordu. Okunamayan hücreler (`10-20` gibi) sayısı ve örneğiyle yazar.
- **Okunan toplam görünür:** döküm özetinde satır ve saat toplamı var; kendi raporunla karşılaştır.
- **MCP:** yanıtta `sayi_yazimi`, `satir_toplami`, `saat_toplami`; seçim `sayi_yazimi: "tr" | "en"`.

**Eski dosyalarında ne değişir?** Kaydettiğin kurallar, tarif dosyaları ve tip sayıları aynı sonucu verir. Aynı dökümü yeniden yüklersen, yukarıdaki yazımlar varsa kişi hızı ve prim farklı çıkabilir; yeni toplamı raporunla karşılaştır.

- **English.** Numbers that can be read two ways (`12,500`) are no longer guessed silently: the tool says which format it used and offers two buttons. `1,234,567` is read, and `250-` in the error column is read as negative instead of counting as 0. Cells that cannot be read are listed. Saved rules and recipes give the same result; loading the same report again may change speeds and bonuses.

## 0.1.4 · 24 Aralık 2026

- **MCP araç açıklamaları İngilizce.** Yapay zekâ aracı açıklamaya bakarak seçer; İngilizce kullanan da ne yaptığını görür. Araç adları ve yanıt dili (`dil`) değişmedi.
- Hesap ve ekran değişmedi.
- **English.** MCP tool and parameter descriptions are now in English; tool names and the answer language are unchanged.

## 0.1.3 · 24 Aralık 2026

- **Ücret brüt.** Taban ücret alanı, kuralın okunuşu ve sonuç cümlesi ücretin brüt olduğunu yazar. Alanın altında yılın brüt asgari ücreti durur (2026: 33.030 ₺, 2027: 42.966 ₺; kaynak ÇSGB).
- **İşverene maliyet.** İsteğe bağlı "İşveren maliyet katsayısı" alanı: doldurursan maliyet, SGK ve işsizlik işveren paylarıyla hesaplanır ve sonuçta "işverene 1.226 ₺" gibi yazar. Boş bırakırsan sonuç, SGK payının dahil olmadığını söyler. Katsayı tutarları büyütür; çalışan davranışını ve yüzde değişimi etkilemez.
- **MCP: `kisi_sayisi` artık `tabloda_goster`.** Eski ad ekip büyüklüğü sanılıyordu: 1 yazınca 20 kişilik ekip hesaplanıp tabloda tek satır görünüyordu. Ekip büyüklüğü `ekip.tipler` ile verilir. Eski adı yazan çağrı hata alır ve doğru alanları görür.
- **Rapordaki sürüm** paketle aynı (0.1.0 yazıyordu).
- **English.** Pay is now labelled as gross, an optional employer cost factor adds the employer's social security share to the cost, and the MCP parameter `kisi_sayisi` is renamed `tabloda_goster` because it was mistaken for team size.

- **MCP: yanlış yazılan alan reddediliyor.** `hedef: 18000` gibi tanınmayan alan ya da aralık dışı değer sessizce varsayılana dönüyor, sonuç başka bir kuralla hesaplanıyordu. Artık hata gelir ve geçerli alanları yazar.
- **Hesabın hangi ekiple yapıldığı yazıyor:** ekip verilmediyse "20 kişi (örnek ekip)" satırı çıkar.
- **CSV okuma ortak pakette.** Metin olmayan dosya söylenir; tek sütunda "1,5" bölünmez; `sep=;` satırı veri sayılmaz.

## 0.1.2 · 22 Aralık 2026 (açılış kayması, kurum paketi)

- **Kurum paketi: nginx örneği düzeldi.** Örnek ayarla kurulunca tarayıcı uygulamayı açmak yerine dosyayı indiriyordu. Önceki paketi nginx'e kuranlar `types {` satırının üstüne `include /etc/nginx/mime.types;` ekleyerek de düzeltebilir.
- **Açılış kayması.** Telefonda yavaş ağda açılışta sayfa kayıyordu (CLS 0,256; bütçe 0,25): giriş metni ve sekmeler betikle doluyor, alt bilgi ilk ekranda görünüp sonuç çizilince aşağı itiliyordu. 19 Aralık'ta uzayan gizlilik notu alt bilgiyi büyütüp aşımı açığa çıkardı. Giriş metni ve sekmeler artık HTML'de geliyor, sonuç alanı ilk sonuca kadar ekran boyu yer tutuyor. Yerelde (telefon, yavaş ağ): CLS 0,253 → 0,017; ilk boyama 2,2 → 0,7 sn.
- **Geri bildirim düğmesi.** Üst çubukta yeri baştan ayrılıyor (`data-geri-bildirim-yer`); düğme açılıştan sonra bağlantıları kaydırmıyor, telefonda (360 px) çubuk tek satırda. Ortak `geri-bildirim.js` sürüm 4, ekran testi şablonu güncel.
- **Test.** `tests/ekran/kayma_testi.py` (CLS ≤ 0,1; telefonda LCP ≤ 2500 ms; HTML'deki hazır metin uygulamanın çizdiğiyle aynı) CI'da her PR'da koşuyor; eski kodda kırmızı.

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
