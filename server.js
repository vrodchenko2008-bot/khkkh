
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Настройка доступа с GitHub Pages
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

// Все поля анкеты, включая выбранные дату и время
const fields = [
  ["Способ связи", "call_app"],
  ["Кто звонит", "caller"],
  ["Когда звонить", "call_time"],
  ["Дата и время звонка", "call_datetime"],
  ["Как быть рядом", "support"],
  ["Как помочь", "support_details"],
  ["Желание", "wish"],
  ["Чем заняться", "activity"],
  ["Свой вариант занятия", "activity_other"],
  ["Дата и время занятий", "activity_schedule"],
  ["Нужна помощь", "help"],
  ["Что хочется попробовать", "new_thing"],
  ["Сообщение Владушке", "share"]
];

// Подготовка текста
function clean(value) {
  if (Array.isArray(value)) {
    return value
      .filter(item => typeof item === "string")
      .map(item => item.trim())
      .filter(Boolean)
      .join(", ");
  }

  return typeof value === "string"
    ? value.trim()
    : "";
}

// Получение анкеты
app.post("/api/choice", async (req, res) => {
  try {
    const body = req.body || {};

    const lines = [
      "💌 Госпожа Мария оставила ответ:"
    ];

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

    // Данные Telegram из Render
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

    // Отправка сообщения в Telegram
    const response = await fetch(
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

    const result = await response.json();

    if (!response.ok || !result.ok) {
      console.error("Telegram error:", result);

      return res.status(502).json({
        ok: false,
        message: "Telegram не принял сообщение."
      });
    }

    return res.json({
      ok: true
    });

  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      ok: false,
      message: "Ошибка сервера. Попробуй ещё раз."
    });
  }
});

// Запускаем сервер ОДИН раз
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});
