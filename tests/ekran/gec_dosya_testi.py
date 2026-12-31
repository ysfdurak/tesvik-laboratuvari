"""Büyük döküm okunurken başka döküm seçilirse geç biten eskisi ekibin yerine yazılmaz.
Kullanım: python3 tests/ekran/gec_dosya_testi.py http://127.0.0.1:8097/"""
import re, sys
from playwright.sync_api import sync_playwright

GECIK = "const o = Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer = async function () { const b = await o.call(this); if (/^buyuk/.test(this.name || '')) await new Promise(r => setTimeout(r, 900)); return b; }"   # adı "buyuk" ile başlayan dosya 900 ms geç okunur
hata = []
def ok(k, ad, ek=''):
    print(('  ok   ' if k else '  HATA ') + ad, '' if k else ek)
    if not k: hata.append(ad)
with sync_playwright() as p:
    t = p.chromium.launch(); s = t.new_page(locale='tr-TR', viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    s.on('pageerror', lambda e: ok(False, 'sayfa hatası yok', str(e))); s.add_init_script(GECIK); s.goto(sys.argv[1]); s.wait_for_timeout(1500)
    if s.locator('[data-sekme=ekip]').count(): s.locator('[data-sekme=ekip]').first.click()
    s.locator('[data-mod=dokum]').first.click(); s.wait_for_timeout(300)
    with s.expect_download() as i: s.click('#ornekDokum')
    csv = open(i.value.path(), encoding='utf-8-sig').read()
    satir = csv.strip().split('\n'); ayrac = ';' if ';' in satir[0] else ','
    ad_s = max(range(len(satir[1].split(ayrac))), key=lambda j: len({x.split(ayrac)[j] for x in satir[1:]} & {y for y in (x.split(ayrac)[j] for x in satir[1:]) if re.search('[A-Za-zÇĞİÖŞÜ]', y)}))
    def dosya(ad, on): return {'name': ad, 'mimeType': 'text/csv', 'buffer': '\n'.join([satir[0]] + [ayrac.join(on + h if j == ad_s else h for j, h in enumerate(x.split(ayrac))) for x in satir[1:]]).encode()}
    if s.is_checked('#takma'): s.uncheck('#takma')
    s.set_input_files('#dosya', dosya('buyuk.csv', 'ESKI')); s.wait_for_timeout(100); s.set_input_files('#dosya', dosya('kucuk.csv', 'YENI')); s.wait_for_timeout(3000)
    m = s.inner_text('#p-ekip'); ok('YENI' in m and 'ESKI' not in m, 'ekip son seçilen dökümden kurulur', re.findall(r'(?:ESKI|YENI)\S*', m)[:3] or m[:300])
    t.close()
print('HATA: ' + '; '.join(hata) if hata else 'Geç dosya testi temiz.'); sys.exit(1 if hata else 0)
