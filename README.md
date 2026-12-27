# Merthtml / Nexa

Merthtml, Nexa marka kimliğini kullanan birden fazla HTML/CSS/JavaScript deneyimi, PHP oturum ve kullanıcı altyapısı, Python yardımcıları, Rust kitaplığı, Blade şablonları ve ayrı dokümantasyon kaynaklarını içeren karma proje deposudur. Projede tek bir bütünleşik framework yerine kök statik sayfalar, `public/` alt yapıları, `resources/` üretim kaynakları, Blade görünümleri, PHP/Python modülleri ve vendor/dokümantasyon klasörleri birlikte bulunur.

> Bu depo parçalı ve çoklu teknolojili bir yapıya sahiptir. Bir alanı çalıştırmadan önce ilgili alt klasörün veya kök dosyanın gereksinimlerini okuyun.

## Öne çıkan alanlar

- Responsive Nexa kurumsal site; kök HTML dosyaları ve `public/frontend/`.
- Kök admin dashboard: `admin.html`, `admin.css` ve `admin.js`.
- PHP oturum/giriş/kayıt ve admin API uçları: `auth/`.
- MySQL kullanıcı ve içerik şemaları: `database.sql` ve diğer SQL dosyaları.
- HTML, Blade ve Hugo kaynakları: `resources/`, `public/`, `docs/`.
- Python testleri, Azure DNS yardımcı betiği ve Nexa CLI: `tests/`, `dns.py`, `nexacli.py`.
- Rust yardımcı kütüphanesi ve package sürüm konfigürasyonu: `Cargo.toml`, `src/lib/`, `package/package.rs`.
- JavaScript ve Node yardımcıları: kök `main.js`, `script.js` ve `src/lib/`.
- npm/Yarn workspace paket alanı: `package/`, kök `package.json`, `yarn.lock`.

## Teknolojiler

| Alan | Kullanılan teknolojiler |
| --- | --- |
| Ön yüz | HTML5, CSS3, JavaScript, responsive tasarım |
| Admin | Bağımsız canvas grafikleri ve kök HTML/CSS/JS dashboard |
| Sunucu tarafı | PHP, PDO, MySQL/MariaDB |
| Backend/Python | Python modülleri, Azure Identity/DNS SDK yardımcıları |
| Rust | Rust 2021 kütüphanesi |
| Blade/Laravel kaynakları | Blade şablonları; proje kökünde ayrı Laravel uygulaması bulunmamaktadır |
| Paketler | npm/Yarn workspace; repo içinde çeşitli vendor ve bağımlılık ağacı |
| Dokümantasyon | `docs/` altında Hugo tabanlı Docker Docs ağacı ve statik Nexa dokümantasyon dosyaları |

## Proje yapısı

```text
.
├── auth/                    PHP oturum, giriş/kayıt ve API uçları
├── public/
│   ├── frontend/            Public frontend sayfa ve varlıkları
│   └── backend/             Ayrı backend/admin HTML kaynakları
├── resources/
│   ├── view/                Blade layout ve sayfalar
│   ├── index.html           Üretim kaynak HTML’i
│   └── *.html/css/js        Statik kaynak kopyaları
├── docs/                    Docker Docs/Hugo ağacı ve Nexa docs
├── package/                 npm workspace paketleri ve package Rust config’i
├── src/
│   ├── auth/                Python/PHP auth kaynakları
│   ├── lib/                 JavaScript ve Rust kütüphane kaynakları
│   ├── config/              JSON/PHP yapılandırma kaynakları
│   └── yaml/                Docker/Compose ve veritabanı örnekleri
├── tests/                   Python ve diğer test kaynakları
├── admin.html               Kök admin dashboard
├── index.html               Kök statik ana sayfa
├── database.sql             Ana MySQL şeması
├── dns.py                   Azure DNS yardımcı CLI
├── nexacli.py               NexaDB istemci CLI
├── main.js                  Node komut çalıştırma/cache yardımcıları
└── Cargo.toml               Rust kütüphane tanımı
```

## Yerel statik önizleme

PHP sunucusu kök dosyaları ve PHP uç noktalarını birlikte sunmak için:

