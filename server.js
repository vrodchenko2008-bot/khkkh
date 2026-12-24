
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Разрешаем запросы с сайта GitHub Pages
app.use((req, res, next) => {
  res.header(
    "Access-Control-Allow-Origin",
    "https://vrodchenko2008-bot.github.io"
  );
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Поля, которые можно отправлять в Telegram
const fields = [
  ["Способ связи", "call_app"],
  ["Кто звонит", "caller"],
  ["Когда звонить", "call_time"],
  ["Как быть рядом", "support"],
  ["Как помочь", "support_details"],
  ["Желание", "wish"],
  ["Чем заняться", "activity"],
  ["Свой вариант занятия", "activity_other"],
  ["Нужна помощь", "help"],
  ["Что хочется попробовать", "new_thing"],
  ["Сообщение Владушке", "share"]
];

// Обработка полученных значений
function clean(value) {
  if (Array.isArray(value)) {
    return value
      .filter(v => typeof v === "string")
      .map(v => v.trim())
      .filter(Boolean)
      .join(", ");
  }

  return typeof value === "string" ? value.trim() : "";
}

// Получение ответов с сайта
app.post("/api/choice", async (req, res) => {
  const body = req.body || {};

  const lines = ["💌 Госпожа Мария оставила ответ:"];

  for (const [label, key] of fields) {
    const value = clean(body[key]);

    if (value) {
      lines.push(`\n${label}:\n${value}`);
    }
  }

  if (lines.length === 1) {
    return res.status(400).json({
      ok: false,
      message: "Заполни хотя бы один пункт."
    });
  }

  // Настройки Telegram берутся из Render
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({
      ok: false,
      message: "Сервер ещё не настроен."
    });
  }

  const message =
    lines.join("\n").slice(0, 3900) +
    "\n\n— Твой Владушка ♡";

  try {
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message
        })
      }
    );

    const result = await telegramResponse.json();

    if (!telegramResponse.ok || !result.ok) {
      console.error("Telegram API error:", result);

      return res.status(502).json({
        ok: false,
        message: "Telegram не принял сообщение. Попробуй ещё раз."
      });
    }

    return res.json({ ok: true });

  } catch (error) {
    console.error("Telegram request failed:", error);

    return res.status(502).json({
      ok: false,
      message: "Не удалось связаться с Telegram."
    });
  }
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

