// Eksi yazımları (ortak kural K3 eki, 27 Aralık 2026): "250-" yazılmış hata sayısı uyarısız 0 sayılıyordu.
// Beklenenler elle; iade-raporu.json'un toplamları pandas ile, metne çevrilmeden önceki doğru tutarlardan hesaplandı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { t } from '../web/js/i18n.js';

const oku = ad => JSON.parse(readFileSync(new URL(ad, import.meta.url), 'utf8'));
const Y = oku('./eksi-yazimlari.json'), I = oku('./iade-raporu.json');
const dokum = hatalar => dokumOku([['Kişi', 'Dönem', 'Satır', 'Hata', 'Saat'], ...hatalar.map((h, i) => [i % 2 ? 'Ali' : 'Ayşe', 'D' + i, 1000, h, 8])]);

test('eksi yazımları aynı değeri verir (tek tek)', () => {
  for (const [yazim, deger] of Y.eksi) assert.equal(dokum([yazim]).kayitlar[0].hata + 0, deger + 0, yazim);
});
test('kod, telefon, aralık ve tarih eksi sayı değildir; okunamayan söylenir', () => {
  for (const yazim of Y.degil) {
    const o = dokum([yazim]);
    assert.ok(Number.isNaN(o.kayitlar[0].hata), yazim);
    assert.deepEqual(o.okunamayan, [{ baslik: 'Hata', n: 1, ornek: yazim.trim() }]);
  }
});
test('boş yerine tek tire boş hücredir, uyarı çıkmaz', () => {
  for (const c of Y.bos) { const o = dokum(['3', c, '4']); assert.deepEqual(o.okunamayan, [], c); assert.ok(Number.isNaN(o.kayitlar[1].hata)); }
});
test('iade raporu: 300 satırın toplamı pandas ile aynı', () => {
  const o = dokum(I.satirlar.map(s => s[2]));
  assert.deepEqual(o.okunamayan, []);
  assert.equal(Math.round(o.kayitlar.reduce((a, k) => a + k.hata, 0) * 100) / 100, I.toplam);
  assert.equal(Math.round(o.kayitlar.reduce((a, k) => a + Math.min(0, k.hata), 0) * 100) / 100, I.iade);
});
test('okunamayan hata hücresi uyarıda sayısıyla yazar, boş hücre yazmaz', () => {
  const u = kalibreEt(dokum(['3', '10-20', '', '2', '4', '1'])).rapor.uyari.filter(x => x.kod === 'okunamayanYazim');
  assert.deepEqual(u, [{ kod: 'okunamayanYazim', sutun: 'Hata', n: 1, a: '10-20' }]);
  for (const dil of ['tr', 'en']) assert.match(t(dil, 'uyari.okunamayanYazim', u[0]), /10-20/);
});
