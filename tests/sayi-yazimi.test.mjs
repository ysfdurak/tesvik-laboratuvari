// 27 Aralık 2026 zor veri turu, sirdas-tesvik-05 (ortak kural K3: sayı yazımı sessizce tahmin edilmez).
// Dökümde "12,500" hep Türkçe yazımla 12,5 okunuyordu: satır toplamı binde bire düşüyor, uyarı çıkmıyordu.
// Her test düzeltmeden önceki kodda kırmızıydı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { readWorkbook } from '../web/js/read.js';
import { t } from '../web/js/i18n.js';

const BASLIK = ['Person', 'Week', 'Lines', 'Errors', 'Hours'];
const dokum = (satirlar) => [BASLIK, ...['Ann', 'Bob', 'Cem'].flatMap((ad, i) => [1, 2].map(w => [ad, 'W' + w, satirlar[i], '3', '180']))];
const INGILIZCE = dokum(['12,500', '13,250', '11,000']), TURKCE = dokum(['12.500', '13.250', '11.000']);
const satirlar = o => [...new Set(o.kayitlar.map(k => k.satir))];
const kodlar = r => r.uyari.map(u => u.kod);

test('05: İngilizce arayüzde "12,500" on iki bin beş yüz okunur; seçim söylenir, toplam seçilene kadar kesin değildir', () => {
  const o = dokumOku(INGILIZCE, { dil: 'en' });
  assert.deepEqual(satirlar(o), [12500, 13250, 11000]);
  const r = kalibreEt(o, { kural: { bloklar: [] }, dil: 'en' }).rapor;
  assert.equal(r.satirToplami, 2 * (12500 + 13250 + 11000));
  assert.equal(r.toplamKesin, false);
  assert.deepEqual(r.sayiYazimi, { secilen: 'en', kaynak: 'dil', belirsiz: [{ sutun: 'satir', baslik: 'Lines', adet: 6, ornek: '12,500', tr: 12.5, en: 12500 }], karisik: [] });
  assert.ok(kodlar(r).includes('sayiYazimi'));
});

test('05: Türkçe arayüzde aynı dosya uyarır; kullanıcı İngilizce yazımı seçince doğru okunur ve toplam kesinleşir', () => {
  const varsayilan = kalibreEt(dokumOku(INGILIZCE, { dil: 'tr' }), { kural: { bloklar: [] } }).rapor;
  assert.equal(varsayilan.toplamKesin, false, 'uyarısız 12,5 okunmaz');
  assert.ok(kodlar(varsayilan).includes('sayiYazimi'));
  assert.equal(varsayilan.sayiYazimi.secilen, 'tr');
  const o = dokumOku(INGILIZCE, { dil: 'tr', sayiYazimi: 'en' });
  assert.deepEqual(satirlar(o), [12500, 13250, 11000]);
  const r = kalibreEt(o, { kural: { bloklar: [] } }).rapor;
  assert.equal(r.toplamKesin, true);
  assert.equal(r.sayiYazimi.kaynak, 'kullanici');
  assert.ok(!kodlar(r).includes('sayiYazimi') && kodlar(r).includes('sayiYazimiSecildi'));
});

test('05: Türkçe binlik "12.500" Türkçe arayüzde on iki bin beş yüz okunmaya devam eder', () => {
  assert.deepEqual(satirlar(dokumOku(TURKCE, { dil: 'tr' })), [12500, 13250, 11000]);
  assert.deepEqual(satirlar(dokumOku(TURKCE)), [12500, 13250, 11000], 'dil verilmezse Türkçe');
});

test('05: tek okunuşlu yazım sorulmaz: "1,234,567", "1.234,5", "2,5" yanında "1,125", düz tam sayı', () => {
  const tek = (hucreler, dil) => { const o = dokumOku([['Kişi', 'Satır', 'Saat'], ...hucreler.map((h, i) => ['K' + i, h, 40])], { dil }); return { d: o.kayitlar.map(k => k.satir), y: o.sayiYazimi }; };
  for (const dil of ['tr', 'en']) {
    assert.deepEqual(tek(['1,234,567', '2,000,000'], dil), { d: [1234567, 2000000], y: { secilen: dil, kaynak: 'dil', belirsiz: [], karisik: [] } });
    assert.deepEqual(tek(['1.234,5', '12500', 300], dil).d, [1234.5, 12500, 300]);
    assert.deepEqual(tek(['2,5', '1,125'], dil), { d: [2.5, 1.125], y: { secilen: dil, kaynak: 'dil', belirsiz: [], karisik: [] } }, 'aynı sütundaki "2,5" virgülün ondalık olduğunu gösterir');
  }
});

