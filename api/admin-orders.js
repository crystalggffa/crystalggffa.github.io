
const crypto = require("crypto");

const allowedOrigins = [
  "https://crystalggffa.github.io",
  "https://crystalggffa.vercel.app"
];

const allowedStatuses = [
  "NOWE",
  "W TRAKCIE",
  "ZREALIZOWANE",
  "ANULOWANE"
];

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ success: false, message: "Niedozwolona domena." });
  }

  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Password");

  if (req.method === "OPTIONS") return res.status(204).end();

  if (!["GET", "PATCH"].includes(req.method)) {
    return res.status(405).json({ success: false, message: "Niedozwolona metoda." });
  }

  const adminPassword = process.env.ADMIN_PANEL_PASSWORD;
  const suppliedPassword = req.headers["x-admin-password"];

  if (
    !adminPassword ||
    typeof suppliedPassword !== "string" ||
    suppliedPassword.length !== adminPassword.length ||
    !crypto.timingSafeEqual(
      Buffer.from(suppliedPassword),
      Buffer.from(adminPassword)
    )
  ) {
    return res.status(401).json({ success: false, message: "Nieprawidłowe hasło administratora." });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    return res.status(500).json({ success: false, message: "Brak konfiguracji bazy." });
  }

  const headers = {
    "apikey": key,
    "Authorization": `Bearer ${key}`,
    "Content-Type": "application/json"
  };

  try {
    if (req.method === "GET") {
      const response = await fetch(
        `${url}/rest/v1/orders?select=order_id,minecraft_nick,items,status,created_at&order=created_at.desc`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Supabase GET error:", data);
        return res.status(502).json({ success: false, message: "Nie udało się pobrać zamówień." });
      }

      return res.status(200).json({ success: true, orders: data });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const orderId = body?.orderId;
    const status = body?.status;

    if (
      typeof orderId !== "string" ||
      orderId.length > 100 ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({ success: false, message: "Nieprawidłowe dane." });
    }

    const query = new URLSearchParams({
      order_id: `eq.${orderId}`
    });

    const response = await fetch(
      `${url}/rest/v1/orders?${query.toString()}`,
      {
        method: "PATCH",
        headers: {
          ...headers,
          "Prefer": "return=representation"
        },
        body: JSON.stringify({ status })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Supabase PATCH error:", data);
      return res.status(502).json({ success: false, message: "Nie udało się zmienić statusu." });
    }

    if (!data.length) {
      return res.status(404).json({ success: false, message: "Nie znaleziono zamówienia." });
    }

    return res.status(200).json({ success: true, order: data[0] });

  } catch (error) {
    console.error("Admin orders error:", error);
    return res.status(500).json({ success: false, message: "Błąd serwera." });
  }
};
