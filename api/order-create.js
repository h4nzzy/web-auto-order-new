// api/order-create.js
import { getDb, getOrdersCollectionName } from "./_mongo.js";

function makeOrderId() {
  return `WH-${Date.now()}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const {
      username,
      buyerEmail,   // <- email dari buyer (wajib untuk kirim produk)
      productKey,
      productTitle,
      planKey,
      planLabel,
      amount,
      meta,
    } = req.body || {};

    // Validasi field wajib
    if (!username || !productKey || !planKey || !amount) {
      return res.status(400).json({ error: "username, productKey, planKey, amount wajib diisi" });
    }
    if (!buyerEmail || !buyerEmail.includes("@")) {
      return res.status(400).json({ error: "buyerEmail wajib diisi dengan email yang valid" });
    }

    const orderId = makeOrderId();

    const db = await getDb();
    const orders = db.collection(getOrdersCollectionName());

    await orders.insertOne({
      order_id:     orderId,
      username:     String(username).trim(),
      buyer_email:  String(buyerEmail).trim().toLowerCase(),
      productKey,
      productTitle: productTitle || "",
      planKey,
      planLabel:    planLabel || "",
      amount:       Number(amount),
      meta:         meta || {},
      status:       "pending",
      notified:     false,
      email_sent:   false,
      created_at:   new Date(),
    });

    return res.status(200).json({ ok: true, orderId });
  } catch (err) {
    return res.status(500).json({ error: "Gagal membuat order", detail: err?.message || String(err) });
  }
}
