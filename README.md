# Birlik sahası

GLB paketindeki 288 unsurla çalışan, tarayıcıda açılan 3B saha.

Aç: https://oguzyyilmaz.github.io/birlik-sahasi/

Oyun: https://oguzyyilmaz.github.io/birlik-sahasi/v5/ (önceki sürümler: `v2/` ile `v4/` arası)

- Birlik ekle menüsü: kategori ve arama. Modeller eklendikçe yüklenir.
- Harita: `?k=enlem,boylam` ile ya da Harita düğmesinden gerçek uydu görüntüsü ve arazi üzerinde açılır. Örnek: `/?k=39.925018,32.836956`
- Hareket: klavye okları ya da ekrandaki oklar. Kule: Q ve E.
- Seçili birliğin yanındaki yüzen panel gövde, kule ve silah yönünü ve hasarını ayrı ayrı değiştirir.
- Gövde hasarlı ya da imha olunca kendi renginde, koyu çerçeveli ve yarı saydam çizilir; ikisini yalnız opaklık ayırır: hasarlı %60, imha %10 (görünüm ayarlarından değişir). Kule ve silah yalnızca sağlam ya da hasarlı olur; hasarlı kulenin (ve kuleye bağlı silahın) içi boştur, yalnız çerçevesi kalır. Kilit de görünüm ayarlarındadır.
- Uçan birimlerde yükseklik ve eğim: seçili hava aracının panelinde Yükseklik (0,5–3000 m) ve Eğim (−90°…+90°, 15° adım) düğmeleri; klavyede R/F yükseklik, T/G eğim (basılı tutunca sürekli). Değerler birlikte saklanır (`h`, `e`); 2B pakette uçan birimler yere yatık çizildiği için gizli.
- Video Kamera (`araclar/kamera_yap.py`, kaynak `araclar/kaynak/video_kamera.glb`): havada gezen kamera, Hava araçları (`hava/Video_Kamera.glb`, ortası orijinde, tek parça; sahada 4 m yükseklikte uçar). Ayrıntılı pakette kullanıcının modeli (doku renkleri malzemeye aktarıldı), basit pakette kutular, 2B'de tepeden kamera çizimi (hüzme yok).
- Kulesi gövdede sabit, silahı dönen ownship'ler (`araclar/ownship_yap.py`): M60A3, M60T, Modernize M60T, M48A5T2, Leopard 2A4, Leopard 1T, LEO2T ve PARS'ta ana top namlusu kule dosyasından ayrılıp `_Gun.glb` olur ve kule merkezinde döner; Leopard2A4 UKSS ve M60 UKSS'te kule gövdeye katılır, UKSS silahı döner. M60 SARP Mono/Dual, M60 Sharp-Shooter, Kobra-1 Keskin ve Vuran Sarp Mono/Dual zaten gövde + silahtır. Kirpi Sarp Mono/Dual: Kirpi 1 gövdesi + M60 SARP Mono/Dual silahı. CGF türlerinin paylaştığı dosyalar değişmez (M60T, Leopard 2A4, Leopard 1T kendi adlarıyla yeni dosya alır). 2B'de sabit kule gövdede çizilir; UKSS ve SARP beyaz küçük işaretle döner. Oyunda (v5) tankların kulesi dönmeye devam eder: M60T, Modernize M60T, Leopard 2A4 ve Leopard 1T aynı tankın kuleli CGF dosyalarını, M60A3 ve M48A5T2 `v5/modeller/` altındaki kuleli kopyalarını kullanır.
- Oyunun odası (v5): her oyuncu lobide adını yazıp "Hazırım"a basar; odadaki herkes (kurucu dahil) hazır olmadan "Maçı başlat" ve tekrar maç açılmaz, ad değişince hazırlık düşer. Takımları odayı kuran, oyuncu satırındaki takım düğmesiyle belirler (dalga modunda herkes aynı takımdadır). Maç sonunda skor tablosu çıkar: her oyuncunun tankı, vurduğu ve vurulduğu tank sayısı, bilgisayar tankları takım başına özet; tabloyu kurucu gönderir, herkes aynısını görür; "Skoru paylaş" metni kopyalar (telefonda paylaşım menüsü açılır). Yerel deneme için `araclar/test_role.cjs` küçük bir Nostr rölesidir (`window.__ROLELER=['ws://localhost:8790']`).
- Grup modellerinde (tim, TAS timi, manga, takım, kısım) her asker dosyadaki kendi konumunda ve yönünde durur; yalnız adında "Rotor" geçen düğümler döner. Menü resimlerinde asker grupları yukarıdan çekilir.
- Taraf renkleri net ve opaktır (NATO sembol renklerine yakın): dost mavi #00A8DC, düşman kırmızı #E8302A, tarafsız yeşil #1FAF3A; "Kendi rengi" modelin boyasını değiştirmez.
- **Model indir** (`indir/`): ayrıntılı ve basit paketten modelleri tek tek seç ya da hızlı indir: tümü, tankların tümü, basitlerin tümü, listede görünenler (kategori ve arama filtresiyle). Sürüm: ayrıntılı, basit, 2B ya da hepsi; basit pakete PNG ve SVG ikonlar eklenebilir. Zip tarayıcıda hazırlanır, içinde seçilen modellere göre süzülmüş `manifest.json` bulunur. Doğrudan bağlantı: `indir/?kat=tank&surum=bas`. **Sembol tablosu** (`indir/katalog/Karasim_2D_Sembol.xlsx`): "Taraf renkleri" sayfasında tek örnek (M60A3) üzerinde dost, düşman, tarafsız ve renksiz görünüm, her biri sağlam, kule hasarlı, gövde hasarlı ve imha; "Semboller" sayfasında 94 sembolün renksiz ikonu, aynı dört durumda haritadaki görünümü, onu kullanan tüm tipler, değerlendirmeler ve yapılanlar (alan ve hat nesneleri tabloda yok). Ambulans sembolü beyaz zeminde kızıl hilaldir; Zırhlı Ambulans ve Aktan (Zırhlı) ZPT gövdesiyle (dikdörtgen, önü üçgen) çizilir; tank kurtarıcı tank dikdörtgeni içinde kurtarma işaretidir (yan dikmeler, üstü kubbeli blok, taban çubuğu); helikopterde rotor diski yok, paller kalındır. Silah kulesi olan ZPT'lerde (M113 A1, M113 A2, GZPT-FNSS, Gelişmiş ZPT) kule ve namlu çizilir; gemilerde ayrıntılı modeldeki toplar, yakın savunma silahları ve radarlar 2B'de ayrı parçadır (top kule gibi döner ve hasar alır, radar döner). Atış hedefleri (13) paylaşılan hedef föyündeki ölçülerle (cm) çizilir: Tank Cephe, Sütre Gerisindeki Tank Cephe, Tank Geniş Cephe, Tank Kule, Helikopter, ZMA Cephe, ZMA Geniş Cephe, Kamyon Cephe, Tanksavar, Avcı, Terörist Unsur Barınağı, Beton Barikat, Bina İçerisinde Terörist; basit pakette gerçek ölçüde dikey pano, 2B pakette haritaya yatırılmış silüet (üstü ileri), çöl kamuflajlı ya da tuğla desenli. Desen katmanları hasar çerçevesine girmez. Son sekizinin ayrıntılı modeli yoktur; ayrıntılı pakette de basit pano kullanılır. Üretim: `python3 araclar/hedef_yap.py 3b`, ardından `python3 araclar/yap2b.py basit 2b` ve `python3 araclar/hedef_yap.py 2b`. Yeniden üretim: `araclar/katalog/cek.js` her modelin sahadaki görüntüsünü çeker (`node cek.js ayr|basit|2b <klasör>`), `durum.js` her sembolün durumlarını çeker, `ikon_ciz.py` 2B GLB'lerden ikonları çizer, `excel_yap.py` tabloyu kurar. Her kartta "Haritada önizle": model düz sahada açılır, istenirse verilen koordinatta uydu görüntüsü ve arazi üstünde; ayrıntılı ve basit arasında geçilir. "Sahama ekle" modeli 3B sahadaki kayıtlı sahneye ekleyip sahayı açar (`?ekle=<model>`). Önizleme 3B sahanın `?onizle=<model>` kipidir, kayıtlı sahneye dokunmaz. Örnek: `?k=39.925,32.837&onizle=CGF_ALTAY&basit=1`.
- **BASIC_ takma ad paketi** (`basit/BASIC/`, zip: `basit/BASIC_takma_ad.zip`): eski ve alternatif adlarla (CGF_MINIBUS, OWNSHIP_M60A3 gibi) arayan sistemler için `BASIC_<ad>.glb` kopyaları. `esleme.json` ve `esleme.csv` her dosyanın kaynağını ve eşleme türünü (kesin, tahmini, derleme) yazar.
- **2B modeller** (`2b/`): harita yüzeyine yatırılmış düz askerî semboller; aynı 288 model ve aynı dosya adları. TNK dikdörtgen gövde + siyah kare kule + namlu; taktik tekerlekli zırhlı (BTR, BMP vb.) elips + kule; tekerlekli araç düz elips (ambulansta beyaz haç); ZMA baklava + kule; ZPT ev biçimi. Pulluklu tankta öne iki pulluk çubuğu, köprücü tankta ön çubuk ve makaslı köprü işareti, kurtarıcıda vinç kolu, istihkamda dozer bıçağı, uçaksavarda çift namlu, obüste uzun namlu. Askerler silahına göre hafif silah işaretiyle: tüfek (ok), makinalı tüfek (ok + çizgi), tabanca (kısa ok), tanksavar roketatar (ok + şapka), canlı bomba (ok + siyah daire); silahsız ve siviller Y figürü; tim, manga, takım ve kısım 2-5 işaret. Hava araçları sade siluet (uçak, helikopter rotor diski, İHA, drone), gemiler sivri gövde; yapı, alan ve hedefler basit paketin üstten görünümü. Gövde rengi takım rengine boyanır, kule ve silah kendi dönüş noktasında döner. 3B sahada görünüm ayarlarından (Ayrıntılı, Basit, 2B) ya da `?paket=2b` ile açılır. Üretim: `python3 araclar/yap2b.py basit 2b`.
- **Basit modeller** (`basit/`): aynı 288 modelin az üçgenli sürümü, aynı dosya adları, eksenler ve pivotlar; her model için üstten görünüm ikonu (`ikon_png/`, `ikon_svg/`). 3B sahada görünüm ayarlarından ya da `?basit=1` ile açılır.

