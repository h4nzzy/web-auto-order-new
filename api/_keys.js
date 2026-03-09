// api/_keys.js
// Semua nilai sensitif dibaca dari environment variables (.env)
// Tidak ada hardcode API key di sini.
// Untuk development lokal: buat file .env di root project
// Untuk Vercel: isi di Settings -> Environment Variables

function env(key, fallback = "") {
  const val = process.env[key];
  if (!val && !fallback) {
    console.warn(`[config] ENV "${key}" belum diset!`);
  }
  return val || fallback;
}

export const KEYS = {
  pakasir: {
    project: env("PAKASIR_PROJECT"),
    apiKey:  env("PAKASIR_API_KEY"),
    baseUrl: env("PAKASIR_BASE_URL", "https://app.pakasir.com/api"),
  },

  pterodactyl: {
    domain:     env("PTERO_DOMAIN"),
    apiKey:     env("PTERO_API_KEY"),
    clientKey:  env("PTERO_CLIENT_KEY"),
    egg:        Number(env("PTERO_EGG",        "15")),
    nestId:     Number(env("PTERO_NEST_ID",    "5")),
    locationId: Number(env("PTERO_LOCATION_ID","1")),
  },

  digitalocean: {
    apiKey: env("DO_API_KEY"),
    region: env("DO_REGION", "sgp1"),
    image:  env("DO_IMAGE",  "ubuntu-24-04-x64"),
  },

  mongodb: {
    uri:               env("MONGODB_URI"),
    dbName:            env("MONGODB_DB",         "shop"),
    ordersCollection:  env("MONGODB_COLLECTION", "orders"),
  },

  telegram: {
    botToken:      env("TG_BOT_TOKEN"),
    ownerChatId:   env("TG_OWNER_CHAT_ID"),
    channelChatId: env("TG_CHANNEL_CHAT_ID"),
    websiteUrl:    env("WEBSITE_URL"),
  },

  smtp: {
    host:     env("SMTP_HOST",      "smtp.gmail.com"),
    port:     Number(env("SMTP_PORT", "587")),
    secure:   env("SMTP_SECURE", "false") === "true",
    user:     env("SMTP_USER"),
    pass:     env("SMTP_PASS"),
    fromName: env("SMTP_FROM_NAME", "Hanzzy Store"),
  },
};
