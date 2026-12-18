"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { readLocalMessages, saveLocalMessage, updateLocalMessage, type LocalMessage } from "@/lib/offline";
import { Home, MessageCircle, RadioTower, Phone, Users, Sparkles, Settings, Bell, UserRound, LogOut, Wifi, WifiOff, ShieldCheck, Search, ArrowLeft, Plus, LockKeyhole, Smartphone, Palette, Moon, Sun, Eye, EyeOff, Video } from "lucide-react";

type Account = { id: string; full_name: string; username: string; avatar_path?: string | null; phone?: string };
const nav = [
  ["/home", "الرئيسية", Home], ["/chats", "المحادثات", MessageCircle], ["/status", "الحالات", RadioTower],
  ["/calls", "المكالمات", Phone], ["/contacts", "جهات الاتصال", Users], ["/ai", "LELO AI", Sparkles],
  ["/settings", "الإعدادات", Settings],
] as const;

export function LeloShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [unreadCount,setUnreadCount]=useState(0);
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem("lelo.v2.preferences") || "{}"); document.documentElement.dataset.leloWallpaper = saved.wallpaper || "aurora"; } catch {}
    const client = getSupabase();
    let alive = true;
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    void (async () => {
      if (!client) { router.replace("/"); return; }
      const { data: { session } } = await client.auth.getSession();
      if (!alive) return;
      if (!session?.user?.id) { router.replace("/"); return; }
      const { data } = await client.from("profiles").select("id,full_name,username,avatar_path").eq("id", session.user.id).maybeSingle();
      if (!alive) return;
      let cached: Partial<Account> = {};
      try { cached = JSON.parse(localStorage.getItem("lelo.profile") || "{}"); } catch {}
      const next: Account = { id: session.user.id, full_name: data?.full_name || cached.full_name || "عضو LELO", username: data?.username || cached.username || "lelo_member", avatar_path: data?.avatar_path || cached.avatar_path || null, phone: session.user.phone || cached.phone };
      localStorage.setItem("lelo.profile", JSON.stringify(next)); setAccount(next); setReady(true);
    })();
    return () => { alive = false; window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [router]);
  useEffect(()=>{if(!account)return;const client=getSupabase();if(!client)return;let alive=true;void(async()=>{const {count}=await client.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",account.id).eq("is_read",false);if(alive)setUnreadCount(count||0)})();const channel=client.channel("lelo-v2-bell-"+account.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"user_id=eq."+account.id},()=>setUnreadCount(value=>value+1)).subscribe();return()=>{alive=false;void client.removeChannel(channel)}},[account?.id]);
  async function signOut() {
    await getSupabase()?.auth.signOut();
    localStorage.removeItem("lelo.profile");
    router.replace("/");
  }
  if (!ready || !account) return <main className="v2-loading"><div className="v2-mark">L</div><strong>LELO CHAT</strong><span>جارٍ تجهيز مساحتك...</span></main>;
  const avatar = account.avatar_path ? <img src={account.avatar_path} alt="" /> : <span>{account.full_name.slice(0,1)}</span>;
  return <main className="v2-app">
    <aside className="v2-sidebar">
      <Link href="/home" className="v2-brand"><span className="v2-brand-mark">L</span><span>LELO <b>CHAT</b><small>تواصل أقرب</small></span></Link>
      <div className="v2-account"><div className="v2-avatar">{avatar}</div><div><strong>{account.full_name}</strong><small>@{account.username}</small></div><Link href="/profile" aria-label="الملف الشخصي"><UserRound size={18}/></Link></div>
      <nav className="v2-nav">{nav.map(([href,label,Icon]) => <Link key={href} href={href} className={pathname === href || (href === "/chats" && pathname.startsWith("/chat/")) ? "active" : ""}><Icon size={19}/><span>{label}</span></Link>)}</nav>
      <div className="v2-sidebar-bottom"><span className={online ? "v2-online" : "v2-offline"}>{online ? <Wifi size={14}/> : <WifiOff size={14}/>} {online ? "متصل" : "غير متصل"}</span><button onClick={() => void signOut()}><LogOut size={17}/> تسجيل الخروج</button></div>
    </aside>
    <section className="v2-main">
      <header className="v2-topbar"><div className="v2-topbar-heading">{pathname!=="/home"&&<button type="button" className="v2-back" aria-label="رجوع للصفحة السابقة" onClick={()=>{if(window.history.length>1)router.back();else router.replace(pathname.startsWith("/chat/")?"/chats":"/home");}}><ArrowLeft size={18}/><span>رجوع</span></button>}<span className="v2-kicker">مساحة التواصل الخاصة بك</span><h1>{title}</h1><p>{subtitle}</p></div><div className="v2-top-actions"><Link href="/chats" aria-label="بحث في المحادثات"><Search size={19}/></Link><Link href="/notifications" aria-label="الإشعارات" className="v2-bell"><Bell size={19}/>{unreadCount>0&&<i>{unreadCount>99?"99+":unreadCount}</i>}</Link><Link href="/profile" className="v2-top-avatar">{avatar}</Link></div></header>
      <div className="v2-content">{children}</div>
      <footer className="v2-footer"><span>LELO CHAT</span><span><ShieldCheck size={13}/> بياناتك ضمن حسابك</span></footer>
    </section>
    <nav className="v2-mobile-nav">{nav.slice(0,5).map(([href,label,Icon]) => <Link key={href} href={href} className={pathname === href ? "active" : ""}><Icon size={19}/><small>{label}</small></Link>)}<Link href="/settings" className={pathname === "/settings" ? "active" : ""}><Settings size={19}/><small>الإعدادات</small></Link></nav>
  </main>;
}

export function LeloHomeDashboard() {
  const [account, setAccount] = useState<Account | null>(null);
  const [stats, setStats] = useState({ chats: 0, unread: 0, stories: 0, contacts: 0 });
  const [recent, setRecent] = useState<Array<{id:string;title:string;last:string;time:string}>>([]);
  useEffect(() => {
    const client = getSupabase(); let alive = true;
    void (async () => {
      if (!client) return;
      const { data: { session } } = await client.auth.getSession(); if (!session) return;
      const { data: profile } = await client.from("profiles").select("id,full_name,username,avatar_path").eq("id",session.user.id).maybeSingle();
      if (alive) setAccount(profile as Account);
      const { data: members } = await client.from("conversation_members").select("conversation_id,last_read_at").eq("user_id",session.user.id).is("archived_at",null);
      const ids = (members || []).map(x=>x.conversation_id);
      const { data: conversations } = ids.length ? await client.from("conversations").select("id,title,conversation_type,updated_at").in("id",ids).limit(60) : {data:[]};
      const { count: storyCount } = await client.from("lames_stories").select("id",{count:"exact",head:true}).gt("expires_at",new Date().toISOString());
      const { count: contactCount } = await client.from("lames_contacts").select("contact_user_id",{count:"exact",head:true}).eq("owner_id",session.user.id);
      const { count: unreadCount } = await client.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",session.user.id).eq("is_read",false);
      const rows = await Promise.all((conversations || []).map(async c => {
        let title=c.title || (c.conversation_type==="group"?"مجموعة":"محادثة جديدة");
        if(!c.title&&c.conversation_type==="direct"){const {data:member}=await client.from("conversation_members").select("user_id").eq("conversation_id",c.id).neq("user_id",session.user.id).limit(1).maybeSingle();if(member){const {data:person}=await client.from("member_directory").select("full_name,username").eq("id",member.user_id).maybeSingle();title=person?.full_name||person?.username||title;}}
        const {data:m}=await client.from("messages").select("body,created_at").eq("conversation_id",c.id).is("deleted_at",null).order("created_at",{ascending:false}).limit(1).maybeSingle();
        return {id:c.id,title,last:m?.body || "ابدأ المحادثة",time:m?.created_at ? new Date(m.created_at).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}) : "",sortAt:m?.created_at||c.updated_at};
      }));
      rows.sort((a,b)=>new Date(b.sortAt).getTime()-new Date(a.sortAt).getTime());
      if (alive) { setRecent(rows.slice(0,5).map(({sortAt,...row})=>row)); setStats({chats:ids.length,unread:unreadCount||0,stories:storyCount||0,contacts:contactCount||0}); }
    })();
    return ()=>{alive=false;};
  },[]);
  return <LeloShell title="الرئيسية" subtitle="كل ما تحتاجه للتواصل في مكان واحد.">
    <section className="v2-hero"><div className="v2-hero-copy"><span className="v2-eyebrow">LELO · YOUR SPACE</span><h2>أهلًا {account?.full_name || "بك"}،<br/>خلّي التواصل أسهل.</h2><p>محادثاتك وأصدقاؤك ولحظاتك اليومية، بتنظيم واضح وتجربة أسرع.</p><div className="v2-actions"><Link href="/chats" className="v2-primary">افتح المحادثات <ArrowLeft size={17}/></Link><Link href="/contacts" className="v2-secondary">اكتشف الأصدقاء</Link></div></div><div className="v2-hero-art"><div className="v2-orbit"/><div className="v2-orbit second"/><div className="v2-hero-symbol"><MessageCircle size={52}/></div><span className="v2-float f1"><Users size={19}/></span><span className="v2-float f2"><RadioTower size={19}/></span></div></section>
    <section className="v2-stats"><Link href="/chats"><MessageCircle/><strong>{stats.chats}</strong><span>محادثات</span></Link><Link href="/status"><RadioTower/><strong>{stats.stories}</strong><span>حالات نشطة</span></Link><Link href="/contacts"><Users/><strong>{stats.contacts}</strong><span>جهات اتصال</span></Link><Link href="/notifications"><Bell/><strong>{stats.unread}</strong><span>إشعارات غير مقروءة</span></Link></section>
    <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">آخر نشاط</span><h2>أحدث المحادثات</h2></div><Link href="/chats">عرض الكل <ArrowLeft size={15}/></Link></div>
      {recent.length ? recent.map(row=><Link href={"/chat/"+row.id} className="v2-chat-row" key={row.id}><span className="v2-chat-avatar">{row.title.slice(0,1)}</span><span className="v2-chat-copy"><b>{row.title}</b><small>{row.last}</small></span><time>{row.time}</time></Link>) : <div className="v2-empty"><MessageCircle size={26}/><b>لسه مفيش محادثات</b><span>ابدأ بإضافة صديق أو افتح محادثاتك.</span><Link href="/contacts" className="v2-secondary">إضافة جهة اتصال</Link></div>}
    </section>
    <section className="v2-quick-grid"><Link href="/status"><RadioTower/><b>الحالات</b><span>شارك لحظاتك وشاهد تحديثات أصدقائك</span></Link><Link href="/calls"><Phone/><b>المكالمات</b><span>سجل وتجربة الاتصال</span></Link><Link href="/settings"><Settings/><b>تخصيص LELO</b><span>المظهر والخصوصية والإشعارات</span></Link></section>
  </LeloShell>;
}

export function LeloChatsPage() {
  const [items,setItems] = useState<Array<{id:string;title:string;last:string;time:string;type:string}>>([]);
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(true);
  const router=useRouter();
  const [friends,setFriends]=useState<Array<{id:string;name:string}>>([]);
  const [showGroup,setShowGroup]=useState(false);
  const [groupName,setGroupName]=useState("");
  const [selected,setSelected]=useState<string[]>([]);
  const [groupBusy,setGroupBusy]=useState(false);
  const [groupError,setGroupError]=useState("");
  useEffect(()=>{const client=getSupabase();let alive=true;void(async()=>{
    if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;
    const {data:members}=await client.from("conversation_members").select("conversation_id").eq("user_id",session.user.id).is("archived_at",null);
    const ids=(members||[]).map(x=>x.conversation_id);
    if(!ids.length){if(alive){setItems([]);setLoading(false)}return;}
    const {data:conversations}=await client.from("conversations").select("id,title,conversation_type,updated_at").in("id",ids);
    const rows=await Promise.all((conversations||[]).map(async conversation=>{
      let title=conversation.title||(conversation.conversation_type==="group"?"مجموعة":"محادثة فردية");
      if(!conversation.title&&conversation.conversation_type==="direct"){const {data:member}=await client.from("conversation_members").select("user_id").eq("conversation_id",conversation.id).neq("user_id",session.user.id).limit(1).maybeSingle();if(member){const {data:person}=await client.from("member_directory").select("full_name,username").eq("id",member.user_id).maybeSingle();title=person?.full_name||person?.username||title;}}
      const {data:message}=await client.from("messages").select("body,created_at").eq("conversation_id",conversation.id).is("deleted_at",null).order("created_at",{ascending:false}).limit(1).maybeSingle();
      return {id:conversation.id,title,last:message?.body||"ابدأ المحادثة الآن",time:message?.created_at?new Date(message.created_at).toLocaleString("ar-EG",{dateStyle:"short",timeStyle:"short"}):"",type:conversation.conversation_type,sortAt:message?.created_at||conversation.updated_at};
    }));
    rows.sort((a,b)=>new Date(b.sortAt).getTime()-new Date(a.sortAt).getTime());
    if(alive){setItems(rows);setLoading(false);}
  })();return()=>{alive=false}},[]);
  useEffect(()=>{const client=getSupabase();let alive=true;void(async()=>{
    if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;
    const {data:requests}=await client.from("friend_requests").select("sender_id,receiver_id").eq("status","accepted").or("sender_id.eq."+session.user.id+",receiver_id.eq."+session.user.id);
    const ids=[...new Set((requests||[]).map(row=>row.sender_id===session.user.id?row.receiver_id:row.sender_id))];
    if(!ids.length)return;
    const {data:people}=await client.from("member_directory").select("id,full_name,username").in("id",ids);
    if(alive)setFriends((people||[]).map(person=>({id:person.id,name:person.full_name||person.username||"صديق"})));
  })();return()=>{alive=false}},[]);
  async function createGroup(){
    const client=getSupabase();if(!client)return;const title=groupName.trim();
    if(title.length<2||!selected.length){setGroupError("اكتب اسم المجموعة واختر صديقًا واحدًا على الأقل.");return;}
    setGroupBusy(true);setGroupError("");
    const {data:{session}}=await client.auth.getSession();if(!session){setGroupBusy(false);return;}
    const {data:created,error}=await client.from("conversations").insert({conversation_type:"group",title,created_by:session.user.id}).select("id").single();
    if(error||!created){setGroupError("تعذر إنشاء المجموعة.");setGroupBusy(false);return;}
    const {error:membersError}=await client.from("conversation_members").insert([session.user.id,...selected].map(user_id=>({conversation_id:created.id,user_id,member_role:user_id===session.user.id?"owner":"member"})));
    if(membersError){setGroupError("تم إنشاء المجموعة لكن تعذرت إضافة الأعضاء. راجع صلاحيات العضوية.");setGroupBusy(false);return;}
    setGroupBusy(false);setShowGroup(false);setGroupName("");setSelected([]);router.push("/chat/"+created.id);
  }
  const visible=items.filter(item=>item.title.toLowerCase().includes(query.toLowerCase())||item.last.toLowerCase().includes(query.toLowerCase()));
  return <LeloShell title="المحادثات" subtitle="محادثاتك الفردية والجماعية في مساحة مستقلة.">
    <div className="v2-toolbar"><label className="v2-search"><Search size={18}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="ابحث في المحادثات"/></label><div className="v2-chat-actions"><Link href="/contacts" className="v2-primary"><Plus size={17}/> محادثة جديدة</Link><button className="v2-secondary" onClick={()=>setShowGroup(true)}>إنشاء مجموعة</button></div></div>
    <section className="v2-panel v2-chat-list"><div className="v2-panel-head"><div><span className="v2-eyebrow">INBOX</span><h2>كل الرسائل</h2></div><span className="v2-count">{items.length} محادثة</span></div>
      {loading?<div className="v2-empty">جارٍ تحميل المحادثات...</div>:visible.length?visible.map(row=><Link href={"/chat/"+row.id} className="v2-chat-row" key={row.id}><span className="v2-chat-avatar">{row.title.slice(0,1)}</span><span className="v2-chat-copy"><b>{row.title}</b><small>{row.last}</small></span><span className="v2-chat-meta"><small>{row.type==="group"?"مجموعة":"فردية"}</small><time>{row.time}</time></span><ArrowLeft size={17}/></Link>):<div className="v2-empty"><MessageCircle size={28}/><b>{query?"لا توجد نتائج مطابقة":"لا توجد محادثات بعد"}</b><span>ابدأ محادثة جديدة من جهات الاتصال.</span><Link href="/contacts" className="v2-secondary">استكشاف الأعضاء</Link></div>}
    </section>
    {showGroup&&<div className="v2-modal-backdrop" onClick={()=>setShowGroup(false)}><section className="v2-modal" onClick={event=>event.stopPropagation()}><div className="v2-panel-head"><h2>إنشاء مجموعة</h2><button className="v2-secondary" onClick={()=>setShowGroup(false)}>إغلاق</button></div><input value={groupName} onChange={event=>setGroupName(event.target.value)} placeholder="اسم المجموعة"/><div className="v2-friend-select">{friends.map(friend=><label key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={event=>setSelected(old=>event.target.checked?[...old,friend.id]:old.filter(id=>id!==friend.id))}/><span>{friend.name}</span></label>)}{!friends.length&&<small>لا يوجد أصدقاء مقبولون بعد.</small>}</div>{groupError&&<div className="v2-notice">{groupError}</div>}<button className="v2-primary" onClick={()=>void createGroup()} disabled={groupBusy}>{groupBusy?"جارٍ الإنشاء...":"إنشاء المجموعة"}</button></section></div>}
  </LeloShell>;
}

export function LeloSettingsPage() {
  const [prefs,setPrefs]=useState({notifications:true,online:true,readReceipts:true,wallpaper:"aurora"});
  const [privateProfile,setPrivateProfile]=useState(false);
  const [saved,setSaved]=useState("");
  useEffect(()=>{try{const saved={...prefs,...JSON.parse(localStorage.getItem("lelo.v2.preferences")||"{}")};setPrefs(saved);document.documentElement.dataset.leloWallpaper=saved.wallpaper;setPrivateProfile(JSON.parse(localStorage.getItem("lelo.privacy")||"{}").privateProfile===true)}catch{};const client=getSupabase();void(async()=>{if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;const {data}=await client.from("profiles").select("is_private").eq("id",session.user.id).maybeSingle();if(data)setPrivateProfile(Boolean(data.is_private));})();},[]);
  function toggle(key:"notifications"|"online"|"readReceipts"){const next={...prefs,[key]:!prefs[key]};setPrefs(next);localStorage.setItem("lelo.v2.preferences",JSON.stringify(next));if(key==="online"){localStorage.setItem("lelo.privacy",JSON.stringify({...JSON.parse(localStorage.getItem("lelo.privacy")||"{}"),showOnline:next.online}))}setSaved("تم حفظ الإعداد على هذا الجهاز.");}
  async function changePrivacy(value:boolean){const client=getSupabase();if(!client){setSaved("قاعدة البيانات غير متاحة.");return;}const {data:{session}}=await client.auth.getSession();if(!session)return;const {error}=await client.from("profiles").update({is_private:value}).eq("id",session.user.id);if(error){setSaved("تعذر تحديث خصوصية الحساب. راجع اتصال قاعدة البيانات.");return;}setPrivateProfile(value);localStorage.setItem("lelo.privacy",JSON.stringify({...JSON.parse(localStorage.getItem("lelo.privacy")||"{}"),privateProfile:value}));setSaved("تم تحديث خصوصية الحساب على الخادم.");}
  return <LeloShell title="الإعدادات" subtitle="تحكم في حسابك وخصوصيتك وتجربة استخدام LELO.">
    {saved&&<div className="v2-notice">{saved}</div>}
    <div className="v2-settings-grid">
      <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">ACCOUNT</span><h2>الحساب</h2></div><UserRound/></div><Link href="/profile" className="v2-setting-row"><UserRound/><span><b>الملف الشخصي</b><small>الاسم والصورة وبيانات الحساب</small></span><ArrowLeft/></Link><Link href="/privacy" className="v2-setting-row"><ShieldCheck/><span><b>الخصوصية والأمان</b><small>إعدادات ظهور الحساب</small></span><ArrowLeft/></Link><Link href="/devices" className="v2-setting-row"><Smartphone/><span><b>الأجهزة والجلسات</b><small>معلومات الجهاز الحالي وإدارة تسجيل الخروج</small></span><ArrowLeft/></Link></section>
      <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">PREFERENCES</span><h2>التفضيلات</h2></div><Palette/></div>
        <button className="v2-setting-row" onClick={()=>toggle("notifications")}><Bell/><span><b>الإشعارات داخل التطبيق</b><small>إظهار التنبيهات أثناء استخدام LELO</small></span><i className={prefs.notifications?"v2-toggle on":"v2-toggle"}/></button>
        <button className="v2-setting-row" onClick={()=>toggle("online")}><Eye/><span><b>إظهار حالة الاتصال</b><small>السماح للأصدقاء برؤية أنك متصل</small></span><i className={prefs.online?"v2-toggle on":"v2-toggle"}/></button>
        <button className="v2-setting-row" onClick={()=>toggle("readReceipts")}><EyeOff/><span><b>مؤشرات قراءة الرسائل</b><small>تفضيل محلي لحين ربطه بنظام الرسائل</small></span><i className={prefs.readReceipts?"v2-toggle on":"v2-toggle"}/></button>
        <button className="v2-setting-row" onClick={()=>void changePrivacy(!privateProfile)}><LockKeyhole/><span><b>الحساب الخاص</b><small>تحديث خصوصية الحساب في قاعدة البيانات</small></span><i className={privateProfile?"v2-toggle on":"v2-toggle"}/></button>
      </section>
      <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">APPEARANCE</span><h2>المظهر</h2></div><Moon/></div><div className="v2-wallpapers">{[["aurora","الشفق"],["ocean","المحيط"],["violet","بنفسجي"],["midnight","منتصف الليل"]].map(([id,label])=><button key={id} className={prefs.wallpaper===id?"selected":""} onClick={()=>{const next={...prefs,wallpaper:id};setPrefs(next);localStorage.setItem("lelo.v2.preferences",JSON.stringify(next));document.documentElement.dataset.leloWallpaper=id;setSaved("تم حفظ الخلفية على هذا الجهاز.");}}><span className={"wallpaper "+id}/>{label}</button>)}</div></section>
    </div>
  </LeloShell>;
}

export function LeloCallsPage() {
  return <LeloShell title="المكالمات" subtitle="سجل المكالمات وإعدادات الاتصال.">
    <section className="v2-call-hero"><div><span className="v2-eyebrow">VOICE & VIDEO</span><h2>المكالمات الصوتية والمرئية</h2><p>واجهة المكالمات جاهزة كقسم مستقل، لكن لا يوجد حاليًا مزود اتصال أو خدمة WebRTC مرتبطة بالمشروع. لن أعرض زر اتصال يوهمك أنه يعمل قبل ربط الإشارة والصوت والفيديو واختبارها بين حسابين.</p></div><div className="v2-call-icon"><Phone size={40}/><Video size={28}/></div></section>
    <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">CALL HISTORY</span><h2>سجل المكالمات</h2></div></div><div className="v2-empty"><Phone size={27}/><b>لا يوجد سجل مكالمات متاح</b><span>قاعدة البيانات الحالية لا تحتوي جدول سجل مكالمات خاصًا بـ LELO.</span></div></section>
  </LeloShell>;
}

export function LeloContactsPage() {
  const router=useRouter();
  const [query,setQuery]=useState("");
  const [results,setResults]=useState<Array<{id:string;full_name:string;username:string;avatar_path?:string}>>([]);
  const [busy,setBusy]=useState(false);
  const [syncBusy,setSyncBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function search(){
    const client=getSupabase();if(!client||query.trim().length<3){setMessage("اكتب 3 أحرف على الأقل للبحث.");return;}
    setBusy(true);setMessage("");const {data:{session}}=await client.auth.getSession();if(!session){setBusy(false);return;}
    const {data,error}=await client.from("member_directory").select("id,full_name,username,avatar_path").eq("is_private",false).ilike("username","%"+query.trim()+"%").neq("id",session.user.id).limit(20);
    if(error)setMessage("تعذر البحث في دليل الأعضاء. تحقق من صلاحيات قاعدة البيانات.");else setResults(data||[]);setBusy(false);
  }
  async function syncPhoneContacts(){
    const client=getSupabase();if(!client){setMessage("قاعدة البيانات غير متاحة.");return;}
    const {data:{session}}=await client.auth.getSession();if(!session){setMessage("سجّل الدخول أولًا.");return;}
    const contactsApi=(navigator as unknown as {contacts?:{select:(properties:string[],options:{multiple:boolean})=>Promise<Array<{name?:string[];tel?:string[]}>>}}).contacts;
    if(!contactsApi){setMessage("اختيار جهات الهاتف غير مدعوم في هذا المتصفح. استخدم البحث باسم المستخدم.");return;}
    setSyncBusy(true);setMessage("");
    try{
      const selected=await contactsApi.select(["name","tel"],{multiple:true});
      const entries=selected.flatMap(contact=>(contact.tel||[]).map(phone=>({phone,name:contact.name?.[0]||""})));
      if(!entries.length){setMessage("لم يتم اختيار أرقام للمزامنة.");return;}
      const {data,error}=await client.functions.invoke("lelo-directory",{body:{phones:entries.map(entry=>entry.phone)}});
      if(error||data?.error){setMessage(data?.error||"تعذرت مزامنة جهات الهاتف.");return;}
      const matches=(data?.matches||[]) as Array<{id:string;full_name?:string;username?:string}>;
      for(const person of matches){const matched=entries.find(entry=>entry.phone.replace(/\D/g,"").endsWith((person as {phone?:string}).phone?.replace(/\D/g,"").slice(-10)||""));await client.from("lames_contacts").upsert({owner_id:session.user.id,contact_user_id:person.id,display_name:matched?.name||person.full_name||person.username||"جهة اتصال"});}
      setResults(matches as typeof results);setMessage(matches.length?"تمت مزامنة "+matches.length+" حسابًا من جهات هاتفك.":"لم نعثر على حسابات LELO ضمن الأرقام المختارة.");
    }catch{setMessage("تم إلغاء اختيار جهات الاتصال أو تعذرت المزامنة.");}finally{setSyncBusy(false);}
  }
  async function add(person:{id:string;full_name:string;username:string}){
    const client=getSupabase();if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;
    setBusy(true);setMessage("");
    const {data:existing}=await client.from("friend_requests").select("id,sender_id,receiver_id,status").or("and(sender_id.eq."+session.user.id+",receiver_id.eq."+person.id+"),and(sender_id.eq."+person.id+",receiver_id.eq."+session.user.id+")").order("created_at",{ascending:false}).limit(1).maybeSingle();
    let accepted=existing?.status==="accepted";
    if(existing?.status==="pending"&&existing.receiver_id===session.user.id){
      const {error}=await client.from("friend_requests").update({status:"accepted",updated_at:new Date().toISOString()}).eq("id",existing.id).eq("receiver_id",session.user.id);
      accepted=!error;
    }
    if(!accepted&&!existing){
      const {error}=await client.from("friend_requests").insert({sender_id:session.user.id,receiver_id:person.id,status:"pending"});
      if(error){setMessage("تعذر إرسال طلب الصداقة؛ قد يكون هناك طلب سابق.");setBusy(false);return;}
      setMessage("تم إرسال طلب الصداقة. ستتمكن من بدء المحادثة بعد الموافقة.");setBusy(false);return;
    }
    if(!accepted&&existing?.status==="pending"){setMessage("طلب الصداقة مُرسل بالفعل، بانتظار الموافقة.");setBusy(false);return;}
    const pair=[session.user.id,person.id].sort();const directKey=pair.join(":");
    let {data:conversation}=await client.from("conversations").select("id").eq("direct_key",directKey).maybeSingle();
    if(!conversation){
      const {data:created,error:createError}=await client.from("conversations").insert({conversation_type:"direct",created_by:session.user.id,direct_key:directKey}).select("id").single();
      if(createError||!created){setMessage("تم قبول الصداقة لكن تعذر إنشاء المحادثة.");setBusy(false);return;}
      const {error:memberError}=await client.from("conversation_members").insert(pair.map(user_id=>({conversation_id:created.id,user_id,member_role:"member"})));
      if(memberError){setMessage("تم إنشاء المحادثة لكن تعذرت إضافة أحد الطرفين. حاول مرة أخرى.");setBusy(false);return;}
      conversation=created;
    }
    await client.from("lames_contacts").upsert({owner_id:session.user.id,contact_user_id:person.id,display_name:person.full_name||person.username});
    setBusy(false);router.push("/chat/"+conversation.id);
  }
  return <LeloShell title="جهات الاتصال" subtitle="ابحث عن أعضاء LELO وأرسل طلبات التواصل أو افتح محادثة مع أصدقائك.">
    <section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">DISCOVER PEOPLE</span><h2>اعثر على أصدقائك</h2></div><Users/></div><div className="v2-toolbar"><button className="v2-secondary" onClick={()=>void syncPhoneContacts()} disabled={syncBusy}>{syncBusy?"جارٍ المزامنة...":"مزامنة جهات الهاتف"}</button><label className="v2-search"><Search size={18}/><input value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")void search()}} placeholder="اسم المستخدم (3 أحرف أو أكثر)"/></label><button className="v2-primary" onClick={()=>void search()} disabled={busy}>{busy?"جارٍ البحث...":"بحث"}</button></div>{message&&<p className="v2-notice">{message}</p>}{results.map(person=><div className="v2-chat-row" key={person.id}><span className="v2-chat-avatar">{person.full_name?.slice(0,1)||"L"}</span><span className="v2-chat-copy"><b>{person.full_name}</b><small>@{person.username}</small></span><button className="v2-secondary" onClick={()=>void add(person)} disabled={busy}>إضافة / مراسلة</button></div>)}{!results.length&&<div className="v2-empty"><Users size={27}/><b>ابحث عن شخص بالاسم المستخدم</b><span>لن نعرض الحسابات الخاصة في نتائج البحث العامة.</span></div>}</section>
  </LeloShell>;
}

