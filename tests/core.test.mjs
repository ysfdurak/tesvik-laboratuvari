// Teşvik Laboratuvarı çekirdek testleri: kuramın bilinen sonuçları, denge doğrulaması, beklenen = gerçekleşen,
// tekrar üretilebilirlik, kalibrasyon, hukuk uyarısı, kural doğrulama, Türkçe ekler, rapor güvenliği ve hız.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calistir, karsilastir, dene } from '../web/js/core.js';
import { denge, dogrula, gerceklesme, baglam, beklenen } from '../web/js/denge.js';
import { ekipKur, ortamDuzelt } from '../web/js/ekip.js';
import { sablon, SABLON_SIRA } from '../web/js/sablon.js';
import { kuralDuzelt, okunus } from '../web/js/kural.js';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { kuralRaporu, kisiCsv } from '../web/js/rapor.js';
import { ek } from '../web/js/tr.js';
import { OZEN } from '../web/js/model.js';
import { Rng } from '../web/js/rng.js';

const sadece = (tip, n) => ({ tipler: { hizli: 0, titiz: 0, ortalama: 0, bedavaci: 0, yeni: 0, [tip]: n } });
const ADET = { taban: 30000, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000, olcu: 'ham' }] };
const EKIP = { taban: 30000, bloklar: [{ tur: 'ekip', oran: 0.3, esik: 10000, paylasim: 'esit', olcu: 'ham' }] };

test('bedavacılık: ekip priminde kişi başı efor bireysel primden düşük, ekip büyüdükçe daha da düşük', () => {
  const ef = (k, n) => calistir({ kural: k, ekip: sadece('ortalama', n), ortam: { isSecimi: false } }).S.M.eforOrt;
  const bireysel = ef(ADET, 20), ekip4 = ef(EKIP, 4), ekip20 = ef(EKIP, 20);
  assert.ok(bireysel > ekip4 + 0.025, `bireysel ${bireysel} ekip4 ${ekip4}`);
  assert.ok(ekip4 > ekip20, `ekip4 ${ekip4} ekip20 ${ekip20}`);
  const r = calistir({ kural: EKIP, ortam: { isSecimi: false } });
  assert.ok(r.bulgular.some(b => b.kod === 'bedavacilik'));
});

test('eşik primi: çıktı eşiğin hemen üstünde kümelenir, eşiği geçen daha fazlasını yapmaz', () => {
  const kural = { taban: 30000, bloklar: [{ tur: 'esik', esik: 13000, tutar: 3000, olcu: 'ham' }] };
  const r = calistir({ kural, ekip: sadece('ortalama', 20), ortam: { isSecimi: false, dalga: 0.03 } });
  const Q = r.S.K.map(k => k.L), gecen = Q.filter(q => q >= 13000);
  assert.ok(gecen.length >= 10, `geçen ${gecen.length}`);
  assert.ok(gecen.every(q => q <= 13000 * 1.1), 'geçenler eşiğin %10 üstünü aşmıyor: ' + gecen.map(Math.round));
  assert.ok(r.bulgular.some(b => b.kod === 'esikKumelenme'), 'kümelenme bulgusu');
  const adet = calistir({ kural: { taban: 30000, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000 }] }, ekip: sadece('ortalama', 20), ortam: { isSecimi: false, dalga: 0.03 } });
  const yayilim = a => Math.max(...a) / Math.min(...a);
  assert.ok(yayilim(gecen) < yayilim(adet.S.K.map(k => k.L)), 'eşikte çıktılar adet primine göre daha sıkışık');
});

test('kolay iş seçimi: satır sayan primde hızlı zor işten kaçar, titize biner; zorluk ağırlığı farkı kapatır', () => {
  const ham = calistir({ kural: ADET }), F = ham.ortam.zorPay;
  const f = (r, tip) => r.S.K.filter(k => k.tip === tip).reduce((t, k) => t + k.f, 0) / r.S.K.filter(k => k.tip === tip).length;
  assert.ok(f(ham, 'hizli') < F - 0.03 && f(ham, 'titiz') > F + 0.1, `hızlı ${f(ham, 'hizli')} titiz ${f(ham, 'titiz')}`);
  const zor = calistir({ kural: { ...ADET, bloklar: [{ ...ADET.bloklar[0], olcu: 'zorluk', esik: 12400, oran: 0.24 }] } });
  for (const k of zor.S.K) assert.ok(Math.abs(k.f - F) < 0.005, `${k.ad} ${k.f}`);
  const sistem = calistir({ kural: ADET, ortam: { isSecimi: false } });
  for (const k of sistem.S.K) assert.ok(Math.abs(k.f - F) < 0.005);
});

