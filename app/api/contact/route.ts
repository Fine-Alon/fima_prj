import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { name, contact, topic, message } = await request.json();

    if (!name || !contact) {
      return NextResponse.json(
        { error: "Name and contact are required." },
        { status: 400 }
      );
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return NextResponse.json(
        { error: "Telegram credentials are not configured." },
        { status: 500 }
      );
    }

    const text = [
      "New Confidential Consultation Request",
      "",
      `Name: ${name}`,
      `Contact: ${contact}`,
      `Topic: ${topic || "Not specified"}`,
      `Overview: ${message || "—"}`,
    ].join("\n");

    const tgResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
      }
    );

    if (!tgResponse.ok) {
      return NextResponse.json(
        { error: "Failed to deliver message." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }
}