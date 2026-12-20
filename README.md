# Birlik sahası

GLB paketindeki 288 unsurla çalışan, tarayıcıda açılan 3B saha.

Aç: https://oguzyyilmaz.github.io/birlik-sahasi/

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