test('hedef yükseltme: oran arttıkça hızlıların bu ayki eforu düşer', () => {
  const ef = oran => { const r = calistir({ kural: { ...ADET, bloklar: [...ADET.bloklar, { tur: 'hedef', oran }] }, ekip: sadece('hizli', 10), ortam: { isSecimi: false } }); return r.S.M.eforOrt; };
  const e0 = ef(0), e5 = ef(0.5), e10 = ef(1);
  assert.ok(e0 >= e5 && e5 >= e10 && e0 > e10 + 0.02, `${e0} ${e5} ${e10}`);
});

test('hata gizleme: ceza arttıkça gizleme artar, denetim arttıkça azalır', () => {
  const gizli = (tutar, oran) => calistir({ kural: { taban: 30000, bloklar: [{ tur: 'adet', oran: 0.3, esik: 10000 }, { tur: 'hata', tutar, kaynak: 'ucret' }, { tur: 'denetim', oran, carpan: 2 }] } }).S.M.gizliPay;
  const az = gizli(20, 0.1), cok = gizli(120, 0.1), denetimli = gizli(120, 0.6);
  assert.ok(cok > az, `ceza 20: ${az}, ceza 120: ${cok}`);
  assert.ok(denetimli < cok, `denetim 0,1: ${cok}, 0,6: ${denetimli}`);
});

test('denge: tüm hazır kurallarda yakınsar ve Nash doğrulamasından geçer; beklenen ücret gerçekleşmeyle tutar', () => {
  const K = ekipKur({}, 1), O = ortamDuzelt({});
  for (const s of SABLON_SIRA) {
    const D = denge(K, sablon(s), O), N = dogrula(D);
    assert.ok(D.yakinsadi, s + ' yakınsadı');
    assert.ok(N.nash, `${s}: en büyük kazanç ${N.enBuyukKazanc}`);
    const bek = K.reduce((t, p, i) => t + beklenen(p, D.X[i], baglam(i, K, D.X, D.P, D.c, O, D.kappa)).mean, 0);
    let gerc = 0; for (let s2 = 1; s2 <= 300; s2++) gerc += gerceklesme(D, s2).ucret.reduce((t, u) => t + u.toplam, 0);
    gerc /= 300;
    assert.ok(Math.abs(gerc / bek - 1) < 0.005, `${s}: beklenen ${bek} gerçekleşen ${gerc}`);
  }
});

test('tekrar üretilebilirlik: aynı girdi aynı sonucu, farklı tohum farklı ekibi verir', () => {
  const g = { kural: sablon('dengeli'), tohum: 7 };
  const a = calistir(g), b = calistir(g);
  delete a.sure; delete b.sure;
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.notEqual(JSON.stringify(calistir({ ...g, tohum: 8 }).kisiler), JSON.stringify(a.kisiler));
});

