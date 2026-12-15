# Wallet Frontend: Projeye Giriş ve Deneme Rehberi

> Projeyi ilk kez görenler için: ne var, nasıl çalıştırılır, neler denenebilir, kod nasıl okunur.
> Mimarinin ayrıntıları (katman kuralları, veri akışı, yol haritası) [ARCHITECTURE.md](ARCHITECTURE.md) dosyasında.
>
> Son güncelleme: 2026-12-15 (D3: imaj registry'de)

## 1. Bu proje nedir?

Wallet backend'inin (`../wallet_backend`) **internet şube** arayüzü. Müşteri giriş yapar, bakiyesini ve hareketlerini görür, başka bir cüzdana para gönderir. Asıl amaç, backend'de yapılan her adımı (transfer, idempotency, hata kodları, correlation ID...) tarayıcıdan denemek.

İleride aynı uygulamaya bir **admin paneli** eklenecek (mutabakat, fraud kuralları vb.).

**Teknolojiler:** React 18, React Router 6, Vite 5, düz CSS; container için Docker ve nginx.

## 2. Şu ana kadar neler yapıldı?

| Adım | Ne eklendi | Öğrenilen kavram |
|---|---|---|
| — | İlk iskelet: tek sayfada bakiye | React bileşeni, `useState`, `useEffect`, `fetch` |
| F1 | İnternet şube: giriş, kayıt, hesaplarım, hareketler, transfer, kayıtlı alıcılar | Router, iç içe route, route guard, Context, form durumu |
| F2 | Geliştirici paneli ve idempotency test araçları | API katmanı, hata nesnesi, observer deseni, `Promise.allSettled` |
| D1 | Docker imajı: derlenmiş uygulama nginx ile container'da, backend container'ına ortak ağdan bağlı | Multi-stage build, nginx reverse proxy, SPA yönlendirmesi, container ağı |
| D2 | GitHub Actions ile CI: her push ve PR'da derleme + Docker build | Workflow, job, step, `needs`, PR kontrolleri |
| D3 | `main`'deki her commit'in imajı GitHub Container Registry'de (SHA + `latest`) | Registry, imaj etiketleme, koşullu adım, job yetkileri |

**Sırada:** F3 (admin paneli iskeleti ve mutabakat ekranı). D4 (gerçek sunucu) backend'de kimlik doğrulama (2.11) gelince.

## 3. Çalıştırma

Gerekenler: Node.js 18+ ve çalışan backend.

**1) Backend'i başlat** (ayrıntı: backend'in `docs/GETTING_STARTED.md` dosyası)
```powershell
cd ..\wallet_backend
.\run_spring.bat h2
```
`h2` ile her açılışta temiz demo verisi gelir. PostgreSQL ile çalıştırmak için önce `docker compose up -d`, sonra parametresiz `.\run_spring.bat`.

**2) Frontend'i başlat**
```powershell
npm install
```
```powershell
npm run dev
```
veya `run.bat`. Tarayıcıda `http://localhost:3000` açılır.

**Kontrol:** Giriş yaptıktan sonra ana sayfada bakiye görünüyorsa bağlantı tamamdır. "Sunucuya ulaşılamadı" görürseniz backend 8080'de çalışmıyordur.

> Frontend backend'e doğrudan değil, Vite'ın proxy'si üzerinden gider: tarayıcı `localhost:3000/api/...` ister, Vite bunu `localhost:8080/api/...`'ye iletir. Ayrıntı: ARCHITECTURE.md §8.

### 3.1 Container ile çalıştırma (production'a benzer)

Geliştirme sunucusu yerine, canlı ortamdaki gibi derlenmiş dosyalar nginx'ten sunulur. Node veya Java gerekmez, sadece Docker. İki uygulama **ayrı komutlarla** kalkar; sıra önemli, çünkü ortak ağı (`wallet-net`) backend oluşturur.

**1) Backend + PostgreSQL** (backend reposunda; yerelde 8080'de çalışan backend varsa önce kapatın)
```powershell
cd ..\wallet_backend
docker compose --profile app up -d --build
```

**2) Frontend** (bu repoda)
```powershell
docker compose up -d --build
```

Tarayıcıda `http://localhost:8081` açılır. 3000 geliştirme sunucusunun portu olduğu için container 8081'de; ikisi aynı anda çalışabilir. Port `FRONTEND_PORT` ile değişir.

| İş | Komut |
|---|---|
| Çalışan container'lar | `docker ps` |
| nginx loglarını izlemek | `docker compose logs -f frontend` |
| Kod değişince yeniden kurmak | `docker compose up -d --build` |
| Frontend container'ını kaldırmak | `docker compose down` |

Compose kullanmadan aynı şeyi düz Docker komutlarıyla yapmak (ne olduğunu görmek için):
```powershell
docker build -t wallet-frontend:local .
docker run -d --name wallet-frontend -p 8081:80 --network wallet-net wallet-frontend:local
```

