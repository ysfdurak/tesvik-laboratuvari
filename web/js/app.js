// Teşvik Laboratuvarı · arayüz. Hesap Web Worker'da; burada durum, çizim ve indirme var.
// Ekrana yazılan her dış değer (kural adı, kişi adı, dosya adı) esc() ile kaçışlanır.
import { t, DICT } from './i18n.js';
import { BLOKLAR, BLOK_SIRA, TIPLER, TIP_SIRA, OZEN, SINIR, SURUM } from './model.js';
import { kuralDuzelt, okunus, bicim } from './kural.js';
import { ortamDuzelt, kisiDuzelt, VARSAYILAN_EKIP } from './ekip.js';
import { SABLON_SIRA, SABLONLAR, sablon } from './sablon.js';
import { bulguMetni } from './acik.js';
import { ozetCumle, degisim } from './core.js';
import { kuralRaporu, karsilastirmaRaporu, kisiCsv, olcutDeger, OLCUT_SIRA, METIN, maliyetNotu, asgariNotu } from './rapor.js';
import { sayiAlaniKoru } from './ortak-arayuz.js';
import { yerelGun } from './ortak-zaman.js';

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ilkDil = (() => { const q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'tr') return q; return (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en'; })();
const S = {
  lang: ilkDil, kurallar: [sablon('adet', ilkDil), sablon('dengeli', ilkDil)], aktif: 0,
  ekip: { mod: 'tip', tipler: { ...VARSAYILAN_EKIP }, kisiler: null, rapor: null, bugun: 0 },
  ortam: ortamDuzelt({}), tohum: 1, sekme: 'sonuc',
  sonuc: null, sonucAnahtar: '', kars: null, karsAnahtar: '', deneme: {}, mesgul: 0,
};
const L = (k, p) => t(S.lang, k, p);
const D = () => DICT[S.lang];
const PCT = { 'siralama.pay': 1, 'hedef.oran': 1, 'denetim.oran': 1 };
const yz = (x, d = 0) => S.lang === 'en' ? bicim('en', x * 100, d) + '%' : '%' + bicim('tr', x * 100, d);
const isaret = (x, d = 1) => (x > 0.0005 ? '+' : x < -0.0005 ? '−' : '') + yz(Math.abs(x), d);

/* ---------------------------------------------------------------- hesap iş parçacığı */
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
let sayac = 0; const bekleyen = new Map();
worker.onmessage = ({ data }) => { const b = bekleyen.get(data.id); if (!b) return; bekleyen.delete(data.id); S.mesgul--; mesgulCiz(); data.hata ? b.red(data) : b.coz(data.sonuc); };
function istek(tur, veri, aktar) { const id = ++sayac; S.mesgul++; mesgulCiz(); return new Promise((coz, red) => { bekleyen.set(id, { coz, red }); worker.postMessage({ id, tur, ...veri }, aktar || []); }); }
function mesgulCiz() { for (const b of [$('dene'), $('dene2')]) { b.disabled = S.mesgul > 0; b.textContent = S.mesgul > 0 ? L('k.calisiyor') : L('k.dene'); } $('durum').textContent = S.mesgul > 0 ? L('k.calisiyor') : ''; }
function hataMetni(e) { const kod = e && e.hata || 'genel'; return L('hataKod.' + kod, { m: e && e.mesaj || '', satir: e && e.satir || '', s: (e && e.eksik || []).map(x => L('sutunAd.' + x)).join(', ') }); }

/* ---------------------------------------------------------------- girdi */
function ekipGirdi() { return S.ekip.mod === 'dokum' && S.ekip.kisiler ? { kisiler: S.ekip.kisiler } : { tipler: S.ekip.tipler, dil: S.lang }; }
function girdi(kural, dogrulama = true) { return { kural, ekip: ekipGirdi(), ortam: S.ortam, tohum: S.tohum, gerceklesme: 20, dogrulama }; }
const anahtar = g => JSON.stringify(g);

async function calistir() {
  const g = girdi(S.kurallar[S.aktif]), a = anahtar(g);
  try { const r = await istek('calistir', { girdi: g }); S.sonuc = r; S.sonucAnahtar = a; S.deneme = {}; cizSonuc(); cizAciklar(); cizSekmeler(); $('hizli').textContent = ozetCumle(r, S.lang); }
  catch (e) { $('durum').textContent = hataMetni(e); }
  finally { $('wrap').classList.remove('acilis'); }   // açılışta ayrılan yer ilk sonuçtan sonra bırakılır (index.html)
}
async function karsilastir() {
  if (S.kurallar.length < 2) { cizKars(); return; }
  const g = { kurallar: S.kurallar, ekip: ekipGirdi(), ortam: S.ortam, tohum: S.tohum, gerceklesme: 20 }, a = anahtar(g);
  try { S.kars = await istek('karsilastir', { girdi: g }); S.karsAnahtar = a; cizKars(); } catch (e) { $('durum').textContent = hataMetni(e); }
}
const sonucEski = () => !S.sonuc || S.sonucAnahtar !== anahtar(girdi(S.kurallar[S.aktif]));
const karsEski = () => !S.kars || S.karsAnahtar !== anahtar({ kurallar: S.kurallar, ekip: ekipGirdi(), ortam: S.ortam, tohum: S.tohum, gerceklesme: 20 });

/* ---------------------------------------------------------------- sekmeler */
const SEKME = ['kural', 'ekip', 'sonuc', 'acik', 'kars'];
function cizSekmeler() {
  const n = S.sonuc ? S.sonuc.bulgular.filter(b => b.onem !== 'dusuk').length : null;
  $('sekmeler').innerHTML = SEKME.map(s => `<button type="button" class="tab" role="tab" id="t-${s}" aria-controls="p-${s}" aria-selected="${S.sekme === s}" tabindex="${S.sekme === s ? 0 : -1}" data-sekme="${s}">${esc(L('tab.' + s))}${s === 'acik' && n != null ? ` <span class="sayac${n ? '' : ' yok'}">${n}</span>` : ''}</button>`).join('');
  for (const s of SEKME) $('p-' + s).hidden = S.sekme !== s;
}
function sekmeyeGec(s, odak) {
  S.sekme = s; cizSekmeler();
  if (odak) $('t-' + s).focus();
  if ((s === 'sonuc' || s === 'acik') && sonucEski() && !S.mesgul) calistir();
  if (s === 'kars' && karsEski() && !S.mesgul) { cizKars(); karsilastir(); }
}
$('sekmeler').addEventListener('click', e => { const b = e.target.closest('[data-sekme]'); if (b) sekmeyeGec(b.dataset.sekme); });
$('sekmeler').addEventListener('keydown', e => {
  const i = SEKME.indexOf(S.sekme); if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return; e.preventDefault();
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? SEKME.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + SEKME.length) % SEKME.length;
  sekmeyeGec(SEKME[j], true);
});

/* ---------------------------------------------------------------- kural */
const aktifKural = () => S.kurallar[S.aktif];
const harf = i => String.fromCharCode(65 + i);
function alanAd(tur, ad) { const a = D().alan; return a[tur + '.' + ad] || a[ad] || ad; }
function sayiAlan(bi, tur, ad, v, ekstra = '') {
  const [lo, hi] = BLOKLAR[tur].p[ad], pct = PCT[tur + '.' + ad], step = ad === 'oran' && !pct ? 0.01 : ad === 'esik' ? 100 : ad === 'tutar' ? 50 : ad === 'sinir' || ad === 'carpan' ? 0.5 : 1;
  return `<label><span>${esc(alanAd(tur, ad))}</span><input type="number" inputmode="decimal" data-blok="${bi}" data-alan="${ad}" min="${pct ? lo * 100 : lo}" max="${pct ? hi * 100 : hi}" step="${step}" value="${esc(pct ? Math.round(v * 1000) / 10 : v)}"${ekstra}></label>`;
}
function secimAlan(bi, ad, deger, secenekler) {
  return `<label><span>${esc(alanAd('', ad))}</span><select data-blok="${bi}" data-alan="${ad}">${secenekler.map(s => `<option value="${s}"${s === deger ? ' selected' : ''}>${esc(alanAd('', s))}</option>`).join('')}</select></label>`;
}
function cizBloklar() {
  const k = aktifKural();
  $('bloklar').innerHTML = k.bloklar.length ? k.bloklar.map((b, i) => {
    const d = BLOKLAR[b.tur], [ad, acik] = D().blok[b.tur], kapi = ['kalite', 'hata', 'tavan', 'hedef', 'denetim'].includes(b.tur);
    let alan = Object.keys(d.p).map(p => sayiAlan(i, b.tur, p, b[p])).join('');
    if (d.olcu) alan += secimAlan(i, 'olcu', b.olcu, ['ham', 'zorluk']);
    if (d.paylasim) alan += secimAlan(i, 'paylasim', b.paylasim, d.paylasim);
    if (d.etki) alan += secimAlan(i, 'etki', b.etki, d.etki);
    if (d.kaynak) alan += secimAlan(i, 'kaynak', b.kaynak, d.kaynak);
    let bas = '';
    if (d.basamak) bas = `<div class="basamaklar">${b.basamaklar.map((s, j) => `<div class="basamak">
      <label><span>${esc(L('k.basamak'))} ${j + 1}: ${esc(alanAd('esik', 'esik'))}</span><input type="number" inputmode="numeric" min="0" step="100" data-blok="${i}" data-basamak="${j}" data-alan="esik" value="${esc(s.esik)}"></label>
      <label><span>${esc(alanAd('', 'tutar'))}</span><input type="number" inputmode="numeric" min="0" step="50" data-blok="${i}" data-basamak="${j}" data-alan="tutar" value="${esc(s.tutar)}"></label>
      <button type="button" class="mini" data-basamakSil="${i}:${j}" aria-label="${esc(L('k.basamakSil'))}"${b.basamaklar.length < 2 ? ' disabled' : ''}>×</button></div>`).join('')}
      ${b.basamaklar.length < SINIR.basamak ? `<button type="button" class="link" data-basamakEkle="${i}">${esc(L('k.basamakEkle'))}</button>` : ''}</div>`;
    return `<div class="blok${kapi ? ' kapi' : ''}"><header><div><b>${esc(ad)}</b> <span>${esc(acik)}</span></div><button type="button" class="link tehlike" data-blokSil="${i}">${esc(L('k.blokSil'))}</button></header>
      <div class="alanlar">${alan}</div>${bas}</div>`;
  }).join('') : `<p class="bos">${esc(L('k.bos'))}</p>`;
  const var_ = new Set(k.bloklar.map(b => b.tur));
  $('blokTur').innerHTML = `<option value="">${esc(L('k.blokSec'))}</option>` + BLOK_SIRA.map(tr => { const tek = BLOKLAR[tr].tek && var_.has(tr); return `<option value="${tr}"${tek ? ' disabled' : ''}>${esc(D().blok[tr][0])}${tek ? ' ' + esc(L('k.tek')) : ''}</option>`; }).join('');
}
function cizOkunus() { $('okunus').innerHTML = okunus(aktifKural(), S.lang, S.ortam).map(s => `<li>${esc(s)}</li>`).join(''); }
function cizKural() {
  $('kuralSec').innerHTML = S.kurallar.map((k, i) => `<button type="button" class="chip" aria-pressed="${i === S.aktif}" data-kural="${i}">${harf(i)} · ${esc(k.ad)}</button>`).join('')
    + (S.kurallar.length < SINIR.kural ? `<button type="button" class="chip ekle" id="kuralEkle">${esc(L('k.ekle'))}</button>` : '');
  $('kAd').value = aktifKural().ad; $('taban').value = aktifKural().taban; $('maliyetKat').value = S.ortam.maliyetKat > 1 ? S.ortam.maliyetKat : '';
  $('tabanNot').textContent = [L('k.tabanNot'), asgariNotu(S.lang, new Date().getFullYear())].filter(Boolean).join(' ');
  $('sablon').innerHTML = `<option value="">${esc(L('k.sablonSec'))}</option>` + SABLON_SIRA.map(s => `<option value="${s}">${esc(SABLONLAR[s].ad[S.lang])}</option>`).join('');
  $('kuralSil').hidden = S.kurallar.length < 2;
  cizBloklar(); cizOkunus();
}
function kuralDegisti(bloklarDa) { S.kurallar[S.aktif] = kuralDuzelt(aktifKural()); if (bloklarDa) cizBloklar(); cizOkunus(); }
$('p-kural').addEventListener('click', e => {
  const el = e.target.closest('button'); if (!el) return;
  const k = aktifKural();
  if (el.dataset.kural != null) { S.aktif = +el.dataset.kural; cizKural(); return; }
  if (el.id === 'kuralEkle') { S.kurallar.push(sablon('esik', S.lang)); S.aktif = S.kurallar.length - 1; cizKural(); return; }
  if (el.id === 'kuralSil' && S.kurallar.length > 1) { S.kurallar.splice(S.aktif, 1); S.aktif = Math.max(0, S.aktif - 1); cizKural(); return; }
  if (el.dataset.bloksil != null) { k.bloklar.splice(+el.dataset.bloksil, 1); kuralDegisti(true); return; }
  if (el.dataset.basamakekle != null) { const b = k.bloklar[+el.dataset.basamakekle], son = b.basamaklar[b.basamaklar.length - 1]; b.basamaklar.push({ esik: son.esik + 2000, tutar: son.tutar + 1000 }); kuralDegisti(true); return; }
  if (el.dataset.basamaksil != null) { const [i, j] = el.dataset.basamaksil.split(':').map(Number); k.bloklar[i].basamaklar.splice(j, 1); kuralDegisti(true); return; }
  if (el.id === 'blokEkle') {
    const tur = $('blokTur').value; if (!tur || k.bloklar.length >= SINIR.blok) return;
    const d = BLOKLAR[tur], b = { tur }; for (const [ad, [, , def]] of Object.entries(d.p)) b[ad] = def;
    k.bloklar.push(b); kuralDegisti(true); return;
  }
  if (el.id === 'dene') { calistir(); sekmeyeGec('sonuc'); $('sekmeler').scrollIntoView({ block: 'start' }); }
});
$('p-kural').addEventListener('change', e => {
  const el = e.target, k = aktifKural();
  if (el.id === 'sablon' && el.value) { const ad = k.ad; S.kurallar[S.aktif] = { ...sablon(el.value, S.lang), taban: k.taban }; if (!/^[A-D] /.test(ad)) S.kurallar[S.aktif].ad = SABLONLAR[el.value].ad[S.lang]; el.value = ''; cizKural(); return; }
  if (el.dataset.alan && !(el.type === 'number')) { k.bloklar[+el.dataset.blok][el.dataset.alan] = el.value; kuralDegisti(false); }
});
$('p-kural').addEventListener('input', e => {
  const el = e.target, k = aktifKural();
  if (el.id === 'kAd') { k.ad = el.value; const c = document.querySelector(`[data-kural="${S.aktif}"]`); if (c) c.textContent = `${harf(S.aktif)} · ${el.value}`; return; }
  if (el.id === 'taban') { k.taban = el.value === '' ? 0 : +el.value; cizOkunus(); return; }
  if (el.id === 'maliyetKat') { S.ortam = ortamDuzelt({ ...S.ortam, maliyetKat: el.value === '' ? 1 : +el.value }); return; }
  if (el.dataset.alan && el.type === 'number' && el.value !== '') {
    const b = k.bloklar[+el.dataset.blok], ad = el.dataset.alan, v = +el.value;
    if (el.dataset.basamak != null) b.basamaklar[+el.dataset.basamak][ad] = v; else b[ad] = PCT[b.tur + '.' + ad] ? v / 100 : v;
    S.kurallar[S.aktif] = kuralDuzelt(k); cizOkunus();
  }
});
// Sayı alanı seçiliyken sayfa tekerlekle kaydırılınca tarayıcı değeri değiştirir (taban 30000 → 29500, prim sonucu sessizce
// değişir; hata defteri 439). Alan bırakılır, sayfa kayar, değer kalır.
sayiAlaniKoru();

// Sınır dışı, boş ya da okunamayan sayı sessizce başka bir değerle hesaplanmasın (hata defteri 56): alan bıraktığında
// hesapta kullanılan değeri gösterir, durum satırı da söyler. Ör. taban −1 yazılınca 0 ₺ ile hesaplanıyor, alanda −1 kalıyordu.
function sinirGoster(el, kullanilan) {
  if (kullanilan === undefined || kullanilan === null) return;
  if (String(kullanilan) === el.value) { if (S.duzeltmeNotu && $('durum').textContent === S.duzeltmeNotu) $('durum').textContent = ''; return; }
  el.value = kullanilan; $('durum').textContent = S.duzeltmeNotu = L('k.duzeltildi', { v: kullanilan });
}
$('p-kural').addEventListener('change', e => {
  const el = e.target, k = aktifKural(); if (el.type !== 'number') return;
  if (el.id === 'taban') { k.taban = kuralDuzelt(k).taban; sinirGoster(el, k.taban); return; }
  if (el.id === 'maliyetKat') { if (el.value !== '' || el.validity.badInput) sinirGoster(el, S.ortam.maliyetKat); return; }
  if (el.dataset.alan != null && el.dataset.blok != null) {
    const b = k.bloklar[+el.dataset.blok]; if (!b) return;
    const v = el.dataset.basamak != null ? (b.basamaklar[+el.dataset.basamak] || {})[el.dataset.alan] : b[el.dataset.alan];
    sinirGoster(el, v == null ? v : PCT[b.tur + '.' + el.dataset.alan] && el.dataset.basamak == null ? Math.round(v * 1000) / 10 : v);
  }
});
$('p-ekip').addEventListener('change', e => {
  const el = e.target; if (el.type !== 'number') return;
  if (el.dataset.tip) sinirGoster(el, S.ekip.tipler[el.dataset.tip] || 0);
  else if (el.dataset.ortam === 'tohum') sinirGoster(el, S.tohum);
  else if (el.dataset.ortam) { const v = S.ortam[el.dataset.ortam]; sinirGoster(el, el.dataset.oran ? Math.round(v * 1000) / 10 : v); }
});
$('p-kural').addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.basamak != null) cizBloklar(); });