| Dosya | Görev |
| --- | --- |
| `modeller/` | GLB paketi ve `manifest.json`. Menü, kule ve silah montaj noktaları bu dosyadan kurulur. |
| `basit/` | Basit GLB paketi, ikonlar ve `manifest.json` |
| `2b/` | 2B (düz) GLB paketi ve `manifest.json` |
| `araclar/yap2b.py`, `yap2b_ortak.py` | 2B sembol paketini üretir |
| `indir/` | Model indirme sayfası; `boyut.json` dosya boyutlarını tutar |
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

## Oyun 3 (`v3/`)

v2 ile aynı oyun; bilgisayarda yalnız klavyeyle oynanır. Fare isteğe bağlıdır, fare kıpırdayınca nişan fareye geçer.

| Tuş | Görev |
| --- | --- |
| Oklar, WASD | Sür |
| Q E (ya da J L) | Kuleyi çevir |
| Tab, Shift+Tab | Sıradaki düşmana kilitlen, kule kendisi döner |
| Boşluk | Ateş |
| R F | Kilitsiz atışta menzili uzat, kısalt |
| V | Kamera kulenin baktığı yerde ya da gövdenin arkasında |
| + − | Yaklaş, uzaklaş |
| X | Kilidi bırak |
| M | Ses |
| H | Tuş listesini göster, gizle |
| Esc, P | Duraklat |
| Menüde oklar, 1 2 3, Enter | Tank seç, mod seç, oyna |