Derlemeden, CI'ın registry'ye gönderdiği hazır imajla da çalıştırılabilir (paket private: önce `read:packages` yetkili token ile `docker login ghcr.io`):
```powershell
docker run -d --name wallet-frontend -p 8081:80 --network wallet-net ghcr.io/ayhanozgurbaris/wallet-frontend:latest
```

Olası sorunlar:
- `network wallet-net declared as external, but could not be found`: Backend henüz kaldırılmamış, 1. adımı çalıştırın.
- Sayfa açılıyor ama "Sunucuya ulaşılamadı" / HTTP 502: nginx çalışıyor ama `backend` container'ı yok veya hâlâ açılıyor. `docker ps` ile kontrol edin; backend 20 saniye kadar sürebilir.

## 4. Demo verisi

| Kullanıcı | Cüzdan numarası | Başlangıç bakiyesi |
|---|---|---|
| Ahmet Yılmaz (giriş yapan) | `TR92 0006 1000 0000 1234 5678 90` | 14.850,75 TRY |
| Mehmet Kaya (kayıtlı alıcı) | `TR33 0006 1000 0000 9876 5432 10` | 1.000,00 TRY |

**Kimlik doğrulama henüz yok.** Giriş ekranına ne yazarsanız yazın Ahmet olarak girersiniz; şifre backend'e gitmez. Backend 2.11'de JWT gelince giriş gerçek olacak.

## 5. Neleri deneyebilirim?

Her denemede ekranın altındaki **Geliştirici** şeridine tıklayarak gönderilen isteği ve dönen yanıtı görebilirsiniz.

### 5.1 Hesap özeti
`/sube`: bakiye, IBAN (Kopyala), son 5 işlem ve "son hareketlerde gelen/giden" toplamları. "↻ Yenile" `GET /api/wallet`'ı tekrar çağırır.

### 5.2 Hesap hareketleri
`/sube/hareketler`: Tümü / Gelen / Giden filtresi ve açıklamada arama. Filtreleme tarayıcıda yapılır; backend son 20 hareketi döner.

### 5.3 Para transferi
`/sube/transfer` → "Mehmet Kaya" çipine tıklayın, tutar girin (`1,50` veya `1.50`), Devam → Onayla.

- Onay ekranında transfer için üretilen **Idempotency-Key** görünür.
- Sonuç ekranında işlem no (`transferId`) ve işlem sonrası bakiye çıkar; bakiye her sayfada güncellenir.

### 5.4 Hata senaryoları

| Ne yapın | Beklenen |
|---|---|
| Tutara `999999` yazın | Formda uyarı, gönderince `INSUFFICIENT_BALANCE` (HTTP 422) |
| IBAN'a kendi numaranızı (`TR92 0006 ...`) yazın | `SAME_WALLET_TRANSFER` |
| IBAN'a rastgele bir şey yazın | `RECEIVER_WALLET_NOT_FOUND` (404) |
| Tutara `1,555` yazın | Tarayıcıda "En fazla 2 ondalık basamak" |
| Backend'i kapatıp Yenile'ye basın | `NETWORK_ERROR`, "Sunucuya ulaşılamadı" |

Hata kutusundaki **Referans** değeri, o isteğin correlation ID'sidir. Backend konsolunda `cid=<değer>` aratarak o isteğin loglarını bulabilirsiniz.

### 5.5 Idempotency (aynı transferi iki kez göndermek)
Bir transfer yaptıktan sonra sonuç ekranının altındaki **Test araçları: Idempotency** kartı:

1. **Aynı isteği tekrar gönder** → ✓ aynı işlem no, bakiye değişmez.
2. **Aynı anahtarla farklı tutar gönder** → ✓ `IDEMPOTENCY_KEY_REUSED`.
3. **Çift tıklama simülasyonu** → yeni anahtarla aynı anda 2 istek; ✓ para bir kez gider (diğer istek `IDEMPOTENCY_KEY_IN_PROGRESS` alır ya da aynı yanıtı döner). Bu düğme gerçekten bir transfer daha yapar.

### 5.6 Müşteri olmak
Giriş ekranında "Hemen müşteri olun" → `/musteri-ol`.

- Boş gönderin veya geçersiz e-posta yazın → backend'in alan mesajları alanların altında (`VALIDATION_ERROR`).
- Var olan bir e-posta (`ahmet@example.com`) → `EMAIL_ALREADY_REGISTERED`.
- Başarılı kayıtta müşteri numarası gösterilir; backend cüzdanı event ile arka planda açar. Bu kullanıcıyla henüz giriş yapılamaz.

### 5.7 Kayıtlı alıcılar
`/sube/alicilar`: alıcı ekleyin/silin, "Para gönder" transfer formunu o IBAN ile açar. Veriler tarayıcıda (`localStorage`) durur; tarayıcı verisini silerseniz Mehmet Kaya varsayılan olarak geri gelir.

