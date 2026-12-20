<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Nexa dijital çözümler, yazılım ve danışmanlık hizmetleri sunar.">
    <meta name="theme-color" content="#28735d">
    <title>@yield('title', 'Nexa | Dijital Çözümler')</title>
    <link rel="stylesheet" href="{{ asset('css/nexa.css') }}">
    @stack('styles')
</head>
<body>
    <a class="skip-link" href="#main-content">İçeriğe geç</a>
    <header class="site-header">
        <nav class="nav container" aria-label="Ana navigasyon">
            <a class="brand" href="{{ url('/') }}"><span class="brand-mark">N</span>Nexa</a>
            <div class="nav-links" id="primary-navigation">
                <a class="active" href="{{ url('/') }}" aria-current="page">Ana Sayfa</a>
                <a href="{{ url('/about') }}">Hakkımızda</a>
                <a href="{{ url('/references') }}">Referanslar</a>
                <a href="{{ url('/blog') }}">Blog</a>
                <a href="{{ url('/contact') }}">İletişim</a>
            </div>
            <div class="nav-actions">
                @auth
                    <a class="btn btn-outline" href="{{ url('/admin') }}">Yönetim</a>
                @else
                    <a class="btn btn-outline" href="{{ url('/login') }}">Giriş Yap</a>
                    <a class="btn" href="{{ url('/register') }}">Kayıt Ol</a>
                @endauth
            </div>
            <button class="menu-toggle" type="button" aria-label="Menüyü aç" aria-expanded="false" aria-controls="primary-navigation">☰</button>
        </nav>
    </header>

    <div id="main-content">
        @yield('content')
    </div>

    <footer class="site-footer">
        <div class="container">
            <div class="footer-grid">
                <div>
                    <a class="brand" href="{{ url('/') }}"><span class="brand-mark">N</span>Nexa</a>
                    <p>Kurumsal dönüşümün dijital tarafında güvenilir çözüm ortağınız.</p>
                </div>
                <div>
                    <h3>Kurumsal</h3>
                    <a href="{{ url('/about') }}">Hakkımızda</a>
                    <a href="{{ url('/references') }}">Referanslar</a>
                    <a href="{{ url('/blog') }}">Blog</a>
                </div>
                <div>
                    <h3>Hizmetler</h3>
                    <a href="{{ url('/contact') }}">Strateji</a>
                    <a href="{{ url('/contact') }}">Tasarım</a>
                    <a href="{{ url('/contact') }}">Yazılım</a>
                </div>
                <div>
                    <h3>Hesap</h3>
                    @auth
                        <a href="{{ url('/admin') }}">Yönetim</a>
                    @else
                        <a href="{{ url('/login') }}">Giriş Yap</a>
                        <a href="{{ url('/register') }}">Kayıt Ol</a>
                    @endauth
                </div>
            </div>
            <div class="copyright">© <span data-year></span> Nexa Dijital. Tüm hakları saklıdır.</div>
        </div>
    </footer>

    <script src="{{ asset('js/nexa.js') }}" defer></script>
    @stack('scripts')
</body>
</html>
