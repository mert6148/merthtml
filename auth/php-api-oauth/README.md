# PHP API ve C Bearer istemcisi

Bu klasördeki `api.php`, Laravel için `ApiController` metodlarını içerir.
`getData`, gelen Bearer token'ı harici veri servisine iletir.
`refreshToken`, gelen refresh token'ı harici OAuth sağlayıcısına iletir.
`auth.c`, mevcut access token ile `getData` endpoint'ini çağıran C istemcisidir.

## Gereksinimler

- Laravel uygulaması (Laravel HTTP Client dahil)
- Harici API için geçerli bir erişim token'ı
- Harici veri ve OAuth token endpoint'lerinin URL'leri

> Bu dosya tek başına bir Laravel uygulaması veya OAuth sunucusu değildir.
> Token'lar bu uygulamada oluşturulmaz ve gelen access token burada
> doğrulanmaz; veri endpoint'i token'ı harici API'ye iletir ve bu sağlayıcının
> yanıtını kullanır. Yenileme endpoint'i refresh isteğini harici OAuth
> sağlayıcısına aktarır.

## Route tanımı

`api.php` dosyasını Laravel projesinde
`app/Http/Controllers/ApiController.php` konumuna kopyalayın. `config/services.php`
dosyasına sağlayıcı ayarlarını ekleyin:

```php
'oauth' => [
    'data_url' => env('OAUTH_DATA_URL'),
    'token_url' => env('OAUTH_TOKEN_URL'),
    'client_id' => env('OAUTH_CLIENT_ID'),
    'client_secret' => env('OAUTH_CLIENT_SECRET'),
],
```

Deployment ortamına veya `.env` dosyasına gerçek değerleri ekleyin; `.env`
dosyasını sürüm kontrolüne koymayın:

```dotenv
OAUTH_DATA_URL=https://provider.example.com/data
OAUTH_TOKEN_URL=https://provider.example.com/oauth/token
OAUTH_CLIENT_ID=your-client-id
OAUTH_CLIENT_SECRET=your-client-secret
```

Endpoint URL'leri HTTPS olmalıdır; yalnızca yerel geliştirme için
`localhost`, `127.0.0.1` ve `::1` üzerindeki HTTP kabul edilir. Bu controller
URL'leri kullanıcıdan almaz; yalnızca sunucu yapılandırmasından okur.

Ardından `routes/api.php` içine rate-limit uygulanmış route'ları ekleyin:

```php
use App\Http\Controllers\ApiController;
use Illuminate\Support\Facades\Route;

Route::get('/data', [ApiController::class, 'getData'])
    ->middleware('throttle:60,1');
Route::post('/token/refresh', [ApiController::class, 'refreshToken'])
    ->middleware('throttle:10,1');
```

Laravel'in varsayılan API route öneki kullanılıyorsa endpoint'ler
`GET /api/data` ve `POST /api/token/refresh` olur. Uygulamanızın route
yapılandırmasına göre URL farklı olabilir.

## İstek

İstek gövdesi gerekmez. Erişim token'ını `Authorization` başlığında gönderin:

```http
GET /api/data HTTP/1.1
Host: localhost:8000
Accept: application/json
Authorization: Bearer <access-token>
```

`<access-token>` yerine OAuth sağlayıcınızdan aldığınız token'ı kullanın.
Gerçek token'ları kaynak koda, dokümantasyona veya sürüm kontrolüne eklemeyin.

### PHP ile çağırma örneği

Laravel uygulaması içinden başka bir API'ye istek örneği:

```php
use Illuminate\Support\Facades\Http;

$response = Http::withToken($accessToken)
    ->acceptJson()
    ->get('https://your-app.example.com/api/data');

if ($response->successful()) {
    $data = $response->json();
} else {
    $status = $response->status();
}
```

## Refresh token endpoint'i

`POST /api/token/refresh`, aşağıdaki JSON gövdesini kabul eder:

```json
{
  "refresh_token": "<refresh-token>"
}
```

Laravel ortamında `OAUTH_CLIENT_ID` ve `OAUTH_CLIENT_SECRET` değerlerini
`.env` dosyasında veya deployment ortamında ayarlayın. Bunları sürüm
kontrolüne eklemeyin. `refresh_token` alanı JSON veya form gövdesinden alınır;
boş değerler reddedilir. Bu endpoint harici OAuth sağlayıcısına
`grant_type=refresh_token` isteği yollar ve başarılı JSON yanıtını aktarır.