Çevrimiçi katman (`v3/ag.js`) v2 ile aynıdır.

## Oyun 4 (`v4/`)

Kule gövdeden ayrı yönetilir ve kamera her zaman kulenin nişan aldığı yere bakar. Gövde dönse de nişan dünyada sabit kalır, kule hedefte durur.

| Kumanda | Görev |
| --- | --- |
| Oklar, WASD | Gövdeyi sür |
| Fare | Kuleyi çevir. Sahaya bir kez tıklayınca fare kuleye bağlanır, Esc bırakır |
| Q E | Kuleyi klavyeyle çevir |
| Fare yukarı aşağı, R F | Bakışı kaldır, indir; nişan uzağa ya da yakına iner |
| Tık, Boşluk | Ateş |
| Sağ tık basılı, Z | Nişan dürbünü (kulenin tepesinden yakın görüş, tekerlekle büyütme) |
| Tab, X | Düşmana kilitlen, kilidi bırak |
| V | Kamera nişan yönünde ya da gövdenin arkasında |
| Telefon | Sol oklar gövdeyi sürer, ekranı sürüklemek kuleyi çevirir; Dürbün, Kilit ve Ateş düğmeleri |

Nişangâhın yanındaki sayı hedefe uzaklıktır. Sarı nokta namlunun şu an baktığı yerdir; kule dönerken nişangâha doğru kayar.