test('kalibrasyon: primsiz dökümden etkin hız ve hata ±%10 içinde; primli dökümde bugünkü davranış tutturulur', () => {
  const uret = (kural, hafta) => {
    const K = ekipKur({}, 7), D = denge(K, kural, ortamDuzelt({})), rng = new Rng(5), rows = [['Personel', 'Hafta', 'Toplanan satır', 'Hata', 'Çalışma saati', 'Zor satır payı']];
    K.forEach((p, i) => { const pr = D.P[i], x = D.X[i]; for (let w = 1; w <= hafta; w++) { const u = 1 + 0.12 * rng.normal(); rows.push([p.ad, 'H' + w, Math.round(pr.L / 4 * u), rng.poisson(pr.E / 4 * u * (1 - x.g + x.g * D.c.aud)), (pr.T / 4).toFixed(1).replace('.', ','), Math.round(pr.f * 100) + '%']); } });
    return { K, rows };
  };
  const vE = p => p.v * p.e0 * OZEN[p.q0].hiz, kE = p => p.k * OZEN[p.q0].hata;
  const { K, rows } = uret({ bloklar: [] }, 26);
  const ok = dokumOku(rows);
  assert.deepEqual(Object.keys(ok.sutunlar).sort(), ['donem', 'hata', 'kisi', 'saat', 'satir', 'zor']);
  const c = kalibreEt(ok, { kural: { bloklar: [] }, takmaAd: false });
  const ort = f => c.kisiler.reduce((t, q, i) => t + Math.abs(f(q) / f(K[i]) - 1), 0) / K.length;
  assert.ok(ort(vE) < 0.1, 'hız ' + ort(vE)); assert.ok(ort(kE) < 0.1, 'hata ' + ort(kE));
  assert.ok(Math.abs(c.ortam.zorPay - 0.3) < 0.01);
  const p = uret(ADET, 12), c2 = kalibreEt(dokumOku(p.rows), { kural: ADET });
  assert.ok(c2.rapor.uyum.hiz < 0.02, 'primli döküm hız uyumu ' + c2.rapor.uyum.hiz);
  assert.match(c2.kisiler[0].ad, /^Kişi 01$/, 'takma ad varsayılan');
  assert.throws(() => kalibreEt({ kayitlar: [] }), e => e.code === 'dokumBos');
  assert.deepEqual(dokumOku([['a', 'b'], [1, 2]]).eksik, ['kisi', 'satir', 'saat']);
});

test('hukuk: ücretten kesinti md. 38 uyarısı verir, primden kesinti vermez', () => {
  const r = calistir({ kural: sablon('cezali') });
  const b = r.bulgular.find(x => x.kod === 'md38'); assert.ok(b && b.onem === 'yuksek');
  assert.equal(b.veri.sinir, 2000);
  const d = dene({ kural: sablon('cezali') }, 'md38');
  assert.ok(!d.sonra.bulgular.some(x => x.kod === 'md38'));
  assert.ok(d.sonra.S.K.every(k => k.kesinti === 0));
});

test('açık bulucu: düzeltmeler hedeflediği sorunu giderir', () => {
  const kolay = dene({ kural: sablon('adet') }, 'kolayIs');
  assert.ok(kolay.sonra.S.M.zorYogunluk < kolay.once.S.M.zorYogunluk - 0.2);
  assert.ok(Math.abs(kolay.sonra.S.M.primKisi / kolay.once.S.M.primKisi - 1) < 0.25, 'prim bütçesi kabaca korunur');
  const hedef = dene({ kural: sablon('hedefli') }, 'hedef');
  assert.ok(hedef.sonra.S.M.eforOrt > hedef.once.S.M.eforOrt);
  const gizle = dene({ kural: sablon('cezali') }, 'gizleme');
  assert.ok(gizle.sonra.S.M.gizliPay < gizle.once.S.M.gizliPay);
});

test('kural doğrulama: bilinmeyen blok atılır, tek blok bir kez kalır, değerler aralığa çekilir, kademe sıralanır', () => {
  const k = kuralDuzelt({ ad: 'x'.repeat(90), taban: -5, bloklar: [{ tur: 'yok' }, { tur: 'tavan', tutar: 1 }, { tur: 'tavan', tutar: 2 }, { tur: 'adet', oran: 99999, olcu: 'xx' },
    { tur: 'kademe', basamaklar: [{ esik: 15000, tutar: 1000 }, { esik: 11000, tutar: 3000 }] }, { tur: 'siralama', pay: 5 }] });
  assert.equal(k.ad.length, 60); assert.equal(k.taban, 0);
  assert.deepEqual(k.bloklar.map(b => b.tur), ['tavan', 'adet', 'kademe', 'siralama']);
  assert.equal(k.bloklar[1].oran, 1000); assert.equal(k.bloklar[1].olcu, 'ham'); assert.equal(k.bloklar[3].pay, 0.9);
  assert.deepEqual(k.bloklar[2].basamaklar, [{ esik: 11000, tutar: 3000 }, { esik: 15000, tutar: 3000 }]);
  assert.deepEqual(okunus(sablon('siralama'), 'tr').slice(1), ["Ayın en çok satır yapan %20'sine 5.000 ₺."]);
});

