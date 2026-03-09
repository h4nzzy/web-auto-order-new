# Web Hanzzy v6

Website auto-order QRIS + Email delivery. Semua config pakai .env

## Setup

### 1. Copy .env.example menjadi .env
```bash
cp .env.example .env
```

### 2. Isi .env dengan data asli kamu
```bash
nano .env
```

Wajib diisi:
- PAKASIR_API_KEY
- MONGODB_URI
- TG_BOT_TOKEN + TG_OWNER_CHAT_ID
- SMTP_USER + SMTP_PASS (Gmail App Password)

### 3. Install dependencies
```bash
npm install
```

### 4. Jalankan lokal
```bash
vercel dev
# Buka http://localhost:3000
```

### 5. Deploy ke Vercel
Di vercel.com -> Project Settings -> Environment Variables
Masukkan semua variable dari .env satu per satu.
Atau pakai CLI:
```bash
vercel env add PAKASIR_API_KEY
vercel --prod
```

## Cara dapat Gmail App Password
1. Buka myaccount.google.com
2. Security -> 2-Step Verification (aktifkan dulu)
3. App passwords -> Generate
4. Copy ke SMTP_PASS di .env

## Alur Sistem
User isi form -> pilih produk -> bayar QRIS
-> webhook terima pembayaran -> kirim email produk ke buyer

## File Penting
- .env              - Semua config sensitif (JANGAN di-upload!)
- .env.example      - Template kosong (aman di-upload)
- api/_keys.js      - Baca config dari process.env
- api/_mailer.js    - Kirim email ke buyer
- api/pakasir-webhook.js - Deteksi pembayaran sukses
