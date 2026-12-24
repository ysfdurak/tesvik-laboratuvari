// Teşvik Laboratuvarı · rapor: tek kuralın ya da karşılaştırmanın Markdown raporu, kişi tablosunun CSV'si.
import { SURUM, ASGARI_BRUT } from './model.js';
import { okunus, bicim } from './kural.js';
import { bulguMetni } from './acik.js';
import { ozetCumle, degisim, KARAR_OLCUTLERI } from './core.js';
import { ek } from './tr.js';

const md = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\\`*_{}\[\]|#]/g, c => '\\' + c).replace(/\r?\n/g, ' ');
const yz = (dil, x, d = 1) => dil === 'en' ? bicim(dil, x * 100, d) + '%' : '%' + bicim(dil, x * 100, d);
const tl = (dil, x) => dil === 'en' ? '₺' + bicim(dil, Math.round(x)) : bicim(dil, Math.round(x)) + ' ₺';
const isaretli = (dil, x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + yz(dil, Math.abs(x), d);

/** Maliyet rakamının neyi kapsadığı: ekranda, raporda ve MCP'de aynı cümle (TSV-02). */
export function maliyetNotu(dil, ortam) {
  const k = ortam.maliyetKat, x = bicim(dil, k, 4);
  if (dil === 'en') return k > 1 ? `Cost is the employer's cost: gross pay × ${x}. The factor scales the amounts; percentage changes stay the same.` : 'Cost is based on gross pay; the employer\'s social security share is not included. Enter an employer cost factor on the Rule tab to add it.';
  return k > 1 ? `Maliyet işverene göredir: brüt ücret × ${x}. Katsayı tutarları büyütür, yüzde değişimi değiştirmez.` : 'Maliyet brüt ücret üzerindendir; işverenin SGK payı dahil değil. Kural sekmesinden işveren maliyet katsayısı girersen eklenir.';
}
/** Taban ücret alanının notu: içinde bulunulan yılın ve biliniyorsa sonraki yılın brüt asgari ücreti. Yıl bilinmiyorsa boş: eski rakam gösterilmez. */
export function asgariNotu(dil, yil) {
  if (!ASGARI_BRUT[yil]) return '';
  const l = [yil, yil + 1].filter(y => ASGARI_BRUT[y]).map(y => dil === 'en' ? `${tl('en', ASGARI_BRUT[y])} in ${y}` : `${ek(String(y), 'bulunma')} ${tl('tr', ASGARI_BRUT[y])}`).join(', ');
  return dil === 'en' ? `Gross minimum wage in Türkiye: ${l}.` : `Brüt asgari ücret: ${l}.`;
}