export function LeloStatusPage() {
  const [stories,setStories]=useState<Array<{id:string;caption:string|null;media_type:string;url:string;name:string}>>([]);
  const [showComposer,setShowComposer]=useState(false);const [storyText,setStoryText]=useState("");const [caption,setCaption]=useState("");const [visibility,setVisibility]=useState<"everyone"|"contacts">("everyone");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const fileRef=useRef<HTMLInputElement>(null);
  async function load(){const client=getSupabase();if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;const {data}=await client.from("lames_stories").select("id,user_id,media_path,media_type,caption,created_at,expires_at").gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(50);const rows=await Promise.all((data||[]).map(async s=>{const {data:p}=await client.from("member_directory").select("full_name,username").eq("id",s.user_id).maybeSingle();const {data:u}=await client.storage.from("lames-stories").createSignedUrl(s.media_path,1800);return{id:s.id,caption:s.caption,media_type:s.media_type,url:u?.signedUrl||"",name:p?.full_name||p?.username||"عضو LELO"}}));setStories(rows.filter(x=>x.url));}
  useEffect(()=>{void load()},[]);
  async function publish(file?:File){const client=getSupabase();if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;setBusy(true);setMessage("");try{let upload=file;if(!upload&&storyText.trim()){const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("تعذر تجهيز الحالة النصية.");const gradient=ctx.createLinearGradient(0,0,1080,1350);gradient.addColorStop(0,"#173c4b");gradient.addColorStop(1,"#201b45");ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);ctx.direction="rtl";ctx.textAlign="center";ctx.fillStyle="#a5f2e4";ctx.font="bold 48px sans-serif";ctx.fillText("LELO CHAT",540,350);ctx.fillStyle="#fff";ctx.font="bold 58px sans-serif";const words=storyText.trim().split(/\s+/);let line="";let y=650;for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>850&&line){ctx.fillText(line,540,y);y+=90;line=word}else line=next;}if(line)ctx.fillText(line,540,y);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw new Error("تعذر تجهيز الصورة.");upload=new File([blob],"lelo-story.png",{type:"image/png"});}
      if(!upload)throw new Error("اكتب حالة أو اختر صورة أو فيديو.");if(upload.size>100*1024*1024)throw new Error("الحد الأقصى 100 ميجابايت.");if(!upload.type.startsWith("image/")&&!upload.type.startsWith("video/"))throw new Error("اختر صورة أو فيديو.");const mediaType=upload.type.startsWith("video/")?"video":"image";const path=session.user.id+"/"+crypto.randomUUID()+"_"+upload.name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,70);const {error:uploadError}=await client.storage.from("lames-stories").upload(path,upload,{contentType:upload.type});if(uploadError)throw new Error("تعذر رفع الحالة إلى مساحة التخزين.");const {error:insertError}=await client.from("lames_stories").insert({user_id:session.user.id,media_path:path,media_type:mediaType,caption:caption.trim()||null,visibility});if(insertError){await client.storage.from("lames-stories").remove([path]);throw new Error("تعذر حفظ الحالة في قاعدة البيانات.");}setStoryText("");setCaption("");setShowComposer(false);setMessage("تم نشر الحالة.");await load();
    }catch(e){setMessage(e instanceof Error?e.message:"تعذر نشر الحالة.");}finally{setBusy(false);}}
  return <LeloShell title="الحالات" subtitle="لحظات الأصدقاء التي ما زالت متاحة."><section className="v2-panel"><div className="v2-panel-head"><div><span className="v2-eyebrow">STORIES</span><h2>الحالات الحديثة</h2></div><button className="v2-primary" onClick={()=>setShowComposer(true)}><Plus size={16}/> إنشاء حالة</button></div>{message&&<div className="v2-notice">{message}</div>}{stories.length?<div className="v2-story-grid">{stories.map(s=><article key={s.id} className="v2-story">{s.media_type==="video"?<video src={s.url} controls playsInline/>:<img src={s.url} alt={s.name}/>}<b>{s.name}</b>{s.caption&&<small>{s.caption}</small>}</article>)}</div>:<div className="v2-empty"><RadioTower size={27}/><b>لا توجد حالات نشطة</b><span>انشر أول حالة أو انتظر تحديثات أصدقائك.</span></div>}</section>
    {showComposer&&<div className="v2-modal-backdrop" onClick={()=>setShowComposer(false)}><section className="v2-modal" onClick={e=>e.stopPropagation()}><div className="v2-panel-head"><h2>إنشاء حالة</h2><button className="v2-secondary" onClick={()=>setShowComposer(false)}>إغلاق</button></div><textarea value={storyText} onChange={e=>setStoryText(e.target.value)} rows={4} placeholder="اكتب حالة نصية أو اختر صورة أو فيديو..."/><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="تعليق اختياري"/><select value={visibility} onChange={e=>setVisibility(e.target.value as "everyone"|"contacts")}><option value="everyone">كل الأعضاء</option><option value="contacts">المتابعون المتبادلون</option></select><input ref={fileRef} type="file" hidden accept="image/*,video/*" onChange={e=>{const file=e.target.files?.[0];if(file)void publish(file);e.target.value=""}}/><div className="v2-actions"><button className="v2-secondary" onClick={()=>fileRef.current?.click()} disabled={busy}>اختيار صورة أو فيديو</button><button className="v2-primary" onClick={()=>void publish()} disabled={busy}>{busy?"جارٍ النشر...":"نشر الحالة"}</button></div></section></div>}
  </LeloShell>;
}

