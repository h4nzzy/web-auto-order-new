/**
 * source/index.js  -  Web Hanzzy v5
 * Alur: Gate form -> produk -> QRIS -> bayar -> email otomatis
 */

import { BRAND, PRODUCTS, CURRENCY, UX, LINKS } from "./config.js";
import { createOrder, createQris, qrisDetail, qrisCancel, fulfillOrder } from "./pakasir.js";

// -- Utilitas ------------------------------------------------------------------
function $(s, r = document)  { return r.querySelector(s); }
function $$(s, r = document) { return Array.from(r.querySelectorAll(s)); }

function formatIDR(n) {
  try { return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n); }
  catch { return `Rp ${n}`; }
}

function esc(s = "") {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}

function looksPaid(s = "") {
  const u = String(s).toLowerCase();
  return ["paid","success","completed","settlement","done","berhasil","lunas"].some(k => u.includes(k));
}

// -- Sound ---------------------------------------------------------------------
function playSuccessSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [[523.25,0],[659.25,0.13],[783.99,0.26],[1046.5,0.39]].forEach(([freq,delay]) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = "sine"; osc.frequency.value = freq;
      const t = ctx.currentTime + delay;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.14, t+0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t+0.38);
      osc.start(t); osc.stop(t+0.4);
    });
  } catch { /* silent */ }
}

