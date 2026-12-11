"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, Bell, Camera, Check, CheckCheck, ChevronLeft, CircleUserRound, Home,
  Clock3, Compass, FilePlus2, ImagePlus, LockKeyhole, LogOut, Menu, MessageCircle,
  Mic, MoreHorizontal, Paperclip, Phone, Plus, Search, Send, Settings, ShieldCheck,
  Sparkles, Users, Video, X, Wifi, WifiOff, UserPlus, Eye, EyeOff, Palette, Moon,
  Sun, Smartphone, Archive, Pin, CircleHelp, MessageSquareText, RadioTower, Square
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { readLocalMessages, saveLocalMessage, type LocalMessage, readSettings, saveSettings, readCachedChats, saveCachedChats, updateLocalMessage } from "@/lib/offline";

type Screen = "splash" | "welcome" | "signup" | "login" | "recover" | "app";
type Tab = "home" | "chats" | "status" | "calls" | "contacts" | "ai" | "settings";
type Profile = { id: string; full_name?: string; username?: string; avatar_path?: string | null; phone?: string };
type ChatPreview = { id: string; title: string; last: string; time: string; unread: number; avatar?: string | null; type: string; otherUserId?: string };
type LocalPrefs = { wallpaper: string; theme: "dark" | "light"; notifications: boolean };
type AppNotification = { id: string; title: string; body: string; created_at: string; is_read: boolean; target_route?: string | null };
type FriendRequest = { id: string; sender_id: string; receiver_id: string; status: string; created_at: string; otherName: string; otherUsername?: string };
type StoryCard = { id: string; user_id: string; media_type: "image" | "video"; caption?: string | null; created_at: string; expires_at: string; url: string; userName: string; visibility: string };

const wallpapers = [
  { id: "midnight", label: "منتصف الليل", style: "linear-gradient(145deg,#101c31,#09101d 65%,#172b45)" },
  { id: "violet", label: "بنفسجي", style: "linear-gradient(145deg,#35245b,#14152c 70%,#101b35)" },
  { id: "ocean", label: "المحيط", style: "linear-gradient(145deg,#0d3b4b,#102333 70%,#172b45)" },
  { id: "rose", label: "وردي داكن", style: "linear-gradient(145deg,#512d46,#1c1729 70%,#17243b)" },
  { id: "aurora", label: "الشفق", style: "linear-gradient(145deg,#143e42,#22214a 55%,#251a3b)" },
];

const emptyPrefs: LocalPrefs = { wallpaper: "midnight", theme: "dark", notifications: true };

