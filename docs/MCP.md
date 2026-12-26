# Teşvik Laboratuvarı MCP sunucusu

Claude Desktop'a (ya da MCP destekleyen başka bir istemciye) eklendiğinde Claude'a "şu prim kuralımız var, bizim haftalık dökümle dene, en çok nerede delinir?" dediğinde Claude **tahmin yürütmez**, bu araçla hesaplar.

- **Yerel.** stdio ile çalışır, ağ portu açmaz, internete çıkmaz. VPS gerekmez.
- **Sınırlı okuma ve yazma.** Yalnızca başlatırken verdiğin klasörlerdeki döküm dosyalarını okur; yalnızca `rapor_kaydet` yazar ve o da izinli klasörde **yeni** bir `.md` dosyası açar, var olanın üzerine yazmaz.
- **Web ile aynı sonuç.** `web/js/` altındaki çekirdeği doğrudan kullanır; aynı kural ve tohum web'de ve MCP'de aynı raporu verir (testle doğrulanır).

## Kurulum

Gerekenler: [Node.js](https://nodejs.org) 20 veya üstü.

```bash
git clone https://github.com/ysfdurak/tesvik-laboratuvari
cd tesvik-laboratuvari/mcp
npm install
npm test        # isteğe bağlı
```

`claude_desktop_config.json` dosyasına ekle (yolları kendine göre değiştir):

```json
{
  "mcpServers": {
    "tesvik-laboratuvari": {
      "command": "node",
      "args": ["C:\\Kullanicilar\\yusuf\\tesvik-laboratuvari\\mcp\\server.mjs", "C:\\Kullanicilar\\yusuf\\Belgeler\\Prim"]
    }
  }
}
```

İlk argümandan sonrakiler **izinli klasörlerdir**. Hiç vermezsen dosya erişimi kapalıdır: dosya okuyan ve yazan araçlar "Dosya erişimi kapalı" hatası verir (19 Aralık 2026; önceden ev klasörünün tamamı izinliydi).

## Araçlar

| Araç | Ne yapar | Yazar mı? |
|---|---|---|
| `sablonlari_listele` | Kural blokları ve parametreleri (aralık, varsayılan), hazır kurallar ve düz okunuşları, çalışan tipleri, ortam varsayılanları | Hayır |
| `kurali_dene` | Kuralı ekip üzerinde dener: özet, ölçütler (primsizle), açıklar, kişi kişi davranış, denge doğrulaması | Hayır |
| `varsayim_duyarliligi` | Sonucun davranış varsayımlarına ne kadar bağlı olduğu: aralık ve yönün sağlam olup olmadığı | Hayır |
| `aciklari_bul` | Açıklar önem sırasıyla; `dene: true` ise her düzeltme uygulanır, önce/sonra ve düzeltilmiş kural (JSON) | Hayır |
| `kurallari_karsilastir` | 2-4 kural yan yana; en dengeli kural | Hayır |
| `dokumden_kalibre_et` | İzinli klasördeki CSV/.xlsx dökümden kişi başına hız ve hata; bugünkü kurala göre ayar | Hayır |
| `rapor_kaydet` | Bir kuralın ya da karşılaştırmanın Markdown raporunu yeni bir `.md` dosyasına yazar | Yalnızca yeni dosya |

Ortak girdiler:
- `kural`: hazır kural adı (`adet`, `esik`, `ekip`, `siralama`, `hedefli`, `cezali`, `dengeli`, `sabit`) ya da `{ "ad", "taban" (brüt ₺/ay), "bloklar": [{ "tur": "adet", "oran": 0.3, "esik": 10000, "olcu": "ham" }, …] }`.
- `ekip`: `{ "tipler": { "hizli": 4, "titiz": 3, "ortalama": 8, "bedavaci": 3, "yeni": 2 } }` ya da `{ "dokum": { "dosya": "…/dokum.xlsx", "bugunku_kural": "adet", "takma_ad": true } }`. Verilmezse örnek ekip (20 kişi).
- `ortam`: `saat`, `zorPay` (0-1), `zorKat`, `isSecimi`, `kaydirma`, `dalga`, `akilcilik`, `eMax`, `maliyetKat` (işverenin toplam ödemesi / brüt ücret; verilmezse 1, SGK payı dahil değil).
- `tabloda_goster` (yalnız `kurali_dene`): kişi tablosundaki satır sayısı. Ekip büyüklüğü değildir; onu `ekip.tipler` belirler. 0.1.3'e kadar adı `kisi_sayisi` idi.
- `sayi_yazimi` (`tr`/`en`; `dokumden_kalibre_et` ve `ekip.dokum` içinde): dökümdeki iki anlamlı sayının (`12,500`, `12.500`) hangi yazımla okunacağı. Verilmezse `dil`e göre okunur ve yanıt bunu söyler: metnin başında "Sayı yazımını seç" notu, ayrıca `structuredContent.sayi_yazimi` alanı (`secilen`, `kaynak`: `dil` ya da `kullanici`, `belirsiz`: sütun, örnek ve iki okunuş, `karisik`, `toplam_kesin`) ve `satir_toplami`, `saat_toplami`. `toplam_kesin: false` iken sonuçlar kesin sayılmaz: kullanıcıya sorulur.
- `tohum`, `dil` (`tr`/`en`).

## Örnek sorular

- "Hangi kural blokları var? Eşik primi nasıl tanımlanır?"
- "Ayda 13.500 satıra 3.000 ₺ veren bir eşik primini 20 kişilik ekipte dene. Kime yük biniyor?"
- "Belgeler/Prim/hafta.xlsx dökümümüzle, bugünkü satır başı primimizin açıklarını bul ve düzeltmeleri dene."
- "Satır başı prim, eşik primi ve dengeli kuralı karşılaştır; raporu Prim/karsilastirma.md olarak kaydet."

## English (short)

A local stdio MCP server on the same core as the web app. Install with `cd mcp && npm install`, then add `node <repo>/mcp/server.mjs <allowed folder> [...]` to `claude_desktop_config.json`. Tools: `sablonlari_listele` (blocks, ready-made rules, worker types), `kurali_dene` (test a rule), `aciklari_bul` (loopholes; `dene: true` tries each fix), `kurallari_karsilastir` (compare 2-4 rules), `dokumden_kalibre_et` (fit the team from your CSV/.xlsx report) and `rapor_kaydet` (write a NEW .md report; never overwrites). Pass `dil: "en"` for English output.
