export type LocalMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  status: "queued" | "sent" | "failed";
};

const MESSAGE_KEY = "lelo.local.messages.v1";
const SETTINGS_KEY = "lelo.local.settings.v1";

export function readLocalMessages(): LocalMessage[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(MESSAGE_KEY) || "[]") as LocalMessage[]; }
  catch { return []; }
}

export function saveLocalMessage(message: LocalMessage) {
  const current = readLocalMessages();
  localStorage.setItem(MESSAGE_KEY, JSON.stringify([...current, message].slice(-500)));
}

export function readSettings<T>(fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { return { ...fallback as object, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") } as T; }
  catch { return fallback; }
}

export function saveSettings(settings: Record<string, unknown>) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