export const METIN = {
  tr: {
    baslik: 'Teşvik Laboratuvarı raporu', kural: 'Kural', ekip: 'Ekip', ozet: 'Özet', olcutler: 'Ölçütler', acik: 'Açıklar ve öneriler', kisiler: 'Kişiler', notlar: 'Model notları',
    onem: { yuksek: 'yüksek önem', orta: 'orta önem', dusuk: 'düşük önem' }, olcut: 'Ölçüt', deger: 'Değer', primsiz: 'Primsiz', aralik: 'Aylar arası (%10–%90)', yok: 'Belirgin bir açık bulunmadı.', oneri: 'Öneri',
    k: { cikti: 'Çıktı (iş birimi)', satir: 'Satır', primKisi: 'Kişi başı prim (ay)', birimMaliyet: 'İş birimi başına maliyet', hataGercek: 'Gerçek hata (binde)', hataSayilan: 'Sayılan hata (binde)', gini: 'Ücret eşitsizliği (Gini)', zorYogunluk: 'Zor iş yükü (en çok yüklenen beşte bir)', yardim: 'Yardım (saat/ay)', emekUyum: 'Emek-kazanç uyumu', eforOrt: 'Ortalama efor' },
    sut: ['Kişi', 'Tip', 'Efor', 'Özen', 'Kolay iş seçimi', 'Yardım (saat)', 'Zor iş payı', 'Satır', 'Gerçek hata', 'Gizlenen', 'Ücret', 'Prim', 'Neden'],
    ozen: ['özensiz', 'normal', 'özenli'], tip: { hizli: 'Hızlı', titiz: 'Titiz', ortalama: 'Ortalama', bedavaci: 'Bedavacı', yeni: 'Yeni başlayan' },
    nedenler: { kolayIs: 'kolay işleri seçiyor', ozensiz: 'özeni azalttı', ozenli: 'özeni artırdı', yardimAzaldi: 'yardımı azalttı', yardimArtti: 'yardımı artırdı', gizliyor: 'hata gizliyor', kaydiriyor: 'işi sonraki aya kaydırıyor', tempoSiniri: 'tempo tavanında', dahaCok: 'daha çok çalışıyor', dahaAz: 'daha az çalışıyor', esikteDuruyor: 'eşiği geçip duruyor', vazgecti: 'eşiğe uzak, denemiyor', tavanda: 'tavana dayandı', kaliteKapisi: 'kalite kapısını geçemiyor', kesinti: 'ücretinden kesinti var', ekipYavas: 'ekibin temposuna uydu', hedefYukselmesin: 'hedef yükselmesin diye yavaş' },
    not: (r) => [
      'Sade bir modeldir: herkes kurala göre kendisi için en iyi davranışı seçer, kimse tek başına değiştirmek istemeyene kadar hesap tekrarlanır (Nash dengesi).',
      `Akılcılık ${bicim('tr', r.ortam.akilcilik, 2)}: 1'in altında insanlar alışkanlıklarından daha zor ayrılır.`,
      `Ay ${bicim('tr', r.ortam.saat)} saat; satırların ${ek(yz('tr', r.ortam.zorPay, 0), 'iyelik')} zor, zor satır ${bicim('tr', r.ortam.zorKat, 1)} kat sürer; iş ${r.ortam.isSecimi ? 'havuzdan seçilebiliyor' : 'sistem tarafından atanıyor'}.`,
      'İş birimi: kolay satır eşdeğeri (zor satır, süresi kadar sayılır).',
      maliyetNotu('tr', r.ortam),
      'Davranış eğilimleri (teşvike duyarlılık, dürüstlük, yardım) veriden çıkmaz; tip varsayılanıdır.',
      'Hukuk notları bilgi amaçlıdır, hukuki görüş değildir.'],
  },
  en: {
    baslik: 'Incentive Lab report', kural: 'Rule', ekip: 'Team', ozet: 'Summary', olcutler: 'Measures', acik: 'Loopholes and suggestions', kisiler: 'People', notlar: 'Model notes',
    onem: { yuksek: 'high', orta: 'medium', dusuk: 'low' }, olcut: 'Measure', deger: 'Value', primsiz: 'No bonus', aralik: 'Across months (10–90%)', yok: 'No clear loophole found.', oneri: 'Suggestion',
    k: { cikti: 'Output (work units)', satir: 'Lines', primKisi: 'Bonus per person (month)', birimMaliyet: 'Cost per work unit', hataGercek: 'Real errors (per 1,000)', hataSayilan: 'Counted errors (per 1,000)', gini: 'Pay inequality (Gini)', zorYogunluk: 'Hard-work load (most loaded fifth)', yardim: 'Helping (hours/month)', emekUyum: 'Effort-pay alignment', eforOrt: 'Average effort' },
    sut: ['Person', 'Type', 'Effort', 'Care', 'Picks easy work', 'Helping (h)', 'Hard share', 'Lines', 'Real errors', 'Hidden', 'Pay', 'Bonus', 'Why'],
    ozen: ['careless', 'normal', 'careful'], tip: { hizli: 'Fast', titiz: 'Meticulous', ortalama: 'Average', bedavaci: 'Free rider', yeni: 'Newcomer' },
    nedenler: { kolayIs: 'picks easy work', ozensiz: 'less careful', ozenli: 'more careful', yardimAzaldi: 'helps less', yardimArtti: 'helps more', gizliyor: 'hides errors', kaydiriyor: 'shifts work to next month', tempoSiniri: 'at the pace ceiling', dahaCok: 'works harder', dahaAz: 'works less', esikteDuruyor: 'stops past the threshold', vazgecti: 'far from the threshold, not trying', tavanda: 'hit the cap', kaliteKapisi: 'cannot pass the quality gate', kesinti: 'loses base pay', ekipYavas: 'matches the team pace', hedefYukselmesin: 'slows so the target does not rise' },
    not: (r) => [
      'A simple model: everyone picks what is best for them under the rule; the calculation repeats until nobody wants to change alone (Nash equilibrium).',
      `Rationality ${bicim('en', r.ortam.akilcilik, 2)}: below 1 people stick closer to their habits.`,
      `A month is ${bicim('en', r.ortam.saat)} hours; ${yz('en', r.ortam.zorPay, 0)} of lines are hard and take ${bicim('en', r.ortam.zorKat, 1)}× as long; work is ${r.ortam.isSecimi ? 'picked from a pool' : 'assigned by the system'}.`,
      'Work unit: easy-line equivalent (a hard line counts as long as it takes).',
      maliyetNotu('en', r.ortam),
      'Behavioural tendencies (responsiveness, honesty, helping) do not come from data; they are type defaults.',
      'Legal notes are information, not legal advice.'],
  },
};

