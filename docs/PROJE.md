# Teşvik Laboratuvarı · Proje dokümanı

Bu belge, projeyi anlatabilmen, savunabilmen ve sorulara cevap verebilmen için yazıldı. Kod okumadan da takip edilebilir; formüller ve kod parçaları "içeride gerçekte ne oluyor" sorusunu yanıtlamak için var. Kod değişince belge de aynı değişiklikte güncellenir. Ortak altyapı (GitHub, Cloudflare, lisans, güvenlik temeli) için ysfdurak.com deposundaki belgelere bak.

**Nasıl okunur:** 15 dakikan varsa 1, 2 ve 10. Bir saatin varsa 3, 4.1, 4.6 ve 8'i ekle. 4.2–4.5 (matematik) derin okuma içindir; formülleri ezberlemen gerekmez, ne işe yaradığını anlatabilmen yeter.

## 1. Bir bakışta

| | |
|---|---|
| Ne | Prim ve teşvik kuralını uygulamadan önce deneyen tarayıcı aracı + yerel MCP sunucusu. Simüle çalışanlar kurala kendi çıkarlarına göre tepki verir; sonuç Nash dengesinde ölçülür |
| Kimin için | Prim sistemi tasarlayan operasyon müdürü, İK / ücret uzmanı, ekip lideri |
| Canlı | https://tesvik.ysfdurak.com |
| Depo | github.com/ysfdurak/tesvik-laboratuvari · PolyForm Shield 1.0.0 |
| Durum | 0.2.1 (28 Aralık 2026); güncel durum `DURUM.md`'de. Sunucu, API ve hesap yok |
| Kapsam | 10 kural bloğu, 8 hazır kural, 5 çalışan tipi, 16 açık türü, 7 MCP aracı |
| Bağlantılar | Proje havuzundaki "oyun kuramı" fikrinin gerçek bir araç olarak karşılığı; "eşitsiz tempo, yük hep aynı kişilere biniyor" derdine doğrudan oturur. Örnek ekip Yıldız Ev & Yaşam toplama ekibi |

![Sonuç ekranı](ekran-sonuc.png)

## 2. Sorun ve kararlar

**Sorun.** Prim kuralları kâğıt üzerinde adil görünür, uygulamadan birkaç ay sonra delinir: satır başı prim kolay işi kaptırır, eşik primi eşikte durdurur, ekip primi bedavacılık doğurur, yükselen hedef hızlıyı yavaşlatır, hata cezası hatayı gizletir. Excel'deki prim hesabı bugünkü performansı sabit sayar; insanların **kurala göre davranış değiştireceğini** hesaba katmaz. Bu projenin işi tam o değişikliği hesaplamak.

**Senin kararların (sohbetlerden):**
- Oyun kuramını sevdiğini, ama "oyun kuramı işe yarıyor" diyen gösteri parçalarını istemediğini söyledin. Bu yüzden araç **kendi kuralını ve kendi dökümünü** alır; hazır örnekler yalnız başlangıç.
- Sahadaki asıl dert olarak "tempo eşit değil, yük belli kişilere biniyor"u seçmiştin. Bu yüzden sonuç ekranının ilk grafiği **"Zor iş kimde?"** ve ilk ölçütlerden biri **zor iş yükü**.
- Ekip oyunlaştırma ya da yarışma panosu istemedin (çalışanlar katılmaz). Ekrana çalışan girmez; kuralı tasarlayan kullanır.
- 1. aşama: sunucu ve API yok, veri cihazdan çıkmaz.

| Karar | Neden | Elenen |
|---|---|---|
| Nash dengesi (herkes en iyi tepkisini verir) | "Bu kuralda insanlar ne yapar?" sorusunun kuramsal cevabı; tek tek kişi davranışını ve nedenini açıklayabilir | Toplu "esneklik" katsayısı (kimin neden değiştiğini söylemez); pekiştirmeli öğrenme ajanları (yavaş, tekrar üretilemez, açıklanamaz) |
| Beklenen ücret **kapalı biçimde** | Eşik primi basamaklıdır; rastgele örneklemeyle hesaplansa fayda eforla zıplar, denge oturmaz. Kapalı biçimde fayda pürüzsüz değişir | Monte Carlo ile beklenti (gürültülü, yavaş) |
| Ortak arama (efor × özen × iş seçimi × gizleme) + tek tek boyutlar | Eşiği geçmek bazen birkaç şeyi birlikte değiştirmeyi gerektirir; tek boyutlu arama bunu kaçırıyordu (eşik priminde Nash doğrulaması %7,2 kazançla düştü) | Yalnız koordinat araması |
| Her denemede Nash doğrulaması | Modelin sözünü tutup tutmadığını ekranda göstermek: "kimse tek başına %0,5'ten fazla kazanamıyor" | Doğrulamasız sonuç |
| Akılcılık = alışkanlıktan ayrılma maliyeti | İnsanlar tam akılcı değil. Ayarı düşürmek alışkanlıktan ayrılmayı pahalılaştırır; denge yine **gerçek** bir dengedir, doğrulama geçer | Sonucu alışkanlıkla karıştırmak (dengeyi bozar) |
| Davranış eğilimleri tipten, hız ve hata dökümden | Dökümde efor, dürüstlük, yardım eğilimi görünmez; görünmeyeni veri gibi sunmamak | Her şeyi veriden "tahmin etmiş gibi" yapmak |
| Açık bulucu + yama + "Öneriyi dene" | Yöneticinin istediği teşhis değil, ne yapacağı ve sonucunun ne olacağı | Yalnız teşhis listesi |
| Ücretler brüt; işveren maliyeti kullanıcının yazdığı katsayıyla (0.1.3) | İK uzmanı ilk bakışta "bu brüt mü?" diye takılıyordu. Oran sektöre ve indirime göre değişir; araç tahmin etmez, girilmediyse dahil olmadığını yazar | SGK oranını koda gömmek: teşvikler yıldan yıla değişir, eskiyen oran yanlış rakam üretir |
| Hukuk notları (md. 38) | Prim tasarımında en sık yapılan hata "hatayı ücretten kesmek". Gerekçesi kaynaklı, "hukuki görüş değildir" uyarılı | Sessiz geçmek |