test('05: aynı sütunda iki yazım karışıksa ("12.500" ve "12,500") uyarır; seçim yapılsa da toplam kesin değildir', () => {
  const karisik = dokum(['12.500', '13,250', '11.000']);
  for (const sayiYazimi of [undefined, 'tr', 'en']) {
    const r = kalibreEt(dokumOku(karisik, { dil: 'tr', sayiYazimi }), { kural: { bloklar: [] } }).rapor;
    assert.ok(kodlar(r).includes('karisikYazim'), String(sayiYazimi));
    assert.equal(r.toplamKesin, false);
    assert.deepEqual(r.sayiYazimi.karisik, [{ sutun: 'satir', baslik: 'Lines', ornekler: ['12.500', '13,250'] }]);
  }
});

test('05: uyarı metinleri iki dilde var ve Kıyas ile aynı düğme adlarını kullanır', () => {
  for (const dil of ['tr', 'en']) for (const k of ['uyari.sayiYazimi', 'uyari.sayiYazimiSecildi', 'uyari.karisikYazim', 'e.yazimTr', 'e.yazimEn', 'e.okunanToplam', 'e.kesinDegil']) assert.notEqual(t(dil, k), k, `${dil} ${k}`);
  assert.equal(t('tr', 'e.yazimTr'), 'Türkçe (1.250,50)'); assert.equal(t('tr', 'e.yazimEn'), 'İngilizce (1,250.50)');
  assert.equal(t('en', 'e.yazimTr'), 'Turkish (1.250,50)'); assert.equal(t('en', 'e.yazimEn'), 'English (1,250.50)');
});

test('05: dosyadan (tırnaklı "12,500" CSV) okuma da aynı yoldan geçer', async () => {
  const csv = 'Person,Week,Lines,Errors,Hours\r\n' + ['Ann', 'Bob'].flatMap(ad => [1, 2].map(w => `${ad},W${w},"12,500",3,180`)).join('\r\n');
  const wb = await readWorkbook(new TextEncoder().encode(csv), 'report.csv', null);
  assert.deepEqual(satirlar(dokumOku(wb.sheets[0].rows, { dil: 'en' })), [12500]);
});

test('05 MCP: belirsizlik yanıtta alan olarak döner (sayi_yazimi), sayi_yazimi parametresiyle seçilir', async () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const req = createRequire(path.join(here, '../mcp/package.json'));
  const { Client } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client')).href);
  const { StdioClientTransport } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client/stdio')).href);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tesvik-yazim-'));
  const dosya = path.join(dir, 'report.csv');
  await writeFile(dosya, 'Person,Week,Lines,Errors,Hours\r\n' + ['Ann', 'Bob', 'Cem', 'Dee'].flatMap((ad, i) => [1, 2, 3, 4].map(w => `${ad},W${w},"${12 + i},500",10,180`)).join('\r\n'));
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), dir] }));
  try {
    const tr = await client.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya } });
    assert.equal(tr.structuredContent.sayi_yazimi.secilen, 'tr');
    assert.equal(tr.structuredContent.sayi_yazimi.toplam_kesin, false);
    assert.deepEqual(tr.structuredContent.sayi_yazimi.belirsiz[0], { sutun: 'satir', baslik: 'Lines', adet: 16, ornek: '12,500', tr: 12.5, en: 12500 });
    assert.match(tr.content[0].text, /Sayı yazımını seç/); assert.match(tr.content[0].text, /Kesin değil/); assert.doesNotMatch(tr.content[0].text, /Notlar: sayiYazimi/);
    const en = await client.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya, sayi_yazimi: 'en' } });
    assert.equal(en.structuredContent.sayi_yazimi.toplam_kesin, true);
    assert.equal(en.structuredContent.satir_toplami, 4 * (12500 + 13500 + 14500 + 15500));
    assert.match(en.content[0].text, /\| Kişi 01 \| [^|]+ \| 69\.4 \|/);   // 12.500 / 180 saat
    // İngilizce yanıt dili: varsayılan İngilizce yazım
    const dilEn = await client.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya, dil: 'en' } });
    assert.equal(dilEn.structuredContent.sayi_yazimi.secilen, 'en');
    assert.equal(dilEn.structuredContent.satir_toplami, 4 * (12500 + 13500 + 14500 + 15500));
    assert.equal(dilEn.structuredContent.sayi_yazimi.toplam_kesin, false);
    assert.match(dilEn.content[0].text, /Choose the number format/);
    // öteki araçlar da aynı dökümde belirsizliği taşır
    const dene = await client.callTool({ name: 'kurali_dene', arguments: { kural: 'adet', ekip: { dokum: { dosya } } } });
    assert.equal(dene.structuredContent.sayi_yazimi.toplam_kesin, false);
    assert.match(dene.content[0].text, /Sayı yazımını seç/);
  } finally { await client.close(); }
});