## 6. Kodu okumaya nereden başlamalı?

Bir isteğin baştan sona yolculuğu, okuma sırasıyla:

1. **`src/main.jsx`**: React'i HTML'deki `#root`'a bağlar.
2. **`src/App.jsx`**: Adres tablosu. `/sube/transfer` → `SubeLayout` içinde `TransferPage`.
3. **`src/sube/SubeLayout.jsx`**: Oturum yoksa girişe yönlendirir; üst bar + menü çizer; `<Outlet/>` yerine sayfa gelir; `WalletProvider` cüzdanı yükler.
4. **`src/sube/WalletContext.jsx`**: `getWallet()` çağrısı, `loading/error/wallet` durumları, `refresh()`.
5. **`src/sube/pages/TransferPage.jsx`**: `step` durumu (`form` → `confirm` → `done`), doğrulama, anahtar üretimi, `transfer()` çağrısı.
6. **`src/api/wallet.js`** → **`src/api/client.js`**: başlıklar, `fetch`, yanıtın `ApiError`'a çevrilmesi, Geliştirici paneline kayıt.

### Bilinmesi gereken React kavramları

| Kavram | Projede nerede |
|---|---|
| **Bileşen** (component): ekran parçası döndüren fonksiyon | Her `.jsx` dosyası |
| **`useState`**: bileşenin hatırladığı değer; değişince ekran yeniden çizilir | `TransferPage`'deki `step`, `form`, `errors` |
| **`useEffect`**: çizimden sonra çalışan iş (ör. veri çekmek) | `WalletProvider` açılırken `refresh()` |
| **Context**: veriyi her bileşene tek tek geçirmeden paylaşmak | `WalletContext` / `useWallet()` |
| **Route / iç içe route / `<Outlet/>`** | `App.jsx`, `SubeLayout` |
| **`<Navigate/>`**: koşula göre yönlendirme (route guard) | `SubeLayout` (oturum yok → `/giris`) |
| **Kontrollü input**: input değeri state'ten gelir, `onChange` state'i günceller | Tüm formlar |

## 7. Yeni bir özellik nasıl eklenir?

Örnek: backend'e yeni bir endpoint geldi ve şubede gösterilecek.

1. `src/api/` altına fonksiyon ekleyin (ör. `api/wallet.js` → `getStatement()`); `request()`'i kullanın, `fetch` doğrudan yazılmaz.
2. Yeni ekran ise `src/sube/pages/XxxPage.jsx` oluşturun; yükleme için `<Spinner/>`, hata için `<ErrorBox/>`, kutu için `<Card/>`, form alanı için `<Field/>` kullanın.
3. `App.jsx`'te `/sube` altına `<Route>` ve `SubeLayout.jsx`'teki `NAV` listesine menü satırı ekleyin.
4. Stilleri `index.css`'e sınıf olarak ekleyin, renkleri CSS değişkenlerinden alın.
5. `docs/ARCHITECTURE.md` (sayfa tablosu, backend sözleşmesi, değişiklik geçmişi) ve bu rehberi (§2, §5) güncelleyin.

## 8. Henüz olmayanlar (bilinen sınırlar)

- Gerçek giriş yok; her şey Ahmet (id=1) adına. Kayıt olan kullanıcıyla giriş yapılamaz.
- Hareketlerde sayfalama ve tarih filtresi yok (backend son 20'yi döner).
- Kayıtlı alıcılar sadece tarayıcıda.
- Admin paneli yok; mutabakat şimdilik sadece Postman/curl ile (`POST /api/admin/reconciliation`).
- Otomatik frontend testi yok; CI şimdilik sadece "derleniyor mu" kontrol ediyor.

## 9. Kod nerede?

| Ne arıyorsunuz | Dosya |
|---|---|
| Adresler / menü | `src/App.jsx`, `src/sube/SubeLayout.jsx` (`NAV`) |
| Backend çağrıları | `src/api/*.js` |
| Hata gösterimi | `src/components/ui.jsx` (`ErrorBox`) |
| Geliştirici paneli | `src/components/DevPanel.jsx` |
| Transfer + idempotency anahtarı | `src/sube/pages/TransferPage.jsx` |
| Idempotency test düğmeleri | `src/sube/IdempotencyLab.jsx` |
| Para / tarih / IBAN biçimi | `src/utils/format.js` |
| Oturum, kayıtlı alıcılar | `src/utils/storage.js` |
| Renkler, stiller | `src/index.css` (`:root`) |
| Port, proxy (geliştirme) | `vite.config.js` |
| Container imajı, nginx, port (production benzeri) | `Dockerfile`, `nginx.conf`, `compose.yaml` |
| CI ve registry'ye gönderme (GitHub Actions) | `.github/workflows/ci.yml` |