## Oyun 5 (`v5/`)

v4'ün kumandası üstüne ilerleme sistemi.

- **Profil:** Seviye, deneyim, para, sahip olunan tanklar, yükseltmeler ve tamir kitleri tarayıcıda saklanır (`localStorage`, anahtar `birlik-tank-profil`). Başlangıç: 600 tunç, M48A5T2 ve T-55, 2 kit.
- **Para birimi: tunç.** Eski toplar tunçtan dökülürdü.
- **Kazanç:** Vurulan tank 120 tunç ve 100 deneyim, isabet 15 ve 10, nokta alma 80 ve 60, ulaşılan dalga 40 ve 30, kazanma 250 ve 200, maçı bitirme 60 ve 50. Kolayda ×0,7, zorda ×1,4. Çevrimiçi ×1.
- **Seviye:** 10 seviye. Deneyim eşikleri 400, 1000, 1900, 3100, 4700, 6700, 9200, 12200, 15800.
- **Tank kademeleri:** 1. kademe 1. seviyede, 2. kademe 3. seviyede, 3. kademe 5. seviyede, 4. kademe (Challenger 2, Leopard 2A6, M1A2, T-14 Armata, Altay) 8. seviyede açılır ve tunçla alınır. Üst kademe daha dayanıklı, daha hızlı, daha sert vurur ve daha çabuk dolar.
- **Yükseltmeler:** Her tank için Zırh (+%12 dayanıklılık), Top (+%8 hasar), Motor (+%6 hız, dönüş ve kule hızı), Dolum (−%6 dolum süresi), her biri 5 basamak.
- **Hasar:** Gövde ve kulenin canı vardır. Her isabet atanın hasarı kadar düşürür. Yarının altında parça içi boş görünür ve zayıflar, sıfırda tank imha olur.
- **Tamir kiti:** Garajda 150 tunça alınır, maça en çok 3 tane yüklenir. Maçta T tuşu ya da Tamir düğmesi gövdenin ve kulenin yarısını onarır. Kullanılmayan kitler maç sonunda envantere döner.
- **Süreli maçlar:** 3, 5 ya da 8 dakika. İmhada süre bitince en çok tank vuran takım kazanır. Vurulan oyuncu imha ve nokta modunda 8, dalga modunda 10 saniye sonra yeniden doğar.

Profil yalnız o tarayıcıda tutulur. Başka cihazda sıfırdan başlanır, tarayıcı verisi silinirse profil de silinir.

### Atış hissi ve dolum (v5 güncellemesi)

- Dolum süreleri kısaldı: kademeye göre 2,6, 2,4, 2,2 ve 2,0 saniye (Dolum yükseltmesiyle daha da kısalır). Bilgisayar tankları zorluğa göre biraz daha yavaş dolar.
- Geri tepme: top ateşlenince tank süspansiyonun üstünde topun tersine yatar ve sönümlenerek sallanır. İleri atışta burun kalkar, yana atışta tank karşı tarafa yatar. Gövde bir an geri kayar, kule ve namlu geri teper. Namlu ağzında alev ve duman, tankın önünde yerden toz kalkar, kamera sarsılır. Üst kademe tanklarda tepme biraz daha güçlüdür.

### Periskop, sis ve isabet geri bildirimi (v5 güncellemesi)

