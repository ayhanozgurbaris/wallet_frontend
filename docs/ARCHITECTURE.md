# Wallet Frontend: Mimari Özeti

> Bu dosya frontend'in mimarisinin **güncel** özetidir. Klasör yapısını, sayfaları, backend ile
> konuşma şeklini veya konfigürasyonu etkileyen her değişiklikte güncellenir (bkz. [Değişiklik geçmişi](#10-değişiklik-geçmişi)).
>
> Son güncelleme: 2026-12-15 (D3: imajların GitHub Container Registry'ye gönderilmesi)
>
> Projeyi ilk kez görenler için çalıştırma ve deneme rehberi: [GETTING_STARTED.md](GETTING_STARTED.md)
> Backend mimarisi: `../wallet_backend/docs/ARCHITECTURE.md`

## 1. Genel bakış

| | |
|---|---|
| **Ne** | Wallet backend'inin müşteri arayüzü (**internet şube**); ileride aynı uygulamada **admin paneli** |
| **Amaç** | Backend'de yapılan her adımı tarayıcıdan denemek ve öğrenmek |
| **Tarz** | Tek sayfa uygulaması (SPA): sayfa bir kez yüklenir, ekranlar arası geçişi tarayıcıdaki JavaScript yapar |
| **Teknoloji** | React 18, React Router 6, Vite 5; düz CSS (kütüphane yok) |
| **Backend** | `http://localhost:8080`; geliştirmede Vite proxy üzerinden (`/api` → 8080) |
| **Port** | `3000` (backend'in CORS ayarında da izinli) |
| **Dil** | Arayüz Türkçe |

Gerçek bir banka arayüzüne benzer, ama iki bilinçli farkla: ekranın altında **Geliştirici paneli** var ve transfer sonrasında **test araçları** çıkıyor. İkisi de backend'i doğrulamak için.

## 2. Klasör yapısı

```
wallet_frontend/
├── index.html               tek HTML sayfası; React <div id="root"> içine çizilir
├── vite.config.js           geliştirme sunucusu: port 3000, /api proxy'si
├── run.bat                  npm run dev kısayolu
├── Dockerfile               production imajı: Node ile build → nginx ile sun
├── nginx.conf               container içinde statik dosyalar + /api proxy'si + SPA yönlendirmesi
├── compose.yaml             frontend container'ı (backend'in wallet-net ağına katılır)
├── .dockerignore            build context'e gönderilmeyenler (node_modules, dist, .git...)
├── .github/workflows/ci.yml CI: her push (main) ve PR'da build + Docker build
├── docs/                    bu dokümanlar
└── src/
    ├── main.jsx             giriş noktası: React'i #root'a bağlar, CSS'i yükler
    ├── App.jsx              adres (route) tablosu: hangi URL'de hangi sayfa
    ├── index.css            tüm stiller (renk değişkenleri :root içinde)
    ├── api/                 backend ile konuşan TEK katman
    │   ├── client.js        fetch sarmalayıcısı: başlıklar, hata formatı, correlation ID
    │   ├── wallet.js        GET /api/wallet, POST /api/wallet/transfers
    │   └── users.js         POST /api/users
    ├── components/          bölümden bağımsız ortak parçalar
    │   ├── ui.jsx           Spinner, ErrorBox, Card, Field
    │   └── DevPanel.jsx     alttaki geliştirici paneli
    ├── utils/
    │   ├── format.js        para, tarih, IBAN biçimleme; tutar ayrıştırma
    │   └── storage.js       sessionStorage (oturum) ve localStorage (kayıtlı alıcılar)
    └── sube/                internet şube bölümü
        ├── SubeLayout.jsx   giriş yapılmış ekranların iskeleti: üst bar + menü + içerik
        ├── WalletContext.jsx cüzdan verisini sayfalar arasında paylaşır
        ├── TransactionList.jsx  hareket listesi (ana sayfa ve hareketler sayfası)
        ├── CopyButton.jsx
        ├── IdempotencyLab.jsx   transfer sonrası test araçları
        └── pages/           her ekran bir dosya
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── DashboardPage.jsx
            ├── TransactionsPage.jsx
            ├── TransferPage.jsx
            └── PayeesPage.jsx
```

İleride admin paneli `src/admin/` altına aynı düzenle (`AdminLayout.jsx`, `pages/`) eklenecek. `api/`, `components/`, `utils/` iki bölüm tarafından ortak kullanılır.

## 3. Katmanlar ve kurallar

```mermaid
graph TD
    pages[sube/pages<br/>ekranlar] --> ctx[WalletContext<br/>paylaşılan veri]
    pages --> comp[components<br/>ortak UI]
    pages --> api
    ctx --> api[api/wallet.js, users.js]
    api --> client[api/client.js<br/>fetch + hata + correlation ID]
    client -->|/api/...| proxy[Vite proxy :3000]
    proxy --> backend[Spring backend :8080]
    client -.->|son istek| dev[DevPanel]
```

1. **Backend'e sadece `src/api/` konuşur.** Sayfalarda `fetch` yazılmaz. Yeni bir endpoint geldiğinde önce `api/` altına bir fonksiyon eklenir, sayfa onu çağırır. Böylece URL'ler, başlıklar ve hata işleme tek yerde kalır; JWT geldiğinde (backend 2.11) sadece `client.js` değişir.
2. **Hata her zaman `ApiError`'dır.** `client.js` backend'in `ApiResponse` hata gövdesini (`success:false, code, message, data`) `ApiError`'a çevirir: `status`, `code`, `message`, `fieldErrors` (sadece `VALIDATION_ERROR`'da), `correlationId`. Ağ hatası da `NETWORK_ERROR` koduyla aynı şekilde gelir. Sayfalar hatayı `<ErrorBox error={...}/>` ile gösterir.
3. **Bölüm kodu bölüm klasöründe kalır.** `sube/` içindeki bir şey `admin/` tarafından kullanılacaksa `components/` veya `utils/` altına taşınır.
4. **Biçimlendirme `utils/format.js`'te.** Para `formatMoney`, tarih `formatDate`, IBAN `formatIban` ile gösterilir; sayfalarda elle `toLocaleString` yazılmaz.
5. **Stiller `index.css`'te, sınıf adlarıyla.** Renkler `:root` içindeki CSS değişkenlerinden (`--primary`, `--accent`, ...) gelir. Satır içi `style={{...}}` kullanılmaz.

## 4. Sayfalar ve adresler

`App.jsx` adres tablosudur. `/sube` altındaki sayfalar `SubeLayout` içinde açılır (React Router'ın **iç içe route** özelliği: layout `<Outlet/>` ile çocuğunu çizer).

| Adres | Sayfa | Backend çağrısı | Not |
|---|---|---|---|
| `/giris` | `LoginPage` | — | Sahte giriş, oturumu `sessionStorage`'a yazar |
| `/musteri-ol` | `RegisterPage` | `POST /api/users` | Alan hataları backend'den |
| `/sube` | `DashboardPage` | `GET /api/wallet` (context) | Bakiye, IBAN, son 5 işlem, özet |
| `/sube/hareketler` | `TransactionsPage` | `GET /api/wallet` (context) | Gelen/giden filtresi, arama (tarayıcıda) |
| `/sube/transfer` | `TransferPage` | `POST /api/wallet/transfers` | Form → Onay → Sonuç; `IdempotencyLab` |
| `/sube/alicilar` | `PayeesPage` | — | `localStorage`'da |
| başka her şey | → `/sube` | | Oturum yoksa `SubeLayout` `/giris`'e yönlendirir |

### Oturum

Backend'de kimlik doğrulama yok; her istek demo kullanıcı (id=1) adına çalışır. Frontend'deki "giriş" sadece akışı tamamlar:

- `LoginPage` → `session.set(...)` (`sessionStorage`, sekme kapanınca silinir).
- `SubeLayout` açılırken `session.get()` boşsa `/giris`'e yönlendirir (**route guard**).
- "Güvenli Çıkış" → `session.clear()`.

Backend 2.11'de JWT gelince: `LoginPage` bir `api/auth.js` fonksiyonunu çağıracak, token `session`'a yazılacak, `client.js` her isteğe `Authorization: Bearer ...` ekleyecek, 401 gelirse oturumu silip girişe yönlendirecek.

## 5. Veri akışı

### WalletContext

Ana sayfa, hareketler ve transfer sayfalarının hepsi aynı cüzdan verisine ihtiyaç duyar. Her sayfanın ayrı istek atması yerine `WalletProvider` (`SubeLayout` içinde) veriyi bir kez çeker ve **React Context** ile paylaşır:

```js
const { wallet, loading, error, refresh } = useWallet()
```

Transfer başarılı olunca `refresh()` çağrılır; bakiye her sayfada güncellenir. Backend `GET /api/wallet` yanıtı `ApiResponse` ile sarılı **değildir** (doğrudan `WalletSummaryDTO`), diğer endpoint'ler sarılıdır; bu fark `api/wallet.js` içinde kapatılır.

### Transfer akışı ve idempotency

```mermaid
sequenceDiagram
    participant K as Kullanıcı
    participant T as TransferPage
    participant B as Backend
    K->>T: Formu doldurur, "Devam"
    T->>T: Tarayıcıda doğrulama, Idempotency-Key = randomUUID()
    K->>T: "Onayla ve Gönder"
    T->>B: POST /transfers (Idempotency-Key)
    alt ağ hatası
        T-->>K: Hata + "aynı anahtarla tekrar dene"
        K->>T: Tekrar "Onayla"
        T->>B: Aynı anahtarla POST (para ikinci kez gitmez)
    end
    B-->>T: transferId, balanceAfter
    T->>T: refresh(), Sonuç ekranı
```

- Anahtar **Onay adımına geçerken** üretilir ve o transfer bitene kadar sabittir. "Yeni transfer" yeni anahtar üretir.
- Tarayıcıdaki doğrulama (boş alan, tutar ≥ 0,01, en fazla 2 ondalık, açıklama ≤ 140) backend'in kurallarıyla aynıdır; backend yine de son sözü söyler. Bakiyeden fazla tutar **engellenmez**, sadece uyarı gösterilir: amaç backend'in `INSUFFICIENT_BALANCE` dönüşünü görebilmek.
- Backend `VALIDATION_ERROR` dönerse sayfa forma döner ve alanları işaretler.

### Tutar biçimi

Kullanıcı `1.250,50` veya `1250.50` yazabilir. `normalizeAmount` virgül varsa onu ondalık ayırıcı sayar. Backend'e JSON **sayı** olarak gider (`1250.5`).

## 6. Test araçları (gerçek bir şubede olmayanlar)

### Geliştirici paneli (`DevPanel`)

`client.js` her isteğin sonunda bir kayıt tutar ve abone olanlara haber verir (basit bir **gözlemci / observer** deseni: `onExchange(fn)`). Panel bu kaydı gösterir: metot, adres, HTTP durumu, süre, istek başlıkları ve gövdesi, yanıt, correlation ID.

### Correlation ID

Her istekte `client.js` yeni bir `X-Correlation-Id` (UUID) gönderir. Backend aynı değeri loglarına yazar ve yanıt başlığında geri döner. Hata kutularında "Referans" olarak görünür: backend konsolunda `cid=<değer>` ile aranarak o isteğin logları bulunur.

### Idempotency test araçları (`IdempotencyLab`)

Transfer sonrasında çıkar; backend Adım 2.7'yi doğrular:

| Düğme | Ne yapar | Beklenen |
|---|---|---|
| Aynı isteği tekrar gönder | Aynı gövde + aynı anahtar | Aynı `transferId` ve `balanceAfter`; para gitmez |
| Aynı anahtarla farklı tutar | Tutar +1, aynı anahtar | `IDEMPOTENCY_KEY_REUSED` (422) |
| Çift tıklama simülasyonu | Yeni anahtarla aynı anda 2 istek | Tek `transferId`; diğeri ya aynı yanıtı ya `IDEMPOTENCY_KEY_IN_PROGRESS` alır. **Para bir kez gerçekten gider.** |

## 7. Backend sözleşmesi (kullanılan endpoint'ler)

| Metot | Yol | Başlıklar | Başarılı yanıt | Ele alınan hata kodları |
|---|---|---|---|---|
| GET | `/api/wallet` | — | `{userName, walletNumber, balance, currency, transactions[{id,title,amount,date}]}` (sarılı değil) | `WALLET_NOT_FOUND` |
| POST | `/api/wallet/transfers` | `Idempotency-Key` | `ApiResponse<{transferId, toWalletNumber, amount, balanceAfter}>` | `VALIDATION_ERROR`, `RECEIVER_WALLET_NOT_FOUND`, `SAME_WALLET_TRANSFER`, `CURRENCY_MISMATCH`, `INSUFFICIENT_BALANCE`, `IDEMPOTENCY_KEY_*` |
| POST | `/api/users` | — | `ApiResponse<{id, fullName}>` (201) | `VALIDATION_ERROR`, `EMAIL_ALREADY_REGISTERED` |

Henüz arayüzü olmayan: `POST /api/admin/reconciliation` (admin paneline), `/actuator/*`.

Tüm isteklere `X-Correlation-Id` eklenir. Hata kodu listesinin kaynağı backend'deki `BusinessException` alt sınıflarıdır; yeni kod eklenirse burada güncellenir.

## 8. Konfigürasyon ve çalıştırma

| Ayar | Yer | Değer |
|---|---|---|
| Geliştirme portu | `vite.config.js` → `server.port` | 3000 |
| Backend adresi | `vite.config.js` → `server.proxy['/api']` | `http://localhost:8080` |
| Oturum anahtarı | `utils/storage.js` | `sessionStorage['sube.session']` |
| Kayıtlı alıcılar | `utils/storage.js` | `localStorage['sube.payees']` (varsayılan: Mehmet Kaya) |

**Neden proxy?** Kod `/api/wallet` gibi göreli adresler kullanır. Tarayıcı isteği `localhost:3000`'e atar, Vite onu 8080'e iletir. Tarayıcı açısından istek aynı origin'e gittiği için CORS devreye girmez ve backend adresi kodda yazılı olmaz. Production build'de aynı işi container'daki nginx yapar (aşağıda); ileride önüne API Gateway (backend 3.4) gelebilir.

Komutlar: `npm run dev` (geliştirme), `npm run build` (`dist/` üretir), `npm run preview` (build'i sunar; proxy yalnızca `dev`'de çalışır).

### Container (D1)

```mermaid
graph LR
    browser[Tarayıcı] -->|localhost:8081| nginx
    subgraph wallet-net [Docker ağı: wallet-net]
        nginx[frontend container<br/>nginx + dist/] -->|/api/* → http://backend:8080| backend[backend container]
    end
    backend -->|postgres:5432<br/>backend compose ağı| pg[(postgres container)]
```

| | Geliştirme (`npm run dev`) | Container (`docker compose up`) |
|---|---|---|
| Sunan | Vite geliştirme sunucusu (kaynaktan, anında yenileme) | nginx (`npm run build` çıktısı, küçültülmüş) |
| Adres | `localhost:3000` | `localhost:8081` (`FRONTEND_PORT`) |
| `/api` kimde | `vite.config.js` proxy → `localhost:8080` | `nginx.conf` → `http://backend:8080` (Docker DNS) |
| Backend | Host'ta çalışan Spring | Backend reposunun `backend` container'ı |

- **Dockerfile** iki aşamalı: `node:20-alpine`'da `npm ci` + `npm run build`, sonra `nginx:1.27-alpine`'a sadece `dist/` ve `nginx.conf` kopyalanır (imaj ~75 MB). `package*.json` ayrı kopyalandığı için bağımlılıklar değişmedikçe `npm ci` katmanı önbellekten gelir.
- **nginx.conf:**
  - `try_files $uri /index.html`: SPA yönlendirmesi. `/sube/transfer` gibi adresler sunucuda dosya değil; sayfa yenilenince 404 yerine `index.html` döner, React Router çözer.
  - `/api/` → `backend:8080`. Adres değişkenle ve Docker DNS'i (`resolver 127.0.0.11`) ile her istekte çözülür; backend kapalıyken nginx yine açılır, istekler 502 alır.
  - Önbellek: `/assets/*` (hash'li adlar) 1 yıl, `index.html` `no-cache`. Yeni sürümde tarayıcı yeni dosyaları hemen alır.
- **compose.yaml:** Frontend kendi ağını kurmaz, backend reposunun oluşturduğu `wallet-net`'e `external` olarak katılır. Bu yüzden **önce backend** kaldırılır. İki repo bağımsız kalır, sadece ağ adı ve `backend` servis adı ortak sözleşmedir.
- Kodda değişiklik gerekmedi: göreli `/api` adresleri sayesinde aynı build her ortamda çalışır.

### CI ve registry (D2, D3)

`.github/workflows/ci.yml`, `main`'e her push'ta ve her pull request'te GitHub Actions'ta çalışır:

| Job | Ne yapar | Ne zaman |
|---|---|---|
| `build` | Node 20 (npm önbelleğiyle), `npm ci`, `npm run build`. Import hatası veya derlenmeyen JSX burada yakalanır | Her zaman |
| `docker` | `docker build` (Dockerfile ve `nginx.conf` hâlâ çalışıyor mu); `main`'e push'ta imajı ghcr.io'ya gönderir | `build` yeşilse (`needs`) |

Frontend'de henüz otomatik test yok (F7), bu yüzden CI şimdilik "derleniyor mu" kontrolü. Workflow dosyası mutlaka `.github/workflows/` altında olmalı; GitHub başka klasöre bakmaz.

**Registry (D3):** `docker` job'ı imajı iki etiketle derler: commit SHA'sı (`ghcr.io/ayhanozgurbaris/wallet-frontend:<sha>`, hangi koddan geldiği kesin) ve `latest`. Sadece `main`'a **push**'ta (`if: github.event_name == 'push'`) `GITHUB_TOKEN` ile `ghcr.io`'ya giriş yapıp ikisini gönderir; PR'da derler ama göndermez. Job'a özel `permissions: packages: write` verilir. `org.opencontainers.image.source` etiketi paketi repoya bağlar (repo sayfasında **Packages**). Test geçmeyen commit'in imajı `needs: build` sayesinde hiç gönderilmez. Paket, private repodan geldiği için private'tır; çekmek için `docker login ghcr.io` gerekir.

```
commit → CI: build ✅ → docker build → (sadece main'e push) → ghcr.io/…:<sha> + :latest → D4: sunucu docker pull
```

Neden: test edilen imajın kendisi saklanır ve her ortama aynen taşınır ("build once, deploy anywhere"); sunucuda Node/Java/kaynak kod gerekmez; SHA etiketiyle canlıdaki sürüm hangi commit'ten geldiği bilinir ve eski bir SHA çekilerek saniyeler içinde geri dönülür.

## 9. Yol haritası

Frontend adımları backend'in yol haritasını takip eder.

| Adım | Konu | Bağlı backend adımı | Durum |
|---|---|---|---|
| F1 | İnternet şube: giriş (sahte), hesap özeti, hareketler, transfer, kayıt, alıcılar | 2.1–2.7 | ✅ |
| F2 | Geliştirici paneli, correlation ID, idempotency test araçları | 2.6, 2.7 | ✅ |
| F3 | Admin paneli iskeleti (`src/admin`, `/admin`) + mutabakat ekranı | 2.5 | 🔜 |
| F4 | Gerçek giriş: JWT, token saklama, 401'de çıkış, route guard | 2.11 | 🔜 |
| F5 | Hareketlerde sayfalama ve tarih filtresi | backend'de sayfalama | 🔜 |
| F6 | Admin: fraud kuralları ekranları | henüz planlanmadı | 🔜 |
| F7 | Frontend testleri (Vitest + Testing Library) | — | 🔜 |

**Deployment hattı** (backend ile ortak; her adımda tek kavram)

| Adım | Konu | Kavram | Durum |
|---|---|---|---|
| D1 | Docker imajları; backend ve frontend ayrı komutlarla container'da, ortak ağ | Multi-stage build, nginx reverse proxy, container DNS, ortam değişkeniyle konfigürasyon | ✅ |
| D2 | CI: GitHub Actions her push'ta ve PR'da backend `mvn install` (testler dahil), frontend `npm run build`, ikisinde de Docker build | Workflow, job, step, `needs`, önbellek, PR kontrolü | ✅ |
| D3 | `main`'e gelen her commit'te imajın GitHub Container Registry'ye gönderilmesi | Registry, imaj etiketleme (SHA + `latest`), koşullu adım, job yetkileri | ✅ |
| D4 | Gerçek ortam (VPS / PaaS), yönetilen PostgreSQL, HTTPS, secret'lar, `/actuator/health` kontrolü | Ortamlar, secret yönetimi | 🔜 Backend 2.11'den (kimlik doğrulama) sonra; öncesinde internete açılırsa herkes transfer yapabilir |

**Açık konular:** Admin aynı uygulamada mı (`/admin`) yoksa ayrı bir Vite projesi mi olacak (şu anki varsayım: aynı uygulama, ayrı klasör); token `sessionStorage`'da mı yoksa httpOnly cookie'de mi tutulacak; kayıtlı alıcılar backend'e taşınacak mı; çoklu cüzdan / para birimi gelirse hesap seçimi.

## 10. Değişiklik geçmişi

| Tarih | Değişiklik |
|---|---|
| 2026-11-18 | İlk iskelet: tek sayfada `GET /api/wallet` ile bakiye ve hareketler. |
| 2026-12-11 | İnternet şube ilk sürüm: React Router, `api/` katmanı (`ApiError`, correlation ID), `WalletContext`, giriş/kayıt/hesaplarım/hareketler/transfer/alıcılar sayfaları, Geliştirici paneli, idempotency test araçları, Vite `/api` proxy'si, `.gitignore`. |
| 2026-12-11 | `docs/ARCHITECTURE.md` ve `docs/GETTING_STARTED.md` eklendi. |
| 2026-12-12 | D1: iki aşamalı `Dockerfile` (Node build → nginx), `nginx.conf` (SPA yönlendirmesi, `/api` proxy, önbellek), `compose.yaml` (port 8081, backend'in `wallet-net` ağına external), `.dockerignore`; yol haritasına deployment hattı (D1–D4). |
| 2026-12-15 | D2: GitHub Actions CI (`.github/workflows/ci.yml`): `build` (Node 20, `npm ci`, `npm run build`) ve ona bağlı `docker` job'ı; push (`main`) ve pull request'te. `.idea/` `.gitignore`'a eklendi. |
| 2026-12-15 | D3: CI'daki `docker` job'ı `main`'e push'ta imajı `ghcr.io/ayhanozgurbaris/wallet-frontend` olarak SHA ve `latest` etiketleriyle gönderiyor (`GITHUB_TOKEN`, `packages: write`, repo bağlantı etiketi); PR'da gönderme atlanıyor. |
