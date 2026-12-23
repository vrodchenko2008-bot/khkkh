
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "https://vrodchenko2008-bot.github.io");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const choices = new Set([
  "Совместный просмотр фильма",
  "Позвонить и просто посидеть рядом",
  "Просто побыть рядом без звонка",
  "Порисовать вместе",
  "Отдохнуть, но чтобы Владушка был рядом, если понадобится",
  "Прочитать сказку на ночь"
]);

app.post("/api/choice", async (req, res) => {
  const choice = req.body && req.body.choice;

  if (typeof choice !== "string" || !choices.has(choice)) {
    return res.status(400).json({ ok: false, message: "Неизвестный вариант." });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({ ok: false, message: "Сервер ещё не настроен." });
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: `💌 Госпожа Мария сделала свой выбор:\n\n${choice}\n\n— Ваш верный Владушка`
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      return res.status(502).json({ ok: false, message: "Не удалось отправить сообщение в Telegram." });
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error("Request failed:", error);
    return res.status(502).json({ ok: false, message: "Ошибка соединения с Telegram." });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

