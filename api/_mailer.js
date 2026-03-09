// api/_mailer.js
// Kirim email produk ke buyer setelah pembayaran sukses.
// Requires: npm install nodemailer

import nodemailer from "nodemailer";
import { KEYS } from "./_keys.js";

// -- Buat transporter Nodemailer -----------------------------------------------
function createTransporter() {
  const { host, port, secure, user, pass } = KEYS.smtp;
  if (!user || user.includes("emailmu@")) {
    throw new Error("SMTP belum dikonfigurasi. Isi api/_keys.js -> smtp.user & smtp.pass");
  }
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

// -- Format Rupiah -------------------------------------------------------------
function formatRp(n) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

// -- Build blok detail produk (HTML) -------------------------------------------
function buildDetailBlock(fulfillment = {}) {
  const f = fulfillment;
  const row = (label, value, bold = false) =>
    `<tr>
      <td style="color:#9ca3af;padding:5px 0;width:40%;font-size:13px">${label}</td>
      <td style="color:${bold ? "#fbbf24" : "#f3f4f6"};padding:5px 0;font-size:13px;
         font-weight:${bold ? "700" : "400"};font-family:${bold ? "monospace" : "inherit"}">${value}</td>
    </tr>`;

  if (f.type === "panel" && f.serverId) {
    return `
      <table width="100%" cellpadding="0" cellspacing="0">
        ${row("Server ID", f.serverId)}
        ${f.identifier ? row("Identifier", f.identifier) : ""}
        ${f.userCreated ? row("Email Panel", f.userEmail || "-") : ""}
        ${f.userCreated && f.userPassword ? row("Password", f.userPassword, true) : ""}
      </table>
      ${f.userCreated ? `<p style="margin:10px 0 0;color:#f87171;font-size:12px">
        Simpan password ini. Tidak akan dikirim ulang.</p>` : ""}`;
  }

  if (f.type === "vps" && f.dropletId) {
    return `
      <table width="100%" cellpadding="0" cellspacing="0">
        ${row("Droplet ID", String(f.dropletId))}
        ${f.name ? row("Hostname", f.name) : ""}
        ${row("Status", f.status || "provisioning")}
      </table>
      <p style="margin:10px 0 0;color:#93c5fd;font-size:12px">
        IP address tersedia ~60 detik setelah droplet aktif.</p>`;
  }

  if (f.type === "admin") {
    return `
      <table width="100%" cellpadding="0" cellspacing="0">
        ${row("Username", f.username || "-")}
        ${f.email ? row("Email", f.email) : ""}
        ${f.userPassword ? row("Password", f.userPassword, true) : ""}
        ${row("Status", f.promoted ? "Dipromosikan ke Admin" : f.created ? "Akun baru dibuat" : "Aktif")}
      </table>`;
  }

  if (f.type === "reseller" && f.message) {
    return `<p style="color:#f3f4f6;font-size:13px;margin:0">${f.message}</p>`;
  }

  return `<p style="color:#9ca3af;font-size:13px;margin:0">
    Detail produk akan dikonfirmasi oleh admin segera.</p>`;
}

// -- Build HTML email lengkap --------------------------------------------------
function buildEmailHtml({ username, email, productTitle, planLabel, amount, orderId, fulfillment }) {
  const siteName = KEYS.smtp.fromName || "Hanzzy Store";
  const siteUrl  = KEYS.telegram.websiteUrl || "";
  const now = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
  const detailBlock = buildDetailBlock(fulfillment || {});

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Pesanan Produk Digital</title>
</head>
<body style="margin:0;padding:0;background:#09090b;font-family:-apple-system,'Segoe UI',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
<tr><td align="center">
<table width="100%" style="max-width:520px">

  <!-- Logo / Branding -->
  <tr><td style="padding:0 0 20px">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td>
          <span style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.5px">${siteName}</span>
          ${siteUrl ? `<br><span style="font-size:11px;color:#6b7280">${siteUrl}</span>` : ""}
        </td>
        <td align="right">
          <span style="background:#4f46e5;color:#fff;font-size:11px;font-weight:700;
            padding:4px 10px;border-radius:999px;letter-spacing:0.5px">LUNAS</span>
        </td>
      </tr>
    </table>
  </td></tr>

  <!-- Main card -->
  <tr><td style="background:#18181b;border-radius:20px;border:1px solid #27272a;overflow:hidden">

    <!-- Header card -->
    <table width="100%" cellpadding="0" cellspacing="0"
      style="background:linear-gradient(135deg,#1e1b4b 0%,#18181b 100%);border-bottom:1px solid #27272a">
      <tr><td style="padding:28px">
        <div style="font-size:11px;color:#818cf8;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px">
          Konfirmasi Pembelian
        </div>
        <div style="font-size:22px;font-weight:800;color:#ffffff;margin-bottom:6px">${productTitle}</div>
        ${planLabel ? `<div style="font-size:13px;color:#a5b4fc">${planLabel}</div>` : ""}
      </td></tr>
    </table>

    <!-- Body card -->
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="padding:24px">

        <!-- Greeting -->
        <p style="margin:0 0 20px;font-size:14px;color:#d1d5db;line-height:1.7">
          Halo <strong style="color:#fff">${username}</strong>! Pembayaran kamu berhasil dikonfirmasi.
          Berikut detail pesanan dan produk yang kamu dapatkan.
        </p>

        <!-- Order summary -->
        <div style="background:#0f0f11;border-radius:12px;padding:16px;margin-bottom:16px;border:1px solid #27272a">
          <div style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">
            Ringkasan Pesanan
          </div>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="color:#9ca3af;padding:5px 0;width:40%;font-size:13px">Order ID</td>
              <td style="color:#a5b4fc;padding:5px 0;font-size:12px;font-family:monospace">${orderId}</td>
            </tr>
            <tr>
              <td style="color:#9ca3af;padding:5px 0;font-size:13px">Produk</td>
              <td style="color:#f3f4f6;padding:5px 0;font-size:13px;font-weight:600">${productTitle}</td>
            </tr>
            ${planLabel ? `<tr>
              <td style="color:#9ca3af;padding:5px 0;font-size:13px">Paket</td>
              <td style="color:#f3f4f6;padding:5px 0;font-size:13px">${planLabel}</td>
            </tr>` : ""}
            <tr>
              <td style="color:#9ca3af;padding:5px 0;font-size:13px">Total Bayar</td>
              <td style="color:#4ade80;padding:5px 0;font-size:16px;font-weight:800">${formatRp(amount)}</td>
            </tr>
            <tr>
              <td style="color:#9ca3af;padding:5px 0;font-size:13px">Dikirim ke</td>
              <td style="color:#f3f4f6;padding:5px 0;font-size:13px">${email}</td>
            </tr>
            <tr>
              <td style="color:#9ca3af;padding:5px 0;font-size:13px">Waktu</td>
              <td style="color:#6b7280;padding:5px 0;font-size:12px">${now} WIB</td>
            </tr>
          </table>
        </div>

        <!-- Detail produk -->
        <div style="background:#0f0f11;border-radius:12px;padding:16px;margin-bottom:20px;border:1px solid #27272a">
          <div style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px">
            Detail Produk / Akun
          </div>
          ${detailBlock}
        </div>

        <!-- Thank you -->
        <div style="text-align:center;padding:16px;background:#1f1f23;border-radius:12px">
          <div style="font-size:16px;font-weight:700;color:#fff;margin-bottom:6px">
            Terima kasih telah berbelanja!
          </div>
          <div style="font-size:13px;color:#9ca3af;line-height:1.6">
            Jika ada pertanyaan atau kendala, balas email ini<br>
            atau hubungi admin melalui website kami.
          </div>
          ${siteUrl ? `<a href="${siteUrl}" style="display:inline-block;margin-top:12px;
            padding:8px 20px;background:#4f46e5;color:#fff;font-size:12px;font-weight:600;
            border-radius:8px;text-decoration:none">${siteUrl.replace(/^https?:\/\//, "")}</a>` : ""}
        </div>

      </td></tr>
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:20px 0;text-align:center">
    <div style="font-size:11px;color:#4b5563">
      Email ini dikirim otomatis oleh sistem ${siteName}. Jangan membalas jika tidak diperlukan.
    </div>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

// -- Fungsi utama: kirim email ke buyer ----------------------------------------
export async function sendEmailToBuyer({ username, email, productTitle, planLabel, amount, orderId, fulfillment }) {
  if (!email || !email.includes("@")) {
    throw new Error(`Email buyer tidak valid: "${email}"`);
  }

  const transporter = createTransporter();
  const from = `"${KEYS.smtp.fromName || "Hanzzy Store"}" <${KEYS.smtp.user}>`;
  const html = buildEmailHtml({ username, email, productTitle, planLabel, amount, orderId, fulfillment });

  const info = await transporter.sendMail({
    from,
    to: email,
    subject: `Pesanan Produk Digital Kamu - ${productTitle}`,
    html,
  });

  console.log(`[mailer] Email terkirim ke ${email} | messageId: ${info.messageId}`);
  return info;
}