| Kumanda | Görev |
| --- | --- |
| Sol tık, Enter | Ateş |
| Sağ tık, Z | Periskop. Kısa tık açar ve kapatır, basılı tutunca bırakınca kapanır |
| Boşluk | Sis bombası. Önüne üç bulutluk, 15 saniyelik sis perdesi atar. Her canda 2 tane, aralarında 5 saniye |

- **Sis:** Perdenin içinden ve arkasından görülmez. Bilgisayar tankları seni hedef alamaz, Tab kilidi ve nişan yardımı çalışmaz, düşman işaretleri gizlenir. Hasar gören bilgisayar tankları da bazen sis atar.
- **Sekme:** Mermi zırha sıyırarak gelirse seker ve hasar vermez. Çarptığı yüzle arasındaki açı 75°'nin üstündeyse kesin, 63°'nin üstündeyse yarı yarıya seker. Her atışta %6 şans payı da vardır. Kıvılcım saçılır, seken mermi havaya savrulur, çınlama sesi duyulur ve "Sekti" yazar.
- **Delme:** Delen mermi alev topu ve kıvılcım çıkarır. Vurduğun yerde "Gövde −34" ya da "Kule −30" yazar, imha edince "İMHA!" yazar.
- **Yanma:** Canı yarının altına inen tank tüter. Çok hasarlıysa alev alır, imha olan tank birkaç saniye yanar.
- **Vurulunca:** Ekranın kenarı kızarır, kırmızı bir yay atışın geldiği yönü gösterir. Seken mermide kenar mavi yanar.

### v5: gece, termal, bölgesel hasar, üs

- **Sis havanı (Boşluk):** Yüksek yaylı atılır, tankın önüne ve iki yanına düşer, çevresini sis perdesiyle sarar. Her canda 2 tane.
- **Gece:** Maç sırasında ara sıra hava kararır. Gece görüş yaklaşık 130 m'ye iner, uzaktaki düşmanlar görünmez.
- **Termal (N, telefonda Termal):** Periskop açıkken sıcak tanklar beyaz, yapılar koyu görünür. Karanlığı ve sisi deler.
- **Bölgesel hasar:** Ön zırh az hasar alır ve sektirir. Yan normaldir. Arka motoru vurur, tank yavaşlar ve yanabilir. Palet kopunca tank 6 sn kımıldayamaz. Kule arkası cephaneyi tutuşturabilir. Namlu vurulursa atış dağılır, dolum uzar. Yangın canı yavaş yavaş eritir. Tamir kiti arızaları da giderir.
- **Üs ve mermi:** Mermi 24 tanedir ve biter. Kendi üssüne (doğduğun yerdeki halka) dönünce tank bedava onarılır, arızalar gider, mermi ve sis havanı dolar. Mermi azalınca ekranda üssün yönü çıkar.

### v5: telefon düzeni

- Oyun telefonda yatay oynanır. Oyna'ya basınca tam ekran açılır ve ekran yataya kilitlenir (destekleyen tarayıcılarda). Dikey tutulursa "Telefonunu yan çevir" uyarısı çıkar, tek kişilik oyun bekler.
- Ekranın sol yarısında nereye dokunursan joystick orada açılır: yukarı ileri, aşağı geri, yanlara dönüş. Ne kadar itersen o kadar hızlı gider.
- Sağ yarıda parmağı kaydırınca kule döner.
- Sağ altta büyük ATEŞ düğmesi; çevresindeki halka dolum süresini, altındaki sayı kalan mermiyi gösterir.
- ATEŞ'in çevresinde ikon düğmeler var: sis havanı, tamir, periskop, kilit. Periskopta termal düğmesi de çıkar. Rozetler kalan sayıyı gösterir.
- Büyük durum paneli yerine ince gövde ve kule çubukları var. Haberler kısa süre görünür, aynı anda en çok iki tane.
- Telefon yan çevrilince çubuklar ve haberler üste taşınır.

### v5: World of Tanks tarzı rekabet özellikleri

