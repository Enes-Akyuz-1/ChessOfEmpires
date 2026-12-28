# Chess of Empires

Mobil tarayıcılar için Türkçe, üç boyutlu satranç oyunu.

## 0.11.0 · Taş boyutu ve siluetler

Ayarlar → Taş boyutu bölümünde Standart ve Büyük seçenekleri bulunur. Seçim cihazda saklanır. Yedi arenada piyonun başı yuvarlak, vezirin üstü taç biçiminde. Şah, kale, at ve fil tepeden de ayırt edilebilecek biçimde modellendi.

## 0.10.0 · Arena ve balkon

Yedi arenanın her birinde oyun alanı zemine işlendi. Taşlar %19 büyüdü ve beklerken de yöreye göre farklı başlıklar, takılar ve renkler taşıyor. Roma kartalı, kuzey kurdu ve Mısır skarabesi gibi sancaklar salonları ayırt etmeyi kolaylaştırıyor. Dekorlar tarihsel ve fantastik öğeleri birleştiriyor.

Maç içinde **Kamera → Balkon** ile tribün açısına geç. Aynı menüden Salon veya Tepeden görünümüne dönebilirsin. Savaşlarda yeni temas zamanlaması, savunma hareketleri, ağır çekim, toz ve malzeme renkli parçalar kullanılıyor.

## 0.9.0 · Oynanabilir ön sürüm

**Savaş gösterisi** ile altı karakterden birini ve yedi arenadan birini seç. **Yeni oyun** menüsünden bilgisayara karşı, iki kişilik, antrenörlü, serbest, açılış, bulmaca ve sefer modlarına ulaşabilirsin. Seferde her mat bir sonraki arenayı açar.

Taşa, sonra hedefe dokun veya sürükle. Tahta dışından kaydırarak kamerayı döndür ve iki parmakla yakınlaştır. Menüden çıkarken konum bu tarayıcıda saklanır. Yeni oyun önceki kaydın yerini alır. Ses ilk dokunuşla başlar. Çevrimdışı oyun için ilk yüklemede önbelleğin dolmasını bekle.

## Kurulum ve yayın

Node 22.12+ ile npm ci, npm test ve npm run build komutlarını sırayla çalıştır. dist klasörünü HTTP ile sun. Cloudflare Workers Git bağlantısında main dalını, kök dizini, npm run build derleme komutunu ve npx wrangler deploy yayın komutunu kullan. wrangler.json statik dosyaları dist içinden sunar.

## Kapsam

- Three.js WebGL 2, eklemli stilize modeller, mermer desenli tahta ve arenaya göre kostüm ayrıntıları
- Stockfish Lite WASM, chess.js, yerel kayıt, PWA, ayrı ses kanalları
- Dört açılış, üç tek hamlelik mat, yedi aşamalı sefer
- Savaş kameraları, parçalanma, rok, geçerken alma, terfi, mat ve pat
- Antrenör hamle önerir. Sefer artan motor zorluğuna dayalıdır.

Bu sürümde fotogerçekçi GLB karakterler, tam kumaş ve kas simülasyonu, her eşleşmeye özel bağımsız koreografi, WebGPU, KTX2, çevrim içi maç ve cihazlar arası kayıt bulunmuyor. Grafik profilleri çözünürlük ve gölge ayarlarını değiştirir. Gerçek mobil donanımda FPS hedefleri henüz doğrulanmadı.

## Kaynaklar

[Bağımlılıklar, lisanslar ve sesler](public/credits.txt)
