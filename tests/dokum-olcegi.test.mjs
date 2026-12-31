// Döküm okuması (1 Ocak 2027): toplam satırı kişi değildir, "Zor %" 1 yazınca yüzde 1'dir, "Süre (dk)" dakikadır. Beklenenler elle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { t } from '../web/js/i18n.js';

const oku = (...rows) => kalibreEt(dokumOku(rows), { kural: { bloklar: [] } }).rapor;
const kod = r => r.uyari.map(u => u.kod), yakin = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('toplam satırları çalışan sayılmaz ve söylenir', () => {
  const r = oku(['Kişi', 'Satır', 'Saat', 'Hata'], ['Ali', 900, 40, 1], ['Ayşe', 900, 40, 2], ['Can', 900, 40, 3], ['TOPLAM', 2700, 120, 6]);
  assert.deepEqual([r.kisiSayisi, r.satirToplami, r.saatToplami], [3, 2700, 120]); assert.ok(kod(r).includes('dipSatiri'));
  const alt = oku(['Kişi', 'Satır', 'Saat'], ['Ali', 500, 20], ['Ali', 400, 20], ['Ali Toplam', 900, 40], ['Can', 900, 40], ['Can Toplam', 900, 40], ['Genel Toplam', 1800, 80]);
  assert.deepEqual([alt.kisiSayisi, alt.satirToplami], [2, 1800]);
  const soyad = oku(['Kişi', 'Satır', 'Saat'], ['Ali Toplam', 900, 40], ['Can', 900, 40]);
  assert.equal(soyad.kisiSayisi, 2, 'soyadı Toplam olan kişi kalır');
});
test('zor iş payının ölçeği sütunun tamamından anlaşılır', () => {
  const z = (b, ...v) => oku(['Kişi', 'Satır', 'Saat', b], ...v.map((x, i) => ['K' + i, 1000, 40, x])).zorPay;
  yakin(z('Zor %', 1, 21), 0.11); yakin(z('Zor %', 1, 0), 0.005); yakin(z('Zor %', 0.25, 0.35), 0.3); yakin(z('Zor payı', 1, 0), 0.5); yakin(z('Zor oranı', 1, 39), 0.2);
});
test('süre sütununun birimi başlıktan okunur', () => {
  for (const [b, x] of [['Süre (dk)', 2400], ['Minutes', 2400], ['SÜRE (DAKİKA)', 2400], ['Süre (sn)', 144000], ['Süre', 40], ['Çalışma saati', 40]]) yakin(oku(['Kişi', 'Satır', b], ['Ali', 1000, x], ['Can', 1000, x]).saatToplami, 80);
  for (const dil of ['tr', 'en']) for (const k of ['dipSatiri', 'sureDakika', 'sureSaniye']) assert.ok(!t(dil, 'uyari.' + k, { n: 1, a: 'x', sutun: 'y' }).includes('{'));
});
