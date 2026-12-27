# Admin Güvenlik Protokolü

## Erişim kontrolü

1. Admin dashboard’a yalnızca `admin/index.php` üzerinden erişilir.
2. PHP oturumunda `loggedin=true` ve oturum kullanıcı rolü `admin` olmalıdır.
3. Kimliği doğrulanmamış veya yetkisiz kullanıcılar giriş sayfasına yönlendirilir.
4. Sunucu yapılandırmasının `admin/index.html` dosyasına doğrudan erişimi engellemesi gerekir:
   - Apache/Nginx `.htaccess` veya sunucu konfigürasyonunda admin dosyaları korunmalıdır.
   - PHP’nin built-in sunucusunda `.htaccess` uygulanmaz; geliştirme amacıyla aynı dizini sunmak yerine admin isteğini PHP kapısına yönlendiren bir reverse proxy/web sunucu kullanın.

## Oturum ve çerezler

- Oturum çerezi `HttpOnly`, uygun ortamda `Secure`, `SameSite=Lax/Strict` ayarlanmalıdır.
- Başarılı girişte oturum kimliği yenilenmelidir.
- Çıkışta oturum temizlenmeli ve oturum çerezi silinmelidir.
- Oturum sabitleme, oturum yeniden kullanımına karşı oturum kimliği yalnızca güvenli giriş akışlarında yenilenmelidir.

## CSRF ve yazma işlemleri

- Kullanıcı değiştirme/oluşturma ve ayar yazma uçları CSRF token ile doğrulanmalıdır.
- Token, oturum bazlı üretilmeli ve yazma isteklerinde kontrol edilmelidir.
- GET istekleri yalnızca okuma/hesaplama yapmalıdır.

## Güvenlik başlıkları

Admin yanıtlarında en az:

- `Cache-Control: no-store`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- Tercihen güçlü bir `Content-Security-Policy`

## Operasyonel kontroller

- Dashboard değerleri statik demo verisidir; canlı PHP API verileri için sunucu yanıtları doğrulanmalıdır.
- Admin API’si oturum ve rol kontrolü yapmalıdır.
- Veritabanı sorguları prepared statement ile yapılmalıdır.
- Loglarda parola, oturum tokenı ve hassas kişisel veriler saklanmamalıdır.
- Üretimde hata ayrıntıları kullanıcıya gösterilmemeli, sunucu tarafında loglanmalıdır.
- Yönetici kullanıcı oluşturma ve yetki yükseltme işlemleri ayrı yetki kontrolü ve denetim kaydıyla yapılmalıdır.

## Proje yapısı

- `admin/index.php`: sunucu tarafı admin oturum/rol koruması.
- `admin/index.html`: oturum kapısı tarafından sunulan dashboard varlığı.
- `admin/admin.css`, `admin/admin.js`: dashboard stil ve etkileşimleri.
