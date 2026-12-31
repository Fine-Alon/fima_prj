import { NextResponse } from "next/server";
import {
  BOT_BUTTONS,
  BOT_CONFIG,
  BOT_TEXTS,
  FAQ_ITEMS,
  TOPICS,
  buildDirectTelegramUrl,
} from "@/lib/bot-content";

type InlineKeyboardButton =
  | { text: string; callback_data: string }
  | { text: string; url: string };

type InlineKeyboard = InlineKeyboardButton[][];

interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TelegramMessage {
  message_id: number;
  chat: { id: number; type: string };
  from?: TelegramUser;
  text?: string;
}

interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

interface TelegramUpdate {
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function callTelegram(
  token: string,
  method: string,
  payload: Record<string, unknown>
) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    if (!errorText.includes("message is not modified")) {
      console.error(`Telegram API error (${method}):`, errorText);
    }
  }
}

function sendMessage(
  token: string,
  chatId: number | string,
  text: string,
  keyboard?: InlineKeyboard
) {
  return callTelegram(token, "sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

function editMessage(
  token: string,
  chatId: number,
  messageId: number,
  text: string,
  keyboard: InlineKeyboard
) {
  return callTelegram(token, "editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: keyboard },
  });
}

function mainMenuKeyboard(): InlineKeyboard {
  return [
    [{ text: BOT_BUTTONS.requestConsultation, callback_data: "menu:topics" }],
    [{ text: BOT_BUTTONS.faq, callback_data: "menu:faq" }],
    [{ text: BOT_BUTTONS.contactDirectly, url: buildDirectTelegramUrl() }],
  ];
}

function faqMenuKeyboard(): InlineKeyboard {
  return [
    ...FAQ_ITEMS.map((item) => [
      { text: item.button, callback_data: `faq:${item.id}` },
    ]),
    [{ text: BOT_BUTTONS.backToMenu, callback_data: "menu:main" }],
  ];
}

function faqAnswerKeyboard(): InlineKeyboard {
  return [
    [{ text: BOT_BUTTONS.requestConsultation, callback_data: "menu:topics" }],
    [{ text: BOT_BUTTONS.backToFaq, callback_data: "menu:faq" }],
  ];
}

function topicsMenuKeyboard(): InlineKeyboard {
  return [
    ...TOPICS.map((topic) => [
      { text: topic.label, callback_data: `topic:${topic.id}` },
    ]),
    [{ text: BOT_BUTTONS.backToMenu, callback_data: "menu:main" }],
  ];
}

function topicConfirmKeyboard(
  topicId: string,
  topicLabel: string
): InlineKeyboard {
  return [
    [{ text: BOT_BUTTONS.sendRequest, callback_data: `send:${topicId}` }],
    [{ text: BOT_BUTTONS.messageDirectly, url: buildDirectTelegramUrl(topicLabel) }],
    [{ text: BOT_BUTTONS.changeTopic, callback_data: "menu:topics" }],
  ];
}

function afterSendKeyboard(
  topicLabel: string,
  hasUsername: boolean
): InlineKeyboard {
  const rows: InlineKeyboard = [
    [{ text: BOT_BUTTONS.messageDirectly, url: buildDirectTelegramUrl(topicLabel) }],
  ];

  if (!hasUsername) {
    rows.push([{ text: BOT_BUTTONS.openWebsite, url: BOT_CONFIG.websiteUrl }]);
  }

  rows.push([{ text: BOT_BUTTONS.backToMenu, callback_data: "menu:main" }]);
  return rows;
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const ownerChatId = process.env.TELEGRAM_CHAT_ID;
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not configured.");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const receivedSecret = request.headers.get("x-telegram-bot-api-secret-token");
  if (!expectedSecret || receivedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const update: TelegramUpdate = await request.json();

    if (update.message && update.message.chat.type === "private") {
      const text = update.message.text ?? "";
      const reply = text.startsWith("/start")
        ? BOT_TEXTS.welcome
        : BOT_TEXTS.fallback;

      await sendMessage(token, update.message.chat.id, reply, mainMenuKeyboard());
      return NextResponse.json({ ok: true });
    }

    if (update.callback_query) {
      const query = update.callback_query;
      await callTelegram(token, "answerCallbackQuery", {
        callback_query_id: query.id,
      });

      const chatId = query.message?.chat.id;
      const messageId = query.message?.message_id;
      const data = query.data;

      if (!chatId || !messageId || !data) {
        return NextResponse.json({ ok: true });
      }

      if (data === "menu:main") {
        await editMessage(token, chatId, messageId, BOT_TEXTS.welcome, mainMenuKeyboard());
      } else if (data === "menu:faq") {
        await editMessage(token, chatId, messageId, BOT_TEXTS.faqMenu, faqMenuKeyboard());
      } else if (data === "menu:topics") {
        await editMessage(token, chatId, messageId, BOT_TEXTS.topicsMenu, topicsMenuKeyboard());
      } else if (data.startsWith("faq:")) {
        const id = data.slice("faq:".length);
        const item = FAQ_ITEMS.find((entry) => entry.id === id);
        if (item) {
          await editMessage(token, chatId, messageId, item.answer, faqAnswerKeyboard());
        }
      } else if (data.startsWith("topic:")) {
        const id = data.slice("topic:".length);
        const topic = TOPICS.find((entry) => entry.id === id);
        if (topic) {
          await editMessage(
            token,
            chatId,
            messageId,
            BOT_TEXTS.topicSelected(escapeHtml(topic.label)),
            topicConfirmKeyboard(topic.id, topic.label)
          );
        }
      } else if (data.startsWith("send:")) {
        const id = data.slice("send:".length);
        const topic = TOPICS.find((entry) => entry.id === id);
        if (topic) {
          const fullName =
            [query.from.first_name, query.from.last_name].filter(Boolean).join(" ") ||
            "Not provided";
          const username = query.from.username;
          const hasUsername = Boolean(username);
          const safeTopic = escapeHtml(topic.label);

          if (ownerChatId) {
            const leadText = [
              "<b>New Telegram Bot Request</b>",
              "",
              `<b>Topic:</b> ${safeTopic}`,
              `<b>Name:</b> ${escapeHtml(fullName)}`,
              `<b>Telegram:</b> ${
                username
                  ? `@${escapeHtml(username)}`
                  : "No public @username (asked client to message first)"
              }`,
            ].join("\n");

            await sendMessage(token, ownerChatId, leadText);
          }

          const confirmationText = hasUsername
            ? BOT_TEXTS.requestSentWithUsername(safeTopic)
            : BOT_TEXTS.requestSentNoUsername(safeTopic);

          await editMessage(
            token,
            chatId,
            messageId,
            confirmationText,
            afterSendKeyboard(topic.label, hasUsername)
          );
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ ok: true });
  }
}