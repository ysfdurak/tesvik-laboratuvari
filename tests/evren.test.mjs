// Örnek ekip ortak demo evrenindeki (ysfdurak.com/sablonlar/evren) Gebze toplama ekibidir; şirket ve depo adı
// TR ve EN metinde evrendeki adlarla yazılır. Kopya veri/evren.json, sapma haftalık taramada yakalanır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const evren = JSON.parse(readFileSync(new URL('../veri/evren.json', import.meta.url), 'utf8'));
const metin = readFileSync(new URL('../web/js/i18n.js', import.meta.url), 'utf8');
const gbz = evren.depolar.find((d) => d.kod === 'GBZ');

test('örnek ekip evrenin Gebze toplama ekibi (TR/EN)', () => {
  assert.ok(metin.includes(`${evren.sirket.ad}, ${gbz.ad} toplama ekibi`));
  assert.ok(metin.includes(`${evren.sirket.ad_en} picking team at ${gbz.ad_en}`));
  assert.ok(!/the Yıldız Ev & Yaşam/.test(metin), 'İngilizce metinde şirketin İngilizce adı');
});
