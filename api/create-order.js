
const crypto = require("crypto");

const allowedOrigins = [
  "https://crystalggffa.github.io",
  "https://crystalggffa.vercel.app"
];

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Niedozwolona domena."
    });
  }

  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Dozwolona jest tylko metoda POST."
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      success: false,
      message: "Brak konfiguracji bazy danych."
    });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body;

    const nick = String(body?.nick || "").trim();
    const items = body?.items;

    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) {
      return res.status(400).json({
        success: false,
        message: "Niepoprawny nick Minecraft."
      });
    }

    if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Niepoprawna lista produktów."
      });
    }

    for (const item of items) {
      if (
        !Number.isSafeInteger(item.id) ||
        !Number.isSafeInteger(item.qty) ||
        item.qty < 1 ||
        item.qty > 999999 ||
        typeof item.mode !== "string" ||
        item.mode.length < 1 ||
        item.mode.length > 40
      ) {
        return res.status(400).json({
          success: false,
          message: "Niepoprawny produkt w zamówieniu."
        });
      }
    }

    const orderId =
      "CR-" +
      Date.now().toString(36).toUpperCase() +
      "-" +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const databaseResponse = await fetch(
      `${supabaseUrl}/rest/v1/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({
          order_id: orderId,
          minecraft_nick: nick,
          items: items,
          status: "NOWE"
        })
      }
    );

    if (!databaseResponse.ok) {
      const errorText = await databaseResponse.text();
      console.error("Supabase error:", errorText);

      return res.status(502).json({
        success: false,
        message: "Nie udało się zapisać zamówienia w bazie."
      });
    }

    return res.status(200).json({
      success: true,
      demo: true,
      message: "Zamówienie testowe zapisane w bazie.",
      orderId: orderId
    });

  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Wystąpił błąd podczas tworzenia zamówienia."
    });
  }
};
