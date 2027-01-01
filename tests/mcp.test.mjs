// MCP protokol testi: sunucuyu başlatır, altı aracı çağırır; izinli klasör ve üzerine yazmama korumaları;
// web çekirdeğiyle aynı raporu ürettiği.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rm, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { calistir } from '../web/js/core.js';
import { kuralRaporu } from '../web/js/rapor.js';
import { sablon } from '../web/js/sablon.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.join(here, '../mcp/package.json'));
const { Client } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client')).href);
const { StdioClientTransport } = await import(pathToFileURL(req.resolve('@modelcontextprotocol/client/stdio')).href);

test('MCP: listele, dene, açıklar, karşılaştır, dökümden kalibre, rapor; korumalar', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tesvik-'));
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), dir] }));
  const call = async (name, args) => { const r = await client.callTool({ name, arguments: args }); return { text: r.content[0].text, err: !!r.isError }; };
  try {
    assert.deepEqual((await client.listTools()).tools.map(x => x.name).sort(), ['aciklari_bul', 'dokumden_kalibre_et', 'kurali_dene', 'kurallari_karsilastir', 'rapor_kaydet', 'sablonlari_listele', 'varsayim_duyarliligi']);
    // TSV-04 / SIR-04 türdeşi: aracı seçen yapay zekâ açıklamaya bakar; İngilizce kullanan da ne yaptığını anlar (yanıt dili `dil` ile)
    for (const x of (await client.listTools()).tools) assert.doesNotMatch(JSON.stringify([x.title, x.description, x.inputSchema]).replace(/Araç girdisi/g, ''), /[çğışöüÇĞİŞÖÜ]/, x.name);
    assert.match(client.getInstructions(), /Incentive Lab\) tests a bonus/);
    const l = await call('sablonlari_listele', {});
    assert.match(l.text, /\*\*adet\*\*: oran \(0\.3; 0–1000\)/); assert.match(l.text, /\*\*dengeli\*\* \(Dengeli kural\)/); assert.match(l.text, /\*\*bedavaci\*\* \(Bedavacı\)/);
    const d = await call('kurali_dene', { kural: 'adet', tabloda_goster: 3 });
    assert.match(d.text, /Modele göre bu kuralla çıktı %14(,\d)? artıyor/); assert.match(d.text, /Kolay işler kapılıyor/); assert.match(d.text, /Denge doğrulaması: geçti/);
    const ozel = await call('kurali_dene', { kural: { ad: 'Bizim prim', taban: 32000, bloklar: [{ tur: 'esik', esik: 13500, tutar: 2500 }] }, ekip: { tipler: { ortalama: 10, yeni: 2 } }, ortam: { isSecimi: false }, dil: 'en' });
    assert.match(ozel.text, /## Bizim prim/); assert.match(ozel.text, /Gross base pay ₺32,000/);
    // TSV-03: kisi_sayisi ekip büyüklüğü sanılıyordu (1 yazınca 20 kişilik ekip hesaplanıp tabloda 1 satır çıkıyordu). Eski ad reddedilir, ekip yolu söylenir
    const eskiAd = await call('kurali_dene', { kural: 'adet', kisi_sayisi: 5 }); assert.ok(eskiAd.err && /kisi_sayisi.*ekip.*tabloda_goster/s.test(eskiAd.text), eskiAd.text.slice(0, 300));
    const sema = (await client.listTools()).tools.find(x => x.name === 'kurali_dene').inputSchema.properties.tabloda_goster; assert.match(sema.description, /not the team size/);
    const bes = await call('kurali_dene', { kural: 'adet', ekip: { tipler: { ortalama: 5 } } }); assert.match(bes.text, /Ekip: 5 kişi: /); assert.match(bes.text, /\(5\/5\)/);
    // TSV-02: maliyetin neyi kapsadığı yazar; katsayı verilince işveren tutarı çıkar
    assert.match(d.text, /işverenin SGK payı dahil değil/); assert.match((await call('kurali_dene', { kural: 'adet', ortam: { maliyetKat: 1.2375 } })).text, /işverene [\d.]+ ₺.*brüt ücret × 1,2375/s);
    const a = await call('aciklari_bul', { kural: 'cezali', dene: true });
    assert.match(a.text, /Hata kesintisi taban ücretten yapılıyor \(yüksek önem\)/); assert.match(a.text, /Düzeltilmiş kural: `\{"ad"/);
    const k = await call('kurallari_karsilastir', { kurallar: ['adet', 'dengeli'] });
    assert.match(k.text, /En dengeli: \*\*Dengeli kural\*\*/);
    // döküm: izinli klasörde CSV
    const csv = '﻿Personel;Hafta;Toplanan satır;Hata;Çalışma saati\r\n' + ['Ali', 'Ayşe', 'Can', 'Ece'].flatMap((ad, i) => [1, 2, 3, 4].map(w => `${ad};H${w};${3000 + i * 400 + w * 10};${10 + i};45`)).join('\r\n');
    await writeFile(path.join(dir, 'dokum.csv'), csv);
    const c = await call('dokumden_kalibre_et', { dosya: path.join(dir, 'dokum.csv') });
    assert.match(c.text, /Dökümden ekip: 4 kişi, 16 kayıt \(haftalık\)/); assert.match(c.text, /\| Kişi 01 \|/);
    // MCP turu 4c: gözlenen hız/hata ayrı sütunda (Ali: 12.100 satır / 180 saat = 67,2; 40 hata = binde 3,31); model k gözlenen sanılmasın
    assert.match(c.text, /\| Kişi 01 \| [^|]+ \| 67\.2 \| 3\.31 \| [\d.]+ \| [\d.]+ \|/); assert.match(c.text, /Gözlenen satır\/saat/);
    const cd = await call('kurali_dene', { kural: 'adet', ekip: { dokum: { dosya: path.join(dir, 'dokum.csv') } } });
    assert.match(cd.text, /Dökümden ekip: 4 kişi/);
    // web ile aynı rapor
    const hedef = path.join(dir, 'rapor.md');
    assert.match((await call('rapor_kaydet', { hedef, kural: 'dengeli' })).text, /Kaydedildi/);
    const yazilan = await readFile(hedef, 'utf8'), web = kuralRaporu(calistir({ kural: sablon('dengeli'), dogrulama: true }), 'tr', new Date().toISOString().slice(0, 10));
    assert.equal(yazilan, web);
    // korumalar
    const ust = await call('rapor_kaydet', { hedef, kural: 'adet' });
    assert.ok(ust.err && /üzerine yazılmaz/.test(ust.text));
    const disari = await call('rapor_kaydet', { hedef: path.join(os.tmpdir(), 'baska-' + Date.now() + '.md'), kural: 'adet' });
    assert.ok(disari.err && /İzinli klasörlerin dışına/.test(disari.text));
    const uzanti = await call('rapor_kaydet', { hedef: path.join(dir, 'x.sh'), kural: 'adet' });
    assert.ok(uzanti.err && /Yalnız \.md/.test(uzanti.text));
    const oku = await call('dokumden_kalibre_et', { dosya: '/etc/passwd' });
    assert.ok(oku.err && /İzinli klasörlerin dışı okunmaz/.test(oku.text));
    const kotu = await call('kurali_dene', { kural: { bloklar: [{ tur: 'yok' }] } });
    assert.ok(kotu.err);
    // Yanlış alan adı ve aralık dışı değer sessizce varsayılana dönmez (23 Aralık 2026)
    for (const [ad, g, desen] of [
      ['blok alanı', { kural: { bloklar: [{ tur: 'esik', hedef: 18000, prim: 8000 }] } }, /hedef, prim.*esik, tutar/s],
      ['ekip', { kural: 'adet', ekip: { hizli: 5 } }, /hizli.*tipler/s],
      ['ortam aralığı', { kural: 'adet', ortam: { zorPay: 7 } }, /zorPay|0\.9/],
      ['ortam alanı', { kural: 'adet', ortam: { zorpay: 0.4 } }, /zorpay.*zorPay/s],
    ]) { const r = await call('kurali_dene', g); assert.ok(r.err && desen.test(r.text), `${ad}: ${r.text.slice(0, 300)}`); }
    // Aracın üst düzeyindeki yanlış alan da reddedilir (24 Aralık 2026)
    for (const { name } of (await client.listTools()).tools) { const r = await call(name, { boyle_bir_alan_yok: 1 }); assert.ok(r.err && /boyle_bir_alan_yok.*Geçerli alanlar/s.test(r.text), `${name}: ${r.text.slice(0, 200)}`); }
    assert.match(d.text, /Ekip: 20 kişi \(örnek ekip; ekip verilmedi\)/); assert.match(ozel.text, /Team: 12 people: /);
  } finally { await client.close(); }
});

test('MCP: farklı yazılan ad birleşince gözlenen hız ve hata kişinin kendi satırında kalır', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tesvik-ad-')), client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(here, '../mcp/server.mjs'), dir] }));
  try {
    // 30 kişi × 4 dönem; her üçüncü kişi dört ayrı yazımla; her beşincinin hatası hiç yazılmamış. Beklenen değer burada, programdan ayrı hesaplanır
    const beklenen = new Map(), tek = [], cok = [];
    for (let w = 0; w < 4; w++) for (let i = 0; i < 30; i++) {
      const ad = `Işıl İnci ${String.fromCharCode(65 + i % 26)}${i}`, satir = 800 + i * 37 + w * 11, saat = 38 + (i + w) % 5, hata = i % 5 === 4 ? null : (i * 3 + w) % 17;
      const yazim = i % 3 ? ad : [ad, ad.toLocaleUpperCase('tr'), ad.replace(/ /g, '  '), ad.toLocaleLowerCase('tr')][w];
      const b = beklenen.get(ad) || { S: 0, H: 0, E: 0, var: false }; b.S += satir; b.H += saat; if (hata != null) { b.E += hata; b.var = true; } beklenen.set(ad, b);
      for (const [l, x] of [[tek, ad], [cok, yazim]]) l.push([x, 'H' + w, satir, hata ?? '', saat].join(';'));
    }
    const tablo = async (ad, l, dil) => {
      await writeFile(path.join(dir, ad), '\uFEFFPersonel;Hafta;Satır;Hata;Saat\r\n' + l.join('\r\n'));
      const r = await client.callTool({ name: 'dokumden_kalibre_et', arguments: { dosya: path.join(dir, ad), takma_ad: false, dil } });
      return r.content[0].text.split('\n').filter(x => /^\| Işıl/.test(x));
    };
    for (const dil of ['tr', 'en']) {
      const a = await tablo('tek.csv', tek, dil), b = await tablo('cok.csv', cok, dil);
      assert.equal(b.length, 30); assert.deepEqual(b, a);
      for (const s of b) { const [, ad, , hiz, hata] = s.split('|').map(x => x.trim()), x = beklenen.get(ad); assert.deepEqual([ad, hiz, hata], [ad, (x.S / x.H).toFixed(1), x.var ? (x.E / x.S * 1000).toFixed(2) : '—']); }
    }
  } finally { await client.close(); await rm(dir, { recursive: true, force: true }); }
});