export function olcutDeger(dil, k, v) {
  if (v == null || !Number.isFinite(v)) return '—';
  if (k === 'cikti' || k === 'satir' || k === 'yardim') return bicim(dil, Math.round(v));
  if (k === 'primKisi') return tl(dil, v);
  const sabit = (x, d) => Number(x).toLocaleString(dil === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  if (k === 'birimMaliyet') return dil === 'en' ? '₺' + sabit(v, 2) : sabit(v, 2) + ' ₺';
  if (k === 'hataGercek' || k === 'hataSayilan') return sabit(v, 2);
  if (k === 'zorYogunluk') return yz(dil, v, 0);
  return sabit(v, 2);
}
export const OLCUT_SIRA = ['cikti', 'primKisi', 'birimMaliyet', 'hataGercek', 'hataSayilan', 'zorYogunluk', 'gini', 'yardim', 'emekUyum', 'eforOrt'];

export function kuralRaporu(r, dil = 'tr', tarih = '') {
  const T = METIN[dil] || METIN.tr, M = r.S.M, B = r.B.M, d = degisim(r.S, r.B), o = [];
  o.push(`# ${T.baslik}: ${md(r.kural.ad)}`, '', `${tarih ? tarih + ' · ' : ''}${dil === 'en' ? 'version' : 'sürüm'} ${SURUM} · ${dil === 'en' ? 'seed' : 'tohum'} ${r.tohum}`, '');
  o.push(`## ${T.ozet}`, '', md(ozetCumle(r, dil)), '');
  o.push(`## ${T.kural}`, '', ...okunus(r.kural, dil, r.ortam).map(s => '- ' + md(s)), '');
  const tipSay = r.kisiler.reduce((m, p) => { m[p.tip] = (m[p.tip] || 0) + 1; return m; }, {});
  o.push(`## ${T.ekip}`, '', `${r.kisiler.length} ${dil === 'en' ? 'people' : 'kişi'}: ` + Object.entries(tipSay).map(([t, n]) => `${T.tip[t]} ${n}`).join(', ') + '.', '');
  o.push(`## ${T.olcutler}`, '', `| ${T.olcut} | ${T.deger} | ${T.primsiz} | ${T.aralik} |`, '|---|---:|---:|---|');
  for (const k of OLCUT_SIRA) { const a = M.aralik[k]; o.push(`| ${T.k[k]} | ${olcutDeger(dil, k, M[k])} | ${olcutDeger(dil, k, B[k])} | ${a ? olcutDeger(dil, k, a[0]) + ' – ' + olcutDeger(dil, k, a[1]) : ''} |`); }
  o.push('', `${dil === 'en' ? 'Change in output' : 'Çıktıdaki değişim'}: ${isaretli(dil, d.cikti)}; ${dil === 'en' ? 'cost per work unit' : 'iş birimi başına maliyet'}: ${isaretli(dil, d.birimMaliyet)}.`, '');
  o.push(`## ${T.acik}`, '');
  if (!r.bulgular.length) o.push(T.yok, '');
  for (const b of r.bulgular) { const t = bulguMetni(b, dil); o.push(`### ${md(t.baslik)} (${T.onem[b.onem]})`, '', md(t.metin), ''); if (t.oneri) o.push(`**${T.oneri}:** ${md(t.oneri)}`, ''); }
  o.push(`## ${T.kisiler}`, '', '| ' + T.sut.join(' | ') + ' |', '|' + T.sut.map((_, i) => i >= 2 && i <= 11 ? '---:' : '---').join('|') + '|');
  for (const k of r.S.K) o.push('| ' + [md(k.ad), T.tip[k.tip], bicim(dil, k.x.e, 3), T.ozen[k.x.q], yz(dil, k.x.a, 0), k.x.h, yz(dil, k.f, 0), bicim(dil, Math.round(k.L)), bicim(dil, k.E, 1), bicim(dil, k.gizli, 1), tl(dil, k.ucret), tl(dil, k.prim), k.neden.map(n => T.nedenler[n]).join(', ')].join(' | ') + ' |');
  o.push('', `## ${T.notlar}`, '', ...T.not(r).map(s => '- ' + s));
  if (r.nash) o.push(`- ${dil === 'en' ? 'Equilibrium check' : 'Denge doğrulaması'}: ${r.nash.nash ? (dil === 'en' ? 'passed' : 'geçti') : (dil === 'en' ? 'failed' : 'geçmedi')} (${yz(dil, r.nash.enBuyukKazanc, 2)}).`);
  return o.join('\n') + '\n';
}

export function karsilastirmaRaporu(K, dil = 'tr', tarih = '') {
  const T = METIN[dil] || METIN.tr, S = K.sonuclar, o = [];
  o.push(`# ${T.baslik}: ${dil === 'en' ? 'comparison' : 'karşılaştırma'}`, '', `${tarih ? tarih + ' · ' : ''}${dil === 'en' ? 'version' : 'sürüm'} ${SURUM}`, '');
  const en = S[K.siralama[0].i];
  o.push(`${dil === 'en' ? 'Most balanced' : 'En dengeli'}: **${md(en.kural.ad)}**. ${md(ozetCumle(en, dil))}`, '');
  o.push(`| ${T.olcut} | ${T.primsiz} | ` + S.map(s => md(s.kural.ad)).join(' | ') + ' |', '|---|---:|' + S.map(() => '---:').join('|') + '|');
  for (const k of OLCUT_SIRA) o.push(`| ${T.k[k]} | ${olcutDeger(dil, k, S[0].B.M[k])} | ` + S.map(s => olcutDeger(dil, k, s.S.M[k])).join(' | ') + ' |');
  o.push(`| ${dil === 'en' ? 'High-severity loopholes' : 'Yüksek önemde açık'} | | ` + S.map(s => s.bulgular.filter(b => b.onem === 'yuksek').length).join(' | ') + ' |', '', maliyetNotu(dil, S[0].ortam), '');
  for (const s of S) { o.push(`## ${md(s.kural.ad)}`, '', ...okunus(s.kural, dil, s.ortam).map(x => '- ' + md(x)), ''); for (const b of s.bulgular) { const t = bulguMetni(b, dil); o.push(`- **${md(t.baslik)}**: ${md(t.metin)}`); } o.push(''); }
  return o.join('\n') + '\n';
}

// CSV (Türkçe Excel için ; ve BOM); = + - @ ile başlayan metin hücreleri formül olarak çalışmasın diye ' ile başlar.
const hucre = (v, ayrac) => {
  let s = v == null ? '' : String(v);
  // Yalnız hücrenin tamamı sayıysa (-5, 1.250,75) dokunulmaz: "-2+3+cmd|..." eksi ve rakamla başlasa da formüldür.
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^[-+]?\d[\d.,]*%?$/.test(s)) s = "'" + s;
  return /["\r\n]/.test(s) || s.includes(ayrac) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export function kisiCsv(r, dil = 'tr') {
  const T = METIN[dil] || METIN.tr, ay = dil === 'en' ? ',' : ';', sayi = (x, d) => dil === 'en' ? x.toFixed(d) : x.toFixed(d).replace('.', ',');
  const satir = [T.sut.map(x => hucre(x, ay)).join(ay)];
  for (const k of r.S.K) satir.push([k.ad, T.tip[k.tip], sayi(k.x.e, 3), T.ozen[k.x.q], sayi(k.x.a, 1), k.x.h, sayi(k.f, 3), Math.round(k.L), sayi(k.E, 1), sayi(k.gizli, 1), Math.round(k.ucret), Math.round(k.prim), k.neden.map(n => T.nedenler[n]).join(' / ')].map(x => hucre(x, ay)).join(ay));
  return '﻿' + satir.join('\r\n') + '\r\n';
}
