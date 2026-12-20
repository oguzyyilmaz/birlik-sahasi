# Birlik sahası

GLB paketindeki 288 unsurla çalışan, tarayıcıda açılan 3B saha.

Aç: https://oguzyyilmaz.github.io/birlik-sahasi/

Oyun: https://oguzyyilmaz.github.io/birlik-sahasi/v2/

- Birlik ekle menüsü: kategori ve arama. Modeller eklendikçe yüklenir.
- Harita: `?k=enlem,boylam` ile ya da Harita düğmesinden gerçek uydu görüntüsü ve arazi üzerinde açılır. Örnek: `/?k=39.925018,32.836956`
- Hareket: klavye okları ya da ekrandaki oklar. Kule: Q ve E.
- Seçili birliğin yanındaki yüzen panel gövde, kule ve silah yönünü ve hasarını ayrı ayrı değiştirir.
- Hasarlı ya da imha olan parça içi boş ve saydam çizilir, çalışmaz. Opaklık ve kilit, görünüm ayarlarından değişir.

| Dosya | Görev |
| --- | --- |
| `modeller/` | GLB paketi ve `manifest.json`. Menü, kule ve silah montaj noktaları bu dosyadan kurulur. |
| `glb.js` | GLB okuyucu ve kenar çizgileri |
| `cizim.js` | WebGL2 çizimi |
| `harita.js` | Cesium haritası kipi: uydu görüntüsü, arazi yüksekliği, koordinat okuma |
| `saha.js` | Kumanda, panel, menü, kayıt |
| `araclar/kucuk-resim.js` | Menü resimlerini modellerden üretir |

Yerelde denemek için: `npx http-server .`

Harita kipi CesiumJS 1.146.0 (Apache 2.0) ile Esri World Imagery ve World Elevation karolarını kullanır.

## Oyun (`v2/`)

Tek tank sürülen oyun. Bilgisayara karşı ya da oda koduyla arkadaşlara karşı oynanır.

- Modlar: İmha (karşı tarafın bütün tanklarını vur), Nokta (ortadaki noktayı tut, 100 puana ilk ulaşan kazanır), Dalga (büyüyen düşman dalgalarına dayan).
- Her vuruş gövdeye ya da kuleye isabet eder. İlk vuruşta parça hasar alır: hasarlı gövde yavaşlar, hasarlı kule yavaş döner ve geç dolar. İkinci vuruşta parça imha olur ve tank etkisiz kalır.
- Saha: düz saha ya da `v2/?k=enlem,boylam` ile gerçek arazi.
- Çevrimiçi: sunucu yoktur. Oyuncular herkese açık Nostr röleleri üzerinden oda koduyla buluşur, maç verisi WebRTC ile doğrudan gider, olmazsa röleler taşır. Bilgisayar tanklarını ve modu odayı kuran tarayıcı yürütür.

| Dosya | Görev |
| --- | --- |
| `v2/oyun.js` | Sürüş, nişan, mermi ve isabet, bilgisayar tankları, modlar, menüler |
| `v2/ag.js` | Oda kodu, WebRTC, röle yedeği |
| `v2/secp256k1.js` | noble-secp256k1 2.3.0 (MIT, Paul Miller), röle iletilerini imzalar |