- **Görünme ve kamuflaj:** Düşman ancak takımından biri onu görünce belirir, takım gördüğünü paylaşır. Görüş 300 m, 50 m içi her zaman görünür. Duran tank, giden tanktan zor görülür; ağaç ve çalılık yanında beklemek kamuflajı artırır. Ateş eden 5 saniye ele verir. Bina, taş ve sis görüşü keser. Seni gördüklerinde ekranın üstünde turuncu **!** lambası ve "GÖRÜLDÜN" yazısı çıkar.
- **Mermi türleri (1, 2, 3; telefonda ZD düğmesi):** Zırh delici (ZD) her işi görür. Kumulatif (KUM) kalın ön zırhı da deler ve az sekter; garajdan tunçla alınır, maça yüklenir, kullanılmayan geri döner. Patlayıcı (PAT) hiç sekmez, zırha bakmadan az ama kesin hasar verir, palet, motor ve yangın arızası yapar.
- **Nişan toplama:** Dururken nişan çemberi daralır; yürürken, gövde ya da kule dönerken ve atıştan sonra açılır. Mermi çemberin içine gider.
- **Mini harita:** Dostlar, görülen düşmanlar ve az önce görülenler, üsler, sis ve nişan yönün.
- **Madalyalar:** Keskin nişancı, Hayalet, Gözcü, Kaya gibi, Yıldırım, Ölümsüz. Her biri +60 tunç.
- **Günlük görevler:** Garajda her gün 3 yeni görev; ilerleme maçlar boyunca birikir.
- Bilgisayar tankları da aynı görünme kurallarına uyar; kimseyi görmüyorlarsa son görülen yere ya da ortaya ilerler.

### v5: top sesi ve taramalı tüfek

- **Top sesi:** Keskin çatlama, göğüste hissedilen gümleme, alt bas vuruşu ve uzayan yankı. Uzaktaki atış kısık ve boğuk gelir, ses hızıyla gecikir (1 km'de yaklaşık 3 sn). Kendi tankında kama ve kovan şakırtısı duyulur, dolum bitince kilit sesi gelir. Bütün sesler ortak bir sıkıştırıcıdan geçer, üst üste binince patlamaz.
- **Taramalı tüfek (G basılı tut, orta tık; telefonda taramalı düğmesi):** Kuleyle birlikte nişan yönüne saniyede 11 mermi atar, ince sarı izli mermiler görünür. Tank zırhını delmez ama yan, arka ve üstten vuruşta 1 hasar verir. Değdiği düşmanı 4 saniye işaretler, kamuflajda olsa da görünür kalır. Uzun basınca ısınır ve 3 saniye kilitlenir. 600 mermi, üste dolar. Bilgisayar tankları da yakında kısa taramalar yapar.

### v5: güçlendirmeler

**Seri ödülleri** (Call of Duty'deki gibi). Ölmeden seri puanı topladıkça açılır, istediğin an kullanırsın: bilgisayarda 4-8 tuşları ya da sağ alttaki düğmeler, telefonda sağ üstteki düğmeler. Seri puanı: imha 100, delen isabet 25, ilk tespit 15, nokta alma 60. Ölünce seri sıfırlanır, kazanılmış ama kullanılmamış ödül kaybolmaz. 800'den sonra seri baştan döner.

| Puan | Ödül | Etki |
| --- | --- | --- |
| 150 | Nitro (4) | 6 sn %75 hızlı, daha çabuk döner; arkadan mavi alev |
| 300 | Kalkan (5) | 5 sn hiç hasar almaz; tankın çevresinde mavi balon |
| 450 | Tungsten (6) | Sonraki 3 atış iki kat hasar, hiç sekmez |
| 600 | İHA (7) | 10 sn bütün düşmanlar görünür; İHA sahanın üstünde döner |
| 800 | Topçu (8) | 2,5 sn sonra nişan aldığın yere 6 top mermisi yağar, 8 m içindeki düşmanlara ağır hasar |

**Destek sandıkları** (Tanki Online'daki gibi). Yarım dakikada bir sahaya paraşütle sandık düşer, aynı anda en çok iki tane. Rengi ve harfi içinde ne olduğunu söyler, mini haritada renkli kare görünür. Üstünden geçen alır: Nitro, Kalkan, Tungsten, Onarım (+%40 ve arızalar gider) ya da İkmal (mermi, taramalı ve sis dolar). Bilgisayar tankları da kimseyi görmüyorken yakındaki sandığa gider.