## 3. Mimari ve veri akışı

```mermaid
flowchart LR
  K[Kural<br/>bloklar, brüt taban] --> D[denge.js<br/>herkes kendine en iyisini seçer]
  E[Ekip<br/>tipler ya da döküm] --> D
  O[Ortam<br/>zor iş payı, maliyet katsayısı] --> D
  D --> OL[olcut.js<br/>çıktı, prim, maliyet, zor iş]
  D --> P[Aynı ekip, primsiz<br/>karşılaştırma tabanı]
  OL --> A[acik.js<br/>açıklar ve öneriler]
  P --> A
  A --> S[Tek cümlelik sonuç<br/>web, rapor, MCP]
```

Ayrıntılı hâli:

```
kural (bloklar) ──► kural.js: kuralDuzelt → derle (eşikler, kapılar, ana eşik)
ekip (tip sayıları | döküm) ──► ekip.js / kalibre.js ──► kişiler [{ v, k, eta, e0, q0, … }]
ortam (saat, zor iş payı, iş seçimi…) ──► ekip.js: ortamDuzelt
        │
        ▼
denge.js: alışkanlıktan başla → sırayla her kişi için en iyi tepki → zor iş dağılımı (kappa) güncelle
          → kimse değişmeyene kadar → (isteğe bağlı) Nash doğrulaması
        │
        ├─► olcut.js: kişi kişi beklenen değerler + neden kodları; 20 rastgele ay → aralıklar
        ├─► aynı ekip, primsiz denge (karşılaştırma tabanı)
        └─► acik.js: bulgular + yamalar ──► core.js: dene (önce/sonra), karşılaştır, tek cümle
                                                   └─► rapor.js: Markdown, CSV
```

Web'de bu zincir `worker.js` içinde çalışır; arayüz (`app.js`) yalnız sonucu çizer. MCP'de `server.mjs` aynı modülleri içe aktarır. **Tek çekirdek, iki kapı.**

### Veri modeli

Veritabanı yoktur. Her deneme dört girdiden tek bir sonuç nesnesi üretir:

| Parça | İçinde ne var | Örnek |
|---|---|---|
| `kural` | Ad, brüt taban, en çok 12 blok | 30.000 ₺ taban, 10.000 satırın üstünde satır başı 0,30 ₺ |
| `kisiler` | Her kişinin hızı, hatası ve eğilimleri; hangisi dökümden, hangisi tipten | Mustafa, Titiz, saatte 78 kolay satır |
| `ortam` | Ay saati, zor iş payı, iş seçimi, akılcılık, işveren maliyet katsayısı | zor iş %30, katsayı 1 |
| `S.M`, `S.K` | Ekibin ölçütleri ve kişi kişi sonuç (kuralla) | çıktı, prim, zor iş yükü, neden kodları |
| `B.M` | Aynı ekibin primsiz sonucu | bütün yüzdeler buna göre |
| `bulgular` | Açıklar, önemi ve deneyebileceğin düzeltme | "Kolay işler kapılıyor" |

Tarayıcıda kurallar, maliyet katsayısı ve tip sayıları saklanır. Döküm saklanmaz: kişi verisidir.

## 4. İçeride gerçekte ne oluyor

### 4.1 Bir kişinin bir ayı (`uretim`)
- Çalışma saati `T = saat − yardım`.
- Zor iş payı `f = zorPay × kappa × (1 − 0,6 × seçim)`. Kolay iş seçen zor işin en çok %60'ından kaçabilir; kaçılan zor iş `kappa` çarpanıyla seçmeyenlere biner. Toplam zor satır her zaman `zorPay × toplam satır` olacak biçimde `kappa` bulunur (`dagit`, sabit nokta).
- İş içeriği `W = T × v × efor × özen.hız` (kolay satır eşdeğeri), satır `L = W / (1 + f × (zorKat − 1))`. Zor satır daha uzun sürdüğü için **kolay iş seçen aynı emekle daha çok satır yapar**: satır sayan primin açığı buradan doğar.
- Gerçek hata `E = L × k / 1000 × özen.hata`; gizlenen `E × g`, yakalanan `gizlenen × denetim`.

### 4.2 Beklenen ücret neden kapalı biçimde?
Aylık çıktı `u ~ N(1, σ)` ile dalgalanır. Prim, `u`'nun **parça parça doğrusal** bir fonksiyonudur: adet primi eşikten sonra eğimli bir doğru, eşik primi bir basamak, kademe birkaç basamak, ekip primi eğimi `1/n` olan bir doğru. Tavan bu fonksiyonu yukarıdan keser. Her parçanın normal dağılım altındaki beklentisi formülle bulunur:

```
E[(α + βu) · 1(a ≤ u < b)] = α·ΔΦ + β·(ΔΦ + σ·(φ(A) − φ(B)))     A = (a−1)/σ, B = (b−1)/σ
```

Sonuç: eşik primi altında bile beklenen prim eforla **pürüzsüz** artar; kişi "eşiği geçme olasılığım %80'den %95'e çıksın diye biraz daha çalışayım mı?" hesabını yapabilir. Doğrulama: 8 hazır kuralda beklenen toplam ücret, 300 rastgele ayın ortalamasıyla %0,5 içinde (test).

