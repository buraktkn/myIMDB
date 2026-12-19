# myIMDB

Film ve dizileri keşfedip kişisel kütüphanende takip ettiğin React uygulaması.

- Haftanın trend film ve dizileri, TMDB araması
- Detay sayfası: özet, oyuncular, fragman
- Google ile giriş ve kişisel kütüphane
- Türkiye'de hangi platformda izlenebileceği (JustWatch verisi)
- Tür, platform ve yaş filtresi
- Dizilerde sezon ve bölüm takibi
- Yüksek puanlara göre "Senin için" önerileri
- İzleme durumu, 5 yıldızlı puan, kişisel not
- Filtreleme ve sıralama

React 19, Vite, Tailwind CSS, Firebase (Auth + Firestore) ve TMDB API kullanır.

## Kurulum

```bash
npm install
cp .env.example .env   # değerleri doldur
npm run dev
```

1. [TMDB](https://www.themoviedb.org/settings/api) üzerinden API anahtarı al.
2. Firebase'de bir web uygulaması oluştur, Authentication altında Google girişini aç.
3. Firestore veritabanını oluştur ve `firestore.rules` içeriğini Rules sekmesinde yayınla.

`.env` dosyasını commit'leme. `VITE_` ile başlayan değerler derlenen siteye gömülür.

## Yayınlama

Netlify: build komutu `npm run build`, klasör `dist`. `.env` içindeki değişkenleri
Netlify ortam değişkenlerine, site adresini de Firebase Authentication'daki
yetkili alan adlarına ekle.