// -- Toast ---------------------------------------------------------------------
function toast(msg, kind = "info") {
  const root = $("#toastRoot"); if (!root) return;
  const colors = {
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    error:   "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    info:    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  };
  const icons = {
    success: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="flex-shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`,
    error:   `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="flex-shrink-0"><path stroke-linecap="round" d="M18 6 6 18M6 6l12 12"/></svg>`,
    info:    `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="flex-shrink-0"><circle cx="12" cy="12" r="10"/><path stroke-linecap="round" d="M12 8v4M12 16h.01"/></svg>`,
  };
  const el = document.createElement("div");
  el.className = `toast-enter pointer-events-auto glass rounded-2xl px-4 py-3 border ${colors[kind]||colors.info} flex items-center gap-2.5 shadow-lg`;
  el.innerHTML = `${icons[kind]||icons.info}<div class="text-sm font-medium">${esc(msg)}</div>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.cssText += "opacity:0;transform:translateX(16px);transition:opacity .2s,transform .2s";
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

// ==============================================================================
// GATE  -  Form Username + Email
// ==============================================================================
const K_USER  = "hanzzy_username";
const K_EMAIL = "hanzzy_email";

const getUser  = () => (localStorage.getItem(K_USER)  || "").trim();
const getEmail = () => (localStorage.getItem(K_EMAIL) || "").trim();
const saveUser = (u, e) => {
  localStorage.setItem(K_USER,  u.trim());
  localStorage.setItem(K_EMAIL, e.trim().toLowerCase());
};
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

function updateNavUser() {
  const u = getUser();
  // Pill di navbar = elemen btnGantiUser itu sendiri
  const pill = $("#btnGantiUser"), span = $("#navUsername");
  if (!pill) return;
  if (u) {
    if (span) span.textContent = u;
    pill.classList.remove("hidden"); pill.classList.add("inline-flex");
    // Update label tombol intro juga
    const lbl = $("#introBtnLabel");
    if (lbl) lbl.textContent = "Edit Profil";
  } else {
    pill.classList.add("hidden"); pill.classList.remove("inline-flex");
    const lbl = $("#introBtnLabel");
    if (lbl) lbl.textContent = "Atur Akun";
  }
}

function showGate(mode = "first") {
  const ov = $("#gateOverlay"); if (!ov) return;
  ov.classList.remove("hiding");
  ov.style.removeProperty("display");
  if (mode === "change") {
    const ui = $("#gateUsername"), ei = $("#gateEmail");
    if (ui) ui.value = getUser();
    if (ei) ei.value = getEmail();
  }
}

function hideGate() {
  const ov = $("#gateOverlay"), site = $("#siteContent");
  if (!ov || !site) return;
  ov.classList.add("hiding");
  setTimeout(() => { ov.style.display = "none"; }, 320);
  site.classList.remove("hidden");
  updateNavUser();
}

function initGate() {
  const uIn = $("#gateUsername"), eIn = $("#gateEmail");
  const errEl = $("#gateError"), submitBtn = $("#gateSubmit");

  const showErr = (msg) => {
    if (!errEl) return;
    errEl.textContent = msg; errEl.classList.remove("hidden");
  };
  const clearErr = () => errEl?.classList.add("hidden");

  function submit() {
    clearErr();
    const u = (uIn?.value || "").trim();
    const e = (eIn?.value || "").trim();
    if (!u)            return showErr("Username wajib diisi.");
    if (u.length < 2)  return showErr("Username minimal 2 karakter.");
    if (!e)            return showErr("Email wajib diisi.");
    if (!validEmail(e))return showErr("Format email tidak valid. Contoh: kamu@gmail.com");
    saveUser(u, e);
    hideGate();
    toast(`Halo, ${u}! Selamat datang.`, "success");
  }

  submitBtn?.addEventListener("click", submit);
  uIn?.addEventListener("keydown",   e => { if (e.key === "Enter") eIn?.focus(); });
  eIn?.addEventListener("keydown",   e => { if (e.key === "Enter") submit(); });
  [uIn, eIn].forEach(i => i?.addEventListener("input", clearErr));

  // Tombol Ganti di navbar
  $("#btnGantiUser")?.addEventListener("click", () => showGate("change"));

  // Tombol "Atur Akun" / "Edit Profil" di intro section
  $("#btnEditProfile")?.addEventListener("click", () => {
    const hasData = getUser() && validEmail(getEmail());
    showGate(hasData ? "change" : "first");
  });

  // Cek data tersimpan
  if (getUser() && validEmail(getEmail())) {
    hideGate();
  } else {
    showGate("first");
  }
}

// ==============================================================================
// MODAL QRIS
// ==============================================================================
function openModal()  {
  $("#payModal")?.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeModal() {
  $("#payModal")?.classList.remove("open");
  document.body.style.overflow = "";
  $("#cancelConfirmBox")?.remove();
}

function showCancelConfirm(onConfirm) {
  if ($("#cancelConfirmBox")) return;
  const box = document.createElement("div");
  box.id = "cancelConfirmBox";
  box.className = "absolute inset-x-4 bottom-4 z-20 rounded-2xl p-4 shadow-2xl modal-confirm-box";
  box.innerHTML = `
    <div class="text-sm font-semibold heading-main mb-1">Batalkan pembayaran ini?</div>
    <div class="text-xs body-text mb-3">Kamu perlu membatalkan transaksi sebelum keluar.</div>
    <div class="grid grid-cols-2 gap-2">
      <button id="cfmKeep"   class="rounded-xl py-2.5 text-xs font-semibold modal-btn-secondary border modal-border transition-colors">Kembali</button>
      <button id="cfmCancel" class="rounded-xl py-2.5 text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white transition-colors">Batalkan</button>
    </div>`;
  const card = $("#payModalCard"); if (!card) return;
  card.style.position = "relative";
  card.appendChild(box);
  setTimeout(() => {
    $("#cfmKeep")?.addEventListener("click",   () => box.remove());
    $("#cfmCancel")?.addEventListener("click", () => { box.remove(); onConfirm?.(); });
  }, 0);
}

function showSkeleton() {
  $("#qrSkeleton")?.classList.remove("hidden");
  $("#qrLoaded")?.classList.add("hidden");
}
function showQrLoaded() {
  $("#qrSkeleton")?.classList.add("hidden");
  $("#qrLoaded")?.classList.remove("hidden");
  $("#successState")?.classList.add("hidden");
}
function showSuccess(orderId, buyerEmail) {
  const ss = $("#successState");
  if (ss) ss.classList.remove("hidden");
  if ($("#successOrderId")) $("#successOrderId").textContent = `Order: ${orderId}`;
  if ($("#successEmailNote") && buyerEmail) {
    $("#successEmailNote").textContent = `Detail produk dikirim ke ${buyerEmail}`;
  }
  $("#cancelPayment")?.classList.add("hidden");
}

// -- Icon SVG ------------------------------------------------------------------
function iconSvg(kind) {
  const c = 'class="h-5 w-5 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="1.7"';
  const icons = {
    panel:    `<svg ${c} viewBox="0 0 24 24"><path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16"/><path stroke-linecap="round" d="M7 4v16"/></svg>`,
    vps:      `<svg ${c} viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="10" rx="1"/><path stroke-linecap="round" d="M7 10h4M7 14h10"/></svg>`,
    admin:    `<svg ${c} viewBox="0 0 24 24"><path stroke-linejoin="round" d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4Z"/><path stroke-linecap="round" d="M9.5 12.5l1.7 1.7 3.8-4.2"/></svg>`,
    reseller: `<svg ${c} viewBox="0 0 24 24"><path stroke-linejoin="round" d="M16 11a4 4 0 1 0-8 0"/><path stroke-linecap="round" d="M4 20c1.5-4 14.5-4 16 0M18 8h3M19.5 6.5v3"/></svg>`,
  };
  return icons[kind] || `<svg ${c} viewBox="0 0 24 24"><path d="M4 12h16"/></svg>`;
}