export function LeloNotificationsPage() {
  const router=useRouter();
  const [items,setItems]=useState<Array<{id:string;title:string;body:string;created_at:string;is_read:boolean;target_type?:string|null;target_id?:string|null;target_route?:string|null}>>([]);
  useEffect(()=>{const client=getSupabase();let alive=true;void(async()=>{if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session)return;const {data}=await client.from("notifications").select("id,title,body,created_at,is_read,target_type,target_id,target_route").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(60);if(alive)setItems(data||[])})();return()=>{alive=false}},[]);
  async function mark(item:typeof items[number]){const client=getSupabase();if(!client)return;if(!item.is_read)await client.from("notifications").update({is_read:true,read_at:new Date().toISOString()}).eq("id",item.id);setItems(old=>old.map(x=>x.id===item.id?{...x,is_read:true}:x));if(item.target_type==="conversation"&&item.target_id)router.push("/chat/"+item.target_id);else if(item.target_type==="friend_request"||item.target_route?.includes("member"))router.push("/contacts");}
  return <LeloShell title="الإشعارات" subtitle="تابع التنبيهات والتحديثات المرتبطة بحسابك."><section className="v2-panel">{items.length?items.map(n=><button key={n.id} className="v2-notification" onClick={()=>void mark(n)}><span className={n.is_read?"":"unread"}/><span><b>{n.title}</b><small>{n.body}</small><time>{new Date(n.created_at).toLocaleString("ar-EG")}</time></span></button>):<div className="v2-empty"><Bell size={27}/><b>لا توجد إشعارات</b><span>ستظهر التحديثات الجديدة هنا.</span></div>}</section></LeloShell>;
}

