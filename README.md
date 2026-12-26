# Teşvik Laboratuvarı

Bir prim ya da teşvik kuralını **uygulamadan önce** dene. Kuralını bloklarla kur, ekibini tanımla ya da haftalık dökümünü yükle. Simülasyondaki çalışanlar kurala kendi çıkarlarına göre tepki verir: kolay işi kapar, eşikte durur, ekip priminde geri durur, hedef yükselmesin diye yavaşlar, hatayı gizler. Araç, kuralın nerede delindiğini, kime yük bindiğini ve neye mal olduğunu sayılarla gösterir; her açık için bir düzeltme önerir ve önerinin etkisini ölçer.

**Canlı:** https://tesvik.ysfdurak.com

![Sonuç ekranı: satır başı prim, zor işin kime bindiği ve eşik grafiği](docs/ekran-sonuc.png)

Kimin için: prim sistemi tasarlayan ya da değiştirmek isteyen operasyon müdürü, İK ve ücret uzmanı, ekip lideri. Örnekler depo toplama ekibinden; kural blokları üretim, çağrı merkezi ve satış ekiplerine de uyar.

## Ne yapar

- **Kural blokları:** adet primi, eşik primi, kademeli prim, ekip primi (eşit ya da katkıya göre), sıralama primi, kalite kapısı, hata kesintisi (primden ya da ücretten), tavan, hedef yükseltme, denetim. Sayım satır ya da zorluğa göre ağırlıklı. Kural, sağda düz Türkçe okunur.
- **Ekip:** beş çalışan tipi (Hızlı, Titiz, Ortalama, Bedavacı, Yeni başlayan) ya da kendi dökümün (kişi, satır, saat; isteğe bağlı dönem, hata, zor iş payı). Döküm yüklenince her kişinin hızı ve hata oranı çıkarılır, model bugünkü kurala göre bugünkü davranışı tutturacak biçimde ayarlanır. Sayı yazımı tahmin edilmez: `1.234,5` ve `1,234,567` gibi tek okunuşlu yazım olduğu gibi okunur; iki anlamlı sütunda (`12,500`, `12.500`) araç hangi yazımla okuduğunu söyler (Türkçe arayüzde Türkçe, İngilizce arayüzde İngilizce), iki düğmeyle değiştirilir ve seçene kadar okunan toplam "kesin değil" diye işaretlenir; aynı sütunda iki yazım karışıksa uyarır.
- **Denge:** her kişi, diğerlerinin davranışı sabitken kendisi için en iyi davranışı seçer (efor, özen, kolay iş seçme, yardım, hata gizleme, iş kaydırma); kimse tek başına değiştirmek istemeyene kadar hesap tekrarlanır (Nash dengesi). Sonuç her denemede doğrulanır.
- **Ücret ve maliyet:** ücretler brüttür. İşveren maliyet katsayısını yazarsan maliyet SGK ve işsizlik işveren paylarıyla hesaplanır; yazmazsan sonuç bunun dahil olmadığını söyler.
- **Sonuç:** tek cümlelik özet, ölçütler (primsizle karşılaştırmalı, aylar arası aralıkla), "zor iş kimde?" ve "eşiğe göre nerede duruyorlar?" grafikleri, kişi kişi kim ne yapıyor ve neden.
- **Açıklar:** kolay iş kapma, eşikte durma, eşikten vazgeçme, bedavacılık, hedef yükselmesin diye yavaşlama, hata gizleme, özensizlik, yardımın azalması, tavan duvarı, sıralama priminin yan etkileri, tempo tavanı (İSG), maliyet verimsizliği ve İş Kanunu md. 38 uyarısı. Her biri için "Öneriyi dene": düzeltme uygulanır, önce/sonra karşılaştırılır.
- **Karşılaştır:** en çok dört kural aynı ekip üzerinde yan yana; en dengeli kural ve gerekçesi.
- **Dışa aktarım:** Markdown rapor, kişi tablosu (CSV, Türkçe Excel biçimi), tarif dosyası (JSON; kurallar, ekip, ortam).
- **Gizlilik:** hesap tarayıcıda yapılır; yüklenen döküm cihazdan çıkmaz ve saklanmaz; kurulan kurallar, maliyet katsayısı ve tip sayıları yenilemede kaybolmasın diye bu tarayıcıda (localStorage) saklanır; ölçüm ve çerez yok. Döküm yüklenirken adlar varsayılan olarak takma adla (Kişi 01, 02…) değiştirilir.

