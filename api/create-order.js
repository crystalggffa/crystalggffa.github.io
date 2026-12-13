
module.exports = async function handler(req, res) {
  const allowedOrigins = [
    "https://crystalggffa.github.io",
    "https://crystalggffa.vercel.app"
  ];

  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Content-Type", "application/json");

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Niedozwolona domena."
    });
  }

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Dozwolona jest tylko metoda POST."
    });
  }

  const { nick, items } = req.body || {};

  if (
    typeof nick !== "string" ||
    !/^[A-Za-z0-9_]{3,16}$/.test(nick)
  ) {
    return res.status(400).json({
      success: false,
      message: "Niepoprawny nick Minecraft."
    });
  }

  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Niepoprawna zawartość koszyka."
    });
  }

  for (const item of items) {
    if (
      !Number.isSafeInteger(item.id) ||
      !Number.isSafeInteger(item.qty) ||
      item.qty < 1 ||
      item.qty > 999999 ||
      typeof item.mode !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Niepoprawny produkt w koszyku."
      });
    }
  }

  return res.status(200).json({
    success: true,
    demo: true,
    message: "Przyjęto zamówienie testowe. Płatność nie została wykonana.",
    orderId: "CR-DEMO-" + Date.now(),
    nick: nick
  });
};
