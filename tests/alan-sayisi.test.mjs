// Ortak CSV okuyucusu 2.4.0 (28 Aralık 2026): son sütunu çoğunlukla boş döküm okunur; alan sayısı başlıkla tutmayan satır
// sessizce kaymış okunmaz. Toplamlar elle: iki kişi × iki hafta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readWorkbook } from '../web/js/read.js';
import { dokumOku, kalibreEt } from '../web/js/kalibre.js';
import { t } from '../web/js/i18n.js';

const BAS = 'Personel;Hafta;Satır;Saat;Not';
const oku = async (metin, dil = 'tr') => {
  const s = (await readWorkbook(new TextEncoder().encode(metin), 'd.csv', null)).sheets[0];
  return kalibreEt(dokumOku(s.rows, { dil, sayiYazimi: dil, csv: s.csv }), { kural: { bloklar: [] }, dil }).rapor;
};
const alan = r => r.uyari.filter(u => !['hataYok', 'azVeri'].includes(u.kod));
const toplam = r => [r.satirToplami, Math.round(r.saatToplami * 10) / 10, r.kayitSayisi];

test('son sütunu boş, saati ondalık virgüllü döküm okunur (1.1.0 ayracı virgül sanıp "sütun bulunamadı" diyordu)', async () => {
  const satir = ['Ali;1;1000;40,5;', 'Ali;2;1100;41,5;', 'Can;1;900;39,5;', 'Can;2;950;38,5;'];
  const r = await oku([BAS, ...satir].join('\r\n'));
  assert.deepEqual(toplam(r), [3950, 160, 4]); assert.deepEqual(alan(r), []); assert.equal(r.toplamKesin, true);
  const kirpik = await oku([BAS, ...satir.map(s => s.slice(0, -1))].join('\r\n'));
  assert.deepEqual(toplam(kirpik), [3950, 160, 4]);
  assert.deepEqual(alan(kirpik), [{ kod: 'alanEksik', n: 4, ilk: 2, beklenen: 5 }], 'sondaki eksik alan söylenir, satır atılmaz');
});

test('araya alan giren satır kaymış okunmaz: alınmaz, sayılır, toplam kesin değildir', async () => {
  // "1,000" ve "40,5" virgüllü dosyada tırnaksız: 1000 yerine 1, 40,5 yerine 40 okunuyordu
  for (const bozuk of ['Ali,1,1,000,40,geç', 'Ali,1,1000,40,5,geç']) {
    const r = await oku(['Personel,Hafta,Satır,Saat,Not', bozuk, 'Ali,2,1100,41,geç', 'Can,1,900,39,geç', 'Can,2,950,38,geç'].join('\n'));
    assert.deepEqual(toplam(r), [2950, 118, 3], bozuk);
    assert.deepEqual(alan(r), [{ kod: 'alanSayisi', n: 1, ilk: 2, beklenen: 5 }]);
    assert.equal(r.toplamKesin, false); assert.equal(r.kesinDegil, 'e.eksikToplam');
  }
});

test('fazla alan kullanılan sütunların sağındaysa satır alınır ve söylenir', async () => {
  const govde = ['Ali;1;1000;40;geç geldi; izinli', 'Ali;2;1100;41;', 'Can;1;900;39;', 'Can;2;950;38;izinli'];
  const r = await oku([BAS, ...govde].join('\n'));
  assert.deepEqual(toplam(r), [3950, 158, 4]); assert.deepEqual(alan(r), [{ kod: 'fazlaAlan', n: 1, ilk: 2 }]); assert.equal(r.toplamKesin, true);
  // Adsız not sütunu: satırların çoğu başlıktan geniş, dosya reddedilmez
  const adsiz = await oku(['Personel;Hafta;Satır;Saat', 'Ali;1;1000;40;geç', 'Ali;2;1100;41;geç', 'Can;1;900;39;geç', 'Can;2;950;38;geç'].join('\n'));
  assert.deepEqual(toplam(adsiz), [3950, 158, 4]); assert.deepEqual(alan(adsiz).map(u => u.kod), ['fazlaAlan']);
  // Adsız sütun sayıysa hangi sütunun kaydığı anlaşılamaz: okunur, "kesin değil" denir
  const sayi = await oku(['Personel;Hafta;Satır;Saat', 'Ali;1;1000;40;7', 'Ali;2;1100;41;7', 'Can;1;900;39;7', 'Can;2;950;38;7'].join('\n'));
  assert.deepEqual(toplam(sayi), [3950, 158, 4]); assert.deepEqual(alan(sayi).map(u => u.kod), ['baslikUyusmuyor']); assert.equal(sayi.toplamKesin, false);
});

