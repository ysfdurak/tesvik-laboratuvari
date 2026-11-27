// Tohumlu rastgele sayı üreteci. Math.random hiç kullanılmaz: aynı tohum her zaman aynı ekibi
// ve aynı gerçekleşmeyi verir. Ekip ve her gerçekleşme kendi alt tohumunu alır (alt).

// FNV-1a: metinden 32 bitlik sayı (alt tohum türetmek için)
export function hash32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export class Rng {
  constructor(seed) { this.s = (seed >>> 0) || 1; this._g = null; }
  // mulberry32: hızlı, 2^32 dönemli, istatistiksel olarak bu iş için yeterli
  next() { let t = (this.s = (this.s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  alt(ad) { return new Rng(hash32(String(this.s) + ':' + ad)); }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  float(a, b) { return a + this.next() * (b - a); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  // Box-Muller (ikinci değer saklanır)
  normal(mu = 0, sd = 1) {
    if (this._g != null) { const g = this._g; this._g = null; return mu + sd * g; }
    let u = 0; while (u === 0) u = this.next();
    const v = this.next(), r = Math.sqrt(-2 * Math.log(u));
    this._g = r * Math.sin(2 * Math.PI * v);
    return mu + sd * r * Math.cos(2 * Math.PI * v);
  }
  // ortanca (median) ve sigma ile log-normal: fiyat, süre gibi sağa çarpık değerler
  lognormal(median, sigma) { return median * Math.exp(this.normal(0, sigma)); }
  exp(mean) { let u = 0; while (u === 0) u = this.next(); return -mean * Math.log(u); }
  // 1'den başlayan geometrik: sepet büyüklüğü gibi
  geometric(p) { let k = 1; while (this.next() > p && k < 1000) k++; return k; }
  poisson(l) { if (l > 30) return Math.max(0, Math.round(this.normal(l, Math.sqrt(l)))); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= this.next(); } while (p > L); return k - 1; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