export function LeloDevicesPage() {
  const [device,setDevice]=useState("جهازك الحالي");
  useEffect(()=>{setDevice(/Android/i.test(navigator.userAgent)?"هاتف أو جهاز Android الحالي":/iPhone|iPad/i.test(navigator.userAgent)?"جهاز Apple الحالي":"المتصفح الحالي")},[]);
  return <LeloShell title="الأجهزة والجلسات" subtitle="معلومات الجلسة التي تستخدمها الآن."><section className="v2-panel"><div className="v2-setting-row"><Smartphone/><span><b>{device}</b><small>الجلسة الحالية · يتم الاحتفاظ بها حتى تسجيل الخروج</small></span><i className="v2-current-device">نشطة</i></div><div className="v2-notice">لا توفر قاعدة البيانات الحالية سجلًا مستقلًا للأجهزة والجلسات المرتبطة، لذلك لا يمكن عرض أجهزة أخرى أو إنهاء جلسة بعينها من هذه الشاشة بعد.</div></section></LeloShell>;
}


export function LeloConversationPage({ conversationId }: { conversationId: string }) {
  const [profileId,setProfileId]=useState(""); const [title,setTitle]=useState("محادثة"); const [messages,setMessages]=useState<Array<{id:string;sender_id:string;body:string;created_at:string;client_message_id?:string|null}>>([]);
  const [draft,setDraft]=useState(""); const [online,setOnline]=useState(true); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  useEffect(()=>{const client=getSupabase();let alive=true;let channel:ReturnType<NonNullable<typeof client>["channel"]>|null=null;const on=()=>{setOnline(true);},off=()=>setOnline(false);window.addEventListener("online",on);window.addEventListener("offline",off);setOnline(navigator.onLine);
    void(async()=>{if(!client)return;const {data:{session}}=await client.auth.getSession();if(!session){return;}if(!alive)return;setProfileId(session.user.id);
      const {data:conversation,error:conversationError}=await client.from("conversations").select("id,title,conversation_type").eq("id",conversationId).maybeSingle();if(conversationError||!conversation){if(alive)setError("المحادثة غير متاحة أو ليس لديك صلاحية لفتحها.");return;}
      let display=conversation.title||"محادثة فردية";if(conversation.conversation_type==="direct"){const {data:members}=await client.from("conversation_members").select("user_id").eq("conversation_id",conversationId).neq("user_id",session.user.id).limit(1);const other=members?.[0]?.user_id;if(other){const {data:p}=await client.from("member_directory").select("full_name,username").eq("id",other).maybeSingle();display=p?.full_name||p?.username||display;}}
      if(alive)setTitle(display);
      const load=async()=>{const {data}=await client.from("messages").select("id,sender_id,body,created_at,client_message_id").eq("conversation_id",conversationId).is("deleted_at",null).order("created_at",{ascending:true}).limit(150);const queued=readLocalMessages().filter(x=>x.conversationId===conversationId&&x.status==="queued").map(x=>({id:x.id,sender_id:x.senderId,body:x.body,created_at:x.createdAt,client_message_id:x.id}));if(alive){const remote=(data||[]) as typeof messages;setMessages([...remote,...queued.filter(q=>!remote.some(r=>r.id===q.id||r.client_message_id===q.id))].sort((a,b)=>a.created_at.localeCompare(b.created_at)));}};
      await load();channel=client.channel("lelo-v2-conversation-"+conversationId).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+conversationId},payload=>{const row=payload.new as typeof messages[number];if(alive)setMessages(current=>current.some(x=>x.id===row.id||x.client_message_id===row.client_message_id)?current:[...current,row]);}).subscribe();
    })();
    return()=>{alive=false;window.removeEventListener("online",on);window.removeEventListener("offline",off);if(channel&&client)void client.removeChannel(channel)};
  },[conversationId]);
  useEffect(()=>{if(!online||!profileId)return;const client=getSupabase();if(!client)return;void(async()=>{const queued=readLocalMessages().filter(x=>x.conversationId===conversationId&&x.senderId===profileId&&x.status==="queued");for(const item of queued){const {error}=await client.from("messages").insert({conversation_id:conversationId,sender_id:profileId,body:item.body,message_type:item.messageType||"text",client_message_id:item.id});if(!error||error.code==="23505"){updateLocalMessage(item.id,{status:"sent"});setMessages(old=>old.map(row=>row.id===item.id?{...row,client_message_id:item.id}:row));}}})();},[online,profileId,conversationId]);
  async function send(){
    const body=draft.trim();if(!body||!profileId||busy)return;const client=getSupabase();if(!client)return;
    setBusy(true);setError("");setDraft("");
    const localId=crypto.randomUUID();const now=new Date().toISOString();
    const local:LocalMessage={id:localId,conversationId,senderId:profileId,body,createdAt:now,status:"queued",messageType:"text"};
    saveLocalMessage(local);setMessages(old=>[...old,{id:localId,sender_id:profileId,body,created_at:now,client_message_id:localId}]);
    if(!navigator.onLine){setError("تم حفظ الرسالة على هذا الجهاز، وستتم مزامنتها عند عودة الاتصال.");setBusy(false);return;}
    const {error:sendError}=await client.from("messages").insert({conversation_id:conversationId,sender_id:profileId,body,message_type:"text",client_message_id:localId});
    if(!sendError||sendError.code==="23505"){updateLocalMessage(localId,{status:"sent"});}
    else{setError("تعذر إرسال الرسالة الآن. تم الاحتفاظ بها محليًا وستتم إعادة المحاولة عند عودة الاتصال.");}
    setBusy(false);
  }
  return <LeloShell title={title} subtitle={online?"محادثة مباشرة · مزامنة الخادم":"غير متصل · الرسائل الجديدة لن تُرسل حتى عودة الاتصال."}>
    <section className="v2-panel v2-conversation"><div className="v2-conversation-head"><Link href="/chats" className="v2-secondary">رجوع للمحادثات</Link><span className={online?"v2-online":"v2-offline"}>{online?"متصل":"غير متصل"}</span></div>
      <div className="v2-message-list">{messages.map(m=><div key={m.id} className={m.sender_id===profileId?"v2-message own":"v2-message"}><p>{m.body}</p><time>{new Date(m.created_at).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"})}</time></div>)}{!messages.length&&<div className="v2-empty"><MessageCircle size={25}/><b>ابدأ المحادثة</b><span>اكتب أول رسالة بينك وبين الطرف الآخر.</span></div>}</div>
      {error&&<div className="v2-notice">{error}</div>}<div className="v2-compose"><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")void send()}} placeholder="اكتب رسالة..." /><button className="v2-primary" onClick={()=>void send()} disabled={!draft.trim()||busy}>{busy?"إرسال...":"إرسال"}</button></div>
    </section>
  </LeloShell>;
}


export function LeloAIPage() {
 const [prompt,setPrompt]=useState("");const [answer,setAnswer]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function ask(){const question=prompt.trim();if(!question||busy)return;setBusy(true);setError("");setAnswer("");try{const client=getSupabase();if(!client)throw new Error("قاعدة البيانات غير متاحة.");const {data:{session}}=await client.auth.getSession();if(!session?.access_token)throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة أخرى.");const response=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({prompt:question})});const data=await response.json();if(!response.ok)throw new Error(data.error||"تعذر الحصول على رد الآن.");setAnswer(data.answer||data.text||"لم يصل رد من الخدمة.");}catch(e){setError(e instanceof Error?e.message:"تعذر الاتصال بمساعد LELO AI.");}finally{setBusy(false);}}
 return <LeloShell title="LELO AI" subtitle="مساعدك الذكي داخل مساحة LELO."><section className="v2-ai-hero"><span className="v2-ai-orb"><Sparkles size={34}/></span><span className="v2-eyebrow">YOUR SMART ASSISTANT</span><h2>اسأل، اكتب، وتعلّم.</h2><p>اكتب سؤالك وسأحاول مساعدتك من خلال خدمة الذكاء الاصطناعي المرتبطة بالخادم.</p></section><section className="v2-panel"><div className="v2-ai-suggestions">{["ساعدني أكتب رسالة واضحة","اشرح لي موضوعًا بطريقة بسيطة","اقترح خطة لتنظيم يومي"].map(x=><button key={x} className="v2-secondary" onClick={()=>setPrompt(x)}>{x}</button>)}</div><label className="v2-ai-input"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="اكتب سؤالك هنا..." rows={4}/></label><button className="v2-primary" onClick={()=>void ask()} disabled={busy||!prompt.trim()}>{busy?"جارٍ التفكير...":"إرسال السؤال"} <Sparkles size={16}/></button>{error&&<div className="v2-notice">{error}</div>}{answer&&<div className="v2-ai-answer"><b>رد LELO AI</b><p>{answer}</p></div>}</section></LeloShell>;
}