```powershell
php -S 127.0.0.1:8000
```

Örnek adresler:

- Ana sayfa: `http://127.0.0.1:8000/index.html`
- Admin dashboard: `http://127.0.0.1:8000/admin.html#dashboard`
- Nexa dokümantasyon: `http://127.0.0.1:8000/docs/index.html`

PHP uç noktaları için MySQL ve PDO MySQL etkin olmalıdır.

## Veritabanı

Ana şemayı içe aktarın:

```shell
mysql -u root -p < database.sql
```

Varsayılan isim/ayarlar proje koduna göre `website_db`, `localhost`, `root` ve boş parola değerlerini kullanabilir. Gerçek parola ve ortam bilgilerini kaynak koda yazmayın; `.env.example` dosyasını `.env` olarak kopyalayıp yerelde doldurun.

PHP `auth/config.php`, Python ve DNS modüllerinin desteklediği ortam değişkenleri:

- `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `JWT_SECRET_KEY`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- `AZURE_SUBSCRIPTION_ID`

PHP ve Python süreçlerinin `.env` dosyasını otomatik yükleyip yüklemediğini kullandığınız runtime’a göre doğrulayın; aksi halde değişkenleri sunucu sürecinde tanımlayın.

## Node ve paketler

```powershell
npm install
npm run build:site-css
```

Projede kök Yarn 4, kök npm lock ve `package/` altında workspace manifestleri birlikte bulunur. Yeni bir kurulumda hangi paket yöneticisinin kullanılacağını tek bir alan belirlemelidir. Mevcut parceli bozmadan önce:

```powershell
corepack yarn install
```

veya:

```powershell
npm install
```

çalıştırılabilir. `package/node_modules/` özel workspace alanıdır ve normalde sürüm kontrolüne eklenmez.

## Python

Ortak Python testleri:

```powershell
python tests\tests.py
python -m unittest discover -s tests -p "tests.py" -v
```

Azure DNS SDK paketlerini kurmak için:

```powershell
python -m pip install -r requirements-dns.txt
```

Nexa CLI’nin gerçek istemcisi için `nexaclient` modülü ayrıca kurulu olmalıdır:

```powershell
python nexacli.py --help
```

## Rust

Rust kütüphanesi için crate girişini `Cargo.toml` aracılığıyla derleyin:

```powershell
cargo test
```

Windows ortamında tam bağlantı için Visual Studio C++ Build Tools/MSVC `link.exe` kurulmalı veya uyumlu GNU toolchain kullanılmalıdır.

## Güvenlik

- Gerçek erişim anahtarlarını, şifreleri ve `.env` dosyalarını Git’e eklemeyin.
- PHP oturumları için CSRF, HttpOnly/SameSite çerezi, oturum yeniden üretimi ve sunucu tarafı doğrulama kullanın.
- İstemci tarafı kontrol tek başına yetmez; yetki ve veri doğrulamasını sunucu uçlarında yapın.
- Dosya veya dış sisteme DNS değişikliği gibi yönetim işlemlerini yetkisiz kullanıcıya açmayın.
- Üretim ortamında HTTPS ve güvenli çerez ayarlarını etkinleştirin.

## Notlar

- Depo çoklu, bağımsız ve parçalı kaynaklar içerir; kök statik site, `public/`, `resources/` ve `docs/` aynı proje adı altında ayrı dağıtım yaklaşımları olabilir.
- Bazı dosyalar demo/veri örnekleri veya üçüncü parti vendor ağaçlarıdır; üretime almadan önce hangi ağacın aktif olduğunu ve yolları/manifestleri eşleştirin.
- `admin.html` kök dashboard demo verileriyle çalışır; gerçek PHP kullanıcı verisi için `auth/api.php` entegrasyonu ayrıca yapılmalıdır.
- Çalışan uygulama için bağımlılıklar, veritabanı, environment yükleyici ve aktif sayfa yolu açıkça seçilmelidir.

## İletişim

- Ad: Mert Doğanay
- GitHub: https://github.com/mert6148
- E-posta: mertdoganay437@gmail.com
- Telefon: +90 533 472 7561
- Repository: https://github.com/mert6148/merthtml.git