Bu sade bir modeldir: insanlar her zaman en iyi tepkiyi vermez (bunun için bir "akılcılık" ayarı var), davranış eğilimleri veriden değil tip varsayılanlarından gelir. Hukuk notları bilgi amaçlıdır, hukuki görüş değildir.

## Klasör yapısı

```
web/                 statik site (Cloudflare Workers ile yayınlanır)
  js/model.js        çalışan tipleri, ortam, kural blokları (varsayılanlar ve gerekçeleri)
  js/kural.js        kural doğrulama, düz okunuş, derleme
  js/denge.js        beklenen ücret (kapalı biçim), fayda, en iyi tepki, Nash dengesi ve doğrulaması, rastgele ay
  js/olcut.js        ölçütler, kişi kişi nedenler, aralıklar
  js/acik.js         açık bulucu, düzeltme yamaları, bulgu metinleri (TR/EN)
  js/kalibre.js      dökümden kişi başına hız ve hata, bugünkü kurala göre ayar
  js/core.js         dene, karşılaştır, öneriyi dene, tek cümlelik özet
  js/rapor.js        Markdown rapor, CSV
  js/worker.js       hesap Web Worker'da (sayfa donmaz)
mcp/server.mjs       aynı çekirdek üzerinde yerel MCP sunucusu (7 araç)
tests/               çekirdek (kuram sonuçları, denge, kalibrasyon) ve MCP testleri
docs/                MCP kurulumu, proje dokümanı (PROJE.md)
```

## Geliştirme

```bash
cd mcp && npm install
npm test             # kuramın bilinen sonuçları, Nash doğrulaması, kalibrasyon, CSV, MCP
npm run web          # http://localhost:8080
```

Ekran testleri (aynı sayı, dil, geçersiz değer, taslak, rastgele işler, telefon düzeni, CSV; Playwright ister):

```bash
node tools/serve.mjs 8097 &
python3 tests/ekran/ekran_testleri.py --adres http://127.0.0.1:8097/ --ayar tests/ekran/ekran.json
```

Claude ile kullanım için: [docs/MCP.md](docs/MCP.md).

## Güvenlik ve gizlilik