// -- Render section produk -----------------------------------------------------
function buildSection(product) {
  const reqName = product.requires?.name;
  const reqHost = product.requires?.hostname;

  const inputBlock = [
    reqName ? `<div class="mt-5">
      <div class="text-xs font-semibold uppercase tracking-widest body-text mb-2">Username / Nama</div>
      <input data-input="${product.key}:name" type="text" placeholder="contoh: hanzzy"
        class="gate-input w-full px-4 py-3 rounded-2xl text-sm outline-none" /></div>` : "",
    reqHost ? `<div class="mt-4">
      <div class="text-xs font-semibold uppercase tracking-widest body-text mb-2">Hostname VPS</div>
      <input data-input="${product.key}:hostname" type="text" placeholder="contoh: hanzzy-vps01"
        class="gate-input w-full px-4 py-3 rounded-2xl text-sm outline-none" /></div>` : "",
  ].join("");

  const cards = product.plans.map(p => {
    const sub =
      product.key === "vps"    ? `${p.cores} Core - ${p.ramGb}GB RAM - SG` :
      product.key === "panel"  ? (p.ramGb === 0 ? "Request-based" : `${p.ramGb}GB RAM`) :
      product.key === "admin"  ? "Akses admin" : "Akses reseller";
    const badge = p.badge ? `<span class="rounded-full px-2 py-0.5 text-[10px] modal-btn-secondary border modal-border">${esc(p.badge)}</span>` : "";
    return `<button type="button" data-plan="${product.key}:${p.key}"
      class="planCard text-left rounded-2xl p-4 feature-card payment-section-border hover:ring-2 hover:ring-indigo-500/40 transition-all">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-semibold text-sm heading-main">${esc(p.label)}</div>
          <div class="mt-1 text-xs body-text">${esc(sub)}</div>
        </div>${badge}
      </div>
      <div class="mt-4 text-xl font-extrabold tracking-tight heading-main">${esc(formatIDR(p.price))}</div>
    </button>`;
  }).join("");

  const notes = (product.notes||[]).map(n=>`<li class="text-sm body-text">${esc(n)}</li>`).join("");

  return `<section id="${esc(product.key)}" class="scroll-mt-28">
    <div class="glass rounded-3xl p-6 sm:p-8 payment-section-border">
      <div class="flex items-start justify-between gap-4 flex-col sm:flex-row">
        <div class="flex items-start gap-4">
          <div class="h-12 w-12 rounded-2xl payment-icon-bg flex items-center justify-center flex-shrink-0 payment-section-border">${iconSvg(product.icon)}</div>
          <div>
            <h3 class="font-display font-semibold text-xl heading-main">${esc(product.title)}</h3>
            <p class="mt-1 text-sm body-text">${esc(product.subtitle)}</p>
          </div>
        </div>
        <div class="text-xs body-text text-right">
          <div class="font-semibold uppercase tracking-widest text-[10px]">Pilih paket</div>
          <div class="mt-0.5">Klik kartu di bawah</div>
        </div>
      </div>
      ${inputBlock}
      <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${cards}</div>
      <div class="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div class="lg:col-span-2">
          <div class="feature-card rounded-2xl p-4 payment-section-border">
            <div class="text-[10px] font-bold uppercase tracking-widest body-text mb-2">Catatan</div>
            <ul class="list-disc pl-5 space-y-1">${notes}</ul>
          </div>
        </div>
        <div>
          <button data-buy="${product.key}"
            class="buyBtn w-full rounded-2xl px-5 py-3 text-sm font-semibold modal-btn-secondary border modal-border cursor-not-allowed" disabled>
            Beli
          </button>
          <div class="mt-2 text-xs body-text">Pilih paket &amp; isi input terlebih dahulu.</div>
        </div>
      </div>
    </div>
  </section>`;
}

// -- Timer background ----------------------------------------------------------
let _timer = null;
const EXPIRE_MS = 30 * 60 * 1000;

function startTimer(onExpire) {
  clearTimeout(_timer);
  _timer = setTimeout(() => onExpire?.(), EXPIRE_MS);
}
function stopTimer() { clearTimeout(_timer); _timer = null; }

