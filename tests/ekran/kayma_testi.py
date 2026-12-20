#!/usr/bin/env python3
"""Açılışta düzen kayması (CLS) ve ilk boyama (LCP): telefonda, yavaş ağda ve yavaş işlemcide ölçülür; yerelde hızlı açılışta görünmez.
CLS sınırı 0,1 (Google'ın "iyi" eşiği; gece ölçümünün bütçesi 0,25). LCP sınırı 2500 ms (gece bütçesi 4000 ms; burada sıkıştırma
ve CDN yok, ağ yavaşlatması kaba olduğu için pay bırakıldı). 20 Aralık 2026: giriş metni ve sekmeler betikle doluyor, alt bilgi
ilk ekranda görünüp sonuç çizilince aşağı itiliyordu; telefonda CLS 0,253 (gece 0,256).
Kullanım: python3 tests/ekran/kayma_testi.py http://127.0.0.1:8097/"""
import re
import sys
from playwright.sync_api import sync_playwright

CLS_SINIR, LCP_SINIR = 0.1, 2500
DINLE = """window.__k = []; window.__l = [];
new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__k.push({ v: e.value,
  n: (e.sources || []).map(s => (s.node && (s.node.id || s.node.className || s.node.nodeName)) + ' ' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y)) }) })
  .observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__l.push({ t: e.startTime, el: e.element && (e.element.id || e.element.className || e.element.nodeName) }) })
  .observe({ type: 'largest-contentful-paint', buffered: true });"""

adres, hata = sys.argv[1], 0
with sync_playwright() as p:
    t = p.chromium.launch()
    for en, boy, dil in [(412, 823, "tr"), (412, 823, "en"), (1280, 900, "tr")]:
        b = t.new_context(viewport={"width": en, "height": boy}, is_mobile=en < 500, has_touch=en < 500, locale="tr-TR")
        s = b.new_page()
        s.add_init_script(DINLE)
        c = b.new_cdp_session(s)
        c.send("Network.enable")
        c.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1600 * 128, "uploadThroughput": 96000})
        c.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        s.goto(f"{adres}?lang={dil}", timeout=90_000)
        s.wait_for_selector("#sonuc .kpi, #sonuc table", timeout=90_000)  # ilk sonuç çizildi
        s.wait_for_timeout(1500)
        k, l = s.evaluate("window.__k"), s.evaluate("window.__l")
        toplam = sum(x["v"] for x in k)
        lcp = l[-1] if l else {"t": 0, "el": "?"}
        kotu_cls, kotu_lcp = toplam > CLS_SINIR, en < 500 and lcp["t"] > LCP_SINIR
        hata += kotu_cls + kotu_lcp
        print(f"{en} px {dil}: CLS {toplam:.3f}, LCP {lcp['t']:.0f} ms ({lcp['el']})"
              + (f" CLS SINIRI AŞILDI: {max(k, key=lambda x: x['v'])['n']}" if kotu_cls else "")
              + (" LCP SINIRI AŞILDI" if kotu_lcp else ""))
        assert not s.evaluate("!!document.querySelector('.wrap.acilis')"), "açılış yeri ilk sonuçtan sonra bırakılmadı"
        b.close()
    # HTML'deki hazır Türkçe metin uygulamanın çizdiğiyle aynı kalır (şablon adı ya da örnek ekip değişirse HTML de güncellenir)
    b = t.new_context(java_script_enabled=False)
    s = b.new_page()
    s.goto(f"{adres}?lang=tr")
    hazir = {sec: s.inner_text(sec) for sec in [".lead", "#giris", "#sekmeler"]}
    b.close()
    b = t.new_context(locale="tr-TR")
    s = b.new_page()
    s.goto(f"{adres}?lang=tr")
    s.wait_for_selector("#sonuc .kpi, #sonuc table", timeout=60_000)
    for sec, metin in hazir.items():
        cizilen = s.inner_text(sec)
        if sec == "#sekmeler":  # Açıklar sekmesine sonuçtan sonra bulgu sayısı eklenir; sayılar dışında aynı olmalı
            metin, cizilen = re.sub(r"[\d\s]", "", metin), re.sub(r"[\d\s]", "", cizilen)
        if metin != cizilen:
            print(f"HTML'deki hazır metin eski ({sec}): {metin!r} ≠ {cizilen!r}")
            hata += 1
    b.close()
    t.close()
sys.exit(1 if hata else 0)