CSP `default-src 'self'` (dış kaynak yok, yazı tipleri depoda), güvenlik başlıkları `web/_headers` içinde. Ekrana yazılan her dış değer (kural adı, kişi adı) kaçışlanır; raporda HTML ve Markdown işaretleri etkisizleştirilir. CSV'de `=`, `+`, `-`, `@` ile başlayan metin hücreleri formül olarak çalışmasın diye `'` ile başlar. Döküm en çok 20 MB, açılınca 80 MB ve 2 milyon hücre; tarif dosyası doğrulanarak okunur. MCP sunucusu yalnız izinli klasörlerdeki dosyaları okur ve yalnız yeni bir `.md` dosyası yazar.

## Lisans

Bu proje [PolyForm Shield 1.0.0](LICENSE.md) lisansıyla yayınlanır. Kaynak kodu açıktır, ancak resmi anlamda bir "açık kaynak" lisansı değildir. Hazır kurallar, tip tanımları ve örnek döküm de aynı lisansla kullanılır.

- **Serbest:** Kişiler, okullar ve şirketler kendi işlerinde ücretsiz kullanabilir, değiştirebilir ve kendi bilgisayarlarına ya da sunucularına kurabilir. İzin almak gerekmez.
- **Yazılı izin gerekir:** Yazılımı satmak, adını değiştirip ürün gibi sunmak ya da bununla (ücretsiz olsa bile) rakip bir ürün veya hizmet sunmak.
- **Garanti yok:** Yazılım olduğu gibi sunulur. Bağlayıcı olan İngilizce lisans metnidir.
- Yazı tipleri (Bricolage Grotesque, IBM Plex) kendi lisanslarıyla `web/fonts/` içindedir (SIL OFL). JSZip `web/vendor/` içindedir (MIT).

**Kurum içinde kullanım:** Tarayıcı sürümü sunucu gerektirmez; `web/` klasörünü kurumunuzun iç ağındaki herhangi bir web sunucusunda (IIS, nginx, Apache) yayınlamanız yeterlidir. Hesap ve döküm kullanıcının tarayıcısında kalır. MCP sunucusu her kullanıcının kendi bilgisayarında çalışır ve ağa çıkmaz.

Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: kurulumda yardımcı olabilir, kurumunuza özel kural bloklarını birlikte değerlendirebiliriz. İletişim: iletisim@ysfdurak.com

---

## English

Incentive Lab lets you test a bonus or incentive rule **before you roll it out**. Build the rule from blocks, describe your team or upload a weekly report. Simulated workers respond in their own interest: they grab easy work, stop at thresholds, hold back in team bonuses, slow down so targets do not rise, hide errors. The tool shows where the rule leaks, who carries the load and what it costs; it suggests a fix for each loophole and measures the effect of the fix.

**Live:** https://tesvik.ysfdurak.com/?lang=en

- **Rule blocks:** piece rate, threshold, tiered, team (equal or by contribution), ranking, quality gate, error deduction (from bonus or pay), cap, ratcheting target, audit; lines or difficulty-weighted counting.
- **Team:** five worker types or your own report (person, lines, hours; optional period, errors, hard-work share). Speed and error rate are fitted per person so that the model reproduces today's behaviour under today's rule.
- **Equilibrium:** everyone picks their best response (effort, care, picking easy work, helping, hiding errors, shifting work) until nobody wants to change alone (Nash equilibrium), verified on every run.
- **Loopholes:** cherry-picking, stopping at thresholds, giving up, free riding, ratchet effect, error hiding, carelessness, less helping, cap wall, ranking side effects, pace ceiling (safety), cost inefficiency and a Turkish Labour Law art. 38 note; each with a fix you can try.
- **Compare:** up to four rules on the same team; the most balanced one and why.
- **Privacy:** everything runs in your browser; uploaded data never leaves your device and is not stored; your rules and type counts are kept in this browser (localStorage) so a refresh does not lose them; no analytics, no cookies.
- The same core runs as a local MCP server for Claude: [docs/MCP.md](docs/MCP.md).

### Licence

Released under [PolyForm Shield 1.0.0](LICENSE.md). The source is available, but this is not an OSI "open source" licence. Ready-made rules, type definitions and the sample report are covered by the same licence.

- **Free:** individuals, schools and companies may use it in their own work, change it and run it on their own computers or servers. No permission needed.
- **Needs written permission:** selling it, rebranding it as a product, or providing a product or service that competes with it (even free of charge).
- **No warranty:** provided as is. The English licence text is binding.

**Running it inside your organisation:** the browser version needs no server; publish the `web/` folder on any internal web server (IIS, nginx, Apache). Calculations and uploaded data stay in the user's browser. The MCP server runs on each user's own computer and makes no network calls.

If your organisation uses it, I would be glad to hear from you: I can help with setup and discuss rule blocks for your needs. Contact: contact@ysfdurak.com

## Kurumda kurulum

Tarayıcıda çalışır; kurum ağındaki herhangi bir web sunucusuna (IIS, nginx) kopyalanması yeter, sunucu programı ya da
veritabanı gerekmez. Kurum paketinde kullanım ölçümü yoktur. Adımlar ve BT için "veri nerede, dışarıya ne gider"
tablosu: [KURULUM.md](KURULUM.md) · paketler: [Sürümler](https://github.com/ysfdurak/tesvik-laboratuvari/releases).
Kurumunuzda kullanıyorsanız haber verirseniz sevinirim: iletisim@ysfdurak.com

**Organisation install:** runs in the browser; copy the release package to any internal web server. See
[KURULUM.md](KURULUM.md) (English summary at the end).