/* ---------------------------------------------------------------- ekip */
function cizEkip() {
  $('ekipMod').innerHTML = ['tip', 'dokum'].map(m => `<button type="button" class="segb" role="radio" aria-checked="${S.ekip.mod === m}" data-mod="${m}">${esc(L('e.' + m))}</button>`).join('');
  $('tipKutu').hidden = S.ekip.mod !== 'tip'; $('dokumKutu').hidden = S.ekip.mod !== 'dokum';
  const top = TIP_SIRA.reduce((s, x) => s + (+S.ekip.tipler[x] || 0), 0);
  $('tipKutu').innerHTML = `<div class="tipler">${TIP_SIRA.map(x => `<div class="tipSatir"><b>${esc(L('tipAd.' + x))}</b><span class="muted">${esc(L('tipAcik.' + x))}</span>
    <input type="number" min="0" max="${SINIR.kisi}" step="1" inputmode="numeric" data-tip="${x}" value="${S.ekip.tipler[x] || 0}" aria-label="${esc(L('tipAd.' + x))}: ${esc(L('e.sayi'))}"></div>`).join('')}</div>
    <p class="muted fs13 m0" id="tipToplam">${esc(L('e.toplam', { n: top }))}</p>`;
  $('bugunKural').innerHTML = `<option value="-1">${esc(L('e.primsiz'))}</option>` + S.kurallar.map((k, i) => `<option value="${i}"${i === S.ekip.bugun ? ' selected' : ''}>${harf(i)} · ${esc(k.ad)}</option>`).join('');
  cizKalibre();
  const o = S.ortam, sayi = (ad, v, step, min, max, oran) => `<label><span>${esc(L('o.' + ad))}</span><input type="number" step="${step}" min="${min}" max="${max}" data-ortam="${ad}"${oran ? ' data-oran="1"' : ''} value="${esc(oran ? Math.round(v * 1000) / 10 : v)}"></label>`;
  $('ortam').innerHTML = sayi('saat', o.saat, 1, 40, 260) + sayi('zorPay', o.zorPay, 1, 0, 90, 1) + sayi('zorKat', o.zorKat, 0.1, 1, 4) + sayi('dalga', o.dalga, 0.5, 0, 30, 1)
    + sayi('akilcilik', o.akilcilik, 0.05, 0.2, 1).replace('</label>', `<small>${esc(L('o.akilcilikNot'))}</small></label>`) + sayi('eMax', o.eMax, 0.05, 1, 1.6)
    + `<label><span>${esc(L('o.tohum'))}</span><input type="number" step="1" min="1" data-ortam="tohum" value="${S.tohum}"></label>`
    + `<label class="cbx"><input type="checkbox" data-ortam="isSecimi"${o.isSecimi ? ' checked' : ''}> <span>${esc(L('o.isSecimi'))}</span></label>`
    + `<label class="cbx"><input type="checkbox" data-ortam="kaydirma"${o.kaydirma ? ' checked' : ''}> <span>${esc(L('o.kaydirma'))}</span></label>`
;
  const P = ['v', 'k', 'eta', 'e0', 'q0', 'zeta', 'h0', 'dur', 'recip', 'risk'];
  $('paramTablo').innerHTML = `<table><thead><tr><th>${esc(L('e.tipBaslik'))}</th>${P.map(p => `<th class="say">${esc(L('par.' + p))}</th>`).join('')}</tr></thead><tbody>${TIP_SIRA.map(x => `<tr><td>${esc(L('tipAd.' + x))}</td>${P.map(p => `<td class="say">${p === 'q0' ? esc(D().ozen[TIPLER[x][p]]) : esc(bicim(S.lang, TIPLER[x][p], 2))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function cizKalibre() {
  const r = S.ekip.rapor, el = $('kalibre');
  if (!r || !S.ekip.kisiler) { el.innerHTML = ''; return; }
  const tipler = Object.entries(r.tipler).map(([x, n]) => `${L('tipAd.' + x)} ${n}`).join(', ');
  // Sayı yazımı (K3, Kıyas ile aynı soru): iki anlamlı sütunda seçim söylenir, iki düğmeyle değiştirilir; toplam seçilene kadar kesin değildir
  const y = r.sayiYazimi, sayi = x => bicim(S.lang, x, 3);
  const dugme = y && y.belirsiz.length ? ` <span class="yazim">${['tr', 'en'].map(st => `<button type="button" class="link" data-yazim="${st}" aria-pressed="${y.kaynak === 'kullanici' && y.secilen === st}">${esc(L(st === 'tr' ? 'e.yazimTr' : 'e.yazimEn'))}</button>`).join(' ')}</span>` : '';
  const u = r.uyari.map(w => {
    const yazimMi = w.kod === 'sayiYazimi' || w.kod === 'sayiYazimiSecildi';
    const p = yazimMi ? { sutun: w.sutun, ornek: w.ornek, tr: sayi(w.tr), en: sayi(w.en), yazim: L('e.yazimAd')[w.yazim], stil: L('e.yazimStil')[w.yazim], deger: sayi(w[w.yazim]) } : { n: w.n, sutun: w.sutun, a: w.a, b: w.b, ilk: w.ilk, beklenen: w.beklenen };
    return `<p class="uyari"${yazimMi ? ' data-yazim-uyari' : ''}>${esc(L('uyari.' + w.kod, p))}${yazimMi ? dugme : ''}</p>`;
  }).join('');
  const toplam = r.satirToplami == null ? '' : `<p class="m0" data-okunan-toplam data-kesin="${r.toplamKesin !== false}">${esc(L('e.okunanToplam', { satir: bicim(S.lang, r.satirToplami, 0), saat: bicim(S.lang, r.saatToplami, 1) }))}${r.toplamKesin === false ? ` <strong>${esc(L(r.kesinDegil || 'e.kesinDegil'))}</strong>` : ''}</p>`;
  el.innerHTML = `<p class="m0">${esc(L('e.kalibreOzet', { n: r.kisiSayisi, k: r.kayitSayisi, donem: L('donem.' + r.donemTuru), hiz: yz(r.uyum.hiz, 1), hata: r.uyum.hata == null ? '—' : yz(r.uyum.hata, 1), tipler }))}</p>${toplam}${u}
    <p class="not">${esc(L('e.kalibreNot'))}</p>
    <div class="tablo" tabindex="0"><table class="kisi"><thead><tr><th>${esc(L('e.ad'))}</th><th>${esc(L('e.tipBaslik'))}</th><th class="say">${esc(L('e.hiz'))}</th><th class="say">${esc(L('e.hataO'))}</th><th>${esc(L('e.kaynak'))}</th></tr></thead><tbody>
    ${S.ekip.kisiler.map((p, i) => `<tr><td>${esc(p.ad)}</td><td><select data-kisiTip="${i}" aria-label="${esc(p.ad)}">${TIP_SIRA.map(x => `<option value="${x}"${x === p.tip ? ' selected' : ''}>${esc(L('tipAd.' + x))}</option>`).join('')}</select></td>
      <td class="say">${esc(bicim(S.lang, p.v * p.e0 * OZEN[p.q0].hiz, 1))}</td><td class="say">${esc(bicim(S.lang, p.k * OZEN[p.q0].hata, 2))}</td><td>${esc(p.kaynak.v === 'dokum' ? L('e.dokumden') : L('e.tipten'))}</td></tr>`).join('')}</tbody></table></div>`;
}
// Son yüklenen döküm yalnız bellekte durur (saklanmaz): sayı yazımı seçilince aynı dosya seçilen yazımla yeniden okunur
let sonDokum = null, okuma = 0; // okuma: hesap bitmeden başka döküm seçilirse geç biten eskisi ekibin yerine yazılmaz
async function dokumYukle(f, sayiYazimi) {
  const benim = ++okuma;
  $('kalibre').innerHTML = `<p class="muted">${esc(L('e.okunuyor'))}</p>`;
  const bytes = await f.arrayBuffer(), kural = S.ekip.bugun >= 0 ? S.kurallar[S.ekip.bugun] : { taban: aktifKural().taban, bloklar: [] };
  try {
    const r = await istek('dokum', { bytes, ad: f.name, secenek: { kural, ortam: S.ortam, takmaAd: $('takma').checked, dil: S.lang, sayiYazimi } }, [bytes]);
    if (benim !== okuma) return;
    S.ekip.kisiler = r.kisiler; S.ekip.rapor = r.rapor; S.ortam = r.ortam; cizEkip();
  } catch (x) { if (benim === okuma) $('kalibre').innerHTML = `<p class="hata">${esc(hataMetni(x))}</p>`; }
}
$('p-ekip').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mod) { S.ekip.mod = b.dataset.mod; cizEkip(); return; }
  if (b.dataset.yazim && sonDokum) { dokumYukle(sonDokum, b.dataset.yazim); return; }
  if (b.id === 'ornekDokum') istek('ornek', { dil: S.lang }).then(csv => indir(S.lang === 'en' ? 'sample-report.csv' : 'ornek-dokum.csv', csv, 'text/csv;charset=utf-8')).catch(x => { $('durum').textContent = hataMetni(x); });
  if (b.id === 'dene2') { calistir(); sekmeyeGec('sonuc'); $('sekmeler').scrollIntoView({ block: 'start' }); }
});
$('p-ekip').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.tip) { S.ekip.tipler[el.dataset.tip] = Math.max(0, Math.min(SINIR.kisi, Math.round(+el.value || 0))); $('tipToplam').textContent = L('e.toplam', { n: TIP_SIRA.reduce((s, x) => s + (+S.ekip.tipler[x] || 0), 0) }); }
  if (el.dataset.ortam && el.type === 'number' && el.value !== '') {
    if (el.dataset.ortam === 'tohum') S.tohum = Math.max(1, Math.round(+el.value));
    else S.ortam = ortamDuzelt({ ...S.ortam, [el.dataset.ortam]: el.dataset.oran ? +el.value / 100 : +el.value });
  }
});
$('p-ekip').addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.ortam && el.type === 'checkbox') S.ortam = ortamDuzelt({ ...S.ortam, [el.dataset.ortam]: el.checked });
  if (el.id === 'bugunKural') S.ekip.bugun = +el.value;
  if (el.dataset.kisitip != null) {
    // Tip değişince etkin hız ve hata korunur (dökümden gelen değer), eğilimler yeni tipten gelir.
    const i = +el.dataset.kisitip, p = S.ekip.kisiler[i], y = TIPLER[el.value];
    const v = p.v * p.e0 * OZEN[p.q0].hiz / (y.e0 * OZEN[y.q0].hiz), k = p.k * OZEN[p.q0].hata / OZEN[y.q0].hata;
    S.ekip.kisiler[i] = kisiDuzelt({ ...y, tip: el.value, ad: p.ad, v, k, kaynak: p.kaynak }, i); cizKalibre();
  }
  if (el.id === 'dosya' && el.files && el.files[0]) {
    const f = el.files[0];
    if (f.size > 20 * 1024 * 1024) { $('kalibre').innerHTML = `<p class="hata">${esc(L('hataKod.tooLarge'))}</p>`; return; }
    el.value = ''; // beklemeden: okunurken seçilen ikinci dosyayı silmesin
    sonDokum = f; await dokumYukle(f);
  }
});

/* ---------------------------------------------------------------- sonuç */
function kpiKart(ad, deger, alt, sinif) { return `<div class="k"><span>${esc(ad)}</span><b class="${sinif || ''}">${esc(deger)}</b>${alt ? `<small>${esc(alt)}</small>` : ''}</div>`; }
function aralik(M, k) { const a = M.aralik[k]; return a ? L('s.aralik', { a: olcutDeger(S.lang, k, a[0]), b: olcutDeger(S.lang, k, a[1]) }) : ''; }
// Telefonda grafik dar çizilir ki yazılar küçülmesin (viewBox ≈ ekran genişliği)
const olcek = () => matchMedia('(max-width: 600px)').matches ? { sol: 78, gen: 360 } : { sol: 96, gen: 560 };
function zorGrafik(r) {
  const K = r.S.K.map((k, i) => ({ ...k, i })).sort((a, b) => b.f - a.f), n = K.length, sat = n > 40 ? 10 : 14, { sol, gen } = olcek(), ic = gen - sol - 30, ust = 18, yuk = ust + n * sat + 22;
  const F = r.ortam.zorPay, x = f => sol + f * ic;
  let s = `<svg viewBox="0 0 ${gen} ${yuk}" role="img" aria-label="${esc(L('s.zorGrafik'))}">`;
  for (const v of [0, 0.25, 0.5, 0.75, 1]) s += `<line class="izg" x1="${x(v)}" x2="${x(v)}" y1="${ust}" y2="${ust + n * sat}"/><text class="ac" x="${x(v)}" y="${ust + n * sat + 15}" text-anchor="middle">${esc(yz(v))}</text>`;
  K.forEach((k, j) => { const y = ust + j * sat; s += `<text x="${sol - 6}" y="${y + sat * 0.72}" text-anchor="end"${n > 40 ? ' font-size="9"' : ''}>${esc(k.ad)}</text><rect class="bar${k.x.a > 0 ? 1 : 0}" x="${sol}" y="${y + 1.5}" width="${Math.max(0.5, k.f * ic)}" height="${sat - 3}" rx="1.5"/>`; });
  s += `<line class="ref" x1="${x(F)}" x2="${x(F)}" y1="${ust - 4}" y2="${ust + n * sat + 2}"/><text x="${x(F)}" y="${ust - 7}" text-anchor="middle" class="ac">${esc(L('s.ekipGeneli'))} ${esc(yz(F))}</text></svg>`;
  return `<figure><figcaption><b>${esc(L('s.zorGrafik'))}</b><span>${esc(L('s.zorGrafikAlt'))}</span></figcaption>${s}
    <div class="lej"><span><i class="l1"></i>${esc(L('s.secici'))}</span><span><i class="l0"></i>${esc(L('s.secmiyor'))}</span></div></figure>`;
}
function esikGrafik(r) {
  const ES = r.S.M.esikler.filter(e => e.tur !== 'adet' || e.esik > 0);
  if (!ES.length) {
    const K = r.S.K.slice().sort((a, b) => b.prim - a.prim), n = K.length, sat = n > 40 ? 10 : 14, { sol, gen } = olcek(), ic = gen - sol - 70, yuk = n * sat + 10, mx = Math.max(1, ...K.map(k => Math.abs(k.prim)));
    let s = `<svg viewBox="0 0 ${gen} ${yuk}" role="img" aria-label="${esc(L('s.primGrafik'))}">`;
    K.forEach((k, j) => { const y = 4 + j * sat, w = Math.abs(k.prim) / mx * ic; s += `<text x="${sol - 6}" y="${y + sat * 0.72}" text-anchor="end">${esc(k.ad)}</text><rect class="bar${k.prim >= 0 ? 1 : 0}" x="${sol}" y="${y + 1.5}" width="${Math.max(0.5, w)}" height="${sat - 3}" rx="1.5"/><text class="ac" x="${sol + w + 4}" y="${y + sat * 0.72}">${esc(olcutDeger(S.lang, 'primKisi', k.prim))}</text>`; });
    return `<figure><figcaption><b>${esc(L('s.primGrafik'))}</b><span>${esc(L('s.primGrafikAlt'))}</span></figcaption>${s}</svg></figure>`;
  }
  const olcu = ES[0].olcu, Q = r.S.K.map(k => olcu === 'zorluk' ? k.W : k.L), es = ES.filter(e => e.olcu === olcu).map(e => e.esik);
  const lo = Math.min(...Q, ...es) * 0.95, hi = Math.max(...Q, ...es) * 1.05, { sol, gen } = olcek(), ic = gen - sol - 16, tipler = TIP_SIRA.filter(x => r.S.K.some(k => k.tip === x)), sat = 30, yuk = tipler.length * sat + 34;
  const x = v => sol + (v - lo) / (hi - lo) * ic;
  let s = `<svg viewBox="0 0 ${gen} ${yuk}" role="img" aria-label="${esc(L('s.esikGrafik'))}">`;
  tipler.forEach((tp, j) => { s += `<text x="${sol - 8}" y="${14 + j * sat + sat / 2}" text-anchor="end">${esc(L('tipAd.' + tp))}</text><line class="izg" x1="${sol}" x2="${gen - 16}" y1="${14 + j * sat + sat / 2}" y2="${14 + j * sat + sat / 2}"/>`; });
  // eksen: uçlar ve eşikler etiketli; eşik etiketi uçlara çok yakınsa uç etiketi yazılmaz
  const uc = [lo, hi].filter(v => es.every(e => Math.abs(x(v) - x(e)) > 50));
  for (const v of uc) s += `<text x="${x(v)}" y="${tipler.length * sat + 30}" text-anchor="${v === lo ? 'start' : 'end'}" class="ac">${esc(bicim(S.lang, Math.round(v / 100) * 100))}</text>`;
  for (const e of es) s += `<line class="esk" x1="${x(e)}" x2="${x(e)}" y1="8" y2="${tipler.length * sat + 16}"/><text x="${x(e)}" y="${tipler.length * sat + 30}" text-anchor="middle">${esc(bicim(S.lang, e))}</text>`;
  const sayac = {};
  r.S.K.forEach((k, i) => { const j = tipler.indexOf(k.tip), m = sayac[k.tip] = (sayac[k.tip] || 0) + 1, dy = ((m % 5) - 2) * 4; const gec = k.esik.some(e => e.olcu === olcu && e.pGec >= 0.5); s += `<circle class="${gec ? 'nk' : 'nk0'}" cx="${x(Q[i])}" cy="${14 + j * sat + sat / 2 + dy}" r="4.5"><title>${esc(k.ad)}: ${esc(bicim(S.lang, Math.round(Q[i])))}</title></circle>`; });
  return `<figure><figcaption><b>${esc(L('s.esikGrafik'))}</b><span>${esc(L('s.esikGrafikAlt'))}</span></figcaption>${s}</svg>
    <div class="lej"><span><i class="l1"></i>${S.lang === 'en' ? 'likely passes' : 'büyük olasılıkla geçiyor'}</span><span><i class="l0"></i>${S.lang === 'en' ? 'likely does not' : 'geçemiyor'}</span></div></figure>`;
}
const NEDEN_SINIF = { kolayIs: 'k1', gizliyor: 'k1', vazgecti: 'k1', esikteDuruyor: 'k1', hedefYukselmesin: 'k1', ozensiz: 'k1', kesinti: 'k1', tempoSiniri: 'k1', dahaCok: 'k2', ozenli: 'k2', yardimArtti: 'k2' };
function kisiTablosu(r) {
  const T = D(), ned = METIN[S.lang].nedenler, o = r.ortam;
  const d = e => 'd' + Math.max(0, Math.min(10, Math.round((e - o.eMin) / (o.eMax - o.eMin) * 10)));
  return `<div class="tablo" tabindex="0"><table class="kisi"><thead><tr>${['ad', 'tip', 'efor', 'ozen', 'kolay', 'zor', 'satir', 'hata', 'prim', 'neden'].map(c => `<th${['efor', 'zor', 'satir', 'hata', 'prim'].includes(c) ? ' class="say"' : ''}>${esc(T.sut[c])}</th>`).join('')}</tr></thead><tbody>
  ${r.S.K.map(k => `<tr><td>${esc(k.ad)}</td><td>${esc(L('tipAd.' + k.tip))}</td><td class="say">${esc(bicim(S.lang, k.x.e, 2))}<span class="efor" aria-hidden="true"><i class="${d(k.x.e)}"></i></span></td>
    <td>${esc(T.ozen[k.x.q])}</td><td>${esc(k.x.a >= 1 ? T.evet : k.x.a > 0 ? T.yari : T.hayir)}</td><td class="say">${esc(yz(k.f))}</td><td class="say">${esc(bicim(S.lang, Math.round(k.L)))}</td>
    <td class="say">${esc(bicim(S.lang, k.E, 0))}${k.gizli >= 0.5 ? ` (${esc(bicim(S.lang, k.gizli, 0))})` : ''}</td><td class="say">${esc(olcutDeger(S.lang, 'primKisi', k.prim))}</td>
    <td>${k.neden.map(n => `<span class="etk ${NEDEN_SINIF[n] || ''}">${esc(ned[n] || n)}</span>`).join('')}</td></tr>`).join('')}</tbody></table></div>`;
}
function cizSonuc() {
  const r = S.sonuc, el = $('sonuc');
  if (!r) { el.innerHTML = `<p class="muted">${esc(L('s.yok'))}</p>`; return; }
  const M = r.S.M, B = r.B.M, d = degisim(r.S, r.B), en = S.lang === 'en';
  const eski = sonucEski() ? `<p class="uyari">${en ? 'The rule, team or environment changed since this run.' : 'Bu denemeden sonra kural, ekip ya da ortam değişti.'} <button type="button" class="link" data-yenile>${esc(L('k.dene'))}</button></p>` : '';
  const kpi = [
    kpiKart(L('kpi.cikti'), isaret(d.cikti), L('s.primsiz', { v: olcutDeger(S.lang, 'cikti', B.cikti) }), d.cikti > 0.01 ? 'iyi' : d.cikti < -0.01 ? 'kotu' : ''),
    kpiKart(L('kpi.primKisi'), olcutDeger(S.lang, 'primKisi', M.primKisi), aralik(M, 'primKisi')),
    kpiKart(L('kpi.birimMaliyet'), isaret(d.birimMaliyet), olcutDeger(S.lang, 'birimMaliyet', M.birimMaliyet) + ' · ' + L('s.primsiz', { v: olcutDeger(S.lang, 'birimMaliyet', B.birimMaliyet) }), d.birimMaliyet < -0.01 ? 'iyi' : d.birimMaliyet > 0.01 ? 'kotu' : ''),
    kpiKart(L('kpi.hata'), olcutDeger(S.lang, 'hataGercek', M.hataGercek), L('kpi.hataAlt', { v: olcutDeger(S.lang, 'hataSayilan', M.hataSayilan) }) + ' · ' + L('s.primsiz', { v: olcutDeger(S.lang, 'hataGercek', B.hataGercek) }), M.hataGercek > B.hataGercek * 1.1 + 0.05 ? 'kotu' : M.hataGercek < B.hataGercek * 0.95 ? 'iyi' : ''),
    kpiKart(L('kpi.zor'), yz(M.zorYogunluk), L('kpi.zorAlt', { v: yz(r.ortam.zorPay) }), M.zorYogunluk > r.ortam.zorPay + 0.1 ? 'kotu' : ''),
    kpiKart(L('kpi.yardim'), olcutDeger(S.lang, 'yardim', M.yardim), L('s.primsiz', { v: olcutDeger(S.lang, 'yardim', B.yardim) }), B.yardim > 0 && M.yardim < 0.7 * B.yardim ? 'kotu' : ''),
  ].join('');
  const dog = r.nash ? (r.nash.nash ? L('s.nash', { tur: M.tur }) : L('s.nashYok', { k: yz(r.nash.enBuyukKazanc, 2) })) : '';
  el.innerHTML = `${eski}<p class="ozet">${esc(ozetCumle(r, S.lang))}</p>
    <p class="muted fs13 m0">${esc(r.kural.ad)} · ${esc(L('s.sure', { n: r.kisiler.length, t: r.sure }))} · <button type="button" class="link" data-git="kural">${esc(L('tab.kural'))}</button> · <button type="button" class="link" data-git="acik">${esc(L('tab.acik'))} (${r.bulgular.length})</button></p>
    <div class="kpi">${kpi}</div>
    <p class="muted fs13 m0">${esc(maliyetNotu(S.lang, r.ortam))}</p>
    <div class="grafikler">${zorGrafik(r)}${esikGrafik(r)}</div>
    <h2 class="h3">${esc(L('s.kisiler'))}</h2>${kisiTablosu(r)}
    <div class="eylem"><button type="button" class="ikinci" data-indir="rapor">${esc(L('s.rapor'))}</button><button type="button" class="ikinci" data-indir="csv">${esc(L('s.csv'))}</button>
      <button type="button" class="link" data-indir="tarif">${esc(L('s.tarifKaydet'))}</button><button type="button" class="link" data-tarifYukle>${esc(L('s.tarifYukle'))}</button></div>
    <p class="dogrula">${esc(dog)}${M.yakinsadi ? '' : ' ' + esc(L('s.yakinsamadi', { tur: M.tur }))}</p>`;
}
const tarih = () => yerelGun();
const dosyaAdi = s => String(s).toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'kural';
function indir(ad, icerik, tip) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icerik], { type: tip })); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
function tarif() { return { uygulama: 'tesvik-laboratuvari', surum: SURUM, kurallar: S.kurallar, aktif: S.aktif, ekip: { mod: S.ekip.mod, tipler: S.ekip.tipler, kisiler: S.ekip.kisiler }, ortam: S.ortam, tohum: S.tohum }; }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.git) sekmeyeGec(b.dataset.git);
  if (b.hasAttribute('data-yenile')) calistir();
  if (b.dataset.indir === 'rapor' && S.sonuc) indir(`tesvik-${dosyaAdi(S.sonuc.kural.ad)}.md`, kuralRaporu(S.sonuc, S.lang, tarih()), 'text/markdown;charset=utf-8');
  if (b.dataset.indir === 'csv' && S.sonuc) indir(`tesvik-${dosyaAdi(S.sonuc.kural.ad)}-kisiler.csv`, kisiCsv(S.sonuc, S.lang), 'text/csv;charset=utf-8');
  if (b.dataset.indir === 'tarif') indir('tesvik-tarif.json', JSON.stringify(tarif(), null, 2), 'application/json');
  if (b.dataset.indir === 'kars' && S.kars) indir('tesvik-karsilastirma.md', karsilastirmaRaporu(S.kars, S.lang, tarih()), 'text/markdown;charset=utf-8');
  if (b.hasAttribute('data-tarifyukle')) $('tarifDosya').click();
});
$('tarifDosya').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (f.size > 300000) throw 0;
    const j = JSON.parse(await f.text());
    const kurallar = (Array.isArray(j.kurallar) ? j.kurallar : []).slice(0, SINIR.kural).map(kuralDuzelt);
    if (!kurallar.length) throw 0;
    S.kurallar = kurallar; S.aktif = Math.max(0, Math.min(kurallar.length - 1, Math.floor(+j.aktif || 0)));
    const ek = j.ekip || {};
    S.ekip.mod = ek.mod === 'dokum' && Array.isArray(ek.kisiler) && ek.kisiler.length ? 'dokum' : 'tip';
    if (ek.tipler && typeof ek.tipler === 'object') for (const x of TIP_SIRA) S.ekip.tipler[x] = Math.max(0, Math.min(SINIR.kisi, Math.round(+ek.tipler[x] || 0)));
    S.ekip.kisiler = S.ekip.mod === 'dokum' ? ek.kisiler.slice(0, SINIR.kisi).map(kisiDuzelt) : null; S.ekip.rapor = null;
    S.ortam = ortamDuzelt(j.ortam); S.tohum = Math.max(1, Math.floor(+j.tohum || 1));
    hepsiniCiz(); calistir();
  } catch { $('durum').textContent = L('hataKod.tarif'); }
});

/* ---------------------------------------------------------------- açıklar */
function denemeTablosu(d) {
  const ol = ['cikti', 'primKisi', 'birimMaliyet', 'hataGercek', 'zorYogunluk', 'yardim'], yon = { cikti: 1, primKisi: -1, birimMaliyet: -1, hataGercek: -1, zorYogunluk: -1, yardim: 1 };
  const say = r => `${r.bulgular.filter(b => b.onem === 'yuksek').length}/${r.bulgular.filter(b => b.onem === 'orta').length}`;
  return `<div class="tablo" tabindex="0"><table><thead><tr><th></th><th class="say">${esc(L('a.once'))}</th><th class="say">${esc(L('a.sonra'))}</th></tr></thead><tbody>
    ${ol.map(k => { const a = d.once.S.M[k], b = d.sonra.S.M[k], fark = (b - a) * yon[k], s = Math.abs(b - a) < 1e-9 * Math.max(1, Math.abs(a)) ? '' : fark > 0 ? 'iyi' : 'kotu'; return `<tr><td>${esc(D().olcut[k])}</td><td class="say">${esc(olcutDeger(S.lang, k, a))}</td><td class="say ${s}">${esc(olcutDeger(S.lang, k, b))}</td></tr>`; }).join('')}
    <tr><td>${esc(L('a.acikSayisi'))}</td><td class="say">${say(d.once)}</td><td class="say">${say(d.sonra)}</td></tr></tbody></table></div>`;
}
function cizAciklar() {
  const r = S.sonuc, el = $('aciklar');
  if (!r) { el.innerHTML = `<p class="muted">${esc(L('s.yok'))}</p>`; return; }
  if (!r.bulgular.length) { el.innerHTML = `<p class="ozet">${esc(L('a.yok'))}</p>`; return; }
  el.innerHTML = `<p class="muted fs13 m0">${esc(r.kural.ad)}</p><div class="bulgular">${r.bulgular.map((b, i) => {
    const m = bulguMetni(b, S.lang), d = S.deneme[i];
    return `<article class="bulgu ${b.onem}"><span class="onem">${esc(L('onem.' + b.onem))}</span><h3>${esc(m.baslik)}</h3><p>${esc(m.metin)}</p>${m.oneri ? `<p class="oneri">${esc(m.oneri)}</p>` : ''}
      ${b.yama ? `<div class="eylem"><button type="button" class="ikinci" data-dene="${i}">${esc(L('a.dene'))}</button></div>` : (m.oneri ? `<p class="not">${esc(L('a.yamaYok'))}</p>` : '')}
      ${d ? `<div class="denemeSonuc">${d.hata ? `<p class="hata">${esc(d.hata)}</p>` : denemeTablosu(d) + `<p class="m0">${esc(ozetCumle(d.sonra, S.lang))}</p><div class="eylem"><button type="button" class="ana" data-uygula="${i}">${esc(L('a.uygula'))}</button>${S.kurallar.length < SINIR.kural ? `<button type="button" class="ikinci" data-yeniKural="${i}">${esc(L('a.yeni'))}</button>` : ''}</div>`}</div>` : ''}</article>`;
  }).join('')}</div>`;
}
$('aciklar').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dene != null) {
    const i = +b.dataset.dene;
    try { S.deneme[i] = await istek('dene', { girdi: girdi(S.kurallar[S.aktif], false), bulgu: i }); } catch (x) { S.deneme[i] = { hata: hataMetni(x) }; }
    cizAciklar(); const kart = document.querySelectorAll('.bulgu')[i]; if (kart) kart.scrollIntoView({ block: 'nearest' });
  }
  const yeni = b.dataset.yenikural != null;
  if (b.dataset.uygula != null || yeni) {
    const d = S.deneme[+(b.dataset.uygula ?? b.dataset.yenikural)]; if (!d || !d.sonra) return;
    const k = { ...d.sonra.kural, ad: yeni ? (S.kurallar[S.aktif].ad + (S.lang === 'en' ? ' + fix' : ' + öneri')).slice(0, 60) : S.kurallar[S.aktif].ad };
    if (yeni) { S.kurallar.push(k); S.aktif = S.kurallar.length - 1; } else S.kurallar[S.aktif] = k;
    S.ortam = ortamDuzelt(d.sonra.ortam);
    $('durum').textContent = L(yeni ? 'a.eklendi' : 'a.uygulandi');
    cizKural(); cizEkip(); await calistir(); sekmeyeGec('sonuc');
  }
});

/* ---------------------------------------------------------------- karşılaştır */
const YON = { cikti: 1, primKisi: -1, birimMaliyet: -1, hataGercek: -1, zorYogunluk: -1, gini: -1, yardim: 1, emekUyum: 1 };
function cizKars() {
  const el = $('kars');
  if (S.kurallar.length < 2) { el.innerHTML = `<p>${esc(L('c.tek'))}</p><button type="button" class="ikinci" data-git="kural">${esc(L('tab.kural'))}</button>`; return; }
  if (!S.kars || karsEski()) { el.innerHTML = `<h2 class="h3">${esc(L('c.baslik'))}</h2><p class="muted">${esc(L('k.calisiyor'))}</p>`; return; }
  const R = S.kars.sonuclar, B = R[0].B.M, enIyi = R[S.kars.siralama[0].i];
  const satir = k => {
    const v = R.map(r => r.S.M[k]); let hedef = null;
    if (YON[k]) { const g = v.filter(Number.isFinite); hedef = YON[k] > 0 ? Math.max(...g) : Math.min(...g); }
    return `<tr><td>${esc(D().olcut[k])}</td><td class="say muted">${esc(olcutDeger(S.lang, k, B[k]))}</td>${v.map(x => `<td class="say${hedef != null && x === hedef && R.length > 1 ? ' en' : ''}">${esc(olcutDeger(S.lang, k, x))}</td>`).join('')}</tr>`;
  };
  el.innerHTML = `<h2 class="h3">${esc(L('c.baslik'))}</h2>
    <p class="ozet">${esc(L('c.enDengeli', { ad: enIyi.kural.ad }))} ${esc(ozetCumle(enIyi, S.lang))}</p>
    <div class="tablo kars"><table><thead><tr><th></th><th class="say">${esc(L('c.primsiz'))}</th>${R.map((r, i) => `<th class="say">${harf(i)}<small>${esc(r.kural.ad)}</small></th>`).join('')}</tr></thead><tbody>
    ${OLCUT_SIRA.map(satir).join('')}
    <tr><td>${esc(L('c.yuksek'))}</td><td></td>${R.map(r => { const n = r.bulgular.filter(b => b.onem === 'yuksek').length; return `<td class="say${n === 0 ? ' en' : ''}">${n}</td>`; }).join('')}</tr></tbody></table></div>
    <p class="not">${esc(L('c.not'))} ${esc(maliyetNotu(S.lang, S.kars.sonuclar[0].ortam))}</p>
    <div class="eylem"><button type="button" class="ikinci" data-indir="kars">${esc(L('c.rapor'))}</button></div>`;
}

/* ---------------------------------------------------------------- dil ve açılış */
function metinler() {
  document.documentElement.lang = S.lang; document.title = L('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = L(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-attr]')) for (const cift of el.dataset.i18nAttr.split(',')) { const [ad, k] = cift.split(':'); el.setAttribute(ad, L(k)); }
  $('giris').textContent = L('giris', { n: TIP_SIRA.reduce((s, x) => s + (+S.ekip.tipler[x] || 0), 0), kural: S.kurallar[0].ad });
}
/* ---------------------------------------------------------------- taslağı saklama */
// Kullanıcı kararı (19 Aralık 2026): kurulan kurallar ve tip sayıları tarayıcıda saklanır, yenileyince geri gelir.
// Döküm (kişi adları, kişisel veri) saklanmaz: yenileyince ekip tip sayılarına döner. Okunan veri tarif dosyası gibi
// kuralDuzelt ile sınırlandırılır; bozuksa yok sayılır.
const TASLAK = 'tesvik-taslak';
function taslakKaydet() {
  try { localStorage.setItem(TASLAK, JSON.stringify({ surum: SURUM, kurallar: S.kurallar, aktif: S.aktif, tipler: S.ekip.tipler, maliyetKat: S.ortam.maliyetKat })); } catch { /* depolama kapalı ya da dolu */ }
}
function taslakOku() {
  try {
    const j = JSON.parse(localStorage.getItem(TASLAK) || 'null'); if (!j || typeof j !== 'object') return;
    const kurallar = (Array.isArray(j.kurallar) ? j.kurallar : []).slice(0, SINIR.kural).map(kuralDuzelt);
    if (kurallar.length) {
      // şablon adı başka dilde saklandıysa bu dile çevrilir (dil düğmesindeki kural)
      for (const k of kurallar) for (const sb of Object.values(SABLONLAR)) for (const d of Object.keys(sb.ad)) if (d !== S.lang && k.ad === sb.ad[d]) k.ad = sb.ad[S.lang];
      S.kurallar = kurallar; S.aktif = Math.max(0, Math.min(kurallar.length - 1, Math.floor(+j.aktif || 0)));
    }
    if (j.maliyetKat != null) S.ortam = ortamDuzelt({ ...S.ortam, maliyetKat: j.maliyetKat });
    if (j.tipler && typeof j.tipler === 'object') for (const x of TIP_SIRA) S.ekip.tipler[x] = Math.max(0, Math.min(SINIR.kisi, Math.round(+j.tipler[x] || 0)));
  } catch { /* bozuk saklı veri: varsayılanla açılır */ }
}
let taslakZaman = 0;
for (const olay of ['input', 'change', 'click']) document.addEventListener(olay, () => { clearTimeout(taslakZaman); taslakZaman = setTimeout(taslakKaydet, 150); });
taslakOku();
// İki sekme (ekran testi iki_sekme, 20 Aralık 2026): her sekme bütün taslağı tek anahtara yazar. Öbür sekme yazınca bu sekme
// taslağı ondan yeniden okur; yoksa bu sekmenin bir sonraki tıklaması öbüründe kurulan kuralı sessizce siliyordu.
addEventListener('storage', e => {
  if (e.key !== TASLAK || e.newValue == null) return;
  clearTimeout(taslakZaman); taslakOku(); S.sonucAnahtar = ''; S.karsAnahtar = ''; hepsiniCiz(); if (S.sonuc) calistir();
});

function hepsiniCiz() { metinler(); cizSekmeler(); cizKural(); cizEkip(); cizSonuc(); cizAciklar(); cizKars(); mesgulCiz(); }
$('langSwitch').addEventListener('click', () => {
  const eski = S.lang; S.lang = eski === 'tr' ? 'en' : 'tr';
  // şablon adlarını yeni dile çevir (kullanıcının yazdığı adlara dokunma)
  for (const k of S.kurallar) for (const s of Object.values(SABLONLAR)) if (k.ad === s.ad[eski]) k.ad = s.ad[S.lang];
  const u = new URL(location.href); u.searchParams.set('lang', S.lang); history.replaceState(null, '', u);
  S.sonucAnahtar = ''; S.karsAnahtar = '';
  hepsiniCiz(); if (S.sonuc) calistir();
});
hepsiniCiz();
calistir();