export default function HomePage({ initialTab = "home", initialConversationId }: { initialTab?: Tab; initialConversationId?: string }) {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>("splash");
  const [tab, setTab] = useState<Tab>(initialTab);
  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [online, setOnline] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [localMessages, setLocalMessages] = useState<LocalMessage[]>([]);
  const [activeChat, setActiveChat] = useState<ChatPreview | null>(null);
  const [messageText, setMessageText] = useState("");
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState("");
  const [signup, setSignup] = useState({ fullName: "", username: "", phone: "", password: "", confirm: "", recovery: "" });
  const [signupAvatarFile, setSignupAvatarFile] = useState<File | null>(null);
  const [signupAvatarPreview, setSignupAvatarPreview] = useState("");
  const signupAvatarInputRef = useRef<HTMLInputElement>(null);
  const [login, setLogin] = useState({ phone: "", password: "" });
  const [recovery, setRecovery] = useState({ phone: "", code: "", password: "", confirm: "" });
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [prefs, setPrefs] = useState<LocalPrefs>(emptyPrefs);
  const [showWallpaper, setShowWallpaper] = useState(false);
  const [contactQuery, setContactQuery] = useState("");
  const [contactResults, setContactResults] = useState<Profile[]>([]);
  const [contactBusy, setContactBusy] = useState(false);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [stories, setStories] = useState<StoryCard[]>([]);
  const [showStoryComposer, setShowStoryComposer] = useState(false);
  const [storyText, setStoryText] = useState("");
  const [storyCaption, setStoryCaption] = useState("");
  const [storyVisibility, setStoryVisibility] = useState<"everyone" | "contacts">("contacts");
  const [activeStory, setActiveStory] = useState<StoryCard | null>(null);
  const [storyBusy, setStoryBusy] = useState(false);
  const storyFileRef = useRef<HTMLInputElement>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [pushState, setPushState] = useState("غير مفعّلة");

  const supabase = useMemo(() => getSupabase(), []);
  const currentWallpaper = wallpapers.find((item) => item.id === prefs.wallpaper) || wallpapers[0];

  useEffect(() => {
    setOnline(navigator.onLine);
    const onlineHandler = () => setOnline(true);
    const offlineHandler = () => setOnline(false);
    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);
    setPrefs(readSettings(emptyPrefs));
    setLocalMessages(readLocalMessages());
    let alive = true;
    const splashDelay = sessionStorage.getItem("lelo.splashSeen") === "1" ? 0 : 5000;
    const timer = window.setTimeout(async () => {
      sessionStorage.setItem("lelo.splashSeen", "1");
      if (!supabase) {
        if (alive) setScreen(localStorage.getItem("lelo.onboarded") === "1" ? "login" : "signup");
        return;
      }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!alive) return;
        if (session?.user?.id) {
          const { data: savedProfile } = await supabase.from("profiles")
            .select("id,full_name,username,avatar_path").eq("id", session.user.id).maybeSingle();
          if (!alive) return;
          const cached = (() => { try { return JSON.parse(localStorage.getItem("lelo.profile") || "{}"); } catch { return {}; } })();
          const account: Profile = {
            id: session.user.id,
            full_name: savedProfile?.full_name || cached.full_name || session.user.user_metadata?.full_name || "عضو LELO",
            username: savedProfile?.username || cached.username || session.user.user_metadata?.username,
            avatar_path: savedProfile?.avatar_path || cached.avatar_path || null,
            phone: session.user.phone || cached.phone,
          };
          localStorage.setItem("lelo.profile", JSON.stringify(account));
          localStorage.setItem("lelo.onboarded", "1");
          setProfile(account);
          setScreen("app");
        } else {
          localStorage.removeItem("lelo.profile");
          setScreen(localStorage.getItem("lelo.onboarded") === "1" ? "login" : "signup");
        }
      } catch {
        if (alive) setScreen(localStorage.getItem("lelo.onboarded") === "1" ? "login" : "signup");
      }
    }, splashDelay);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
    };
  }, []);

  useEffect(() => {
    if (profile && supabase && online) { void loadChats(); void loadNotifications(); }
  }, [profile?.id, online]);

  useEffect(() => {
    if (!profile || !supabase || !online) { setOnlineUsers(new Set()); return; }
    let visibility: { showOnline?: boolean } = {};
    try { visibility = JSON.parse(localStorage.getItem("lelo.privacy") || "{}"); } catch { visibility = {}; }
    if (visibility.showOnline === false) { setOnlineUsers(new Set()); return; }
    const presence = supabase.channel("lelo-presence", { config: { presence: { key: profile.id } } });
    presence.on("presence", { event: "sync" }, () => {
      setOnlineUsers(new Set(Object.keys(presence.presenceState())));
    }).subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await presence.track({ user_id: profile.id, display_name: profile.full_name || profile.username || "LELO member", online_at: new Date().toISOString() });
      }
    });
    return () => { void presence.untrack(); void supabase.removeChannel(presence); };
  }, [profile?.id, online]);

  async function loadNotifications() {
    if (!supabase || !profile) return;
    const { data } = await supabase.from("notifications").select("id,title,body,created_at,is_read,target_route").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(30);
    setNotifications((data || []) as AppNotification[]);
  }

  async function markNotificationRead(item: AppNotification) {
    if (!supabase || !profile) return;
    if (!item.is_read) {
      await supabase.from("notifications").update({ is_read: true, read_at: new Date().toISOString() }).eq("id", item.id).eq("user_id", profile.id);
      setNotifications((items) => items.map((row) => row.id === item.id ? { ...row, is_read: true } : row));
    }
    setShowNotifications(false);
    const route = item.target_route || "";
    if (route.includes("chat") || route.includes("conversation")) setTab("chats");
    else if (route.includes("member") || route.includes("friend")) setTab("contacts");
  }

  async function enablePushNotifications() {
    if (!supabase || !profile || !("serviceWorker" in navigator) || !("PushManager" in window)) { setPushState("غير مدعومة على هذا المتصفح"); return; }
    if (!online) { setPushState("تحتاج اتصالًا بالإنترنت"); return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("لم يتم السماح بالإشعارات"); return; }
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!token || !key || !base) throw new Error("إعدادات الإشعارات غير مكتملة");
      const configResponse = await fetch(base + "/functions/v1/lames-push", { headers: { apikey: key, Authorization: "Bearer " + token } });
      const config = await configResponse.json();
      if (!configResponse.ok || !config.publicKey) throw new Error("تعذر تجهيز الإشعارات");
      const encodedKey = config.publicKey.replace(/-/g, "+").replace(/_/g, "/");
      const paddedKey = encodedKey + "=".repeat((4 - encodedKey.length % 4) % 4);
      const applicationServerKey = Uint8Array.from(atob(paddedKey), (c) => c.charCodeAt(0));
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      const response = await fetch(base + "/functions/v1/lames-push", { method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: "Bearer " + token }, body: JSON.stringify({ action: "register", subscription: subscription.toJSON() }) });
      if (!response.ok) throw new Error("تعذر تسجيل هذا الجهاز");
      setPushState("مفعّلة على هذا الجهاز");
    } catch (e) { setPushState(e instanceof Error ? e.message : "تعذر تفعيل الإشعارات"); }
  }

  async function loadChats() {
    if (!profile) return;
    if (!supabase || !online) { setChats(readCachedChats<ChatPreview>(profile.id)); return; }
    const { data: memberships } = await supabase.from("conversation_members")
      .select("conversation_id,last_read_at,archived_at,pinned_at")
      .eq("user_id", profile.id).is("archived_at", null);
    const ids = (memberships || []).map((item) => item.conversation_id);
    if (!ids.length) { setChats([]); return; }
    const { data: conversations } = await supabase.from("conversations")
      .select("id,title,conversation_type,avatar_path,updated_at")
      .in("id", ids).order("updated_at", { ascending: false });
    const previews: ChatPreview[] = [];
    for (const conversation of conversations || []) {
      const { data: last } = await supabase.from("messages").select("body,created_at")
        .eq("conversation_id", conversation.id).is("deleted_at", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      let chatTitle = conversation.title || "محادثة";
      let otherUserId: string | undefined;
      if (!conversation.title || conversation.conversation_type === "direct") {
        const { data: otherMember } = await supabase.from("conversation_members").select("user_id")
          .eq("conversation_id", conversation.id).neq("user_id", profile.id).limit(1).maybeSingle();
        if (otherMember?.user_id) {
          otherUserId = otherMember.user_id;
          const { data: otherProfile } = await supabase.from("member_directory").select("full_name,username")
            .eq("id", otherMember.user_id).maybeSingle();
          chatTitle = otherProfile?.full_name || otherProfile?.username || chatTitle;
        }
      }
      previews.push({
        id: conversation.id, title: chatTitle,
        last: last?.body || "ابدأ المحادثة الآن",
        time: last?.created_at ? new Date(last.created_at).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) : "",
        unread: 0, avatar: conversation.avatar_path, type: conversation.conversation_type, otherUserId,
      });
    }
    setChats(previews);
    saveCachedChats(profile.id, previews);
  }

  useEffect(() => {
    if (!activeChat || !profile || !supabase || !online) return;
    let cancelled = false;
    const refreshMessages = async () => {
      const { data } = await supabase.from("messages")
        .select("id,conversation_id,sender_id,body,created_at,attachment_path,message_type")
        .eq("conversation_id", activeChat.id).is("deleted_at", null)
        .order("created_at", { ascending: true }).limit(120);
      if (cancelled || !data) return;
      const remote: LocalMessage[] = await Promise.all(data.map(async (row) => {
        let attachmentUrl: string | undefined;
        if (row.attachment_path) {
          const { data: signed } = await supabase.storage.from("chat-media").createSignedUrl(row.attachment_path, 3600);
          attachmentUrl = signed?.signedUrl;
        }
        return {
          id: row.id, conversationId: row.conversation_id, senderId: row.sender_id,
          body: row.body, createdAt: row.created_at, status: "sent" as const,
          attachmentPath: row.attachment_path || undefined, attachmentUrl,
          messageType: (row.message_type || "text") as LocalMessage["messageType"],
        };
      }));
      setLocalMessages((current) => [
        ...current.filter((item) => item.conversationId !== activeChat.id || item.status === "queued"),
        ...remote,
      ]);
      await supabase.from("conversation_members").update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", activeChat.id).eq("user_id", profile.id);
    };
    void refreshMessages();
    const channel = supabase.channel("lelo-messages-" + activeChat.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "conversation_id=eq." + activeChat.id }, (event) => {
        const row = event.new as { id: string; client_message_id?: string | null; conversation_id: string; sender_id: string; body: string; created_at: string; attachment_path?: string | null; message_type?: string };
        if (row.sender_id === profile.id) return;
        void (async () => {
          let attachmentUrl: string | undefined;
          if (row.attachment_path) {
            const { data: signed } = await supabase.storage.from("chat-media").createSignedUrl(row.attachment_path, 3600);
            attachmentUrl = signed?.signedUrl;
          }
          setLocalMessages((current) => current.some((item) => item.id === row.id || item.id === row.client_message_id) ? current : [...current, {
            id: row.id, conversationId: row.conversation_id, senderId: row.sender_id,
            body: row.body, createdAt: row.created_at, status: "sent",
            attachmentPath: row.attachment_path || undefined, attachmentUrl,
            messageType: (row.message_type || "text") as LocalMessage["messageType"],
          }]);
        })();
      }).subscribe();
    return () => { cancelled = true; void supabase.removeChannel(channel); };
  }, [activeChat?.id, profile?.id, online]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get("tab");
    if (requestedTab && ["home", "chats", "status", "calls", "contacts", "ai", "settings"].includes(requestedTab)) setTab(requestedTab as Tab);
    if (initialConversationId && chats.length) { const match = chats.find((chat) => chat.id === initialConversationId); if (match) { setTab("chats"); setActiveChat(match); } }
    if (params.get("show_notifications") === "1") setShowNotifications(true);
    const conversationId = params.get("conversation_id");
    if (conversationId && chats.length) {
      const match = chats.find((chat) => chat.id === conversationId);
      if (match) { setTab("chats"); setActiveChat(match); }
    }
  }, [chats, initialConversationId]);

  useEffect(() => {
    if (!profile || !supabase || !online) return;
    const channel = supabase.channel("lelo-notifications-" + profile.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "user_id=eq." + profile.id }, (event) => {
        const row = event.new as AppNotification;
        setNotifications((items) => [row, ...items.filter((item) => item.id !== row.id)].slice(0, 40));
        if (prefs.notifications && "Notification" in window && Notification.permission === "granted") {
          void navigator.serviceWorker.ready.then((registration) => registration.showNotification(row.title || "LELO CHAT", {
            body: row.body || "لديك إشعار جديد.",
            icon: "/icons/icon-192.svg",
            data: { url: row.target_route || "/" },
          }));
        }
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [profile?.id, online, prefs.notifications]);

  useEffect(() => {
    if (tab !== "contacts" || !profile || !supabase || !online) return;
    void loadFriendRequests();
    const channel = supabase.channel("lelo-friend-requests-" + profile.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "friend_requests" }, () => {
        void loadFriendRequests();
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [tab, profile?.id, online]);

  useEffect(() => {
    if (tab !== "status" || !profile || !supabase || !online) return;
    void loadStories();
    const channel = supabase.channel("lelo-stories-" + profile.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "lames_stories" }, () => {
        void loadStories();
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [tab, profile?.id, online]);

  async function finishAuth(action: "signup" | "signin") {
    setError(""); setNotice("");
    if (!supabase) { setError("إعداد الاتصال بقاعدة البيانات غير مكتمل."); return; }
    if (action === "signup") {
      if (!signup.fullName.trim() || !signup.username.trim() || !signup.phone.trim() || !signup.password) {
        setError("أكمل البيانات المطلوبة للمتابعة."); return;
      }
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(signup.username)) { setError("اسم المستخدم من 3 إلى 24 حرفًا إنجليزيًا أو رقمًا أو _."); return; }
      if (signup.password.length < 8) { setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل."); return; }
      if (signup.password !== signup.confirm) { setError("كلمتا المرور غير متطابقتين."); return; }
      if (signup.recovery.trim().length < 8) { setError("اختر رمز استرداد سريًا من 8 أحرف على الأقل."); return; }
      if (signupAvatarFile && (!signupAvatarFile.type.startsWith("image/") || signupAvatarFile.size > 5 * 1024 * 1024)) { setError("اختر صورة بصيغة مدعومة وبحجم لا يتجاوز 5 ميجابايت."); return; }
    } else {
      if (!login.phone.trim() || !login.password) { setError("اكتب رقم الهاتف وكلمة المرور."); return; }
    }
    setLoading(true);
    try {
      const body = action === "signup"
        ? { action, username: signup.username, phone: signup.phone, password: signup.password, full_name: signup.fullName, recovery_code: signup.recovery }
        : { action, identifier: login.phone, phone: login.phone, password: login.password };
      const { data, error: invokeError } = await supabase.functions.invoke("lelo-auth", { body });
      if (invokeError || data?.error || !data?.session) {
        setError(data?.error || invokeError?.message || "تعذر إتمام العملية. راجع البيانات وحاول مرة أخرى.");
        return;
      }
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (sessionError) { setError("تم التحقق من الحساب لكن تعذر فتح الجلسة. حاول مرة أخرى."); return; }
      const userId = data.user?.id || data.session.user?.id;
      let avatarPath: string | null = null;
      let avatarNotice = "";
      if (action === "signup" && signupAvatarFile) {
        const extension = signupAvatarFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const storagePath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const { error: avatarUploadError } = await supabase.storage.from("avatars").upload(storagePath, signupAvatarFile, { contentType: signupAvatarFile.type, upsert: true });
        if (avatarUploadError) avatarNotice = " تم إنشاء الحساب، لكن تعذر رفع صورة البروفايل؛ يمكنك إضافتها لاحقًا من ملفك الشخصي.";
        else avatarPath = supabase.storage.from("avatars").getPublicUrl(storagePath).data.publicUrl;
      }
      const account: Profile = {
        id: userId, full_name: action === "signup" ? signup.fullName : (data.user?.username || login.phone),
        username: action === "signup" ? signup.username : data.user?.username,
        phone: action === "signup" ? signup.phone : login.phone,
        avatar_path: action === "signup" ? avatarPath : null,
      };
      if (action === "signup") {
        const { data: saved } = await supabase.from("profiles").update({ full_name: signup.fullName, nickname: signup.fullName, username: signup.username, avatar_path: avatarPath }).eq("id", userId).select("avatar_path").maybeSingle();
        if (saved?.avatar_path) account.avatar_path = saved.avatar_path;
      } else {
        const { data: p } = await supabase.from("profiles").select("id,full_name,username,avatar_path").eq("id", userId).maybeSingle();
        if (p) Object.assign(account, p);
      }
      localStorage.setItem("lelo.profile", JSON.stringify(account));
      localStorage.setItem("lelo.onboarded", "1");
      setProfile(account); setScreen("app"); setTab("chats"); router.replace("/chats");
      setNotice(action === "signup" ? "تم إنشاء حسابك بنجاح." + avatarNotice : "مرحبًا بعودتك.");
      if (action === "signup") {
        setSignup({ fullName: "", username: "", phone: "", password: "", confirm: "", recovery: "" });
        setSignupAvatarFile(null); setSignupAvatarPreview("");
      }
    } catch {
      setError("تعذر الاتصال بالخادم. يمكنك فتح التطبيق واستخدام البيانات المحفوظة دون اتصال.");
    } finally { setLoading(false); }
  }

  async function syncQueuedMessages(conversationId: string) {
    if (!supabase || !profile || !online) return;
    const queued = readLocalMessages().filter((item) => item.conversationId === conversationId && item.senderId === profile.id && item.status === "queued");
    for (const item of queued) {
      const { error: syncError } = await supabase.from("messages").insert({
        conversation_id: conversationId, sender_id: profile.id, body: item.body, message_type: "text", client_message_id: item.id,
      });
      if (!syncError || syncError.code === "23505") {
        updateLocalMessage(item.id, { status: "sent" });
        setLocalMessages((current) => current.map((row) => row.id === item.id ? { ...row, status: "sent" } : row));
      } else {
        setNotice("رسالتك محفوظة على الجهاز، وسنحاول إرسالها عند استقرار الاتصال.");
      }
    }
  }

  async function toggleVoiceRecording() {
    if (recordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingVoice(false);
      return;
    }
    if (!activeChat || !online || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("تسجيل الرسائل الصوتية يحتاج متصفحًا يدعم الميكروفون واتصالًا بالإنترنت.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size > 0) recordedChunksRef.current.push(event.data); };
      recorder.onerror = () => { setRecordingVoice(false); setError("تعذر تسجيل الرسالة الصوتية."); };
      recorder.onstop = () => {
        const audioType = (recorder.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(recordedChunksRef.current, { type: audioType });
        stream.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        mediaRecorderRef.current = null;
        if (blob.size > 0) {
          const file = new File([blob], "voice-message.webm", { type: blob.type || "audio/webm" });
          void sendAttachment(file);
        }
      };
      recorder.start();
      setRecordingVoice(true);
    } catch {
      setError("لم تسمح بالوصول إلى الميكروفون. راجع أذونات التطبيق.");
    }
  }

  async function sendAttachment(file: File) {
    if (!activeChat || !profile || !supabase) return;
    if (!online) { setNotice("المرفقات تحتاج اتصالًا بالإنترنت. يمكنك إرسال النصوص أوفلاين."); return; }
    if (file.size > 100 * 1024 * 1024) { setError("الحد الأقصى لحجم الملف 100 ميجابايت."); return; }
    const messageType: LocalMessage["messageType"] = file.type.startsWith("image/") ? "image"
      : file.type.startsWith("video/") ? "video"
      : file.type.startsWith("audio/") ? "audio" : "file";
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 90) || "attachment";
    const path = activeChat.id + "/" + profile.id + "/" + crypto.randomUUID() + "_" + safeName;
    setAttachmentBusy(true); setError("");
    try {
      const { error: uploadError } = await supabase.storage.from("chat-media").upload(path, file, {
        contentType: file.type || "application/octet-stream", upsert: false,
      });
      if (uploadError) { setError("تعذر رفع الملف. تحقق من نوع الملف وصلاحيات المحادثة."); return; }
      const { data: signed } = await supabase.storage.from("chat-media").createSignedUrl(path, 3600);
      const local: LocalMessage = {
        id: crypto.randomUUID(), conversationId: activeChat.id, senderId: profile.id,
        body: file.name, createdAt: new Date().toISOString(), status: "sent",
        attachmentPath: path, attachmentUrl: signed?.signedUrl, messageType,
      };
      const { error: messageError } = await supabase.from("messages").insert({
        conversation_id: activeChat.id, sender_id: profile.id, body: file.name,
        message_type: messageType, attachment_path: path, client_message_id: local.id,
      });
      if (messageError) {
        await supabase.storage.from("chat-media").remove([path]);
        setError("تم إلغاء رفع الملف لأن الرسالة لم تُحفظ في المحادثة.");
        return;
      }
      saveLocalMessage(local);
      setLocalMessages((items) => [...items, local]);
      await loadChats();
    } catch { setError("حدث خطأ أثناء إرسال المرفق."); }
    finally { setAttachmentBusy(false); }
  }

  async function sendMessage() {
    const text = messageText.trim();
    if (!text || !profile) return;
    const targetId = activeChat?.id || "local-notes";
    const local: LocalMessage = {
      id: crypto.randomUUID(), conversationId: targetId, senderId: profile.id,
      body: text, createdAt: new Date().toISOString(), status: "queued",
    };
    saveLocalMessage(local);
    setLocalMessages((items) => [...items, local]);
    setMessageText("");
    if (activeChat && supabase && online) {
      const { error: sendError } = await supabase.from("messages").insert({
        conversation_id: activeChat.id, sender_id: profile.id, body: text, message_type: "text", client_message_id: local.id,
      });
      if (!sendError || sendError.code === "23505") {
        updateLocalMessage(local.id, { status: "sent" });
        setLocalMessages((items) => items.map((item) => item.id === local.id ? { ...item, status: "sent" } : item));
        await loadChats();
      } else {
        setNotice("الرسالة محفوظة محليًا، وستتم إعادة المحاولة عند عودة الاتصال.");
      }
    }
  }

  async function syncPhoneContacts() {
    if (!supabase || !profile || !online) { setError("مزامنة جهات الهاتف تحتاج تسجيل الدخول والاتصال بالإنترنت."); return; }
    const contactsApi = (navigator as unknown as { contacts?: { select: (properties: string[], options: { multiple: boolean }) => Promise<Array<{ name?: string[]; tel?: string[] }>> } }).contacts;
    if (!contactsApi) { setError("ميزة اختيار جهات الهاتف غير مدعومة في هذا المتصفح. استخدم البحث باسم المستخدم."); return; }
    setContactBusy(true); setError("");
    try {
      const selected = await contactsApi.select(["name", "tel"], { multiple: true });
      const phoneEntries = selected.flatMap((contact) => (contact.tel || []).map((phone) => ({
        phone, name: contact.name?.[0] || "",
      })));
      if (!phoneEntries.length) { setNotice("لم يتم اختيار أرقام للمزامنة."); return; }
      const { data, error: invokeError } = await supabase.functions.invoke("lelo-directory", {
        body: { phones: phoneEntries.map((entry) => entry.phone) },
      });
      if (invokeError || data?.error) { setError(data?.error || "تعذر مزامنة جهات الاتصال."); return; }
      const matches = (data?.matches || []) as Profile[];
      setContactResults(matches);
      for (const person of matches) {
        const matchedPhone = phoneEntries.find((entry) => entry.phone.replace(/\D/g, "").endsWith((person.phone || "").replace(/\D/g, "").slice(-10)));
        await supabase.from("lames_contacts").upsert({
          owner_id: profile.id, contact_user_id: person.id,
          display_name: matchedPhone?.name || person.full_name || person.username || "جهة اتصال",
        });
      }
      setNotice(matches.length ? `تم العثور على ${matches.length} حسابًا على LELO من جهات هاتفك.` : "لم نعثر على حسابات LELO ضمن الأرقام المختارة.");
    } catch {
      setError("تم إلغاء اختيار جهات الاتصال أو تعذرت المزامنة.");
    } finally { setContactBusy(false); }
  }

  async function loadStories() {
    if (!supabase || !profile || !online) return;
    const { data, error: storyError } = await supabase.from("lames_stories")
      .select("id,user_id,media_path,media_type,caption,created_at,expires_at,visibility")
      .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(60);
    if (storyError || !data?.length) { setStories([]); return; }
    const userIds = [...new Set(data.map((story) => story.user_id))];
    const { data: people } = await supabase.from("member_directory").select("id,full_name,username").in("id", userIds);
    const names = new Map((people || []).map((person) => [person.id, person.full_name || person.username || "عضو LELO"]));
    const mapped: StoryCard[] = await Promise.all(data.map(async (story) => {
      const { data: signed } = await supabase.storage.from("lames-stories").createSignedUrl(story.media_path, 3600);
      return {
        id: story.id, user_id: story.user_id, media_type: story.media_type as "image" | "video",
        caption: story.caption, created_at: story.created_at, expires_at: story.expires_at,
        url: signed?.signedUrl || "", userName: names.get(story.user_id) || "عضو LELO",
        visibility: story.visibility,
      };
    }));
    setStories(mapped.filter((story) => story.url));
  }

  async function publishStory(file?: File) {
    if (!supabase || !profile || !online) { setError("نشر الحالات يحتاج اتصالًا بالإنترنت."); return; }
    if (!file && !storyText.trim()) { setError("اكتب حالة أو اختر صورة أو فيديو."); return; }
    setStoryBusy(true); setError("");
    try {
      let uploadFile = file;
      if (!uploadFile) {
        const canvas = document.createElement("canvas");
        canvas.width = 1080; canvas.height = 1920;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("تعذر تجهيز الحالة النصية.");
        const gradient = context.createLinearGradient(0, 0, 1080, 1920);
        gradient.addColorStop(0, "#152e45"); gradient.addColorStop(0.55, "#29244f"); gradient.addColorStop(1, "#11182b");
        context.fillStyle = gradient; context.fillRect(0, 0, canvas.width, canvas.height);
        context.direction = "rtl"; context.textAlign = "center"; context.textBaseline = "middle";
        context.fillStyle = "#a5f2e4"; context.font = "bold 42px Cairo, sans-serif"; context.fillText("LELO CHAT", 540, 520);
        context.fillStyle = "#ffffff"; context.font = "bold 62px Cairo, sans-serif";
        const words = storyText.trim().split(/\s+/); const lines: string[] = []; let line = "";
        for (const word of words) {
          const test = line ? line + " " + word : word;
          if (context.measureText(test).width > 850 && line) { lines.push(line); line = word; } else line = test;
        }
        if (line) lines.push(line);
        const startY = 960 - (lines.length * 82) / 2;
        lines.slice(0, 12).forEach((value, index) => context.fillText(value, 540, startY + index * 82, 850));
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
        if (!blob) throw new Error("تعذر تجهيز الحالة النصية.");
        uploadFile = new File([blob], "lelo-text-story.png", { type: "image/png" });
      }
      if (uploadFile.size > 100 * 1024 * 1024) { setError("الحد الأقصى لحجم الحالة 100 ميجابايت."); return; }
      const mediaType = uploadFile.type.startsWith("video/") ? "video" : "image";
      if (!uploadFile.type.startsWith("image/") && !uploadFile.type.startsWith("video/")) { setError("اختر صورة أو فيديو صالحًا."); return; }
      const safeName = uploadFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      const path = profile.id + "/" + crypto.randomUUID() + "_" + safeName;
      const { error: uploadError } = await supabase.storage.from("lames-stories").upload(path, uploadFile, { contentType: uploadFile.type, upsert: false });
      if (uploadError) { setError("تعذر رفع الحالة. تحقق من نوع الملف."); return; }
      const { error: insertError } = await supabase.from("lames_stories").insert({
        user_id: profile.id, media_path: path, media_type: mediaType,
        caption: storyCaption.trim() || null, visibility: storyVisibility,
      });
      if (insertError) {
        await supabase.storage.from("lames-stories").remove([path]);
        setError("تم إلغاء نشر الحالة لأن حفظ بياناتها لم يكتمل.");
        return;
      }
      setStoryText(""); setStoryCaption(""); setShowStoryComposer(false);
      setNotice("تم نشر حالتك بنجاح.");
      await loadStories();
    } catch (e) { setError(e instanceof Error ? e.message : "حدث خطأ أثناء نشر الحالة."); }
    finally { setStoryBusy(false); }
  }

  async function loadFriendRequests() {
    if (!supabase || !profile || !online) return;
    const { data, error: requestError } = await supabase.from("friend_requests")
      .select("id,sender_id,receiver_id,status,created_at")
      .or("sender_id.eq." + profile.id + ",receiver_id.eq." + profile.id)
      .order("created_at", { ascending: false }).limit(40);
    if (requestError || !data?.length) { setFriendRequests([]); return; }
    const otherIds = [...new Set(data.map((row) => row.sender_id === profile.id ? row.receiver_id : row.sender_id))];
    const { data: people } = await supabase.from("member_directory").select("id,full_name,username").in("id", otherIds);
    const byId = new Map((people || []).map((person) => [person.id, person]));
    setFriendRequests(data.map((row) => {
      const other = byId.get(row.sender_id === profile.id ? row.receiver_id : row.sender_id);
      return { ...row, otherName: other?.full_name || other?.username || "عضو LELO", otherUsername: other?.username };
    }));
  }

  async function openDirectConversation(otherUserId: string, otherName: string) {
    if (!supabase || !profile) return;
    const directKey = [profile.id, otherUserId].sort().join(":");
    let conversation: { id: string; title: string | null; conversation_type: string; avatar_path: string | null } | null = null;
    const { data: existing } = await supabase.from("conversations")
      .select("id,title,conversation_type,avatar_path").eq("direct_key", directKey).maybeSingle();
    conversation = existing;
    if (!conversation) {
      const { data: created, error: createError } = await supabase.from("conversations")
        .insert({ conversation_type: "direct", created_by: profile.id, direct_key: directKey })
        .select("id,title,conversation_type,avatar_path").single();
      if (createError || !created) { setError("تعذر إنشاء المحادثة. تأكد من قبول طلب الصداقة أولًا."); return; }
      conversation = created;
    }
    const { data: existingMembers } = await supabase.from("conversation_members").select("user_id")
      .eq("conversation_id", conversation.id).in("user_id", [profile.id, otherUserId]);
    const memberIds = new Set((existingMembers || []).map((member) => member.user_id));
    const missingMembers = [profile.id, otherUserId].filter((userId) => !memberIds.has(userId));
    if (missingMembers.length) {
      const { error: membersError } = await supabase.from("conversation_members").insert(
        missingMembers.map((userId) => ({ conversation_id: conversation!.id, user_id: userId, member_role: "member" })),
      );
      if (membersError && membersError.code !== "23505") { setError("تعذر إضافة أعضاء المحادثة. أعد المحاولة."); return; }
    }
    const chat: ChatPreview = {
      id: conversation.id, title: otherName, last: "ابدأ المحادثة الآن", time: "", unread: 0,
      avatar: conversation.avatar_path, type: "direct",
    };
    setChats((current) => [chat, ...current.filter((item) => item.id !== chat.id)]);
    saveCachedChats(profile.id, [chat, ...chats.filter((item) => item.id !== chat.id)]);
    setActiveChat(chat); setTab("chats");
  }

  async function acceptFriendRequest(request: FriendRequest) {
    if (!supabase || !profile) return;
    const { error: acceptError } = await supabase.from("friend_requests")
      .update({ status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", request.id).eq("receiver_id", profile.id).eq("status", "pending");
    if (acceptError) { setError("تعذر قبول طلب الصداقة."); return; }
    await supabase.from("lames_contacts").upsert({
      owner_id: profile.id, contact_user_id: request.sender_id, display_name: request.otherName,
    });
    await loadFriendRequests();
    await openDirectConversation(request.sender_id, request.otherName);
  }

  async function rejectFriendRequest(request: FriendRequest) {
    if (!supabase || !profile) return;
    const { error: rejectError } = await supabase.from("friend_requests")
      .update({ status: "rejected", updated_at: new Date().toISOString() })
      .eq("id", request.id).eq("receiver_id", profile.id).eq("status", "pending");
    if (rejectError) setError("تعذر رفض طلب الصداقة.");
    else { setNotice("تم رفض طلب الصداقة."); await loadFriendRequests(); }
  }

  async function createGroup() {
    if (!supabase || !profile) return;
    const title = groupName.trim();
    const acceptedFriends = friendRequests.filter((request) => request.status === "accepted");
    if (title.length < 2) { setError("اكتب اسمًا للمجموعة."); return; }
    if (!selectedGroupMembers.length) { setError("اختر صديقًا واحدًا على الأقل لإضافته للمجموعة."); return; }
    if (selectedGroupMembers.some((id) => !acceptedFriends.some((request) => request.sender_id === id || request.receiver_id === id))) {
      setError("يمكن إضافة الأصدقاء الذين قبلوا طلب الصداقة فقط."); return;
    }
    setLoading(true); setError("");
    try {
      const { data: created, error: createError } = await supabase.from("conversations")
        .insert({ conversation_type: "group", title, created_by: profile.id })
        .select("id,title,conversation_type,avatar_path").single();
      if (createError || !created) { setError("تعذر إنشاء المجموعة."); return; }
      const memberIds = [...new Set([profile.id, ...selectedGroupMembers])];
      const { error: membersError } = await supabase.from("conversation_members").insert(
        memberIds.map((userId) => ({ conversation_id: created.id, user_id: userId, member_role: "member" })),
      );
      if (membersError) { setError("تم إنشاء المجموعة لكن تعذرت إضافة الأعضاء. حاول فتح المجموعة مرة أخرى."); return; }
      const chat: ChatPreview = { id: created.id, title, last: "تم إنشاء المجموعة", time: "", unread: 0, type: "group" };
      setChats((items) => [chat, ...items]);
      saveCachedChats(profile.id, [chat, ...chats]);
      setActiveChat(chat); setTab("chats");
      setShowGroupModal(false); setGroupName(""); setSelectedGroupMembers([]);
      setNotice("تم إنشاء المجموعة بنجاح.");
    } catch { setError("حدث خطأ أثناء إنشاء المجموعة."); }
    finally { setLoading(false); }
  }

  async function searchContacts() {
    if (!supabase || !online || contactQuery.trim().length < 3) {
      setError("ابحث باسم مستخدم مكوّن من 3 أحرف على الأقل مع الاتصال بالإنترنت."); return;
    }
    setContactBusy(true); setError("");
    const { data, error: searchError } = await supabase.from("member_directory")
      .select("id,username,full_name,avatar_path").eq("is_private", false).ilike("username", `%${contactQuery.trim()}%`).limit(15);
    if (searchError) setError("تعذر البحث في دليل الأعضاء. تحقق من صلاحيات قاعدة البيانات.");
    else setContactResults((data || []).filter((item) => item.id !== profile?.id));
    setContactBusy(false);
  }

  async function addContact(person: Profile) {
    if (!supabase || !profile) return;
    const { data: existing } = await supabase.from("friend_requests")
      .select("id,sender_id,receiver_id,status,created_at")
      .or("and(sender_id.eq." + profile.id + ",receiver_id.eq." + person.id + "),and(sender_id.eq." + person.id + ",receiver_id.eq." + profile.id + ")")
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existing?.status === "accepted") {
      await supabase.from("lames_contacts").upsert({ owner_id: profile.id, contact_user_id: person.id, display_name: person.full_name || person.username || "جهة اتصال" });
      await openDirectConversation(person.id, person.full_name || person.username || "محادثة");
      return;
    }
    if (existing?.status === "pending" && existing.receiver_id === profile.id) {
      const incoming: FriendRequest = { ...existing, otherName: person.full_name || person.username || "عضو LELO", otherUsername: person.username };
      await acceptFriendRequest(incoming);
      return;
    }
    if (existing?.status === "pending") {
      setNotice("طلب الصداقة مُرسل بالفعل، بانتظار موافقة الطرف الآخر.");
      return;
    }
    const { error: requestError } = await supabase.from("friend_requests").insert({
      sender_id: profile.id, receiver_id: person.id, status: "pending",
    });
    if (requestError) { setError("تعذر إرسال طلب الصداقة. حاول مرة أخرى."); return; }
    setNotice("تم إرسال طلب الصداقة.");
    setContactResults((items) => items.filter((item) => item.id !== person.id));
    await loadFriendRequests();
  }

  async function recoverPassword() {
    setError(""); setNotice("");
    if (!supabase || !recovery.phone.trim() || recovery.code.trim().length < 8 || recovery.password.length < 8 || recovery.password !== recovery.confirm) { setError("راجع رقم الهاتف ورمز الاسترداد وتأكد من تطابق كلمة المرور الجديدة."); return; }
    setLoading(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("lelo-auth", { body: { action: "recover", phone: recovery.phone, recovery_code: recovery.code, new_password: recovery.password } });
      if (invokeError || data?.error || !data?.ok) { setError(data?.error || invokeError?.message || "تعذر استعادة الحساب."); return; }
      setNotice("تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.");
      setLogin({ phone: recovery.phone, password: "" });
      setRecovery({ phone: "", code: "", password: "", confirm: "" });
      setScreen("login");
    } catch { setError("تعذر الاتصال بخدمة استرداد الحساب."); }
    finally { setLoading(false); }
  }

  async function askLeloAI() {
    const prompt = aiPrompt.trim();
    if (!prompt) return;
    setAiBusy(true); setAiAnswer(""); setError("");
    try {
      const session = await supabase?.auth.getSession();
      const accessToken = session?.data.session?.access_token;
      if (!accessToken) { setAiAnswer("سجّل الدخول لاستخدام LELO AI."); return; }
      const response = await fetch("/api/ai", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
        body: JSON.stringify({ prompt }),
      });
      const result = await response.json();
      if (!response.ok) setAiAnswer(result.error || "خدمة LELO AI غير متاحة حاليًا.");
      else setAiAnswer(result.answer);
    } catch { setAiAnswer("لا يوجد اتصال بخدمة LELO AI حاليًا. يمكنك العودة للمحادثة عند توفر الإنترنت."); }
    finally { setAiBusy(false); }
  }

  function updatePrefs(next: LocalPrefs) {
    setPrefs(next); saveSettings(next);
  }

  function signOut() {
    void supabase?.auth.signOut();
    localStorage.removeItem("lelo.profile");
    localStorage.setItem("lelo.onboarded", "1");
    setProfile(null); setScreen("login"); setTab("chats"); setActiveChat(null); router.replace("/");
  }

  useEffect(() => {
    if (!profile || !activeChat || !online || !supabase) return;
    void syncQueuedMessages(activeChat.id);
  }, [profile?.id, activeChat?.id, online]);

  const filteredChats = chats.filter((chat) => chat.title.toLowerCase().includes(searchText.toLowerCase()));
  const messagesForActive = localMessages.filter((message) => message.conversationId === (activeChat?.id || "local-notes"));

  if (screen === "splash") {
    return (
      <main className="lelo-splash" aria-label="LELO CHAT">
        <div className="splash-glow splash-glow-a" /><div className="splash-glow splash-glow-b" />
        <div className="splash-stars" />
        <div className="splash-emblem">
          <svg viewBox="0 0 120 120" role="img" aria-label="LELO"><defs><linearGradient id="lelo-splash-mark" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5ffec"/><stop offset="1" stopColor="#8299ff"/></linearGradient></defs><path d="M60 9C31 9 9 29 9 55c0 15 8 28 21 37l-5 19 22-11c4 1 8 2 13 2 29 0 51-20 51-46S89 9 60 9Z" fill="url(#lelo-splash-mark)"/><path d="M36 43h49M36 57h36M36 71h23" stroke="#11243a" strokeWidth="6" strokeLinecap="round"/></svg>
        </div>
        <div className="splash-wordmark">LELO <span>CHAT</span></div>
        <p>كل محادثاتك في مكان واحد</p>
        <div className="splash-loader"><i /></div>
        <small>تواصل أقرب. لحظات أسرع.</small>
      </main>
    );
  }

  if (screen !== "app") {
    return (
      <main className="auth-stage">
        <div className="auth-orb orb-one" /><div className="auth-orb orb-two" />
        <div className="auth-art" aria-hidden="true">
          <div className="orbit orbit-a" /><div className="orbit orbit-b" />
          <div className="art-core"><MessageCircle size={42} strokeWidth={1.4} /><span>LELO</span></div>
          <div className="float-chip chip-a"><Users size={17} /></div>
          <div className="float-chip chip-b"><Video size={17} /></div>
          <div className="float-chip chip-c"><MessageSquareText size={17} /></div>
        </div>
        <div className="auth-brand"><span className="brand-mark"><MessageCircle size={18} /></span><span>LELO <b>CHAT</b></span></div>
        {screen === "welcome" && (
          <section className="auth-panel welcome-panel">
            <span className="eyebrow">مساحتك الآمنة للتواصل</span>
            <h1>كل لحظة<br /><em>تستحق أن تُشارك.</em></h1>
            <p>محادثاتك، أصدقاؤك، وحكاياتك اليومية… في تجربة واحدة مصممة لتكون أقرب إليك.</p>
            <button className="primary-btn" onClick={() => { setScreen("signup"); setStep(0); setError(""); }}>إنشاء حساب جديد <ArrowLeft size={18} /></button>
            <button className="secondary-btn" onClick={() => { setScreen("login"); setError(""); }}>لدي حساب بالفعل · تسجيل الدخول</button>
            <div className="auth-foot"><ShieldCheck size={14} /> خصوصيتك وبياناتك تظل تحت سيطرتك</div>
          </section>
        )}
        {screen === "signup" && (
          <section className="auth-panel form-panel">
            <button className="back-link" onClick={() => { setScreen("welcome"); setError(""); }}><ArrowRight size={17} /> رجوع</button>
            <div className="form-heading"><span className="step-tag">إنشاء حساب · {step + 1} من 3</span><h2>{["ابدأ بهويتك","بيانات الدخول","حماية حسابك"][step]}</h2><p>{["عرّفنا بنفسك حتى يجدك أصدقاؤك بسهولة.","اختر بيانات دخول بسيطة وآمنة.","أنشئ رمزًا سريًا لاستخدامه عند استعادة الحساب."][step]}</p></div>
            <div className="step-track"><i style={{ width: `${(step + 1) * 33.333}%` }} /></div>
            {step === 0 && <div className="field-stack">
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 8 }}>
                <input ref={signupAvatarInputRef} type="file" accept="image/*" hidden onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setError("اختر صورة بصيغة مدعومة وبحجم لا يتجاوز 5 ميجابايت."); event.target.value = ""; return; }
                  setSignupAvatarFile(file); setSignupAvatarPreview(URL.createObjectURL(file)); setError("");
                }} />
                <button type="button" onClick={() => signupAvatarInputRef.current?.click()} aria-label="اختيار صورة البروفايل" style={{ width: 82, height: 82, borderRadius: "50%", border: "1px solid rgba(255,255,255,.22)", background: "rgba(255,255,255,.07)", overflow: "hidden", display: "grid", placeItems: "center", color: "white", flexShrink: 0, padding: 0 }}>
                  {signupAvatarPreview ? <img src={signupAvatarPreview} alt="معاينة صورة البروفايل" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Camera size={25} />}
                </button>
                <div style={{ textAlign: "right" }}><strong style={{ display: "block" }}>صورة البروفايل</strong><span style={{ display: "block", color: "var(--muted)", fontSize: 12, marginTop: 4 }}>{signupAvatarFile ? signupAvatarFile.name : "اختياري · صورة حتى 5 ميجابايت"}</span><button type="button" className="forgot-link" onClick={() => signupAvatarInputRef.current?.click()} style={{ marginTop: 5 }}>اختيار صورة</button>{signupAvatarFile && <button type="button" className="forgot-link" onClick={() => { setSignupAvatarFile(null); setSignupAvatarPreview(""); if (signupAvatarInputRef.current) signupAvatarInputRef.current.value = ""; }}>إزالة الصورة</button>}</div>
              </div>
              <label>الاسم الكامل<input value={signup.fullName} onChange={(e) => setSignup({ ...signup, fullName: e.target.value })} placeholder="اكتب اسمك" autoComplete="name" /></label>
              <label>اسم المستخدم<input value={signup.username} onChange={(e) => setSignup({ ...signup, username: e.target.value })} placeholder="مثال: lelo_user" dir="ltr" autoComplete="username" /></label>
              <label>رقم الهاتف<input value={signup.phone} onChange={(e) => setSignup({ ...signup, phone: e.target.value })} placeholder="01012345678" dir="ltr" inputMode="tel" autoComplete="tel" /></label>
            </div>}
            {step === 1 && <div className="field-stack">
              <label>كلمة المرور<div className="password-field"><input type={showPassword ? "text" : "password"} value={signup.password} onChange={(e) => setSignup({ ...signup, password: e.target.value })} placeholder="8 أحرف على الأقل" dir="ltr" autoComplete="new-password" /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
              <label>تأكيد كلمة المرور<input type="password" value={signup.confirm} onChange={(e) => setSignup({ ...signup, confirm: e.target.value })} placeholder="أعد كتابة كلمة المرور" dir="ltr" autoComplete="new-password" /></label>
            </div>}
            {step === 2 && <div className="field-stack">
              <label>رمز الاسترداد السري<input value={signup.recovery} onChange={(e) => setSignup({ ...signup, recovery: e.target.value })} placeholder="اختر رمزًا لا يعرفه غيرك" dir="ltr" autoComplete="off" /></label>
              <div className="security-note"><LockKeyhole size={18} /><span>احتفظ بهذا الرمز في مكان آمن. ستحتاج إليه عند إعادة تعيين كلمة المرور. لا تشاركه مع أي شخص.</span></div>
            </div>}
            {error && <div className="form-error">{error}</div>}
            <div className="form-actions">
              {step > 0 && <button className="secondary-btn compact" onClick={() => { setStep(step - 1); setError(""); }}>السابق</button>}
              {step < 2 ? <button className="primary-btn" onClick={() => {
                setError("");
                if (step === 0 && (!signup.fullName.trim() || !signup.username.trim() || !signup.phone.trim())) return setError("أكمل الاسم واسم المستخدم ورقم الهاتف.");
                if (step === 1 && (signup.password.length < 8 || signup.password !== signup.confirm)) return setError("تأكد من كلمة المرور وتطابق التأكيد.");
                setStep(step + 1);
              }}>متابعة <ArrowLeft size={18} /></button> : <button className="primary-btn" disabled={loading} onClick={() => void finishAuth("signup")}>{loading ? "جارٍ إنشاء الحساب..." : "إنشاء حساب LELO"} <Check size={18} /></button>}
            </div>
            <div className="auth-foot">بإنشاء حسابك، أنت توافق على شروط الاستخدام وسياسة الخصوصية.</div>
          </section>
        )}
        {screen === "login" && (
          <section className="auth-panel form-panel">
            <button className="back-link" onClick={() => { setScreen("welcome"); setError(""); }}><ArrowRight size={17} /> رجوع</button>
            <div className="form-heading"><span className="step-tag">مرحبًا بعودتك</span><h2>تسجيل الدخول</h2><p>استخدم رقم هاتفك وكلمة المرور للدخول إلى حسابك.</p></div>
            <div className="field-stack">
              <label>رقم الهاتف<input value={login.phone} onChange={(e) => setLogin({ ...login, phone: e.target.value })} placeholder="01012345678" dir="ltr" inputMode="tel" autoComplete="tel" /></label>
              <label>كلمة المرور<div className="password-field"><input type={showPassword ? "text" : "password"} value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="كلمة المرور" dir="ltr" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            </div>
            <button className="forgot-link" onClick={() => { setScreen("recover"); setError(""); }}>نسيت كلمة المرور؟</button>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-btn full" disabled={loading} onClick={() => void finishAuth("signin")}>{loading ? "جارٍ تسجيل الدخول..." : "دخول إلى LELO"} <ArrowLeft size={18} /></button>
            <div className="switch-auth">ليس لديك حساب؟ <button onClick={() => { setScreen("signup"); setStep(0); setError(""); }}>أنشئ حسابًا جديدًا</button></div>
          </section>
        )}
        {screen === "recover" && (
          <section className="auth-panel form-panel">
            <button className="back-link" onClick={() => { setScreen("login"); setError(""); }}><ArrowRight size={17} /> رجوع لتسجيل الدخول</button>
            <div className="form-heading"><span className="step-tag">استعادة الحساب</span><h2>استعد كلمة مرورك</h2><p>أدخل رقم الهاتف ورمز الاسترداد السري الذي أنشأته عند التسجيل.</p></div>
            <div className="field-stack">
              <label>رقم الهاتف<input value={recovery.phone} onChange={(e) => setRecovery({ ...recovery, phone: e.target.value })} placeholder="01012345678" dir="ltr" /></label>
              <label>رمز الاسترداد<input value={recovery.code} onChange={(e) => setRecovery({ ...recovery, code: e.target.value })} placeholder="رمز الاسترداد" dir="ltr" /></label>
              <label>كلمة المرور الجديدة<input type="password" value={recovery.password} onChange={(e) => setRecovery({ ...recovery, password: e.target.value })} placeholder="8 أحرف على الأقل" dir="ltr" /></label>
              <label>تأكيد كلمة المرور<input type="password" value={recovery.confirm} onChange={(e) => setRecovery({ ...recovery, confirm: e.target.value })} placeholder="أعد كتابة كلمة المرور" dir="ltr" /></label>
            </div>
            <div className="security-note"><ShieldCheck size={18} /><span>لن نرسل رمز تحقق إلى الهاتف. الاسترداد يتم بالرمز السري المحفوظ بصورة آمنة على الخادم.</span></div>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-btn full" onClick={() => void recoverPassword()} disabled={loading}>{loading ? "جارٍ التحقق..." : "إعادة تعيين كلمة المرور"} <ArrowLeft size={18} /></button>
          </section>
        )}
        <div className="auth-bottom"><span>LELO CHAT</span><span>تواصل بطريقتك</span></div>
      </main>
    );
  }

  return (
    <main className={`app-shell ${prefs.theme === "light" ? "light-theme" : ""}`}>
      <header className="topbar">
        <div className="top-brand"><span className="brand-mark"><MessageCircle size={18} /></span><span>LELO <b>CHAT</b></span></div>
        <div className="top-actions">
          <span className={`connection-pill ${online ? "is-online" : "is-offline"}`}>{online ? <Wifi size={13} /> : <WifiOff size={13} />}{online ? "متصل" : "أوفلاين"}</span>
          <div className="notification-wrap"><button className="icon-btn" aria-label="الإشعارات" onClick={() => { setShowNotifications(!showNotifications); void loadNotifications(); }}><Bell size={19} />{notifications.some((item) => !item.is_read) && <i className="notify-dot" />}</button>{showNotifications && <div className="notification-popover"><div className="notification-title"><strong>الإشعارات</strong><button onClick={() => setShowNotifications(false)}><X size={15}/></button></div>{notifications.length ? notifications.map((item) => <button className={item.is_read ? "notification-item" : "notification-item unread"} key={item.id} onClick={() => void markNotificationRead(item)}><strong>{item.title}</strong><span>{item.body}</span><time>{new Date(item.created_at).toLocaleString("ar-EG",{dateStyle:"short",timeStyle:"short"})}</time></button>) : <div className="notification-empty">لا توجد إشعارات جديدة.</div>}</div>}</div>
          <button className="avatar-btn" onClick={() => { router.push("/profile"); }}>{profile?.avatar_path ? <img src={profile.avatar_path} alt="صورة الحساب" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : (profile?.full_name?.slice(0, 1) || "L")}</button>
        </div>
      </header>
      <div className="app-body">
        <aside className="side-nav">
          <div className="nav-user"><div className="user-avatar">{profile?.avatar_path ? <img src={profile.avatar_path} alt="صورة الحساب" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : (profile?.full_name?.slice(0, 1) || "L")}</div><div><strong>{profile?.full_name || "مستخدم LELO"}</strong><small>@{profile?.username || "lelo_member"}</small></div></div>
          <nav>
            {([
              ["home", Home, "الرئيسية"], ["chats", MessageCircle, "المحادثات"], ["status", RadioTower, "الحالة"], ["calls", Phone, "المكالمات"],
              ["contacts", Users, "جهات الاتصال"], ["ai", Sparkles, "LELO AI"], ["settings", Settings, "الإعدادات"],
            ] as const).map(([key, Icon, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => { setTab(key); setActiveChat(null); router.push("/" + key); }}><Icon size={19} /><span>{label}</span>{key === "chats" && localMessages.filter((m) => m.status === "queued").length > 0 && <i className="nav-count">{localMessages.filter((m) => m.status === "queued").length}</i>}</button>)}
          </nav>
          <div className="side-bottom"><div className="secure-label"><ShieldCheck size={15} /> اتصال آمن</div><button onClick={signOut}><LogOut size={17} /> تسجيل الخروج</button></div>
        </aside>
        <section className="workspace">
          {notice && <div className="toast"><Check size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
          {error && <div className="toast error-toast">{error}<button onClick={() => setError("")}><X size={15} /></button></div>}
          {tab === "home" && <div className="content-page dashboard-page"><div className="dashboard-hero"><span className="eyebrow">مساحتك الخاصة على LELO</span><h1>أهلًا {profile?.full_name || "بك"}،<br/>خلّي تواصلك أقرب.</h1><p>كل محادثاتك وأصدقاؤك وحالاتك في مكان واحد.</p><div className="dashboard-actions"><button className="primary-btn" onClick={() => { router.push("/chats"); }}>افتح المحادثات <ArrowLeft size={17}/></button><button className="secondary-btn compact" onClick={() => { router.push("/contacts"); }}>اكتشف الأصدقاء</button></div></div><div className="dashboard-stat-grid"><button className="dashboard-stat" onClick={() => { router.push("/chats"); }}><MessageCircle size={20}/><strong>{chats.length}</strong><span>محادثاتك</span></button><button className="dashboard-stat" onClick={() => { router.push("/status"); }}><RadioTower size={20}/><strong>{stories.length}</strong><span>حالات متاحة</span></button><button className="dashboard-stat" onClick={() => { router.push("/contacts"); }}><Users size={20}/><strong>{friendRequests.filter((r) => r.status === "accepted").length}</strong><span>اتصالات</span></button></div><div className="section-head"><div><span className="eyebrow">ابقَ على تواصل</span><h2>آخر المحادثات</h2></div><button className="text-link" onClick={() => { router.push("/chats"); }}>عرض الكل</button></div>{chats.slice(0,4).map((chat)=><button className="chat-row dashboard-chat-row" key={chat.id} onClick={()=>{router.push("/chat/" + chat.id);}}><div className="chat-avatar">{chat.title.slice(0,1)}</div><div className="chat-row-content"><div className="chat-row-top"><strong>{chat.title}</strong><time>{chat.time}</time></div><div className="chat-row-bottom"><span>{chat.last}</span></div></div></button>)}{chats.length===0&&<div className="empty-state compact-empty"><MessageCircle size={24}/><p>لسه مفيش محادثات. ابدأ بإضافة أصدقائك.</p><button className="outline-btn" onClick={()=>{router.push("/contacts");}}>إضافة جهة اتصال</button></div>}<div className="dashboard-shortcuts"><button className="feature-card" onClick={()=>{router.push("/status");}}><RadioTower size={20}/><strong>حالات الأصدقاء</strong><span>شاهد وشارك لحظاتك</span></button><button className="feature-card" onClick={()=>{router.push("/settings");}}><Settings size={20}/><strong>تخصيص حسابك</strong><span>المظهر والخصوصية</span></button></div></div>}
          {tab === "chats" && (
            <div className={`chat-layout ${initialConversationId ? "single-conversation" : ""}`}>
              <section className={`chat-list-pane ${activeChat ? "hide-mobile" : ""}`}>
                <div className="section-head"><div><span className="eyebrow">مساحتك اليومية</span><h1>المحادثات</h1></div><button className="round-add" onClick={() => { setShowGroupModal(true); void loadFriendRequests(); }} aria-label="إنشاء مجموعة"><Plus size={19} /></button></div>
                <div className="search-box"><Search size={17} /><input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="ابحث في المحادثات..." /><kbd>⌘ K</kbd></div>
                <div className="filter-row"><button className="selected">الكل</button><button>غير مقروءة</button><button>المفضلة</button></div>
                <div className="chat-list">
                  {filteredChats.length === 0 ? <div className="empty-state"><div className="empty-icon"><MessageCircle size={25} /></div><h3>ابدأ أول محادثة</h3><p>ابحث عن أصدقائك من جهات الاتصال وأرسل لهم رسالة.</p><button className="outline-btn" onClick={() => { setTab("contacts"); router.push("/contacts"); }}><UserPlus size={16} /> إضافة جهة اتصال</button></div> :
                    filteredChats.map((chat) => <button className={`chat-row ${activeChat?.id === chat.id ? "chosen" : ""}`} key={chat.id} onClick={() => { setActiveChat(chat); router.push("/chat/" + chat.id); }}>
                      <div className="chat-avatar">{chat.title.slice(0, 1)}{chat.otherUserId && onlineUsers.has(chat.otherUserId) && <i className="presence-dot" />}</div><div className="chat-row-content"><div className="chat-row-top"><strong>{chat.title}</strong><time>{chat.time}</time></div><div className="chat-row-bottom"><span>{chat.last}</span>{chat.unread > 0 && <i>{chat.unread}</i>}</div></div>
                    </button>)}
                </div>
                <div className="local-hint"><ShieldCheck size={14} /> رسائلك المحلية محفوظة على هذا الجهاز</div>
              </section>
              <section className={`conversation-pane ${activeChat ? "show-mobile" : ""}`} style={{ backgroundImage: currentWallpaper.style }}>
                {activeChat ? <>
                  <div className="conversation-head"><button className="mobile-back" onClick={() => { setActiveChat(null); router.push("/chats"); }}><ArrowRight size={19} /></button><div className="chat-avatar small">{activeChat.title.slice(0, 1)}</div><div className="conversation-person"><strong>{activeChat.title}</strong><small>{!online ? "غير متصل · ستُحفظ الرسائل للإرسال لاحقًا" : activeChat.otherUserId ? (onlineUsers.has(activeChat.otherUserId) ? "متصل الآن" : "غير متصل") : "محادثة جماعية"}</small></div><button className="icon-btn"><Phone size={18} /></button><button className="icon-btn"><Video size={19} /></button><button className="icon-btn"><MoreHorizontal size={20} /></button></div>
                  <div className="message-stream">
                    {messagesForActive.length === 0 && <div className="day-divider"><span>ابدأ المحادثة</span></div>}
                    {messagesForActive.map((message) => <div className={message.senderId === profile?.id ? "message-line own" : "message-line incoming"} key={message.id}><div className="message-bubble">{message.attachmentUrl && message.messageType === "image" && <img className="message-image" src={message.attachmentUrl} alt={message.body || "صورة"} />}{message.attachmentUrl && message.messageType === "video" && <video className="message-video" src={message.attachmentUrl} controls playsInline />}{message.attachmentUrl && message.messageType === "audio" && <audio className="message-audio" src={message.attachmentUrl} controls />}{message.attachmentUrl && message.messageType === "file" && <a className="message-file" href={message.attachmentUrl} target="_blank" rel="noreferrer"><FilePlus2 size={17}/>{message.body}</a>}{(!message.messageType || message.messageType === "text") && message.body}<div className="message-meta">{new Date(message.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}{message.status === "sent" ? <CheckCheck size={13} /> : <Clock3 size={12} />}</div></div></div>)}
                  </div>
                  <div className="composer"><input ref={fileInputRef} type="file" hidden accept="image/*,video/mp4,video/webm,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" onChange={(event) => { const file = event.target.files?.[0]; if (file) void sendAttachment(file); event.target.value = ""; }} /><button className="icon-btn" onClick={() => fileInputRef.current?.click()} disabled={!online || attachmentBusy} aria-label="إرفاق ملف"><Paperclip size={18} /></button><button className={recordingVoice ? "recording-btn" : "icon-btn"} onClick={() => void toggleVoiceRecording()} disabled={!online || attachmentBusy} aria-label={recordingVoice ? "إيقاف التسجيل" : "تسجيل رسالة صوتية"}>{recordingVoice ? <Square size={16}/> : <Mic size={18}/>}</button><input value={messageText} onChange={(e) => setMessageText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void sendMessage(); }} placeholder="اكتب رسالتك..." /><button className="send-btn" onClick={() => void sendMessage()} disabled={!messageText.trim()}><Send size={18} /></button></div>
                </> : <div className="conversation-empty"><div className="large-brand"><MessageCircle size={42} /></div><h2>مرحبًا بك في LELO CHAT</h2><p>اختر محادثة من القائمة أو ابدأ تواصلًا جديدًا مع أصدقائك.</p><div className="encryption-caption"><LockKeyhole size={14} /> مساحة تواصل خاصة بك</div></div>}
              </section>
            </div>
          )}
          {tab === "status" && <div className="content-page"><div className="section-head"><div><span className="eyebrow">لحظاتك اليومية · تختفي بعد 24 ساعة</span><h1>الحالة</h1></div><button className="primary-btn small-btn" onClick={() => setShowStoryComposer(true)}><Plus size={17}/> إضافة حالة</button></div><div className="status-hero"><div className="status-ring"><div className="user-avatar">{profile?.full_name?.slice(0,1) || "L"}</div></div><div><strong>حالتي</strong><p>شارك صورة أو فيديو أو حالة نصية مع أصدقائك.</p></div><button className="outline-btn" onClick={() => setShowStoryComposer(true)}>إنشاء حالة</button></div><div className="section-subtitle">الحالات الحديثة</div>{stories.length ? <div className="stories-grid">{stories.map((story) => <button className="story-card" key={story.id} onClick={() => setActiveStory(story)}>{story.media_type === "video" ? <video src={story.url} muted playsInline/> : <img src={story.url} alt={story.userName}/>}<span>{story.userName}</span><small>{new Date(story.created_at).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"})}</small></button>)}</div> : <div className="empty-state compact-empty"><RadioTower size={25}/><p>لا توجد حالات متاحة الآن. كن أول من يشارك لحظته.</p></div>}</div>}
          {tab === "calls" && <div className="content-page"><div className="section-head"><div><span className="eyebrow">ابقَ قريبًا</span><h1>المكالمات</h1></div><button className="round-add"><Phone size={18}/></button></div><div className="call-banner"><div><span className="eyebrow">تواصل مباشر</span><h2>صوت وصورة،<br/>بكل بساطة.</h2><p>سجل مكالماتك وابدأ اتصالًا مع جهات اتصالك.</p></div><div className="call-art"><Phone size={36}/><Video size={25}/></div></div><div className="section-subtitle">الأخيرة</div><div className="empty-state compact-empty"><Phone size={25}/><p>لا توجد مكالمات حتى الآن.</p></div><p className="muted-note">المكالمات المباشرة تحتاج تفعيل خدمة الاتصال على الخادم واختبارها.</p></div>}
          {tab === "contacts" && <div className="content-page"><div className="section-head"><div><span className="eyebrow">دائرة معارفك</span><h1>جهات الاتصال</h1></div><button className="round-add"><UserPlus size={18}/></button></div><button className="sync-contacts-btn" onClick={() => void syncPhoneContacts()} disabled={contactBusy}><Smartphone size={17}/>{contactBusy ? "جارٍ المزامنة..." : "مزامنة جهات الهاتف"}</button><div className="search-box contact-search"><Search size={17}/><input value={contactQuery} onChange={(e) => setContactQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void searchContacts(); }} placeholder="ابحث باسم المستخدم..." /><button onClick={() => void searchContacts()} disabled={contactBusy}>{contactBusy ? "..." : "بحث"}</button></div><div className="privacy-banner"><ShieldCheck size={18}/><span>يمكنك اختيار جهات الهاتف بنفسك من زر المزامنة. لا نقرأ دفتر الهاتف في الخلفية، والنتائج تقتصر على الحسابات التي تسمح بالعثور عليها برقم الهاتف.</span></div><div className="friend-requests">
              {friendRequests.filter((request) => request.receiver_id === profile?.id && request.status === "pending").length > 0 && <><div className="section-subtitle">طلبات صداقة واردة</div>{friendRequests.filter((request) => request.receiver_id === profile?.id && request.status === "pending").map((request) => <div className="contact-row" key={request.id}><div className="chat-avatar">{request.otherName.slice(0,1)}</div><div><strong>{request.otherName}</strong><small>@{request.otherUsername || "lelo_member"}</small></div><button className="outline-btn" onClick={() => void acceptFriendRequest(request)}><Check size={15}/> قبول</button><button className="icon-btn" onClick={() => void rejectFriendRequest(request)} aria-label="رفض الطلب"><X size={16}/></button></div>)}</>}
              {friendRequests.filter((request) => request.sender_id === profile?.id && request.status === "pending").length > 0 && <><div className="section-subtitle">طلبات مرسلة</div>{friendRequests.filter((request) => request.sender_id === profile?.id && request.status === "pending").map((request) => <div className="contact-row" key={request.id}><div className="chat-avatar">{request.otherName.slice(0,1)}</div><div><strong>{request.otherName}</strong><small>بانتظار الموافقة</small></div><span className="request-pending">قيد الانتظار</span></div>)}</>}
            </div><div className="contact-results">{contactResults.map((person) => <div className="contact-row" key={person.id}><div className="chat-avatar">{(person.full_name || person.username || "L").slice(0,1)}</div><div><strong>{person.full_name || person.username}</strong><small>@{person.username}</small></div><button className="outline-btn" onClick={() => void addContact(person)}><UserPlus size={15}/> إضافة</button></div>)}</div>{contactResults.length === 0 && <div className="empty-state compact-empty"><Users size={25}/><p>ابحث عن أصدقائك على LELO لإضافتهم.</p></div>}</div>}
          {tab === "ai" && <div className="content-page ai-page"><div className="ai-heading"><div className="ai-orb"><Sparkles size={27}/></div><span className="eyebrow">مساعدك الذكي</span><h1>LELO AI</h1><p>اسأل، خطط، اكتب، وتعلّم. مساعدك داخل LELO CHAT.</p></div><div className="ai-suggestions"><button onClick={() => setAiPrompt("ساعدني أكتب رسالة لطيفة لصديق.")}>كتابة رسالة</button><button onClick={() => setAiPrompt("لخّص لي هذا الموضوع بطريقة بسيطة.")}>تلخيص موضوع</button><button onClick={() => setAiPrompt("اقترح أفكارًا لتنظيم يومي.")}>تنظيم يومي</button></div><div className="ai-response">{aiAnswer ? <p>{aiAnswer}</p> : <div><Sparkles size={23}/><strong>كيف أقدر أساعدك اليوم؟</strong><span>اكتب سؤالك في الأسفل لبدء محادثة جديدة.</span></div>}</div><div className="ai-composer"><input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void askLeloAI(); }} placeholder="اسأل LELO AI..." /><button className="send-btn" onClick={() => void askLeloAI()} disabled={aiBusy || !aiPrompt.trim()}>{aiBusy ? <span className="spinner"/> : <Send size={18}/>}</button></div><p className="muted-note">يتطلب الرد الذكي اتصال الإنترنت وإعداد مفاتيح الخدمة على الخادم. لا يتم عرض مفاتيح الربط داخل التطبيق.</p></div>}
          {tab === "settings" && <div className="content-page"><div className="section-head"><div><span className="eyebrow">تحكم في تجربتك</span><h1>الإعدادات</h1></div><Settings size={23}/></div><button className="settings-profile settings-profile-button" onClick={() => { router.push("/profile"); }}><div className="user-avatar large">{profile?.full_name?.slice(0,1) || "L"}</div><div><strong>{profile?.full_name}</strong><small>@{profile?.username}</small><small>{profile?.phone}</small></div><ChevronLeft size={18}/></button><div className="settings-group"><h3>المظهر والتخصيص</h3><button className="settings-row" onClick={() => setShowWallpaper(!showWallpaper)}><Palette size={19}/><span>خلفية المحادثات</span><ChevronLeft size={17}/></button>{showWallpaper && <div className="wallpaper-grid">{wallpapers.map((wall) => <button key={wall.id} className={prefs.wallpaper === wall.id ? "wallpaper-choice active" : "wallpaper-choice"} style={{ background: wall.style }} onClick={() => updatePrefs({ ...prefs, wallpaper: wall.id })}><span>{wall.label}</span>{prefs.wallpaper === wall.id && <Check size={16}/>}</button>)}</div>}<button className="settings-row" onClick={() => updatePrefs({ ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" })}>{prefs.theme === "dark" ? <Moon size={19}/> : <Sun size={19}/>}<span>المظهر {prefs.theme === "dark" ? "الداكن" : "الفاتح"}</span><ChevronLeft size={17}/></button><button className="settings-row" onClick={() => updatePrefs({ ...prefs, notifications: !prefs.notifications })}><Bell size={19}/><span>الإشعارات الداخلية {prefs.notifications ? "مفعّلة" : "متوقفة محليًا"}</span><ChevronLeft size={17}/></button><button className="settings-row" onClick={() => void enablePushNotifications()}><Smartphone size={19}/><span>الإشعارات الخارجية · {pushState}</span><ChevronLeft size={17}/></button></div><div className="settings-group"><h3>الحساب والخصوصية</h3><button className="settings-row" onClick={() => { router.push("/privacy"); }}><ShieldCheck size={19}/><span>الخصوصية والأمان</span><ChevronLeft size={17}/></button><button className="settings-row"><Smartphone size={19}/><span>الأجهزة المرتبطة</span><ChevronLeft size={17}/></button><button className="settings-row"><Archive size={19}/><span>التخزين والبيانات</span><ChevronLeft size={17}/></button></div><button className="logout-btn" onClick={signOut}><LogOut size={18}/> تسجيل الخروج</button></div>}
        </section>
      </div>
      {showStoryComposer && <div className="modal-backdrop" onClick={() => setShowStoryComposer(false)}><section className="modal-card" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">شارك لحظتك</span><h2>إنشاء حالة</h2></div><button className="icon-btn" onClick={() => setShowStoryComposer(false)}><X size={18}/></button></div><label className="modal-label">حالة نصية<textarea value={storyText} onChange={(event) => setStoryText(event.target.value)} placeholder="اكتب ما تريد مشاركته..." rows={4}/></label><label className="modal-label">تعليق اختياري<input value={storyCaption} onChange={(event) => setStoryCaption(event.target.value)} placeholder="أضف تعليقًا..." /></label><label className="modal-label">من يمكنه رؤية الحالة<select value={storyVisibility} onChange={(event) => setStoryVisibility(event.target.value as "everyone" | "contacts")}><option value="contacts">المتابعون المتبادلون</option><option value="everyone">الجميع</option></select></label><input ref={storyFileRef} type="file" hidden accept="image/*,video/mp4,video/webm" onChange={(event) => { const file = event.target.files?.[0]; if (file) void publishStory(file); event.target.value = ""; }}/><div className="story-compose-actions"><button className="outline-btn" onClick={() => storyFileRef.current?.click()} disabled={storyBusy}><ImagePlus size={16}/> اختيار صورة أو فيديو</button><button className="primary-btn" onClick={() => void publishStory()} disabled={storyBusy}>{storyBusy ? "جارٍ النشر..." : "نشر الحالة"} <Send size={16}/></button></div></section></div>}
      {activeStory && <div className="modal-backdrop story-viewer-backdrop" onClick={() => setActiveStory(null)}><section className="story-viewer" onClick={(event) => event.stopPropagation()}><button className="story-close" onClick={() => setActiveStory(null)}><X size={19}/></button>{activeStory.media_type === "video" ? <video src={activeStory.url} controls autoPlay playsInline/> : <img src={activeStory.url} alt={activeStory.userName}/>}<div className="story-viewer-caption"><strong>{activeStory.userName}</strong>{activeStory.caption && <p>{activeStory.caption}</p>}</div></section></div>}
      {showGroupModal && <div className="modal-backdrop" onClick={() => setShowGroupModal(false)}><section className="modal-card" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">محادثة جماعية</span><h2>إنشاء مجموعة جديدة</h2></div><button className="icon-btn" onClick={() => setShowGroupModal(false)}><X size={18}/></button></div><label className="modal-label">اسم المجموعة<input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="مثال: أصدقاء الجامعة"/></label><div className="modal-label">اختر الأعضاء</div><div className="group-member-list">{friendRequests.filter((request) => request.status === "accepted").map((request) => { const userId = request.sender_id === profile?.id ? request.receiver_id : request.sender_id; return <label className="group-member-option" key={request.id}><input type="checkbox" checked={selectedGroupMembers.includes(userId)} onChange={(event) => setSelectedGroupMembers((items) => event.target.checked ? [...items, userId] : items.filter((id) => id !== userId))}/><span className="chat-avatar small">{request.otherName.slice(0,1)}</span><span>{request.otherName}</span></label>; })}{friendRequests.filter((request) => request.status === "accepted").length === 0 && <div className="notification-empty">لا يوجد أصدقاء مقبولون بعد. أضف صديقًا أولًا من جهات الاتصال.</div>}</div><button className="primary-btn" onClick={() => void createGroup()} disabled={loading}>{loading ? "جارٍ الإنشاء..." : "إنشاء المجموعة"} <Users size={17}/></button></section></div>}
      <nav className="mobile-nav">
        {([
          ["home", Home, "الرئيسية"], ["chats", MessageCircle, "الدردشات"], ["status", RadioTower, "الحالة"], ["calls", Phone, "المكالمات"],
          ["contacts", Users, "الأصدقاء"], ["ai", Sparkles, "LELO AI"],
        ] as const).map(([key, Icon, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => { setTab(key); setActiveChat(null); router.push("/" + key); }}><Icon size={19}/><span>{label}</span></button>)}
      </nav>
      <div className="app-footer"><span>LELO CHAT</span><span>{online ? "متصل بالخدمات" : "وضع عدم الاتصال · البيانات المحلية متاحة"}</span></div>
    </main>
  );
}