| HTTP durumu | Anlamı | Gövde |
| --- | --- | --- |
| `422 Unprocessable Content` | `refresh_token` alanı eksik veya geçersiz. | Laravel validation JSON yanıtı |
| `200 OK` | Harici sağlayıcı token yenilemeyi kabul etti. | Harici sağlayıcının JSON yanıtı |
| `4xx` | Harici sağlayıcı isteği reddetti. | Genel hata JSON'u; sağlayıcı gövdesi gizlenir |
| `502 Bad Gateway` | Sağlayıcıya bağlanılamadı, sağlayıcı 5xx döndürdü veya JSON yanıtı geçersiz. | Genel hata JSON'u |
| `503 Service Unavailable` | Sağlayıcı yapılandırması eksik veya geçersiz. | `{"error":"Token service is not configured"}` |

İstekler 3 saniyelik bağlantı ve 10 saniyelik toplam zaman aşımıyla yapılır.
Redirect'ler kapalıdır; bearer token ve OAuth client bilgileri başka bir
hedefe yönlendirilmez.

## C istemcisi

`mdcompiler-auth`, `MDCOMPILER_ACCESS_TOKEN` ortam değişkenindeki mevcut
access token'ı `Authorization: Bearer` başlığıyla gönderir ve API yanıt
gövdesini standart çıktıya yazar. Token URL argümanı olarak verilmez.

Windows'ta CMake ile derleyin:

```powershell
cmake -S . -B build
cmake --build build --config Release --target mdcompiler-auth
$env:MDCOMPILER_ACCESS_TOKEN = "<access-token>"
.\build\Release\mdcompiler-auth.exe https://your-app.example.com/api/data
```

Windows istemcisi WinHTTP kullanır. Linux/macOS'ta libcurl geliştirme
paketini kurup hedefi derleyin:

```sh
cmake -S . -B build
cmake --build build --target mdcompiler-auth
export MDCOMPILER_ACCESS_TOKEN='<access-token>'
./build/mdcompiler-auth https://your-app.example.com/api/data
```

POSIX build'i CMake üzerinden `CURL` paketini bulmalıdır. HTTPS kullanın;
HTTP yalnızca `localhost`, `127.0.0.1` veya `::1` için kabul edilir. İstemci
redirect takip etmez, TLS sertifika doğrulamasını açık tutar ve HTTP durum
kodunu standart hataya yazar. Çıkış kodları: başarılı HTTP yanıtında `0`,
istek/HTTP hatasında `1`, eksik veya hatalı yapılandırmada `2`.

## Yanıtlar

| HTTP durumu | Anlamı | Gövde |
| --- | --- | --- |
| `2xx` | Harici API başarılı JSON yanıtı verdi. | Harici API'nin JSON içeriği |
| `401 Unauthorized` | İstekte Bearer token yok. | `{"error":"Unauthorized"}` |
| `4xx` | Harici API isteği reddetti. | Genel hata JSON'u; sağlayıcı gövdesi gizlenir |
| `502 Bad Gateway` | Sağlayıcıya bağlanılamadı, sağlayıcı 5xx döndürdü veya JSON yanıtı geçersiz. | Genel hata JSON'u |
| `503 Service Unavailable` | Sağlayıcı URL yapılandırması eksik veya geçersiz. | `{"error":"API service is not configured"}` |

Harici servisin yanıt şeması sağlayıcıya bağlıdır. Hata gövdeleri ve token'lar
istemciye veya loglara aktarılmaz; loglarda yalnızca upstream HTTP durumu
tutulur.

## Uygulama notları

- `getData` içindeki token bu uygulamada doğrulanmaz. Harici veri servisi token'ı
  doğrular; route için ayrıca uygulamanızın authentication middleware'ini
  kullanmak istiyorsanız bu middleware'in token modelinizle uyumunu doğrulayın.
- Harici API'nin gerektirdiği token scope'larını, token geçerliliğini ve
  refresh token politikalarını sağlayıcınızın yapılandırmasında kontrol edin.
- Refresh endpoint'ine yalnızca TLS üzerinden erişim sağlayın; rate limit'i
  deployment gereksinimine göre ayarlayın.
- Refresh token'ları, client secret'ları veya hassas yanıt gövdelerini
  uygulama loglarına eklemeyin.