### 4.3 Fayda ve en iyi tepki (`fayda`, `enIyiTepki`)
```
fayda = beklenen ücret − risk × ½ × sd(ücret)
        − (taban / η) × (efor − alışkanlık eforu)² / 2       (çabanın maliyeti; η: teşvike duyarlılık)
        − alışkanlıktan ayrılma maliyetleri (özen, yardım)      × 1/akılcılık
        − vicdan maliyetleri (kolay iş kapma, hata gizleme, iş kaydırma)
        + hedef yükseltmede gelecek ayın kaybı × iskonto
```
Efor maliyetinin bu biçimi bir şeyi kolay anlatır: satır başı `w` ₺ ödeyen bir kuralda en iyi efor yaklaşık `1 + η × (w × aylık satır) / taban`. Örnek: 0,30 ₺ × 15.000 satır / 30.000 ₺ = 0,15 → duyarlılığı 1 olan biri yaklaşık %15 daha hızlı çalışır. Bu, literatürdeki bilinen bir örnekle aynı mertebede: Lazear'ın (2000) Safelite çalışmasında saat ücretinden adet primine geçiş verimliliği yaklaşık %44 artırmış, bunun yaklaşık yarısı teşvik etkisi (kalanı daha hızlıların işe gelmesi) olarak açıklanmıştır.

**Modelin kendisi de bu ölçüyle sınanır** (22 Aralık 2026, `tests/core.test.mjs`): eşiksiz 0,30 ₺ prim çıktıyı yaklaşık %15, 0,50 ₺ yaklaşık %29 artırıyor; Lazear'ın çalışma raporu (NBER 5672) neyin sabit tutulduğuna göre %20-36 veriyor. İki sınır: model işe giriş çıkışı (seçilme etkisini) hesaplamaz, tempo tavanı (1,3) yüzünden çıktı artışı da %50'yi geçemez. Prim çok yükseldiğinde sonuç bu tavanın sonucudur, bir ölçüm değil.

**Denklemle de sınanır** (29 Aralık 2026): doğrusal primde en iyi efor kâğıt üstünde çözülür, `e* = e0 + η·w·L1·(1 − ½·risk·σ)/taban`; eşit bölüşülen ekip priminde teşvik `1/n`'e iner. 1–20 kişilik ekiplerde 30 durumda modelin bulduğu efor denklemden en çok 0,016 ayrılıyor; efor 0,025'lik adımlarla arandığı için beklenen fark bu kadar. Küçük bir sonuç: 10 kişilik ekipte 0,30 ₺ ekip primi eforu en çok 0,012 artırmalı; model bunu 0 gösterir, çünkü adımın yarısından küçük.

**Karşılıklılık:** ekip priminde kişinin alışkanlık eforu ekibin ortalamasına doğru kayar (koşullu işbirliği). Bedavacılar yavaşlarsa çalışkanlar da biraz yavaşlar.

**Hedef yükseltme:** kişi, "gelecek ay da aynı davranırsam eşik yükselir, şu kadar kaybederim" hesabını faydasına ekler. İlk denemede bu kayıp kişinin bir önceki davranışına göre hesaplanıyordu ve hesap döngüye girdi; kişinin **şimdiki** davranışına göre hesaplanınca hedef tutarlı hâle geldi ve denge oturdu.

### 4.4 Denge ve doğrulama
Herkes alışkanlığından başlar. Tohumlu bir sırayla her kişi için en iyi tepki bulunur: önce efor × özen × iş seçimi × gizleme ızgarasının tamamı, sonra her boyut tek tek. Kimse değişmeyene kadar tur atılır (genelde 2-5 tur). Doğrulama, her kişi için **tüm** davranış ızgarasını (en çok 5.400 birleşim) diğerleri sabitken dener; en büyük tek başına kazanç taban ücretin %0,5'inden küçükse denge doğrulanmış sayılır.

**Sıralama primi** ayrı bir sorun çıkardı: "ilk k kişi" kesimi diğerlerinin çıktısına basamaklı bağlı olduğu için hesap 40 turda oturmadı. Çözüm: herkesin kazanma olasılıkları toplamı ödül sayısına eşit olacak biçimde ortak bir kesim değeri `c` bulmak (`Σ Φ((Q_j − c)/(Q_j σ)) = k`). Kazanma olasılığı artık çıktıyla pürüzsüz değişiyor ve beklenen toplam ödül tam `k × tutar`.

**Kişinin kendi etkisi.** İlk sürümde kişi, zor iş dağılımını (`kappa`) ve sıralama kesimini (`c`) "piyasa fiyatı" gibi sabit sayıyordu. Akılcılık düşürülünce bu tutarsızlık hesabı döngüye soktu: kolay iş seçen son kişi seçince `kappa` kendi aleyhine değişiyor, seçmeyince lehine değişiyordu; her turda fikir değiştirdi. Çözüm: kişi, kendi kolay iş seçiminin `kappa`'yı ve kendi çıktısının `c`'yi nasıl kaydırdığını hesaba katar. Diğerlerinin sıralama katkısı bir kez tabloya dökülür, kişinin her denemesinde `c` yeniden çözülür.

**Saf denge her zaman yoktur.** Birbirine yakın rakiplerin yarıştığı sıralama primlerinde iki durum arasında gidip gelme olabilir (biri yüklenince diğeri bırakır, o bırakınca bu yüklenir). Aynı durum ikinci kez görülürse kişiler rakiplerin o ana kadarki **ortalama** çıktısına göre karar verir (oyun kuramında "fictitious play"). Bu hesabı oturtur ama sonuç kesin (saf) bir denge olmayabilir; doğrulama geçmezse "Kesin denge doğrulanamadı" bulgusu açıkça yazılır. Varsayılan akılcılıkta (0,85) sekiz hazır kuralın hepsi kesin dengede doğrulanır; akılcılık 0,5'e inince sıralama primi doğrulanamaz.