test('kapanmayan tırnak: satır yutuyorsa dosya okunmaz, son satırdaysa okunur', async () => {
  const govde = ['Ali;1;1000;40;"geç', 'Ali;2;1100;41;', 'Can;1;900;39;'];
  await assert.rejects(oku([BAS, ...govde].join('\n')), { code: 'tirnak', satir: 2 });
  assert.deepEqual(toplam(await oku([BAS, ...[...govde].reverse()].join('\n') + '\n')), [3000, 120, 3]);
});

test('her uyarının ve hatanın iki dilde cümlesi var; ham kod görünmez', () => {
  for (const dil of ['tr', 'en']) for (const k of ['uyari.alanSayisi', 'uyari.baslikUyusmuyor', 'uyari.fazlaAlan', 'uyari.alanEksik', 'uyari.kayma', 'uyari.cokSatirli', 'e.eksikToplam', 'hataKod.tirnak', 'hataKod.kodlama', 'hataKod.empty']) {
    const m = t(dil, k, { n: 1, ilk: 2, beklenen: 5, satir: 2 });
    assert.ok(m !== k && !/\{|undefined/.test(m), `${dil} ${k}`);
    if (dil === 'en') assert.notEqual(m, t('tr', k, { n: 1, ilk: 2, beklenen: 5, satir: 2 }), k);
  }
});

test('MCP: uyarı metinde ve yapısal alanda; hata cümleyle döner', async () => {
  const kok = path.dirname(path.dirname(fileURLToPath(import.meta.url))), req = createRequire(path.join(kok, 'mcp/package.json'));
  const { Client } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client')).href);
  const { StdioClientTransport } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client/stdio')).href);
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tesvik-')), yaz = async (ad, m) => { const p = path.join(dir, ad); await writeFile(p, m); return p; };
  const c = new Client({ name: 'alan', version: '1' });
  await c.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(kok, 'mcp/server.mjs'), dir] }));
  try {
    const dosya = await yaz('a.csv', ['Personel,Hafta,Satır,Saat,Not', 'Ali,1,1000,40,5,geç', 'Ali,2,1100,41,geç', 'Can,1,900,39,geç'].join('\n'));
    for (const [dil, desen] of [['tr', /1 satır alınmadı: alan sayısı.*satır 2.*Kesin değil: bazı satırlar/s], ['en', /1 row\(s\) not used.*row 2.*Not certain: some rows/s]]) {
      const r = await c.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya, dil } });
      assert.match(r.content[0].text, desen); assert.doesNotMatch(r.content[0].text, /alanSayisi|hataYok|azVeri/);
      assert.equal(r.structuredContent.okuma.alinmayan_satir, 1); assert.equal(r.structuredContent.okuma.uyarilar.length, 1);
      assert.equal(r.structuredContent.sayi_yazimi.toplam_kesin, false);
    }
    const h = await c.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya: await yaz('t.csv', [BAS, 'Ali;1;1000;40;"geç', 'Can;1;900;39;'].join('\n')) } });
    assert.ok(h.isError); assert.match(h.content[0].text, /2\. satırda açılan tırnak kapanmıyor/);
  } finally { await c.close(); }
});
