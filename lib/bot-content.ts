export interface FaqItem {
  id: string; // короткий уникальный ключ на латинице (без пробелов)
  button: string;
  answer: string; // поддерживаются базовые HTML-теги: <b>, <i>
}

export interface TopicItem {
  id: string;
  label: string;
}

export const BOT_CONFIG = {
  // ктуальную ссылку Ефима из app/page.tsx
  efimTelegramBaseUrl:   "https://t.me/tir9999999",
  websiteUrl: "https://globalwealthcompliance.com",
};

export const BOT_TEXTS = {
  welcome:
    "<b>Efim Liberman — Private Wealth &amp; Compliance Advisory</b>\n\n" +
    "Welcome. All inquiries are handled with strict confidentiality.\n\n" +
    "Please select an option below to get started:",

  faqMenu:
    "<b>Frequently Asked Questions</b>\n\n" +
    "Select a question below:",

  topicsMenu:
    "<b>Request a Confidential Consultation</b>\n\n" +
    "Select the area closest to your situation:",

  topicSelected: (topicLabel: string) =>
    `<b>Selected topic:</b> ${topicLabel}\n\n` +
    "How would you like to proceed?\n" +
    "• <b>Send Request</b> — notify Efim with your Telegram profile and topic.\n" +
    "• <b>Message Directly</b> — open a private chat with Efim right away.",

  requestSentWithUsername: (topicLabel: string) =>
    "<b>Confidential Request Received</b>\n\n" +
    `Topic: ${topicLabel}\n\n` +
    "Thank you. Efim Liberman will personally review your inquiry and reach out to you shortly.",

  requestSentNoUsername: (topicLabel: string) =>
    "<b>Request Recorded</b>\n\n" +
    `Topic: ${topicLabel}\n\n` +
    "Your Telegram account does not have a public @username, so Efim may not be able to message you first. Please tap the button below to message him directly or submit your contact via our website.",

  fallback:
    "Please use the buttons below to navigate or contact Efim directly.",
};

export const BOT_BUTTONS = {
  requestConsultation: "Request Consultation",
  faq: "FAQ",
  contactDirectly: "Contact Efim Directly",
  sendRequest: "Send Request to Efim",
  messageDirectly: "Message Efim Directly",
  openWebsite: "Open Website",
  backToMenu: "← Main Menu",
  backToFaq: "← Back to FAQ",
  changeTopic: "← Change Topic",
};

// Темы консультаций — можно добавлять, менять и переставлять
export const TOPICS: TopicItem[] = [
  { id: "sow", label: "Source of Wealth Audit" },
  { id: "tier1", label: "Tier-1 Bank Onboarding" },
  { id: "crossborder", label: "Cross-Border Compliance" },
  { id: "other", label: "Other Confidential Inquiry" },
];

// Вопросы и ответы — чтобы добавить новый, скопируй любой блок
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "nda",
    button: "Confidentiality & NDA",
    answer:
      "<b>Confidentiality &amp; NDA</b>\n\n" +
      "All inquiries are strictly confidential. We are happy to sign a mutual NDA before reviewing any documents or case details.",
  },
  {
    id: "process",
    button: "How does the process work?",
    answer:
      "<b>How It Works</b>\n\n" +
      "1. Initial confidential consultation.\n" +
      "2. Preliminary assessment and document roadmap.\n" +
      "3. Full pre-banking compliance file preparation.",
  },
  {
    id: "jurisdictions",
    button: "Jurisdictions we cover",
    answer:
      "<b>Jurisdictions</b>\n\n" +
      "Headquartered in Tel Aviv, advising HNWIs and Family Offices across Israel, Europe, the US, and the CIS region.",
  },
  {
    id: "banks",
    button: "Why do banks freeze transfers?",
    answer:
      "<b>Why Banks Freeze Transfers</b>\n\n" +
      "Most freezes happen due to incomplete Source of Wealth (SoW) or Source of Funds (SoF) documentation, unclear cross-border structures, or missing pre-clearance before moving capital.",
  },
];

export function buildDirectTelegramUrl(topicLabel?: string): string {
  const base = BOT_CONFIG.efimTelegramBaseUrl.split("?")[0];
  const text = topicLabel
    ? `Hello Efim, I would like to request a confidential consultation regarding: ${topicLabel}.`
    : "Hello Efim, I would like to request a confidential consultation.";
  return `${base}?text=${encodeURIComponent(text)}`;
}