// ==============================================================================
// MAIN
// ==============================================================================
export function initApp() {
  $("#year").textContent = new Date().getFullYear();

  initGate();

  // Render produk
  const root = $("#productsRoot");
  if (root) root.innerHTML = PRODUCTS.map(buildSection).join("");

  const state = {
    selected: Object.fromEntries(PRODUCTS.map(p => [p.key, null])),
    inputs:   {},
    order:    null,
    pollId:   null,
  };

  const getProduct = (pk)  => PRODUCTS.find(p => p.key === pk);
  const getPlan    = (pk,plk) => getProduct(pk)?.plans?.find(p => p.key === plk) || null;

  function isValid(pk) {
    const prod = getProduct(pk);
    if (!prod || !state.selected[pk]) return false;
    if (prod.requires?.name     && !(state.inputs[`${pk}:name`]    ||"").trim()) return false;
    if (prod.requires?.hostname && !(state.inputs[`${pk}:hostname`]||"").trim()) return false;
    return true;
  }

  function updateBuyBtn(pk) {
    const btn = $(`[data-buy="${pk}"]`); if (!btn) return;
    const ok = isValid(pk);
    btn.disabled = !ok;
    btn.className = ok
      ? "buyBtn w-full rounded-2xl px-5 py-3 text-sm font-bold btn-primary transition-all"
      : "buyBtn w-full rounded-2xl px-5 py-3 text-sm font-semibold modal-btn-secondary border modal-border cursor-not-allowed transition-all";
  }
  PRODUCTS.forEach(p => updateBuyBtn(p.key));

  // Category tabs
  function setCatActive(cat) {
    $$(".catBtn").forEach(a => a.classList.toggle("active", a.dataset.cat === cat));
  }
  $$(".catBtn").forEach(a => a.addEventListener("click", () => setCatActive(a.dataset.cat)));
  setCatActive("panel");

  // Plan cards
  $$(".planCard").forEach(btn => {
    btn.addEventListener("click", () => {
      const [pk, plk] = (btn.dataset.plan||"").split(":");
      if (!pk || !plk) return;
      $$(".planCard", $(`#${pk}`)).forEach(c => c.classList.remove("ring-2","ring-indigo-500","shadow-lg","shadow-indigo-500/15"));
      btn.classList.add("ring-2","ring-indigo-500","shadow-lg","shadow-indigo-500/15");
      state.selected[pk] = plk;
      updateBuyBtn(pk);
      const plan = getPlan(pk, plk);
      toast(`Paket dipilih: ${plan?.label || plk}`, "info");
    });
  });

  // Input fields
  $$("input[data-input]").forEach(inp => {
    inp.addEventListener("input", () => {
      state.inputs[inp.dataset.input] = inp.value;
      const [pk] = inp.dataset.input.split(":");
      updateBuyBtn(pk);
    });
  });

  // Poll
  function stopPoll() { if (state.pollId) { clearInterval(state.pollId); state.pollId = null; } }
  function startPoll() {
    stopPoll();
    state.pollId = setInterval(() => {
      if (!document.hidden) checkStatus().catch(()=>{});
    }, UX?.autoPollMs || 8000);
  }

  // Cek status pembayaran
  async function checkStatus() {
    if (!state.order || state.order.paid) return;
    try {
      const data   = await qrisDetail({ orderId: state.order.orderId, amount: state.order.amount });
      const tx     = data?.transaction || data?.data || data;
      const status = tx?.status || tx?.transaction_status || tx?.state || "UNKNOWN";

      if (looksPaid(status)) {
        state.order.paid = true;
        stopPoll(); stopTimer();
        playSuccessSound();
        showQrLoaded();
        showSuccess(state.order.orderId, getEmail());
        toast("Pembayaran sukses! Cek email untuk detail produk.", "success");

        // Fulfill (opsional  -  webhook juga sudah kirim email)
        const key = `fulfilled:${state.order.orderId}`;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, "1");
          fulfillOrder({
            orderId:    state.order.orderId,
            amount:     state.order.amount,
            productKey: state.order.productKey,
            planKey:    state.order.planKey,
            inputs:     state.order.inputs || {},
          }).catch(() => {});
        }
      }
    } catch { /* silent */ }
  }

  // Cancel
  async function cancelOrder() {
    if (!state.order) return;
    try { await qrisCancel({ orderId: state.order.orderId, amount: state.order.amount }); } catch {}
    stopPoll(); stopTimer();
    state.order = null;
    closeModal();
    toast("Transaksi dibatalkan.", "info");
  }

  // Modal controls
  $("#refreshStatus")?.addEventListener("click", () => checkStatus());

  $("#copyPayment")?.addEventListener("click", async () => {
    const txt = $("#paymentString")?.textContent?.trim() || "";
    if (!txt) return toast("Belum ada payment string.", "error");
    try { await navigator.clipboard.writeText(txt); toast("Tersalin!", "success"); }
    catch { toast("Gagal copy.", "error"); }
  });

  $("#cancelPayment")?.addEventListener("click", () => showCancelConfirm(cancelOrder));

  function tryClose() {
    if (state.order && !state.order.paid) showCancelConfirm(cancelOrder);
    else { closeModal(); stopTimer(); }
  }
  $("#modalClose")?.addEventListener("click", tryClose);
  $("#payModalBackdrop")?.addEventListener("click", e => { if (e.target === e.currentTarget) tryClose(); });

  // -- Tombol BELI -----------------------------------------------------------
  $$(".buyBtn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const pk      = btn.dataset.buy;
      const product = getProduct(pk);
      if (!product || !isValid(pk)) {
        toast("Pilih paket dan lengkapi input terlebih dahulu.", "error");
        return;
      }

      // Validasi user sudah mengisi gate
      const username = getUser();
      const email    = getEmail();
      if (!username || !validEmail(email)) {
        showGate("first");
        toast("Isi username dan email terlebih dahulu.", "error");
        return;
      }

      const planKey = state.selected[pk];
      const plan    = getPlan(pk, planKey);
      const amount  = plan.price;
      const inputs  = {
        name:     (state.inputs[`${pk}:name`]    || username || "").trim(),
        hostname: (state.inputs[`${pk}:hostname`] || "").trim(),
      };

      openModal();
      showSkeleton();
      stopTimer();

      // Summary strip
      const sumEl = $("#modalSummary");
      if (sumEl) sumEl.innerHTML = `
        <span class="font-semibold heading-main truncate">${esc(product.title)} - ${esc(plan.label)}</span>
        <span class="font-bold text-indigo-500 dark:text-indigo-400 whitespace-nowrap flex-shrink-0">${esc(formatIDR(amount))}</span>`;

      const subEl = $("#modalSubtitle");
      if (subEl) subEl.textContent = "Membuat kode pembayaran...";

      try {
        // 1. Buat order  -  kirim buyerEmail untuk dikirim produk via webhook
        const created = await createOrder({
          username,
          buyerEmail: email,          // <- PENTING: backend simpan untuk kirim email
          productKey:   pk,
          productTitle: product.title,
          planKey,
          planLabel:    plan.label,
          amount,
          meta: { product: pk, plan: planKey, name: inputs.name, hostname: inputs.hostname },
        });
        const orderId = created?.orderId || "";

        // 2. Buat QRIS
        const qrData = await createQris({ orderId, amount, meta: { username, product: pk, plan: planKey } });
        const qr     = qrData?.qr || {};
        const payStr = qr?.paymentNumber || qr?.payment_number || qrData?.payment?.payment_number || "";
        const dataUrl= qr?.dataUrl || qr?.data_url || "";

        state.order = { orderId, amount, productKey: pk, planKey, inputs, paid: false };

        const qrImg = $("#qrImage");
        if (qrImg && dataUrl) qrImg.src = dataUrl;
        const psEl = $("#paymentString");
        if (psEl) psEl.textContent = payStr || "(Tidak ada payment string)";
        if (subEl) subEl.textContent = `Order: ${orderId}`;

        showQrLoaded();
        startTimer(() => {
          if (state.order && !state.order.paid) {
            toast("Waktu QRIS habis (30 menit). Silakan buat order baru.", "error");
            stopPoll(); state.order = null;
          }
        });
        startPoll();
        toast("QRIS siap! Scan untuk bayar.", "success");

      } catch (err) {
        showQrLoaded();
        const detEl = $("#statusDetails");
        if (detEl) detEl.innerHTML = `
          <div class="rounded-xl border border-rose-500/20 bg-rose-500/8 p-4 text-sm text-rose-600 dark:text-rose-400">
            <span class="font-semibold">Gagal:</span> ${esc(err.message || "Unknown error")}
          </div>`;
        toast(err.message || "Gagal membuat QRIS", "error");
      }
    });
  });
}