**Gidip gelmeye eşik.** Kişi ancak kayda değer bir kazançta (taban ücretin %0,01'i) davranış değiştirir; neredeyse eşit iki seçenek arasında gidip gelme böylece kesilir. Doğrulama toleransı (%0,5) bunun çok üstünde olduğu için sonuç yine dengedir.

### 4.5 Dökümden kalibrasyon (`kalibre.js`)
1. Sütunlar adlarından bulunur (kişi/personel, satır/adet, saat, isteğe bağlı dönem, hata, zor iş payı). Sayılar ortak içe aktarma çözücüsüyle (`ice-aktarma.js` → `sutunuCoz`) okunur: tek okunuşlu yazım (`1.234,5`, `1,234,567`) olduğu gibi; iki anlamlı sütun (`12,500`, `12.500`) arayüz diline göre okunur, kullanıcıya sorulur ve seçilene kadar toplam "kesin değil" sayılır (27 Aralık 2026: eski okuyucu hep Türkçe yazım varsayıyordu, `12,500` on iki buçuk okunup satır toplamı binde bire düşüyordu; ders: yazım tahmin edilmez, söylenir).
2. Her kişinin gözlenen hızı `satır / saat`, hata oranı `hata / satır`. Dönem uzunluğu (gün/hafta/ay) dönem başına saatten, aylık dalgalanma haftalık değişkenlikten çıkarılır.
3. Tip ataması (hızlı + hatası orta üstü → Hızlı; hatası en düşük çeyrek → Titiz; az saat ya da sonradan gelen → Yeni; gerisi Ortalama). Bedavacı veriden ayırt edilemez, atanmaz.
4. **Sabit nokta:** bugünkü kurala göre denge hesaplanır, tahmin edilen hız ve sayılan hata gözlenene eşitlenene kadar `v` ve `k` düzeltilir. Efor ızgarası basamaklı olduğu için yarım adımla (sönümlü) yaklaşılır ve en iyi tur tutulur.

Sonuç: primsiz dökümde etkin hız ortalama %1,7, hata oranı %6,2 sapmayla geri bulunuyor (26 hafta, test). Bugünkü kural prim içeriyorsa model bugünkü davranışı tutturur, ama **hız ile teşvike duyarlılık birbirinden tam ayrılamaz**: yanlış tip atanan kişide parametre sapması büyür. Bu yüzden arayüz tipi değiştirmeye izin verir ve bunu açıkça yazar.

### 4.6 Maliyet neyi kapsıyor? (0.1.3)

**Neden var:** "İş birimi başına maliyet %9 düşüyor" cümlesini okuyan İK uzmanı önce ücretin net mi brüt mü olduğunu, sonra SGK payının içinde olup olmadığını sorar. İkisi de yazmıyordu.

**Kavram:** Çalışanın brüt ücretinin üstüne işveren kendi SGK ve işsizlik payını öder. Bakanlığın 2026 cetvelinde brüt 33.030 ₺ asgari ücretin işverene maliyeti indirimsiz 40.874,63 ₺: brütün 1,2375 katı. İndirim alan işyerinde daha düşüktür.

**İçeride ne oluyor** (`olcut.js`):

```js
birimMaliyet: W ? U * ortam.maliyetKat / W : 0,
```

`U` ekibin toplam brüt ücreti, `W` yapılan iş, `maliyetKat` kullanıcının yazdığı katsayı (boşsa 1). Aynı çarpan primsiz ayda da kullanılır.

**Karar ve sonucu:** Katsayı iki tarafı da çarptığı için **yüzde değişim aynı kalır**; yalnız tutarlar büyür. Denetim "maliyet %9 düşüyor cümlesi iyimser" demişti; sabit katsayıyla yüzde değişmediği testle görüldü. Gerçekte fark, prim SGK tavanını aşınca ya da destek yalnız asgari ücrete verilince doğar; bu ayrıntı modellenmez.

**Yanlış / doğru:** Oranı koda gömmek kolaydı ama imalat indirimi gibi kurallar yıldan yıla değişir. Kullanıcı kendi oranını yazar.

**Kendin dene:** Kural sekmesinde katsayıya 1,2375 yaz, "Kuralı dene"ye bas. Prim cümlesinin yanında işverene düşen tutar çıkar.

> **Örnek taban neden 30.000 ₺?** Hazır kuralların eşikleri ve tutarları bu tabana göre ayarlandı. 2026 brüt asgari ücretinin (33.030 ₺) altında olduğu alanın altında yazar. Tabanı yükseltince aynı 0,30 ₺ prim ücrete göre küçülür ve etkisi azalır: çıktı artışı 30.000 ₺'de %14,4, 38.000 ₺'de %10,8, 43.000 ₺'de %9,1 (24 Aralık 2026, örnek ekip). **Şöyle daha iyi olur:** örnek taban ve prim tutarları birlikte güncellensin; bu ürün kararıdır.

## 5. Kod turu

| Dosya | Ne yapar | Dikkat |
|---|---|---|
| `model.js` | Tipler, ortam, bloklar ve her varsayılanın gerekçesi | Sayıların hepsi burada; "bu sayı nereden?" sorusunun cevabı |
| `kural.js` | Doğrulama, okunuş, derleme | Dışarıdan gelen her kural önce `kuralDuzelt`ten geçer |
| `denge.js` | Üretim, zor iş dağılımı, kapalı biçimli beklenti, fayda, en iyi tepki, denge, doğrulama, rastgele ay | `gerceklesme` kuralları yaklaşımsız uygular: kapalı biçimin sağlamasıdır |
| `olcut.js` | Kişi kişi değerler ve neden kodları, Gini, Spearman, aralıklar | Neden kodları açık bulucunun ve tablonun ortak dili |
| `acik.js` | 16 açık türü, yamalar, TR/EN metinler | Yama prim bütçesini kabaca korur (ör. zorluğa geçişte eşik ve oran ortalama ağırlıkla ölçeklenir) |
| `tr.js` | Türkçe ekler (%40'ı, %50'si, Mustafa'nın, Emre'ye) | Sayının okunuşunun son sözcüğüne göre |
| `kalibre.js` | Döküm okuma ve sabit nokta | Davranış eğilimleri tipten gelir ve öyle işaretlenir |
| `app.js` | Sekmeler, blok düzenleyici, grafikler, açıklar, karşılaştırma | CSP satır içi stile izin vermez: genişlikler sınıflarla (`d0`…`d10`) |
| `mcp/server.mjs` | 7 araç, izinli klasör, yalnız yeni `.md` | Döküm kalibrasyonu dosya + değişiklik zamanına göre önbellekte |

## 6. Sunucu ve yayın

Sunucu yok. `wrangler.jsonc` ile `web/` klasörü Cloudflare Workers statik varlık olarak `tesvik.ysfdurak.com`'a yayınlanır; başlıklar `web/_headers`'tan gelir. VPS gerekmez: kalıcı veri, giriş ya da sürekli çalışan iş yok. Ölçüm yok; karar `kapsam.json`'da "söz" altında.

## 7. Testler

`cd mcp && npm test` → 29 test, 5 dosya (Nash doğrulaması ve 300 rastgele ay dahil). CI ayrıca üç tarayıcı testi koşar: ortak ekran testi (20 denetim), taslağın kalıcılığı, açılış kayması.

| Test | Ne kanıtlar |
|---|---|
| Bedavacılık | Ekip priminde ortalama efor bireysel primden düşük; 4 kişilik ekipte 20 kişilikten yüksek |
| Eşikte kümelenme | Eşik priminde geçenler eşiğin en çok %10 üstünde; adet primine göre çıktılar daha sıkışık; bulgu çıkıyor |
| Kolay iş seçimi | Satır sayan primde hızlıların zor iş payı düşer, titizlerinki artar; zorluk ağırlığı ve "işi sistem atar" farkı kapatır |
| Hedef yükseltme | Yükseltme oranı arttıkça hızlıların eforu düşer |
| Hata gizleme | Ceza arttıkça gizleme artar, denetim arttıkça azalır |
| Denge | 8 hazır kural yakınsar ve Nash doğrulamasından geçer; beklenen ücret 300 rastgele ayın ortalamasıyla %0,5 içinde |
| Tekrar üretilebilirlik | Aynı girdi aynı JSON; farklı tohum farklı ekip |
| Akılcılık | (elle) 0,5 ve 0,3'te satır başı ve eşik primleri yakınsar ve doğrulanır; sıralama primi yakınsar ama kesin denge doğrulanamaz ve bulgu çıkar |
| Kalibrasyon | Primsiz dökümde etkin hız ve hata ±%10; primli dökümde bugünkü davranış ±%2; boş ve eksik sütunlu döküm hata verir |
| Ücret ve maliyet (`ucret.test.mjs`) | Brüt etiketi her yerde; katsayı tutarı büyütür, davranışı ve yüzdeyi değiştirmez; asgari ücret notu eski yılı yazmaz; rapordaki sürüm paketle aynı |
| MCP adları | `kisi_sayisi` reddedilir ve doğru alanlar söylenir; 5 kişilik ekip `ekip.tipler` ile gerçekten 5 kişi hesaplanır |
| Hukuk | Ücretten kesinti md. 38 bulgusu (yüksek), sınır 2 gündelik; düzeltmeden sonra kesinti yok |
| Düzeltmeler | Zorluk ağırlığı zor iş yükünü düşürür ve bütçeyi korur; hedefi kaldırmak eforu artırır; denetim gizlemeyi azaltır |
| Kural doğrulama, Türkçe ekler, rapor/CSV güvenliği, hız (60 kişi × 4 kural < 3 sn), MCP korumaları | |

Elle (bu oturumda): 1350, 390 px ve koyu tema; öneriyi dene → kurala uygula; kademe bloğu ekle ve düzenle; örnek dökümü indir → geri yükle → kalibre; 3 kuralı karşılaştır; rapor ve tarif indir, tarifi geri yükle; dil değiştir. Konsol hatası yok, yatay taşma yok.

**Örneklem testi (her sürümde):**

| Adım | Beklenen |
|---|---|
| Sayfayı aç | Satır başı prim sonucu: "çıktı %14,4 artıyor… kolay işler kapılıyor" |
| Açıklar → ilk öneriyi dene | Zor iş yükü %61 → %30 |
| Ekip → Kendi dökümümden → örnek dökümü indir ve yükle | "20 kişi, 240 kayıt (haftalık) okundu" |
| Karşılaştır | "En dengeli: Dengeli kural" |
| Canlıda `curl -I` | `content-security-policy` ve `strict-transport-security` başlıkları |

**Burada bir test daha yapalım:** Gerçek bir haftalık dökümle (takma adlı) dene: sütun adları bizim tanıdıklarımızdan farklıysa okuyucu bulamayabilir. Hangi adla geldiğini söylersen listeye eklerim.

### Ölçülmüş sayılar

| Ne | Sonuç |
|---|---|
| Örnek ekip, satır başı prim | Çıktı %14,4 artıyor, kişi başı brüt prim 1.209 ₺, iş birimi maliyeti %9 düşüyor; zor iş yükü %61 (ekip geneli %30) |
| Prim etkisi, yayımlanmış ölçüyle | 0,30 ₺ prim yaklaşık %15, 0,50 ₺ yaklaşık %29; Lazear %20–36 (bölüm 4.3) |
| Kapalı formül ile 300 rastgele ay | %0,5 içinde aynı |
| Dökümden kalibrasyon | Hızda ortalama %1,7, hatada %6,2 sapma |
| Telefonda açılış (yavaş ağ benzetimi, 24 Aralık 2026) | Kayma 0,014; ilk içerik 1,1–1,4 sn |

### Şunu değiştirmek istersem

| İstek | Dokunulacak yer (sırayla) |
|---|---|
| Çalışan tipinin huyu | `model.js` → `TIPLER`; gerekçesini yanına yaz |
| Yeni kural bloğu | `model.js` → `BLOKLAR`, `kural.js` (okunuş), `denge.js` (hem beklenti hem rastgele ay), `i18n.js`, test |
| Yeni açık | `acik.js`: koşul, metin (iki dilde), varsa yama |
| Yeni yılın asgari ücreti | `model.js` → `ASGARI_BRUT` ve `tests/ucret.test.mjs`; kaynak ÇSGB cetveli |
| Yeni sürüm | `model.js` → `SURUM`, `mcp/` package dosyaları, `DURUM.md`, `RELEASE_NOTES.md` |

### Sorun giderme

| Belirti | Olası neden | Ne yap |
|---|---|---|
| "Kesin denge doğrulanamadı" | Sıralama primi ve düşük akılcılık | Sonucu eğilim olarak oku; tek rakam gibi sunma |
| Döküm okunmuyor | Sütun adları tanınmadı | Kişi, satır ve saat sütunlarını bu adlarla yaz |
| Prim etkisiz çıkıyor | Tutar tabana göre küçük kaldı | Tabanı değiştirdiysen prim tutarını da artır |
| Yenileyince döküm gitti | Bilerek saklanmıyor | Dosyayı yeniden seç; kurallar duruyor |
| MCP "tanınmayan alan" | Alan adı yanlış ya da eski (`kisi_sayisi`) | İletideki geçerli alanları kullan |

## 8. Kullanıcı gözüyle

| Rol | Bulgu | Karar |
|---|---|---|
| İlk kez gelen | Kural kurmadan önce ne olduğunu görmeli | Sayfa örnek sonuçla (Sonuç sekmesi) açılır; üstte "Örnek: … kural ‘Satır başı prim’" satırı |
| Yönetici | Sayılar var ama hikâye yok | Tek cümlelik özet + en önemli açık; zor iş bulgusunda "zor işi taşıyanlar ortalama 0 ₺ prim alıyor, diğerleri 1.512 ₺" |
| Tasarımcı (telefon) | Ölçüt kartları tek sütunda ekranı dolduruyordu; grafik yazıları ~7 px'e küçülüyordu; sonuç sayfası yatayda 837 px taşıyordu | Kartlar iki sütun; telefonda grafik dar çizilir (yazı 11 px); ızgara öğelerine `min-width: 0` |
| Günlük kullanıcı | "Şu satırdan sonra (ay)" etiketi anlaşılmıyordu | "Prim başlangıcı (satır/ay)" |
| Alan uzmanı (depo şefi) | "Eşiğin hemen üstü" %4 sayılıyordu; ama ay dalgalanırken insanlar eşiği kaçırmamak için pay bırakır, kümelenme bulunamıyordu | Pencere `3σ + %1` (dalgalanmaya göre); metinde "eşiği kaçırmamak için bırakılan pay" diye açıklanır |
| Alan uzmanı | Kolay iş seçimi ancak iş havuzdan alınıyorsa olur | Ortamda "çalışan işi havuzdan seçebiliyor" ayarı; kapatınca bu açık kaybolur (test) |
| İK uzmanı (24 Aralık 2026) | Taban brüt mü net mi, SGK payı içinde mi? | "Brüt" etiketi, isteğe bağlı katsayı, sonuçta neyin dahil olduğu cümlesi |
| Claude ile kullanan (24 Aralık 2026) | `kisi_sayisi: 5` yazınca 5 kişilik ekip sanılıyor, 20 kişi hesaplanıyordu | Ad `tabloda_goster` oldu, açıklaması ekip yolunu söylüyor |
| İK uzmanı | Hata cezası ücretten mi primden mi? | md. 38 bulgusu ve "kesintiyi yalnız primden yap" yaması |

Ders: Bu bulguların hiçbirini otomatik test bulmadı. Testler "denge doğru mu" diye sorar, "bu ekranı yönetici anlar mı" ya da "sahada insanlar böyle mi davranır" diye sormaz.

## 9. Bilinen sınırlar ve sonraki adımlar

- **Sade model:** sabotaj, kayırma, aylar içinde kuralı öğrenme, yöneticinin kuralı sonradan değiştirmesi yok. Fazla mesai modellenmez (ay sabit saat).
- **Varsayım duyarlılığı (Aralık 2026, denetim GH-032):** `core.js › duyarlilik` ve MCP `varsayim_duyarliligi`: teşvike duyarlılık (η) ve dürüstlük ×0,5 / ×1,5 ve başka rastgele aylarla kural yeniden denenir; çıktı/maliyet/hata değişiminin aralığı ve "yön sağlam mı" kararı döner. Örnek (20 kişilik varsayılan ekip): satır başı primde çıktı artışı %9 ile %20 arası, yön sağlam. Yön varsayıma göre değişiyorsa sonuç tek tahmin gibi sunulmaz.
- **Kalibrasyon:** davranış eğilimleri tip varsayılanı; bugünkü kural prim içeriyorsa hız ile duyarlılık ayrılamaz. **Şöyle daha iyi olur:** iki farklı dönemin (prim öncesi / sonrası) dökümü birlikte yüklenirse ikisi ayrılabilir.
- **Maliyet:** tek katsayı. SGK tavanı, gelir vergisi ve asgari ücret desteği ayrı ayrı hesaplanmaz. Çalışanın kararı da net değil brüt prim üzerinden modellenir.
- **Tek ekip:** ekip primi tüm ekibi kapsar; alt ekipler yok.
- **Sıralama primi:** ortak kesim yaklaşımı, rakiplerin dalgalanmasını ortalama üzerinden alır; düşük akılcılıkta kesin denge olmayabilir (bulgu olarak yazılır).
- Sonraki: dönem karşılaştırmalı kalibrasyon, ekip lideri primi, prim takvimi (aylık / çeyreklik).

## 10. Mülakat soruları

**Neden basit bir Excel hesabı değil?** Excel bugünkü performansı sabit sayar: "ortalama 12.300 satır, eşik 13.500, 3.000 ₺ → şu kadar kişi alır". Gerçekte insanlar kurala göre değişir: eşiğe yakın olan çalışır, uzak olan bırakır, kolay işi kapan geçer. Bu araç o değişikliği hesaplar; sonucun neden öyle olduğunu kişi kişi gösterir.

**Nash dengesi nedir, burada neden doğru araç?** Herkesin, diğerlerinin ne yaptığı belliyken kendisi için en iyi davranışı seçtiği ve kimsenin tek başına değiştirmek istemediği durum. Prim kuralı bir oyunun kurallarıdır; her çalışan kendi çıkarına oynar. Dengedeki davranış, kuralın "uzun vadede" yaratacağı davranışın en iyi tahminidir.

**Dengenin doğru bulunduğunu nasıl bilirsin?** Her denemede doğrulama: her kişi için diğerleri sabitken tüm davranış ızgarası denenir; kimse taban ücretin %0,5'inden fazla kazanamıyorsa denge doğrulanmış sayılır. 8 hazır kuralda geçiyor. Ayrıca kuramın bilinen sonuçları (bedavacılık, eşikte kümelenme, hedef yükseltme etkisi) testte yeniden üretiliyor.

**Eşik primi basamaklı; nasıl optimize ettin?** Çıktı dalgalandığı için kişinin beklediği prim, eşiği geçme olasılığı × tutardır; olasılık normal dağılımla kapalı biçimde hesaplanır ve eforla pürüzsüz değişir. Ayrıca eşiği geçmek bazen eforu, özeni ve iş seçimini birlikte değiştirmeyi gerektirir; tek boyutlu arama bunu kaçırıyordu (doğrulama %7,2 kazançla düştü), ortak arama ekleyince geçti.

**Kişilerin parametreleri uydurma değil mi?** Tip parametreleri varsayımdır ve öyle işaretlenir. Kişinin hızı ve hata oranı dökümden gelir; model bugünkü kurala göre bugünkü davranışı tutturacak şekilde ayarlanır (sabit nokta). Ayrıca bir "akılcılık" ayarı ve duyarlılık için tip parametreleri tablosu var; sonuç bunlara karşı denenebilir.

**En çarpıcı sonuç neydi?** Satır başı primde 20 kişilik örnek ekipte çıktı yaklaşık %14 artıyor, ama 15 kişi kolay satırları seçiyor; zor iş titiz ve yeni başlayanlara biniyor (satırlarının %61'i zor, ekip geneli %30) ve bu kişiler hiç prim alamıyor. Zorluğa göre ağırlıklı saymak aynı bütçeyle zor iş yükünü %30'a indiriyor.

**Maliyete SGK dahil mi?** Kullanıcı katsayısını yazdıysa dahil; yazmadıysa değil ve sonuç bunu açıkça söyler. Oranı koda gömmedim, çünkü indirimler sektöre ve yıla göre değişiyor.

**"Kodu yapay zekâ yazdıysa sen ne yaptın?"** Sorunu ve sınırı ben koydum: çalışanların katılacağı bir oyun istemedim, kuralı tasarlayan kişinin kendi kuralını ve kendi dökümünü deneyebildiği bir araç istedim. "Yük hep aynı kişilere biniyor" derdi benimdi; ekranın ilk grafiği bu yüzden "Zor iş kimde?".

**Zayıf yanı ne?** İnsanların teşvike ne kadar duyarlı olduğu varsayımdır. Bu yüzden sonucun yanında duyarlılık aracı var: varsayımı yarıya indirip bir buçuk katına çıkarınca sonucun yönü değişiyorsa tek rakam gibi sunulmaz.

**Bugün baştan yapsan?** Kuralı kurmadan önce İK'ya "maliyet deyince ne anlıyorsun?" diye sorardım. Net, brüt ve SGK sorusu dördüncü haftada bir denetimde çıktı.

**md. 38 neden var?** Hata cezasını ücretten kesmek İş Kanunu md. 38'e takılır: ücret kesme cezası ancak sözleşmede yazan sebeplerle verilebilir ve ayda iki gündeliği aşamaz. Araç kesintinin tabana inip inmediğini hesaplar ve uyarır; hukuki görüş değildir.

**Neden sunucu yok?** Hesap tarayıcıda 50-150 ms; döküm kişisel veri, cihazdan çıkmaması bir özellik. Claude ile kullanım için MCP sunucusu kullanıcının kendi bilgisayarında çalışır.

## 11. Kendini test et

<details><summary>1. Satır sayan primde kolay iş seçen neden kazanır?</summary>Zor satır 1,8 kat sürdüğü için aynı emekle daha çok satır yapılır; prim satırı saydığından emek değil satır ödüllendirilir. Zorluğa göre saymak (W) bu farkı kapatır.</details>
<details><summary>2. Ekip priminde 20 kişilik ekipte kişinin kendi fazladan satırının karşılığı ne kadar?</summary>Havuz eşit paylaşıldığı için 1/20 = %5. Bu yüzden efor neredeyse değişmez; karşılıklılık yüzünden yavaşlayan bedavacılar diğerlerini de yavaşlatır.</details>
<details><summary>3. Akılcılık 0,5 yapılınca denge neden hâlâ doğrulanıyor?</summary>Akılcılık sonucu bulanıklaştırmaz, alışkanlıktan ayrılma maliyetini iki katına çıkarır. Değişen oyunun da bir Nash dengesi var ve doğrulama onu sınar.</details>
<details><summary>4. Kapalı biçimli beklentinin doğru olduğunu nasıl sınadın?</summary>Aynı dengede kuralları yaklaşımsız uygulayan rastgele aylar (300 ay) üretildi; ortalama toplam ücret beklenenle %0,5 içinde.</details>
<details><summary>5. Primli bir dökümden kalibrasyonda neden tip seçimi önemli?</summary>Gözlenen hız = temel hız × prime verilen tepki. Tepki tipten gelir; tip yanlışsa temel hız da yanlış çıkar, ama bugünkü davranış yine tutturulur.</details>

<details><summary>6. İşveren katsayısı 1,24 yapılınca "maliyet %9 düşüyor" neden değişmiyor?</summary>Katsayı primli ayı da primsiz ayı da çarpar; oranları aynı kalır. Yalnız ₺ tutarları büyür.</details>
<details><summary>7. Taban 30.000 ₺'den 43.000 ₺'ye çıkınca prim neden daha az etki eder?</summary>0,30 ₺'lik prim ücretin yanında küçülür. Model çabanın karşılığını ücrete oranla tartar; çıktı artışı %14,4'ten %9,1'e iner.</details>

## 12. Elle yapılacak alıştırma

**Değişiklik:** `web/js/model.js` içinde `TIPLER.hizli.zeta` (kolay iş kapmanın vicdani maliyeti) değerini 0,3'ten 1,2'ye çıkar. `cd mcp && npm test` çalıştır ve tarayıcıda satır başı primi dene. Beklenen: hızlılar kolay iş seçmeyi bırakır ya da azaltır; "zor iş kimde?" grafiği dengelenir. Kolay iş seçimi testinin neden hâlâ geçip geçmediğini açıkla (titizlerin zor iş payı hâlâ artıyor mu?). Sonra değeri geri al.

**5 dakikalık demo akışı:**
1. Sayfa açılınca: "Satır başı prim çıktıyı yaklaşık %14 artırıyor; ama…"
2. "Zor iş kimde?": beş kişinin satırlarının %61'i zor, prim alamıyorlar.
3. Açıklar → "Öneriyi dene": zorluğa göre saymak, aynı bütçe, zor iş yükü %30.
4. Kural → eşik primi şablonu → Sonuç: eşiğin üstünde kümelenme, uzak olanların vazgeçmesi.
5. Karşılaştır: dört kural, "En dengeli: Dengeli kural".
6. MCP: Claude'a "bizim dökümümüzle bu kuralın açıklarını bul".

**Bozarak öğren (yerel kopyada):** `olcut.js` içinde `U * ortam.maliyetKat / W` ifadesinden katsayıyı sil, `npm test` çalıştır. `ucret.test.mjs` kızarır. Geri al.

### Kavram sözlüğü

| Terim | Sade anlamı |
|---|---|
| Nash dengesi | Herkes kendi en iyisini yaparken kimsenin tek başına değiştirmek istemediği durum |
| Bedavacılık | Ekip priminde "nasıl olsa ötekiler yapar" deyip geri durmak |
| Eşikte kümelenme | Primi hak edince durmak; çoğu kişi eşiğin hemen üstünde kalır |
| Alışkanlık eforu | Kişinin prim olmadan çalıştığı tempo |
| Kalibrasyon | Modeli, bugünkü dökümü aynen verecek biçimde ayarlamak |
| Brüt ücret | Vergi ve çalışan kesintileri düşülmeden önceki ücret |
| İşveren maliyeti | Brüt ücret artı işverenin SGK ve işsizlik payı |
| Döküm | Kim, kaç satır, kaç saat tablosu |
| Yama | Bir açığı kapatmak için kurala önerilen değişiklik |

## 13. Değişiklik günlüğü

- **2026-12-28 · 0.2.1:** Ortak CSV okuyucusu 1.1.0'dan 2.4.0'a geçti. Son sütunu (Not) çoğunlukla boş, saati ondalık virgüllü dökümde ayraç virgül sanılıyor, "sütun bulunamadı" deniyordu. Alan sayısı başlıkla tutmayan satır artık kaymış okunmaz: alınmaz, sayılır, toplam "kesin değil" olur (`kalibre.js` › `alanDenetimi`; `Ali,1,1,000,40` satırında 1000 yerine 1 okunuyordu). Fazla alan kullanılan sütunların sağındaysa (tırnaksız "geç geldi; izinli" notu) satır alınır ve söylenir. MCP yanıtında `okuma` alanı. `tests/alan-sayisi.test.mjs`.
- **2026-12-28 · 0.2.0:** Dökümde iki türlü okunabilen sayı sorulur, karışık sütun ve okunamayan hücre söylenir, `250-` eksi okunur, okunan toplam görünür; MCP `sayi_yazimi`.
- **2026-12-24 · 0.1.4:** MCP araç açıklamaları İngilizce (araç adları ve yanıt dili aynı); sürüm eşitliği ve README yer tutucuları testle korunuyor (TSV-04).
- **2026-12-24 · 0.1.3:** Ücretler brüt etiketli, işveren maliyet katsayısı, asgari ücret notu; MCP'de `kisi_sayisi` → `tabloda_goster`. Belge `PROJE_REHBERI.md` adından `PROJE.md`'ye geçti; veri modeli, maliyet dersi, ölçülen sayılar, değişiklik haritası, sorun giderme ve sözlük eklendi.
- **2026-12-23:** MCP tanınmayan alanı ve aralık dışı değeri reddeder; hesabın hangi ekiple yapıldığı yazar. İngilizce demoda kişi adları İngilizce.
- **2026-12-19:** Kurallar ve tip sayıları tarayıcıda saklanır, döküm saklanmaz (kullanıcı kararı).

- **22 Aralık 2026 · ortak çatı:** Ortak arayüz, tarih ve MCP parçaları bağlandı. Odaktaki sayı alanı tekerlekle değişmez; dosya tarihi cihazın günüdür.

- **2026-12-22 · ortak içe aktarma paketi:** CSV okuma `web/js/ice-aktarma.js`'e geçti (kaynağı `ysfdurak.com/sablonlar/ice-aktarma`; kopya elle değişmez). Düzelen: tek sütunda "1,5" bölünüyordu, metin olmayan dosya (resim) tablo gibi okunuyordu, `sep=;` satırı veri sayılıyordu. `tests/ortak-ice-aktarma.test.mjs`.
- **2026-11-27 · 0.1.0:** İlk sürüm. Geliştirme sırasında: ortak arama (eşik priminde Nash doğrulaması düşüyordu), hedef yükseltmede kişinin şimdiki davranışına göre gelecek hesabı (döngü), sıralama priminde ortak kesim (döngü), varsayılan eşiklerin gerçek satır düzeyine (ayda ~12.300) çekilmesi, kolay iş gücü %80 → %60, zor iş yoğunlaşması ölçütünün "en çok yüklenen beşte birin zor iş payı" olması, zorluğa geçiş yamasında bütçenin korunması, Türkçe ekler, kümelenme penceresinin dalgalanmaya bağlanması, rapor kaçışında HTML işaretlerinin etkisizleştirilmesi; düşük akılcılıkta döngüye karşı kişinin kendi etkisini (kappa, sıralama kesimi) hesaba katması, ortalama inanç ve değiştirme eşiği, "kesin denge doğrulanamadı" bulgusu; kullanıcı gözüyle düzeltmeler (bölüm 8).
