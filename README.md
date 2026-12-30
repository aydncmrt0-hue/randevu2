# Randevu Demo

Next.js (App Router) + PostgreSQL ile basit bir randevu sistemi demosu.

## Özellikler
- Dükkan sayfası: `/demo-kuafor`. Hizmet ve tarih seçilir, boş saatler listelenir, randevu alınır.
- Çakışma kontrolü: aynı saate ikinci randevu alınamaz, işlem veritabanı kilidiyle korunur.
- Çalışma saatleri dışındaki ve geçmiş saatler reddedilir.
- Yönetim paneli: `/demo-kuafor/admin` yaklaşan randevuları listeler.

## Eksikler (canlıya almadan önce)
- Yönetim paneli giriş istemiyor. Herkes açabilir. Mutlaka giriş eklenmeli.
- SMS / e-posta hatırlatması yok.
- Ödeme yok.
- Birden fazla işletme için hesap ve kayıt ekranı yok. Şu an tek dükkan (`demo-kuafor`) var.

## Kurulum

1. PostgreSQL'de veritabanı oluşturun ve şemayı yükleyin:
   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   psql "$DATABASE_URL" -f db/seed.sql
   ```
2. `.env.example` dosyasını `.env.local` olarak kopyalayıp `DATABASE_URL` değerini girin.
3. Bağımlılıkları kurun ve çalıştırın:
   ```bash
   npm install
   npm run dev
   ```
4. Tarayıcıda `http://localhost:3000/demo-kuafor` adresini açın.

## Yapı
- `db/schema.sql`: tablolar (shops, services, appointments)
- `db/seed.sql`: demo dükkan ve hizmetleri
- `lib/db.ts`: veritabanı bağlantısı
- `lib/slots.ts`: boş saat hesaplama (saat dilimi: Europe/Istanbul)
- `app/[slug]/page.tsx`: randevu sayfası
- `app/[slug]/actions.ts`: randevu kaydetme (server action)
- `app/[slug]/admin/page.tsx`: yönetim paneli