test('Türkçe ekler sayının okunuşuna ve ada göre', () => {
  const t = [['%40', 'iyelik', "%40'ı"], ['%50', 'iyelik', "%50'si"], ['%3', 'iyelik', "%3'ü"], ['%30', 'iyelik', "%30'u"], ['6', 'belirtme', "6'yı"], ['Mustafa', 'ilgi', "Mustafa'nın"], ['Yusuf', 'ilgi', "Yusuf'un"], ['Emre', 'yonelme', "Emre'ye"], ['Mehmet', 'yonelme', "Mehmet'e"], ['%20', 'iyelikYonelme', "%20'sine"]];
  for (const [x, k, e] of t) assert.equal(ek(x, k), e);
});

test('rapor ve CSV: adlar kaçışlanır, formül hücresi çalışmaz', () => {
  const r = calistir({ kural: { ...ADET, ad: '<img src=x onerror=alert(1)> | # başlık' }, ekip: { kisiler: [{ ad: '=HYPERLINK("http://x")', tip: 'hizli' }, { ad: '**kalın**', tip: 'titiz' }, { ad: 'Ali', tip: 'ortalama' }] } });
  const md = kuralRaporu(r, 'tr');
  assert.ok(!md.includes('<img'), 'HTML kaçışlanır'); assert.ok(md.includes('\\*\\*kalın\\*\\*'));
  const csv = kisiCsv(r, 'tr');
  assert.ok(csv.startsWith('﻿Kişi;'));
  assert.match(csv, /\n"'=HYPERLINK\(""http:\/\/x""\)";/);
});

test('CSV: eksi ve rakamla başlayan formül de çalışmaz (DDE: -2+3+cmd|...), gerçek sayı aynen kalır', () => {
  const r = calistir({ kural: ADET, ekip: { kisiler: [{ ad: "-2+3+cmd|' /C calc'!A0", tip: 'hizli' }, { ad: '-5', tip: 'titiz' }, { ad: '+1+1', tip: 'ortalama' }] } });
  const satirlar = kisiCsv(r, 'tr').split('\r\n').slice(1).map(l => l.split(';')[0]);
  assert.ok(satirlar.includes("'-2+3+cmd|' /C calc'!A0"), satirlar.join(' | '));
  assert.ok(satirlar.includes("'+1+1") && satirlar.includes('-5'), satirlar.join(' | '));
});

test('hız: 60 kişi, 4 kural, 20 rastgele ay 3 saniyenin altında', () => {
  const t0 = performance.now();
  const k = karsilastir({ kurallar: ['adet', 'esik', 'ekip', 'dengeli'].map(s => sablon(s)), ekip: { tipler: { hizli: 12, titiz: 9, ortalama: 24, bedavaci: 9, yeni: 6 } }, gerceklesme: 20 });
  const ms = performance.now() - t0;
  assert.equal(k.sonuclar.length, 4); assert.equal(k.sonuclar[0].kisiler.length, 60);
  assert.ok(ms < 3000, `${Math.round(ms)} ms`);
});

test('GH-032 varsayım duyarlılığı: senaryolar, aralık ve "sağlam mı" kararı', async () => {
  const { duyarlilik, DUYARLILIK_SENARYOLARI } = await import('../web/js/core.js');
  const { sablon } = await import('../web/js/sablon.js');
  const r = duyarlilik({ kural: sablon('adet'), tohum: 3, gerceklesme: 4 });
  assert.equal(r.senaryolar.length, DUYARLILIK_SENARYOLARI.length);
  for (const k of ['cikti', 'birimMaliyet', 'hataGercek']) assert.ok(r.aralik[k].en <= r.aralik[k].ust);
  assert.equal(typeof r.saglam, 'boolean');
  // Duyarlılık yükselince (eta ×1,5) prim etkisi büyür ya da aynı kalır; asla tersine dönmez.
  const t = r.senaryolar.find((x) => x.ad === 'temel').degisim.cikti, y = r.senaryolar.find((x) => x.ad === 'duyarlilikYuksek').degisim.cikti;
  assert.ok(y >= t - 0.02, `eta ×1,5 çıktı değişimi ${y} < temel ${t}`);
});

