@extends('layouts.app')

@section('title', 'Nexa | Dijital Çözümler')

@section('content')
    <main>
        <section class="hero">
            <div class="container hero-grid">
                <div class="hero-copy reveal">
                    <span class="eyebrow">Strateji ve teknoloji</span>
                    <h1>Dijitalde daha <span>hızlı büyüyün.</span></h1>
                    <p>Markanızı dijital dünyada güçlendiren, ölçülebilir ve sürdürülebilir çözümler tasarlıyoruz.</p>
                    <div class="hero-actions">
                        <a class="btn" href="{{ url('/contact') }}">Projeye başlayın <span aria-hidden="true">→</span></a>
                        <a class="btn btn-outline" href="{{ url('/references') }}">Projelerimizi inceleyin</a>
                    </div>
                    <div class="trust-row">
                        <span><strong>50+</strong> aktif proje</span>
                        <span><strong>98%</strong> müşteri memnuniyeti</span>
                    </div>
                </div>

                <div class="hero-visual reveal" aria-label="Nexa performans paneli önizlemesi">
                    <div class="visual-card">
                        <div class="dashboard-preview">
                            <div class="preview-top">
                                <div class="preview-logo"></div>
                                <div class="preview-user"></div>
                            </div>
                            <div class="preview-grid">
                                <div class="preview-stat"><i></i><b></b></div>
                                <div class="preview-stat"><i></i><b></b></div>
                                <div class="preview-stat"><i></i><b></b></div>
                            </div>
                            <div class="preview-chart"></div>
                        </div>
                    </div>
                    <div class="float-card"><small>Aylık büyüme</small><strong>+24.8%</strong></div>
                </div>
            </div>
        </section>

        <section class="metrics" aria-label="Başarılarımız">
            <div class="container metric-grid">
                <div class="metric"><strong>120+</strong><span>Tamamlanan proje</span></div>
                <div class="metric"><strong>14</strong><span>Uzman ekip</span></div>
                <div class="metric"><strong>9 yıl</strong><span>Deneyim</span></div>
                <div class="metric"><strong>32</strong><span>Kurumsal müşteri</span></div>
            </div>
        </section>

        <section class="section">
            <div class="container">
                <div class="section-head reveal">
                    <span class="eyebrow">Neler yapıyoruz</span>
                    <h2>İhtiyacınıza uygun çözümler</h2>
                    <p>İş hedeflerinizi teknolojik fırsatlara dönüştüren, uçtan uca dijital hizmetler sunuyoruz.</p>
                </div>
                <div class="cards-grid">
                    <article class="card reveal">
                        <div class="icon-box">01</div>
                        <h3>Dijital Strateji</h3>
                        <p>Veriye dayalı yol haritaları ve hedef odaklı büyüme planları oluşturuyoruz.</p>
                        <a class="text-link" href="{{ url('/contact') }}">Keşif görüşmesi →</a>
                    </article>
                    <article class="card reveal">
                        <div class="icon-box">02</div>
                        <h3>Ürün Tasarımı</h3>
                        <p>İnsan odaklı deneyimler ve modern arayüzler tasarlayarak kullanılabilirlik sunuyoruz.</p>
                        <a class="text-link" href="{{ url('/references') }}">Çalışmalarımız →</a>
                    </article>
                    <article class="card reveal">
                        <div class="icon-box">03</div>
                        <h3>Yazılım Geliştirme</h3>
                        <p>Ölçeklenebilir, hızlı ve güvenli web uygulamalarını proje yaşam döngüsüyle geliştiriyoruz.</p>
                        <a class="text-link" href="{{ url('/contact') }}">Teklif alın →</a>
                    </article>
                </div>
            </div>
        </section>

        <section class="section section-soft">
            <div class="container split">
                <div class="feature-panel reveal">
                    <div class="performance-preview">
                        <div class="card performance-card">
                            <small>Performans özeti</small>
                            <strong>74.2K</strong>
                            <div class="performance-bar"><div></div></div>
                        </div>
                    </div>
                </div>
                <div class="reveal">
                    <span class="eyebrow">Farklı yaklaşım</span>
                    <h2 class="feature-title">Ölçülebilir sonuçlara odaklanırız</h2>
                    <p class="feature-intro">Her aşamada şeffaf iletişim, net kilometre taşları ve işinize gerçek değer katan çıktılar sunarız.</p>
                    <div class="feature-list">
                        <div class="feature-item"><span class="check">✓</span><div><strong>Net süreç yönetimi</strong><span>Düzenli raporlar ve hızlı geri bildirim.</span></div></div>
                        <div class="feature-item"><span class="check">✓</span><div><strong>Güvenli altyapı</strong><span>Temel güvenlik standartlarına uygun geliştirme.</span></div></div>
                        <div class="feature-item"><span class="check">✓</span><div><strong>Sürdürülebilir büyüme</strong><span>İhtiyaca göre ölçeklenebilir çözümler.</span></div></div>
                    </div>
                </div>
            </div>
        </section>

        <section class="container">
            <div class="cta-band reveal">
                <div>
                    <h2>Bir sonraki projenizi konuşalım.</h2>
                    <p>Ekibinizle hedeflerinizi hızlıca birlikte belirleyelim.</p>
                </div>
                <a class="btn btn-light" href="{{ url('/contact') }}">İletişime geçin →</a>
            </div>
        </section>
    </main>
@endsection
