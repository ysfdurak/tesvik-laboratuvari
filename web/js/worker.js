// Teşvik Laboratuvarı · hesap iş parçacığı: denge, karşılaştırma, öneri denemesi, döküm okuma ve kalibrasyon.
// Sayfa donmaz; her yanıt isteğin kimliğini taşır, eski yanıtlar arayüzde atılır.
import '../vendor/jszip.min.js';
import { calistir, karsilastir, dene } from './core.js';
import { readWorkbook } from './read.js';
import { dokumOku, kalibreEt } from './kalibre.js';
import { ekipKur, ortamDuzelt } from './ekip.js';
import { denge } from './denge.js';
import { sablon } from './sablon.js';
import { Rng } from './rng.js';

const hafif = r => ({ ...r, B: { M: r.B.M } });

self.onmessage = async ({ data: m }) => {
  try {
    if (m.tur === 'calistir') self.postMessage({ id: m.id, tur: m.tur, sonuc: hafif(calistir(m.girdi)) });
    else if (m.tur === 'karsilastir') { const k = karsilastir(m.girdi); self.postMessage({ id: m.id, tur: m.tur, sonuc: { siralama: k.siralama, sonuclar: k.sonuclar.map(hafif) } }); }
    else if (m.tur === 'dene') { const d = dene(m.girdi, m.bulgu); self.postMessage({ id: m.id, tur: m.tur, sonuc: { bulgu: d.bulgu, once: hafif(d.once), sonra: hafif(d.sonra) } }); }
    else if (m.tur === 'dokum') {
      const wb = await readWorkbook(new Uint8Array(m.bytes), m.ad, self.JSZip);
      let okunan = null, eksik = [];
      for (const s of wb.sheets.filter(s => !s.hidden)) { const o = dokumOku(s.rows, { ...m.secenek, csv: s.csv, yuzde: s.yuzde }); if (o.kayitlar.length) { okunan = o; break; } eksik = o.eksik; }
      if (!okunan) throw Object.assign(new Error('eksikSutun'), { code: eksik.length ? 'eksikSutun' : 'dokumBos', eksik });
      self.postMessage({ id: m.id, tur: m.tur, sonuc: kalibreEt(okunan, m.secenek) });
    } else if (m.tur === 'ornek') {
      // Örnek döküm: varsayılan ekip, satır başı prim altında 12 hafta (kurgusal)
      const K = ekipKur({ dil: m.dil }, 3), O = ortamDuzelt({}), D = denge(K, sablon('adet', m.dil), O), rng = new Rng(11);
      const bas = m.dil === 'en' ? ['Person', 'Week', 'Lines', 'Errors', 'Hours', 'Hard share %'] : ['Personel', 'Hafta', 'Toplanan satır', 'Hata', 'Çalışma saati', 'Zor satır payı %'];
      const ay = m.dil === 'en' ? ',' : ';', sayi = x => m.dil === 'en' ? String(x) : String(x).replace('.', ',');
      const satir = [bas.join(ay)];
      K.forEach((p, i) => { const pr = D.P[i], x = D.X[i]; for (let w = 1; w <= 12; w++) { const u = 1 + 0.12 * rng.normal(); satir.push([p.ad, (m.dil === 'en' ? 'W' : 'H') + w, Math.round(pr.L / 4 * u), rng.poisson(pr.E / 4 * u * (1 - x.g + x.g * D.c.aud)), sayi((pr.T / 4).toFixed(1)), Math.round(pr.f * 100)].join(ay)); } });
      self.postMessage({ id: m.id, tur: m.tur, sonuc: '﻿' + satir.join('\r\n') + '\r\n' });
    }
  } catch (e) {
    self.postMessage({ id: m.id, tur: m.tur, hata: e.code || 'genel', mesaj: String(e && e.message || e).slice(0, 200), eksik: e.eksik || [], satir: e.satir || 0 });
  }
};
