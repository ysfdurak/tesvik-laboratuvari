// 24 Aralık 2026 denetimi. TSV-02: ücretin brüt olduğu ve işverene maliyeti yazmıyordu. TSV-03 MCP testindedir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calistir, dene, ozetCumle, degisim } from '../web/js/core.js';
import { ortamDuzelt } from '../web/js/ekip.js';
import { okunus } from '../web/js/kural.js';
import { sablon } from '../web/js/sablon.js';
import { ASGARI_BRUT, SURUM } from '../web/js/model.js';
import { kuralRaporu, asgariNotu, maliyetNotu } from '../web/js/rapor.js';
import { t } from '../web/js/i18n.js';

const R = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('TSV-02: ücretin brüt olduğu formda, kuralın okunuşunda ve özette yazar', () => {
  assert.match(t('tr', 'k.taban'), /^Brüt/); assert.match(t('en', 'k.taban'), /^Gross/);
  assert.match(R('web/index.html'), /data-i18n="k\.taban">Brüt taban ücret/);
  assert.match(okunus(sablon('adet')).join(' '), /Brüt taban ücret ayda 30\.000 ₺/); assert.match(okunus(sablon('adet', 'en'), 'en').join(' '), /Gross base pay ₺30,000/);
  const r = calistir({ kural: sablon('adet') });
  assert.match(ozetCumle(r, 'tr'), /kişi başı brüt prim ayda [\d.]+ ₺/); assert.match(ozetCumle(r, 'en'), /gross bonus is ₺[\d,]+ per person/);
});
test('TSV-02: işveren maliyet katsayısı isteğe bağlı; tutarı büyütür, davranışı ve yüzde değişimi değiştirmez', () => {
  assert.equal(ortamDuzelt({}).maliyetKat, 1, 'boşsa yalnız brüt ücret');
  assert.equal(ortamDuzelt({ maliyetKat: 0.5 }).maliyetKat, 1); assert.equal(ortamDuzelt({ maliyetKat: 9 }).maliyetKat, 3);
  const a = calistir({ kural: sablon('adet') }), b = calistir({ kural: sablon('adet'), ortam: { maliyetKat: 1.2375 } });
  assert.ok(Math.abs(b.S.M.birimMaliyet / a.S.M.birimMaliyet - 1.2375) < 1e-9);
  assert.ok(Math.abs(b.S.M.aralik.birimMaliyet[0] / a.S.M.aralik.birimMaliyet[0] - 1.2375) < 1e-9, 'aylar arası aralık da');
  assert.equal(b.S.M.cikti, a.S.M.cikti); assert.equal(b.S.M.primKisi, a.S.M.primKisi, 'çalışanın eline geçen brüt prim aynı');
  assert.ok(Math.abs(degisim(b.S, b.B).birimMaliyet - degisim(a.S, a.B).birimMaliyet) < 1e-9);
  assert.match(ozetCumle(b, 'tr'), /\(işverene [\d.]+ ₺\)/); assert.doesNotMatch(ozetCumle(a, 'tr'), /işverene/);
  assert.match(maliyetNotu('tr', a.ortam), /SGK.*dahil değil/); assert.match(maliyetNotu('tr', b.ortam), /1,2375/); assert.match(maliyetNotu('en', b.ortam), /1\.2375/);
  assert.match(kuralRaporu(b, 'tr'), /1,2375/);
  assert.equal(dene({ kural: sablon('adet'), ortam: { maliyetKat: 1.2 } }, 0).sonra.ortam.maliyetKat, 1.2, 'öneri denenince katsayı kaybolmaz');
});
test('TSV-02: asgari ücret notu yılıyla yazar, geçmiş yılı ve bilinmeyen yılı yazmaz', () => {
  assert.deepEqual(ASGARI_BRUT, { 2026: 33030, 2027: 42966 });   // ÇSGB "Asgari Ücret 2026/2027" cetvelleri
  assert.match(asgariNotu('tr', 2026), /2026'da 33\.030 ₺.*2027'de 42\.966 ₺/); assert.match(asgariNotu('en', 2026), /₺33,030 in 2026.*₺42,966 in 2027/);
  assert.doesNotMatch(asgariNotu('tr', 2027), /2026/); assert.equal(asgariNotu('tr', 2028), '');
});
// TSV-04: DURUM ve paket 0.1.2 iken MCP ve rapor 0.1.0 yazıyordu; README'deki test sayısı ve yer tutucu metin eskimişti
test('TSV-04: sürüm her yerde aynı (model.js, paket, kilit, DURUM.md, sürüm notu, PROJE.md)', () => {
  const kilit = JSON.parse(R('mcp/package-lock.json'));
  assert.deepEqual({ paket: JSON.parse(R('mcp/package.json')).version, kilit: kilit.version, kilitKok: kilit.packages[''].version,
    durum: R('DURUM.md').match(/\*\*Sürüm\*\* \| ([\d.]+)/)[1], not: R('RELEASE_NOTES.md').match(/^## ([\d.]+)/m)[1], belge: R('docs/PROJE.md').match(/\| Durum \| ([\d.]+)/)[1] },
  { paket: SURUM, kilit: SURUM, kilitKok: SURUM, durum: SURUM, not: SURUM, belge: SURUM });
});
test('TSV-04: README test sayısı ve doldurulmamış yer tutucu yazmaz', () => {
  assert.doesNotMatch(R('README.md'), /\b\d+ (?:birim |otomatik )?test\b|\[[^\]\n]*bağlanınca[^\]\n]*\]/);
});

test('özet cümlesi değişmeyen değere yüzde yazmaz, değişene yazar (1 Ocak 2027)', () => {
  const r = (b, dil) => ozetCumle(calistir({ kural: { taban: 30000, bloklar: [{ tur: 'adet', oran: 0.3, esik: 0 }, ...b] }, ekip: {}, tohum: 3, gerceklesme: 5 }), dil);
  const sabit = [{ tur: 'tavan', tutar: 0 }];
  assert.match(r(sabit, 'tr'), /çıktı değişmiyor; .*maliyet değişmiyor\./); assert.match(r(sabit, 'en'), /output is unchanged; .*per work unit is unchanged\./);
  for (const dil of ['tr', 'en']) assert.doesNotMatch(r(sabit, dil), /%0|\b0%/);
  assert.match(r([], 'tr'), /çıktı %[\d,]+ artıyor; .*maliyet %[\d,]+ düşüyor\./); assert.match(r([], 'en'), /output rises by [\d.]+%; .*per work unit falls by [\d.]+%\./);
});
