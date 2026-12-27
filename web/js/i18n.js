// Teşvik Laboratuvarı · arayüz metinleri (TR/EN). Kural okunuşu, bulgular ve rapor metinleri çekirdekte durur
// (MCP de aynı metinleri kullanır); burada yalnız ekran metinleri var.
export const LANGS = ['tr', 'en'];
const D = {
  tr: {
    lang: 'English', brand: 'Teşvik Laboratuvarı', title: 'Teşvik Laboratuvarı · Prim kuralını uygulamadan önce dene',
    lead: 'Prim ya da teşvik kuralını kur, ekibini tanımla ya da haftalık dökümünü yükle. Simülasyondaki çalışanlar kurala kendi çıkarlarına göre tepki verir: kolay işi kapar, eşikte durur, ekip priminde geri durur, hatayı gizler. Kuralın nerede delindiğini, kime yük bindiğini ve neye mal olduğunu uygulamadan önce görürsün.',
    giris: 'Örnek: Yıldız Ev & Yaşam, Gebze Ana Dağıtım Merkezi toplama ekibi ({n} kişi), kural "{kural}". Kendi kuralını Kural sekmesinden, ekibini Ekip sekmesinden kur.',
    'foot.mcp': 'Claude ile kullan (MCP)', 'foot.links': 'Bağlantılar', 'sekmeler.ad': 'Bölümler', 'k.blokTur': 'Blok türü', 'foot.kaynak': 'Kaynak kod', 'foot.gizlilik': 'Hesap tarayıcında yapılır; yüklediğin döküm cihazından çıkmaz ve saklanmaz. Kurduğun kurallar ve tip sayıları bu tarayıcıda saklanır. Ölçüm ve çerez yok.', 'foot.lisans': 'PolyForm Shield 1.0.0 · Kişisel, okul ve şirket içi kullanım ücretsiz.',
    tab: { kural: 'Kural', ekip: 'Ekip', sonuc: 'Sonuç', acik: 'Açıklar', kars: 'Karşılaştır' },
    // kural
    'k.kurallar': 'Kurallar', 'k.ekle': '+ Kural', 'k.sil': 'Bu kuralı sil', 'k.ad': 'Kural adı', 'k.sablon': 'Şablondan başla', 'k.sablonSec': 'Şablon seç…', 'k.taban': 'Brüt taban ücret (₺/ay)', 'k.tabanNot': 'Kendi brüt tabanını yaz; örnekteki 30.000 ₺ bir ücret önerisi değildir.', 'k.kat': 'İşveren maliyet katsayısı (isteğe bağlı)', 'k.katNot': 'Boşsa maliyet yalnız brüt ücrettir. SGK ve işsizlik işveren paylarıyla brütün kaç katı ödediğini yaz; indirim yoksa 1,2375. Kendi oranını muhasebeden al.',
    'k.bloklar': 'Kural blokları', 'k.blokEkle': 'Blok ekle', 'k.blokSec': 'Blok türü…', 'k.blokSil': 'Kaldır', 'k.bos': 'Henüz blok yok: herkes taban ücret alır. Aşağıdan blok ekle.',
    'k.okunus': 'Kural ne diyor?', 'k.dene': 'Kuralı dene', 'k.calisiyor': 'Hesaplanıyor…', 'k.hizli': 'Son deneme', 'k.basamak': 'Basamak', 'k.basamakEkle': '+ Basamak', 'k.basamakSil': 'Basamağı sil',
    'k.duzeltildi': 'Geçersiz değer: hesapta {v} kullanılıyor (izin verilen aralığın sınırı).',
    'k.sinir': 'En çok {n} kural.', 'k.tek': '(kuralda bir tane olur)',
    blok: {
      adet: ['Adet primi', 'Eşiği aşan her satıra para.'], esik: ['Eşik primi', 'Eşiğe ulaşana sabit prim.'], kademe: ['Kademeli prim', 'Her basamakta biraz daha.'],
      ekip: ['Ekip primi', 'Ekip toplamına göre havuz.'], siralama: ['Sıralama primi', 'Ayın en iyilerine ödül.'], kalite: ['Kalite kapısı', 'Hata sınırı aşılırsa prim yanar.'],
      hata: ['Hata kesintisi', 'Sayılan her hata için düşülür.'], tavan: ['Tavan', 'Aylık primin üst sınırı.'], hedef: ['Hedef yükseltme', 'Eşik her ay aşılan kadar yükselir.'], denetim: ['Denetim', 'Gizlenen hatayı yakalama oranı.'],
    },
    alan: {
      oran: 'Satır başına (₺)', esik: 'Prim başlangıcı (satır/ay)', 'esik.esik': 'Eşik (satır/ay)', tutar: 'Prim (₺)', 'ekip.oran': 'Aşan satır başına havuza (₺)', 'ekip.esik': 'Kişi başı ortalama eşik',
      paylasim: 'Havuz paylaşımı', esit: 'eşit', katki: 'kendi satır payına göre', pay: 'Ödül alan (ilk %)', sinir: 'Hata sınırı (binde)', etki: 'Sınır aşılırsa', tum: 'prim ödenmez', yarim: 'prim yarıya iner',
      'hata.tutar': 'Hata başına (₺)', kaynak: 'Nereden düşülür', prim: 'primden', ucret: 'ücretten', 'tavan.tutar': 'Aylık en çok prim (₺)', 'hedef.oran': 'Aşılan kısmın eşiğe eklenen payı (%)',
      'denetim.oran': 'Denetlenen hata (%)', carpan: 'Yakalanan gizli hata kaç kat sayılır', olcu: 'Sayım', ham: 'satır', zorluk: 'zorluğa göre (zor satır daha çok)',
    },
    // ekip
    'e.mod': 'Ekibi nasıl tanımlayalım?', 'e.tip': 'Tip sayılarıyla', 'e.dokum': 'Kendi dökümümden', 'e.toplam': 'Toplam {n} kişi', 'e.tipBaslik': 'Tip', 'e.kim': 'Nasıl çalışır', 'e.sayi': 'Kişi',
    tipAd: { hizli: 'Hızlı', titiz: 'Titiz', ortalama: 'Ortalama', bedavaci: 'Bedavacı', yeni: 'Yeni başlayan' },
    tipAcik: { hizli: 'Hızlı, prime çok duyarlı; kolay işe yönelmekten çekinmez.', titiz: 'Yavaş ama çok az hata yapar; yardımsever, dürüst.', ortalama: 'Ekibin çoğu: orta hız, orta duyarlılık.', bedavaci: 'Kimse bakmazsa yavaşlar; ekip priminde geri durur.', yeni: 'Yavaş, hatası çok; belirsizlikten kaçınır.' },
    'e.dosya': 'Haftalık ya da aylık döküm (CSV veya Excel)', 'e.sutunlar': 'Gerekli sütunlar: kişi, satır (adet), saat. İsteğe bağlı: dönem (hafta/ay), hata, zor iş payı.',
    'e.takma': 'Adları takma adla değiştir (Kişi 01, 02…)', 'e.bugun': 'Döküm toplanırken geçerli kural', 'e.primsiz': 'Primsiz (sabit ücret)', 'e.ornek': 'Örnek döküm indir', 'e.yukle': 'Dökümü yükle',
    'e.yazimTr': 'Türkçe (1.250,50)', 'e.yazimEn': 'İngilizce (1,250.50)', 'e.yazimAd': { tr: 'Türkçe', en: 'İngilizce' }, 'e.yazimStil': { tr: 'Türkçe yazımla (1.250,50)', en: 'İngilizce yazımla (1,250.50)' },
    'e.okunanToplam': 'Okunan toplam: {satir} satır, {saat} saat.', 'e.kesinDegil': 'Kesin değil: sayı yazımı seçilmedi ya da sütunda iki yazım karışık.',
    'e.okunuyor': 'Döküm okunuyor ve model ayarlanıyor…', 'e.kalibreOzet': '{n} kişi, {k} kayıt ({donem}) okundu. Model bugünkü davranışı hızda {hiz}, hatada {hata} farkla tutturuyor. Tipler: {tipler}.',
    'e.kalibreNot': 'Hız ve hata oranı dökümden geldi; teşvike duyarlılık, dürüstlük ve yardım eğilimi tip varsayılanıdır. Tipleri aşağıdan değiştirebilirsin. Bugünkü kural prim içeriyorsa hız ile eğilim birbirinden tam ayrılamaz: tip seçimi sonucu etkiler.',
    donem: { gun: 'günlük', hafta: 'haftalık', ay: 'aylık' }, 'e.kaynak': 'Kaynak', 'e.dokumden': 'dökümden', 'e.tipten': 'tip varsayılanı', 'e.hiz': 'Hız (kolay satır/saat)', 'e.hataO': 'Hata (binde)', 'e.ad': 'Kişi',
    uyari: { sayiYazimi: 'Sayı yazımını seç: "{sutun}" sütunu iki anlamlı: "{ornek}" Türkçe yazımla {tr}, İngilizce yazımla {en}. Seçene kadar {yazim} okundu; toplamlar ve hızlar yanlış olabilir.',
      sayiYazimiSecildi: 'Sayı yazımı senin seçiminle: "{sutun}" sütunu {stil} okundu: "{ornek}" = {deger}.',
      karisikYazim: '"{sutun}" sütununda iki yazım karışık: "{a}" ve "{b}". İkisi aynı yazımla doğru okunamaz; toplam kesin değil. Dosyada sütunu tek yazıma çevirip yeniden yükle.',
      okunamayanYazim: '"{sutun}" sütununda {n} hücre sayı olarak okunamadı (örnek: "{a}"); toplama katılmadı.',
      atlanan: '{n} satır (eksik ya da geçersiz değer) atlandı.', hataYok: 'Hata sütunu yok: hata oranları tip varsayılanı.', azVeri: 'Bazı kişilerde çok az veri var (2 dönemden az ya da 20 saatten kısa).' },
    hataKod: { dokumBos: 'Dökümde kullanılabilir satır bulunamadı.', cokKisi: 'En çok 200 kişi yüklenebilir.', eksikSutun: 'Gerekli sütun bulunamadı: {s}.', tooLarge: 'Dosya çok büyük.', xls: 'Eski .xls biçimi okunmuyor; .xlsx ya da CSV olarak kaydet.', protected: 'Dosya şifreli ya da korumalı.', notTable: 'Dosyada tablo bulunamadı.', genel: 'Bir hata oluştu: {m}', bosEkip: 'Ekipte hiç kişi yok.', yamaYok: 'Bu bulgu için hazır düzeltme yok.', tarif: 'Tarif dosyası okunamadı.' },
    sutunAd: { kisi: 'kişi', satir: 'satır', saat: 'saat' },
    'e.ortam': 'Çalışma ortamı', 'o.saat': 'Ayda çalışma saati', 'o.zorPay': 'Zor satır payı (%)', 'o.zorKat': 'Zor satır kaç kat sürer', 'o.isSecimi': 'Çalışan işi havuzdan kendisi seçebiliyor', 'o.kaydirma': 'İş sonraki aya kaydırılabiliyor (satır kapatmayı geciktirmek gibi)',
    'o.dalga': 'Aylık dalgalanma (%)', 'o.akilcilik': 'Akılcılık (0,2–1)', 'o.eMax': 'Tempo tavanı (normalin katı)', 'o.tohum': 'Tohum', 'o.akilcilikNot': '1: herkes tam en iyi tepkiyi verir. Düşükse insanlar alışkanlığından zor ayrılır.',
    'e.param': 'Tip parametreleri (gelişmiş)', par: { v: 'Hız', k: 'Hata ‰', eta: 'Teşvike duyarlılık', e0: 'Alışkanlık eforu', q0: 'Özen', zeta: 'Kolay iş vicdanı', h0: 'Yardım (saat)', dur: 'Dürüstlük', recip: 'Karşılıklılık', risk: 'Riskten kaçınma' },
    // sonuç
    's.yok': 'Henüz deneme yok.', 's.olcutler': 'Ölçütler', 's.primsiz': 'primsiz {v}', 's.aralik': 'aylar arası {a}–{b}', 's.kisiler': 'Kim ne yapıyor?', 's.zorGrafik': 'Zor iş kimde?', 's.zorGrafikAlt': 'Kişinin satırlarındaki zor iş payı. Çizgi: ekip geneli.',
    's.esikGrafik': 'Eşiğe göre nerede duruyorlar?', 's.esikGrafikAlt': 'Her nokta bir kişinin beklenen aylık satırı. Dikey çizgiler kuraldaki eşikler.', 's.primGrafik': 'Kişi başı prim', 's.primGrafikAlt': 'Beklenen aylık prim, büyükten küçüğe.',
    's.ekipGeneli': 'ekip geneli', 's.secici': 'kolay iş seçiyor', 's.secmiyor': 'seçmiyor', 's.rapor': 'Raporu indir (.md)', 's.csv': 'Kişi tablosu (.csv)', 's.tarifKaydet': 'Tarifi kaydet', 's.tarifYukle': 'Tarif yükle',
    's.nash': 'Denge doğrulandı: kimse tek başına davranışını değiştirerek taban ücretin %0,5\'inden fazla kazanamıyor ({tur} turda).', 's.nashYok': 'Denge doğrulanamadı: en büyük tek başına kazanç taban ücretin {k}\'i.', 's.yakinsamadi': 'Hesap {tur} turda yerine oturmadı; sonuçlar son turdur.',
    's.sure': '{n} kişi · {t} ms', 'kpi.cikti': 'Çıktı (iş birimi)', 'kpi.primKisi': 'Kişi başı prim', 'kpi.birimMaliyet': 'İş birimi maliyeti', 'kpi.hata': 'Gerçek hata (binde)', 'kpi.hataAlt': 'sayılan {v}', 'kpi.zor': 'Zor iş yükü', 'kpi.zorAlt': 'en çok yüklenen beşte bir; ekip geneli {v}', 'kpi.yardim': 'Yardım (saat/ay)',
    sut: { ad: 'Kişi', tip: 'Tip', efor: 'Efor', ozen: 'Özen', kolay: 'Kolay iş', zor: 'Zor iş payı', satir: 'Satır', hata: 'Hata (gizli)', prim: 'Prim', neden: 'Neden' },
    ozen: ['özensiz', 'normal', 'özenli'], evet: 'evet', yari: 'kısmen', hayir: '—',
    // açıklar
    'a.yok': 'Bu kuralda belirgin bir açık bulunmadı.', 'a.dene': 'Öneriyi dene', 'a.uygula': 'Kurala uygula', 'a.yeni': 'Yeni kural olarak ekle', 'a.once': 'Şimdi', 'a.sonra': 'Öneriyle', 'a.acikSayisi': 'Açık (yüksek/orta)',
    'a.yamaYok': 'Bu bulgu için hazır düzeltme yok; öneriyi elle uygula.', onem: { yuksek: 'Yüksek', orta: 'Orta', dusuk: 'Düşük' }, 'a.uygulandi': 'Öneri kurala eklendi.', 'a.eklendi': 'Öneri yeni kural olarak eklendi.',
    // karşılaştır
    'c.baslik': 'Kuralları aynı ekip üzerinde yan yana çalıştır', 'c.calistir': 'Karşılaştır', 'c.primsiz': 'Primsiz', 'c.enDengeli': 'En dengeli: {ad}.', 'c.not': 'Dengeli sıra: çıktı (↑), iş birimi maliyeti (↓), gerçek hata (↓), zor iş yükü (↓), emek-kazanç uyumu (↑) ve yüksek önemli açık sayısı (↓) birlikte değerlendirilir.', 'c.rapor': 'Karşılaştırma raporu (.md)', 'c.yuksek': 'Yüksek önemde açık', 'c.tek': 'Karşılaştırmak için en az iki kural ekle (Kural sekmesi, "+ Kural").',
    olcut: { cikti: 'Çıktı (iş birimi)', primKisi: 'Kişi başı prim (ay)', birimMaliyet: 'İş birimi maliyeti', hataGercek: 'Gerçek hata (binde)', hataSayilan: 'Sayılan hata (binde)', zorYogunluk: 'Zor iş yükü', gini: 'Ücret eşitsizliği (Gini)', yardim: 'Yardım (saat/ay)', emekUyum: 'Emek-kazanç uyumu', eforOrt: 'Ortalama efor' },
  },
  en: {
    lang: 'Türkçe', brand: 'Incentive Lab', title: 'Incentive Lab · Test a bonus rule before you roll it out',
    lead: 'Build a bonus or incentive rule, describe your team or upload a weekly report. Simulated workers respond to the rule in their own interest: they grab easy work, stop at thresholds, hold back in team bonuses, hide errors. See where the rule leaks, who carries the load and what it costs before you roll it out.',
    giris: 'Example: the Yildiz Home & Living picking team at Gebze Main Distribution Centre ({n} people), rule "{kural}". Build your own rule on the Rule tab and your team on the Team tab.',
    'foot.mcp': 'Use with Claude (MCP)', 'foot.links': 'Links', 'sekmeler.ad': 'Sections', 'k.blokTur': 'Block type', 'foot.kaynak': 'Source code', 'foot.gizlilik': 'Everything runs in your browser; uploaded data never leaves your device and is not stored. Your rules and type counts are kept in this browser. No analytics, no cookies.', 'foot.lisans': 'PolyForm Shield 1.0.0 · Free for personal, school and in-house company use.',
    tab: { kural: 'Rule', ekip: 'Team', sonuc: 'Result', acik: 'Loopholes', kars: 'Compare' },
    'k.kurallar': 'Rules', 'k.ekle': '+ Rule', 'k.sil': 'Delete this rule', 'k.ad': 'Rule name', 'k.sablon': 'Start from a template', 'k.sablonSec': 'Pick a template…', 'k.taban': 'Gross base pay (₺/month)', 'k.tabanNot': 'Enter your own gross base pay; the ₺30,000 in the example is not a pay recommendation.', 'k.kat': 'Employer cost factor (optional)', 'k.katNot': 'If empty, cost is gross pay only. Enter how many times gross pay you pay in total with the employer\'s social security and unemployment shares; 1.2375 in Türkiye without any discount. Ask your accountant for your own rate.',
    'k.bloklar': 'Rule blocks', 'k.blokEkle': 'Add block', 'k.blokSec': 'Block type…', 'k.blokSil': 'Remove', 'k.bos': 'No blocks yet: everyone gets base pay. Add a block below.',
    'k.okunus': 'What does the rule say?', 'k.dene': 'Test the rule', 'k.calisiyor': 'Calculating…', 'k.hizli': 'Last run', 'k.basamak': 'Step', 'k.basamakEkle': '+ Step', 'k.basamakSil': 'Delete step',
    'k.duzeltildi': 'Invalid value: the calculation uses {v} (limit of the allowed range).',
    'k.sinir': 'At most {n} rules.', 'k.tek': '(one per rule)',
    blok: {
      adet: ['Piece rate', 'Money for every line above a threshold.'], esik: ['Threshold bonus', 'Fixed bonus for reaching it.'], kademe: ['Tiered bonus', 'A bit more at each step.'],
      ekip: ['Team bonus', 'A pool based on the team total.'], siralama: ['Ranking bonus', 'Reward for the month\'s best.'], kalite: ['Quality gate', 'Bonus lost above an error limit.'],
      hata: ['Error deduction', 'Taken off per counted error.'], tavan: ['Cap', 'Upper limit of the monthly bonus.'], hedef: ['Ratcheting target', 'The threshold rises with what you exceed.'], denetim: ['Audit', 'Chance of catching a hidden error.'],
    },
    alan: {
      oran: 'Per line (₺)', esik: 'Bonus starts at (lines/month)', 'esik.esik': 'Threshold (lines/month)', tutar: 'Bonus (₺)', 'ekip.oran': 'Into the pool per extra line (₺)', 'ekip.esik': 'Average threshold per person',
      paylasim: 'Pool sharing', esit: 'equally', katki: 'by own share of lines', pay: 'Winners (top %)', sinir: 'Error limit (per 1,000)', etki: 'Above the limit', tum: 'no bonus', yarim: 'bonus halved',
      'hata.tutar': 'Per error (₺)', kaynak: 'Taken from', prim: 'the bonus', ucret: 'pay', 'tavan.tutar': 'Monthly bonus at most (₺)', 'hedef.oran': 'Share of the excess added to the threshold (%)',
      'denetim.oran': 'Errors audited (%)', carpan: 'A caught hidden error counts × times', olcu: 'Counting', ham: 'lines', zorluk: 'by difficulty (hard lines count more)',
    },
    'e.mod': 'How should we describe the team?', 'e.tip': 'By type counts', 'e.dokum': 'From my own report', 'e.toplam': '{n} people in total', 'e.tipBaslik': 'Type', 'e.kim': 'How they work', 'e.sayi': 'People',
    tipAd: { hizli: 'Fast', titiz: 'Meticulous', ortalama: 'Average', bedavaci: 'Free rider', yeni: 'Newcomer' },
    tipAcik: { hizli: 'Fast and very responsive to bonuses; happy to go for easy work.', titiz: 'Slow but makes very few errors; helpful and honest.', ortalama: 'Most of the team: medium speed and responsiveness.', bedavaci: 'Slows down when nobody watches; holds back in team bonuses.', yeni: 'Slow, many errors; avoids uncertainty.' },
    'e.dosya': 'Weekly or monthly report (CSV or Excel)', 'e.sutunlar': 'Required columns: person, lines (units), hours. Optional: period (week/month), errors, hard-work share.',
    'e.takma': 'Replace names with aliases (Person 01, 02…)', 'e.bugun': 'Rule in force when the data was collected', 'e.primsiz': 'No bonus (fixed pay)', 'e.ornek': 'Download a sample report', 'e.yukle': 'Upload report',
    'e.yazimTr': 'Turkish (1.250,50)', 'e.yazimEn': 'English (1,250.50)', 'e.yazimAd': { tr: 'Turkish', en: 'English' }, 'e.yazimStil': { tr: 'in Turkish format (1.250,50)', en: 'in English format (1,250.50)' },
    'e.okunanToplam': 'Total read: {satir} lines, {saat} hours.', 'e.kesinDegil': 'Not certain: the number format has not been chosen or the column mixes two formats.',
    'e.okunuyor': 'Reading the report and fitting the model…', 'e.kalibreOzet': 'Read {n} people, {k} records ({donem}). The model reproduces today\'s behaviour within {hiz} on speed and {hata} on errors. Types: {tipler}.',
    'e.kalibreNot': 'Speed and error rate come from the report; responsiveness, honesty and helping are type defaults. You can change types below. If today\'s rule already pays a bonus, speed and responsiveness cannot be fully separated: the type choice affects the result.',
    donem: { gun: 'daily', hafta: 'weekly', ay: 'monthly' }, 'e.kaynak': 'Source', 'e.dokumden': 'from report', 'e.tipten': 'type default', 'e.hiz': 'Speed (easy lines/hour)', 'e.hataO': 'Errors (per 1,000)', 'e.ad': 'Person',
    uyari: { sayiYazimi: 'Choose the number format: column "{sutun}" is ambiguous: "{ornek}" is {tr} in Turkish format and {en} in English format. Until you choose, it is read in {yazim} format; totals and speeds may be wrong.',
      sayiYazimiSecildi: 'Number format you chose: column "{sutun}" was read {stil}: "{ornek}" = {deger}.',
      karisikYazim: 'Column "{sutun}" mixes two number formats: "{a}" and "{b}". Both cannot be right in one format; the total is not certain. Convert the column to one format in the file and load it again.',
      okunamayanYazim: 'Column "{sutun}": {n} cell(s) could not be read as a number (example: "{a}"); not included in the total.',
      atlanan: '{n} rows (missing or invalid values) skipped.', hataYok: 'No error column: error rates are type defaults.', azVeri: 'Some people have very little data (fewer than 2 periods or under 20 hours).' },
    hataKod: { dokumBos: 'No usable rows found in the report.', cokKisi: 'At most 200 people can be loaded.', eksikSutun: 'Required column not found: {s}.', tooLarge: 'File too large.', xls: 'Old .xls is not supported; save as .xlsx or CSV.', protected: 'The file is encrypted or protected.', notTable: 'No table found in the file.', genel: 'Something went wrong: {m}', bosEkip: 'The team has nobody in it.', yamaYok: 'No ready fix for this finding.', tarif: 'Could not read the recipe file.' },
    sutunAd: { kisi: 'person', satir: 'lines', saat: 'hours' },
    'e.ortam': 'Work environment', 'o.saat': 'Working hours per month', 'o.zorPay': 'Share of hard lines (%)', 'o.zorKat': 'A hard line takes × as long', 'o.isSecimi': 'Workers pick their own work from a pool', 'o.kaydirma': 'Work can be shifted to next month (e.g. closing lines late)',
    'o.dalga': 'Monthly fluctuation (%)', 'o.akilcilik': 'Rationality (0.2–1)', 'o.eMax': 'Pace ceiling (× normal)', 'o.tohum': 'Seed', 'o.akilcilikNot': '1: everyone gives the best response. Lower: people stick to their habits.',
    'e.param': 'Type parameters (advanced)', par: { v: 'Speed', k: 'Errors ‰', eta: 'Responsiveness', e0: 'Habit effort', q0: 'Care', zeta: 'Easy-work conscience', h0: 'Helping (h)', dur: 'Honesty', recip: 'Reciprocity', risk: 'Risk aversion' },
    's.yok': 'No run yet.', 's.olcutler': 'Measures', 's.primsiz': 'no bonus {v}', 's.aralik': 'across months {a}–{b}', 's.kisiler': 'Who does what?', 's.zorGrafik': 'Who does the hard work?', 's.zorGrafikAlt': 'Share of hard lines in each person\'s work. Line: team-wide.',
    's.esikGrafik': 'Where do people stop relative to thresholds?', 's.esikGrafikAlt': 'Each dot is a person\'s expected monthly lines. Vertical lines are the rule\'s thresholds.', 's.primGrafik': 'Bonus per person', 's.primGrafikAlt': 'Expected monthly bonus, largest first.',
    's.ekipGeneli': 'team-wide', 's.secici': 'picks easy work', 's.secmiyor': 'does not', 's.rapor': 'Download report (.md)', 's.csv': 'People table (.csv)', 's.tarifKaydet': 'Save recipe', 's.tarifYukle': 'Load recipe',
    's.nash': 'Equilibrium verified: nobody can gain more than 0.5% of base pay by changing their behaviour alone ({tur} rounds).', 's.nashYok': 'Equilibrium not verified: the largest single gain is {k} of base pay.', 's.yakinsamadi': 'The calculation did not settle in {tur} rounds; results show the last round.',
    's.sure': '{n} people · {t} ms', 'kpi.cikti': 'Output (work units)', 'kpi.primKisi': 'Bonus per person', 'kpi.birimMaliyet': 'Cost per work unit', 'kpi.hata': 'Real errors (per 1,000)', 'kpi.hataAlt': 'counted {v}', 'kpi.zor': 'Hard-work load', 'kpi.zorAlt': 'most loaded fifth; team-wide {v}', 'kpi.yardim': 'Helping (hours/month)',
    sut: { ad: 'Person', tip: 'Type', efor: 'Effort', ozen: 'Care', kolay: 'Easy work', zor: 'Hard share', satir: 'Lines', hata: 'Errors (hidden)', prim: 'Bonus', neden: 'Why' },
    ozen: ['careless', 'normal', 'careful'], evet: 'yes', yari: 'partly', hayir: '—',
    'a.yok': 'No clear loophole in this rule.', 'a.dene': 'Try the suggestion', 'a.uygula': 'Apply to the rule', 'a.yeni': 'Add as a new rule', 'a.once': 'Now', 'a.sonra': 'With suggestion', 'a.acikSayisi': 'Loopholes (high/medium)',
    'a.yamaYok': 'No ready fix for this finding; apply the suggestion by hand.', onem: { yuksek: 'High', orta: 'Medium', dusuk: 'Low' }, 'a.uygulandi': 'Suggestion applied to the rule.', 'a.eklendi': 'Suggestion added as a new rule.',
    'c.baslik': 'Run the rules side by side on the same team', 'c.calistir': 'Compare', 'c.primsiz': 'No bonus', 'c.enDengeli': 'Most balanced: {ad}.', 'c.not': 'Balanced ranking: output (↑), cost per work unit (↓), real errors (↓), hard-work load (↓), effort-pay alignment (↑) and high-severity loopholes (↓) taken together.', 'c.rapor': 'Comparison report (.md)', 'c.yuksek': 'High-severity loopholes', 'c.tek': 'Add at least two rules to compare (Rule tab, "+ Rule").',
    olcut: { cikti: 'Output (work units)', primKisi: 'Bonus per person (month)', birimMaliyet: 'Cost per work unit', hataGercek: 'Real errors (per 1,000)', hataSayilan: 'Counted errors (per 1,000)', zorYogunluk: 'Hard-work load', gini: 'Pay inequality (Gini)', yardim: 'Helping (hours/month)', emekUyum: 'Effort-pay alignment', eforOrt: 'Average effort' },
  },
};
export const DICT = D;
export function t(lang, key, p = {}) {
  const parts = key.split('.');
  let v = D[lang] && D[lang][key];
  if (v == null) { v = D[lang]; for (const k of parts) v = v && v[k]; }
  if (v == null) { v = D.tr[key]; if (v == null) { v = D.tr; for (const k of parts) v = v && v[k]; } }
  if (typeof v !== 'string') return v == null ? key : v;
  return v.replace(/\{(\w+)\}/g, (_, k) => p[k] != null ? p[k] : '');
}