test('gerçek ölçü: tam adet priminin teşvik etkisi yayımlanmış ölçümün mertebesinde', () => {
  // Lazear, NBER 5672 (Safelite, saat ücretinden adet primine): verim artışı neyin sabit tutulduğuna göre %20-36 (AER 2000: işçi başına %44, giren çıkan dahil).
  // Model kimsenin işe girip çıkmasını hesaplamaz; bu yüzden yalnız alt uçla, geniş bir bantla karşılaştırılır.
  const oran = (p) => { const r = calistir({ kural: { taban: 30000, bloklar: [{ tur: 'adet', oran: p, esik: 0, olcu: 'ham' }] }, ortam: { isSecimi: false } }); return r.S.M.cikti / r.B.M.cikti - 1; };
  const hafif = oran(0.3), orta = oran(0.5);
  assert.ok(hafif > 0.08 && hafif < 0.25, `0,30 ₺: ${hafif}`);
  assert.ok(orta > 0.2 && orta < 0.36, `0,50 ₺: ${orta}`);
});

// Örnek ekip arayüzün diliyle kurulur: İngilizce ekranda Türkçe kişi adı kalmaz, sayılar değişmez.
test('örnek ekip İngilizcede İngilizce adlarla kurulur, parametreler aynıdır', async () => {
  const { ADLAR, ADLAR_EN } = await import('../web/js/model.js');
  assert.equal(ADLAR_EN.length, ADLAR.length);
  assert.equal(new Set(ADLAR_EN).size, ADLAR_EN.length);
  const tr = ekipKur({ tipler: { hizli: 70 } }, 3), en = ekipKur({ tipler: { hizli: 70 }, dil: 'en' }, 3);
  assert.equal(tr[0].ad, 'Ali'); assert.equal(en[0].ad, 'Chris'); assert.equal(en[60].ad, 'Chris 2');
  assert.deepEqual(en.map(({ ad, ...k }) => k), tr.map(({ ad, ...k }) => k));
});

test('kapalı formül: en iyi efor kuramın denklemiyle aynı; eşit bölüşülen ekip priminde teşvik 1/n', () => {
  // Doğrusal prim + karesel çaba maliyeti: e* = e0 + η·w·L1·(1 − ½·risk·σ) / taban (Holmström-Milgrom türü sözleşme, modelin ½·risk·sd biçimiyle).
  // Eşit bölüşümde her ek satırın 1/n'i kişiye kalır (Holmström 1982). Karşılıklılık kapalı: kuram yalnız kendi çıkarına bakan kişiyi anlatır.
  const ortam = ortamDuzelt({ isSecimi: false, akilcilik: 1 });
  for (const n of [1, 2, 5, 10, 20]) for (const w of [0.2, 0.3, 0.5]) for (const tur of ['adet', 'ekip']) {
    const kisiler = ekipKur(sadece('ortalama', n), 1).map(p => ({ ...p, recip: 0 }));
    const D = denge(kisiler, kuralDuzelt({ taban: 30000, bloklar: [{ tur, oran: w, esik: 0, olcu: 'ham', ...(tur === 'ekip' ? { paylasim: 'esit' } : {}) }] }), ortam, { tohum: 1 });
    kisiler.forEach((p, i) => {
      const L1 = D.P[i].L / D.X[i].e, bek = p.e0 + p.eta * w * L1 * (1 - 0.5 * p.risk * ortam.dalga) / 30000 / (tur === 'ekip' ? n : 1);
      assert.ok(Math.abs(D.X[i].e - bek) <= 0.02, `${tur} n=${n} w=${w}: model ${D.X[i].e}, formül ${bek.toFixed(3)}`);   // efor adımı 0,025
    });
  }
});
