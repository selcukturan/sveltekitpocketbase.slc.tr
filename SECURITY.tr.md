[🇬🇧 English](SECURITY.md)

# Güvenlik Politikası

## Desteklenen sürümler

Güvenlik düzeltmeleri yalnızca son sürüme gelir. Proje `0.x` aşamasında: bildirmeden önce en yeni sürüme güncelleyin.

| Sürüm           | Destek |
| --------------- | ------ |
| son `0.2.x`     | ✅     |
| eski / `-alpha` | ❌     |

## Güvenlik açığı bildirme

Güvenlik sorunları için lütfen **herkese açık issue açmayın**. Özel olarak bildirin:

1. Deponun **Security** sekmesi → **Report a vulnerability** ([doğrudan bağlantı](https://github.com/selcukturan/sveltekitpocketbase.slc.tr/security/advisories/new)).
2. Sorunu, etkilenen dosya ya da sayfayı ve yeniden üretme adımlarını yazın.

İlk yanıt bir hafta içinde gelir. Düzeltme yayınlandığında bildirim, isterseniz adınızla, güvenlik duyurusu (security advisory) olarak yayımlanır.

## Kapsam

- **Kapsamda:** bu depodaki kod: remote fonksiyonlar, yetki kontrolleri (ACL), PocketBase kuralları ve hook'ları, oturum yönetimi, Docker ve dağıtım dosyaları.
- **Kapsam dışı:** SvelteKit, PocketBase ya da diğer bağımlılıklardaki açıklar (o projelere bildirin) ve kendi sunucu kurulumunuzdaki zayıflıklar.

## Canlı demo

[slc.web.tr](https://slc.web.tr) herkese açık bir demodur: demo hesabı bilerek paylaşılır, verisi her saat başı sıfırlanır. Lütfen üzerinde yük testi, tarayıcı (scanner) ya da kaba kuvvet denemesi yapmayın; istekler hız sınırına tabidir. Ağır bir deneme için projeyi kendi bilgisayarınızda çalıştırın ([Kurulum](docs/tr/d04_getting_started.md)).
