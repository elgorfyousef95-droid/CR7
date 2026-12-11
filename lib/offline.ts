export type LocalMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  status: "queued" | "sent" | "failed";
  attachmentPath?: string;
  attachmentUrl?: string;
  messageType?: "text" | "image" | "video" | "audio" | "file";
  read?: boolean;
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

const CHATS_KEY = "lelo.local.chats.v1";
export function readCachedChats<T>(userId: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const all = JSON.parse(localStorage.getItem(CHATS_KEY) || "{}") as Record<string, T[]>;
    return all[userId] || [];
  } catch { return []; }
}
export function saveCachedChats<T>(userId: string, chats: T[]) {
  const all = (() => {
    try { return JSON.parse(localStorage.getItem(CHATS_KEY) || "{}") as Record<string, T[]>; }
    catch { return {}; }
  })();
  all[userId] = chats.slice(0, 100);
  localStorage.setItem(CHATS_KEY, JSON.stringify(all));
}

export function updateLocalMessage(id: string, patch: Partial<LocalMessage>) {
  const next = readLocalMessages().map((message) => message.id === id ? { ...message, ...patch } : message);
  localStorage.setItem(MESSAGE_KEY, JSON.stringify(next));
}
