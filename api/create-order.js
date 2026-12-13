
module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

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

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Koszyk jest pusty."
    });
  }

  return res.status(200).json({
    success: true,
    demo: true,
    message: "Zamówienie testowe przyjęte. Nie dokonano płatności.",
    orderId: "CR-DEMO-" + Date.now(),
    nick: nick
  });
};
