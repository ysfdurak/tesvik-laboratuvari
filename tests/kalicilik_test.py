"""Kullanıcı kararı (19 Aralık 2026): kural ve tip sayıları tarayıcıda (localStorage) saklanır, döküm saklanmaz.

Kullanım: python3 tests/kalicilik_test.py --adres http://127.0.0.1:8097/   (önce: node tools/serve.mjs 8097)
Eski kodda kırmızı: yenileyince kural adı ve tip sayısı varsayılana dönüyordu.
"""
import json, sys
from playwright.sync_api import sync_playwright

adres = sys.argv[sys.argv.index('--adres') + 1] if '--adres' in sys.argv else 'http://127.0.0.1:8097/'
hata = []
def denetle(k, ileti):
    print(('  ✓ ' if k else '  ✗ ') + ileti)
    if not k: hata.append(ileti)

DOKUM = 'kisi;tarih;satir;hata\nAyşe Yılmaz;2026-11-02;410;1\nAyşe Yılmaz;2026-11-03;395;0\nMehmet Kaya;2026-11-02;380;2\nMehmet Kaya;2026-11-03;402;1\n'

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(locale='tr-TR', viewport={'width': 1280, 'height': 900}); s = c.new_page()
    hatalar = []; s.on('pageerror', lambda e: hatalar.append(str(e)))
    s.goto(adres + '?lang=tr'); s.wait_for_timeout(800)
    s.click('#t-kural'); s.fill('#kAd', 'Depo kuralım'); s.dispatch_event('#kAd', 'input')
    s.click('#t-ekip'); alan = s.locator('[data-tip="hizli"]'); alan.fill('17'); alan.dispatch_event('input'); alan.dispatch_event('change')
    s.wait_for_timeout(300)
    s.reload(); s.wait_for_timeout(800)
    s.click('#t-kural'); denetle(s.input_value('#kAd') == 'Depo kuralım', f'yenileyince kural adı kaldı ({s.input_value("#kAd")!r})')
    s.click('#t-ekip'); denetle(s.input_value('[data-tip="hizli"]') == '17', f'yenileyince tip sayısı kaldı ({s.input_value("[data-tip=hizli]")!r})')
    # Döküm yüklenir, ama saklanmaz: depoda ad yok, yenileyince ekip tip sayılarına döner
    s.click('[data-mod="dokum"]')
    s.set_input_files('#dosya', files=[{'name': 'dokum.csv', 'mimeType': 'text/csv', 'buffer': DOKUM.encode('utf-8')}])
    s.wait_for_timeout(1500)
    denetle(s.inner_text('#kalibre').strip() != '', 'döküm yüklendi (kalibrasyon özeti görünüyor)')
    depo = s.evaluate('JSON.stringify(Object.fromEntries(Object.entries(localStorage)))')
    denetle('Ayşe' not in depo and 'Mehmet' not in depo and 'Kişi 01' not in depo, 'dökümdeki kişiler tarayıcıya yazılmadı')
    denetle('Depo kuralım' in depo, 'kural tarayıcıda')
    s.reload(); s.wait_for_timeout(800); s.click('#t-ekip')
    denetle(s.locator('[data-mod="tip"]').get_attribute('aria-checked') == 'true', 'yenileyince ekip tip sayılarıyla (döküm saklanmadı)')
    # Bozuk saklı veri sayfayı bozmaz
    s.evaluate("localStorage.setItem('tesvik-taslak', '{bozuk')"); s.reload(); s.wait_for_timeout(800)
    denetle(s.locator('#kuralSec .chip').count() >= 1, 'bozuk saklı veriyle sayfa açılıyor')
    s.evaluate("localStorage.setItem('tesvik-taslak', JSON.stringify({kurallar:[{ad:'<b class=xss>X</b>',taban:1e308,bloklar:[{tur:'yok'}]}],tipler:{hizli:1e308}}))"); s.reload(); s.wait_for_timeout(800)
    s.click('#t-kural'); denetle(s.locator('b.xss').count() == 0, 'saklı veride HTML çalışmıyor')
    denetle(not hatalar, 'sayfa hatası yok ' + '; '.join(hatalar[:3]))
    b.close()
print(f'{len(hata)} hata' if hata else 'Hepsi geçti.'); sys.exit(1 if hata else 0)
