// Döküm okuması (1 Ocak 2027): toplam satırı kişi değildir, "Zor %" 1 yazınca yüzde 1'dir, "Süre (dk)" dakikadır. Beklenenler elle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { t } from '../web/js/i18n.js';
import { readWorkbook } from '../web/js/read.js';
import { createRequire } from 'node:module';

const JSZip = createRequire(new URL('../mcp/package.json', import.meta.url))('jszip');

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

const EKIP = [['Nur Ak', 800, 38], ['Efe Can', 760, 40], ['Lale Su', 910, 39]], ekle = (...son) => oku(['Personel', 'Satır', 'Saat'], ...EKIP, ...son);
test('adında başka sözcük olan toplam satırı da ayrılır', () => {
  for (const ad of ['Depo Toplamı', 'Vardiya Toplam', 'Ekip toplamı', 'GENEL TOPLAM (3 kişi)', 'Toplam 3 kişi', 'TOPLAMLAR', 'Genel', 'Σ', 'Toplam Satır', 'Kadıköy Toplam', 'Shift total', 'Warehouse Total', 'Total (3 people)', 'Totals', 'Overall'])
    { const r = ekle([ad, 2470, 117]); assert.deepEqual([r.kisiSayisi, r.satirToplami, r.saatToplami, r.uyari.find(u => u.kod === 'dipSatiri')?.a], [3, 2470, 117, ad], ad); }
  assert.equal(ekle(['Depo Toplamı', 2400, 110]).kisiSayisi, 3, 'sayı tutmasa da ad yeter');
  assert.equal(ekle(['DEPO 1', 2470, 117]).kisiSayisi, 3, 'adı söylemeyen son satır, üç satırın toplamına tam eşit');
  const iki = oku(['Personel', 'Satır', 'Saat'], ['Ali', 500, 20.3], ['Can', 400, 19.9], ['Vardiya A Toplamı', 900, 40.2], ['Ece', 300, 10], ['Su', 300, 10], ['Vardiya B Toplamı', 600, 20], ['Genel', 1500, 60.2]);
  assert.deepEqual([iki.kisiSayisi, iki.satirToplami, iki.uyari.find(u => u.kod === 'dipSatiri').n], [4, 1500, 3]);
});
test('soyadı ya da adı Toplam olan ve toplama rastlantıyla yaklaşan kişi kalır', () => {
  for (const ad of ['Ayşe Toplam', 'Toplam Usta', 'Genel']) { const r = ekle([ad, 500, 20]); assert.deepEqual([r.kisiSayisi, r.satirToplami, kod(r).includes('dipSatiri')], [4, 2970, false], ad); }
  assert.equal(oku(['Personel', 'Satır', 'Saat'], ['Ali', 500, 20], ['Can', 400, 20], ['Ece', 900, 40]).kisiSayisi, 3, 'iki kişinin toplamı kadar iş yapan üçüncü');
  assert.equal(oku(['Personel', 'Satır', 'Saat'], ...[1, 2, 3, 4].flatMap(() => [['Ali', 500, 40], ['Ayşe Toplam', 500, 40]])).kisiSayisi, 2);
});
test('süre birimi: ekli ve bitişik yazım; iki birim yazan başlık bölünmez, söylenir', () => {
  for (const [b, x] of [['Çalışma Dakikası', 2400], ['Süre dakikası', 2400], ['SureDk', 2400], ['SÜREDK', 2400], ['süre_dakika', 2400], ['WorkMinutes', 2400], ['WORKMINUTES', 2400], ['workminutes', 2400], ['ÇALIŞMADAKİKASI', 2400], ['WORKHOURS', 40], ['Süre (saat)', 40]]) yakin(oku(['Kişi', 'Satır', b], ['Ali', 1000, x], ['Can', 1000, x]).saatToplami, 80);
  for (const b of ['Süre (saat/dk)', 'Saat (min. 30)', 'Çalışma saati (dk)']) { const r = oku(['Kişi', 'Satır', b], ['Ali', 1000, 40], ['Can', 1000, 40]); yakin(r.saatToplami, 80); assert.ok(kod(r).includes('sureBelirsiz') && !kod(r).includes('sureDakika'), b); assert.deepEqual([r.toplamKesin, r.kesinDegil], [false, 'e.sureBelirsiz']); }
  for (const dil of ['tr', 'en']) for (const k of ['uyari.sureBelirsiz', 'e.sureBelirsiz']) assert.ok(t(dil, k, { sutun: 'y' }) !== k && !t(dil, k, { sutun: 'y' }).includes('{'));
});
test('Excel yüzde biçimli "Zor %" hücresi: %100 ve %0 olduğu gibi okunur, yüzde 1 sanılmaz', async () => {
  const kitap = async (bicim, ...z) => {
    const J = new JSZip(), h = (a, v, s) => (typeof v === 'number' ? `<c r="${a}"${s ? ' s="1"' : ''}><v>${v}</v></c>` : `<c r="${a}" t="inlineStr"><is><t>${v}</t></is></c>`);
    J.file('xl/workbook.xml', '<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>'); J.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="r1" Target="worksheets/s.xml"/></Relationships>');
    J.file('xl/styles.xml', `<styleSheet><numFmts><numFmt numFmtId="170" formatCode="${bicim === 170 ? '0.0%' : '0'}"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="${bicim}"/></cellXfs></styleSheet>`);
    J.file('xl/worksheets/s.xml', `<worksheet><sheetData>${[['Personel', 'Satır', 'Saat', 'Zor %'], ...z.map((x, i) => ['K' + i, 1000, 40, x])].map((r, i) => `<row r="${i + 2}">${r.map((v, k) => h('ABCD'[k] + (i + 2), v, i && k === 3)).join('')}</row>`).join('')}</sheetData></worksheet>`);
    const s = (await readWorkbook(await J.generateAsync({ type: 'uint8array' }), 'd.xlsx', JSZip)).sheets[0]; return kalibreEt(dokumOku(s.rows, { yuzde: s.yuzde }), { kural: { bloklar: [] } }).rapor.zorPay;
  };
  yakin(await kitap(9, 1, 0), 0.5); yakin(await kitap(9, 1, 1), 1); yakin(await kitap(170, 1, 0, 0.5), 0.5); yakin(await kitap(9, 0.25, 0.35), 0.3);
  yakin(await kitap(0, 1, 0), 0.005);   // düz sayı: 1, yüzde 1'dir
});
