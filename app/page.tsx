"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowLeft, Award, Bell, CalendarDays, ChevronLeft, CircleHelp, Coins, Crown, Gamepad2, Gift, Globe2, Home, Layers3, Menu, Play, Search, Settings, Shield, ShoppingBag, Swords, Trophy, Users, Wallet, X, Zap } from "lucide-react";

const nav = [
  { id: "home", label: "الرئيسية", icon: Home },
  { id: "events", label: "الأحداث", icon: CalendarDays },
  { id: "play", label: "العب الآن", icon: Gamepad2 },
  { id: "club", label: "فريقي", icon: Shield },
  { id: "players", label: "اللاعبون", icon: Users },
  { id: "market", label: "سوق الانتقالات", icon: ShoppingBag },
  { id: "competitions", label: "البطولات", icon: Trophy },
  { id: "store", label: "المتجر", icon: Wallet }
];

const players = [
  { name: "المهاجم الذهبي", pos: "ST", rating: 92, country: "BR", color: "gold", stats: "سرعة 94 · تسديد 93" },
  { name: "صانع الألعاب", pos: "CAM", rating: 90, country: "FR", color: "blue", stats: "تمرير 95 · رؤية 92" },
  { name: "قلب الدفاع", pos: "CB", rating: 89, country: "NL", color: "purple", stats: "دفاع 91 · قوة 90" },
  { name: "الجناح السريع", pos: "RW", rating: 91, country: "PT", color: "red", stats: "سرعة 96 · مراوغة 92" }
];

export default function HomePage() {
  const [active, setActive] = useState("home");
  const [splash, setSplash] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [orientationHint, setOrientationHint] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSplash(false), 1800);
    const check = () => setOrientationHint(window.innerHeight > window.innerWidth);
    check();
    window.addEventListener("resize", check);
    return () => { window.clearTimeout(t); window.removeEventListener("resize", check); };
  }, []);

  async function enterGame() {
    try {
      if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> };
      if (orientation.lock) await orientation.lock("landscape");
    } catch { /* Orientation locking is browser- and device-dependent. */ }
    setActive("play");
  }

  if (splash) return <main className="splash">
    <div className="splash-glow" />
    <div className="splash-content">
      <div className="brand-mark">CR<span>7</span></div>
      <div className="splash-kicker">THE NEXT GENERATION OF FOOTBALL</div>
      <h1>اصنع <em>أسطورتك</em></h1>
      <p>عالم كرة القدم يبدأ من هنا</p>
      <div className="loader"><i /></div>
      <small>جاري تجهيز الملعب...</small>
    </div>
    <div className="splash-bottom">FOOTBALL UNIVERSE <span>•</span> EST. 2026</div>
  </main>;

  return <main className="app-shell">
    {orientationHint && <div className="rotate-note"><div><Layers3 size={30}/><b>اقلب جهازك للوضع الأفقي</b><span>لتجربة لعب أفضل، أدر الهاتف بالعرض.</span></div></div>}
    <header className="topbar">
      <button className="icon-btn mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="القائمة">{menuOpen ? <X/> : <Menu/>}</button>
      <div className="brand"><span className="brand-mini">CR7</span><div><b>CR7</b><small>FOOTBALL UNIVERSE</small></div></div>
      <div className="top-search"><Search size={17}/><span>ابحث عن لاعب أو فريق أو حدث...</span><kbd>⌘ K</kbd></div>
      <div className="top-actions">
        <button className="currency"><Coins size={16}/><b>25,000</b><span>+</span></button>
        <button className="currency gem"><Zap size={16}/><b>2,500</b><span>+</span></button>
        <button className="icon-btn" aria-label="الإشعارات"><Bell size={19}/><i/></button>
        <div className="profile"><div className="avatar">CR</div><div><b>لاعب جديد</b><small>المستوى 01</small></div><ChevronLeft size={15}/></div>
      </div>
    </header>

    <div className="layout">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="side-caption">القائمة الرئيسية</div>
        {nav.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? "selected" : ""}`} onClick={() => { setActive(item.id); setMenuOpen(false); }}>
          <Icon size={18}/><span>{item.label}</span>{item.id === "events" && <i className="nav-dot"/>}
        </button>; })}
        <div className="side-caption second">مسيرتك</div>
        <button className="nav-item" onClick={() => setActive("profile")}><Award size={18}/><span>ملفي وإنجازاتي</span></button>
        <button className="nav-item" onClick={() => setActive("settings")}><Settings size={18}/><span>الإعدادات</span></button>
        <div className="sidebar-bottom"><div className="season-card"><Crown size={20}/><b>الموسم الأول</b><span>رحلتك نحو القمة تبدأ الآن</span><div className="season-progress"><i/></div><small>المستوى 1 من 100</small></div><div className="online"><i/> جميع الأنظمة تعمل</div></div>
      </aside>

      <section className="main-content">
        <div className="welcome-row"><div><div className="eyebrow"><span/> الموسم الأول · 2026 / 2027</div><h1>{nav.find(n => n.id === active)?.label || (active === "profile" ? "ملفي وإنجازاتي" : "الإعدادات")}</h1><p>مرحباً بك في عالم CR7. حان وقت صناعة التاريخ.</p></div><button className="help-btn"><CircleHelp size={17}/> مركز المساعدة</button></div>

        {active === "home" && <>
          <section className="hero">
            <div className="hero-bg"/>
            <div className="hero-content"><div className="hero-label"><Zap size={14}/> الحدث الرئيسي</div><h2>ليلة <span>الأبطال</span></h2><p>كوّن فريق الأحلام، ادخل المنافسة، واكتب اسمك في سجل الأساطير.</p><div className="hero-meta"><span><Trophy size={15}/> جوائز حصرية</span><span><CalendarDays size={15}/> متاح الآن</span></div><button className="primary-btn" onClick={() => setActive("events")}>اكتشف الحدث <ArrowLeft size={17}/></button></div>
            <div className="hero-stamp"><span>CR</span><b>7</b><small>CHAMPIONS<br/>NIGHT</small></div>
            <div className="hero-pagination"><i className="on"/><i/><i/></div>
          </section>
          <div className="section-heading"><div><span className="eyebrow">YOUR FOOTBALL JOURNEY</span><h2>ابدأ رحلتك</h2></div><button className="text-link" onClick={() => setActive("play")}>كل الأوضاع <ChevronLeft size={16}/></button></div>
          <div className="mode-grid">
            <button className="mode-card mode-match" onClick={enterGame}><div className="mode-icon"><Play size={22}/></div><div><b>مباراة سريعة</b><span>ادخل الملعب وابدأ التحدي</span></div><ChevronLeft/></button>
            <button className="mode-card mode-squad" onClick={() => setActive("club")}><div className="mode-icon"><Shield size={22}/></div><div><b>بناء التشكيلة</b><span>اصنع فريق أحلامك</span></div><ChevronLeft/></button>
            <button className="mode-card mode-tourney" onClick={() => setActive("competitions")}><div className="mode-icon"><Trophy size={22}/></div><div><b>البطولات</b><span>نافس على الكأس</span></div><ChevronLeft/></button>
          </div>
          <div className="section-heading players-heading"><div><span className="eyebrow">PLAYER SPOTLIGHT</span><h2>نجوم الأسبوع</h2></div><button className="text-link" onClick={() => setActive("players")}>اكتشف اللاعبين <ChevronLeft size={16}/></button></div>
          <div className="players-grid">{players.map((p) => <article className={`player-card ${p.color}`} key={p.name}><div className="player-top"><span>{p.pos}</span><b>{p.rating}</b></div><div className="player-silhouette"><Users size={54}/></div><div className="player-info"><small>{p.country} · SPECIAL EDITION</small><b>{p.name}</b><span>{p.stats}</span></div></article>)}</div>
        </>}

        {active !== "home" && <section className="empty-section"><div className="empty-emblem">{(() => { const I = nav.find(n => n.id === active)?.icon || (active === "profile" ? Award : Settings); return <I size={34}/>; })()}</div><span className="eyebrow">CR7 FOOTBALL UNIVERSE</span><h2>{nav.find(n => n.id === active)?.label || (active === "profile" ? "ملفي وإنجازاتي" : "الإعدادات")}</h2><p>تم تجهيز القسم ضمن هيكل اللعبة. المرحلة التالية هي بناء وظائفه وربطه بقاعدة البيانات.</p><button className="primary-btn" onClick={() => setActive("home")}>العودة للرئيسية <ArrowLeft size={17}/></button></section>}

        <footer className="footer"><span>© 2026 CR7 FOOTBALL UNIVERSE</span><span>BUILT FOR THE LOVE OF FOOTBALL</span></footer>
      </section>
      <aside className="right-rail"><div className="rail-title"><b>مركز اللاعب</b><span>PLAYER HUB</span></div><div className="level-panel"><div className="level-ring"><b>01</b><small>LVL</small></div><div><b>رحلتك بدأت</b><span>0 / 1,000 XP</span></div></div><div className="rail-block"><div className="rail-head">التحديات اليومية <span>0/3</span></div>{["العب مباراة واحدة","سجّل 3 أهداف","افتح مكافأة"].map((x,i)=><div className="challenge" key={x}><div className="challenge-icon">{i===0?<Gamepad2/>:i===1?<Swords/>:<Gift/>}</div><div><b>{x}</b><small>+ 100 XP</small></div><span className="challenge-check">○</span></div>)}</div><div className="rail-block"><div className="rail-head">آخر الأخبار <span>LIVE</span></div><div className="news-item"><i/><div><b>انطلاق الموسم الأول</b><small>مرحباً بك في CR7</small></div></div><div className="news-item"><i/><div><b>قريباً: أول بطولة</b><small>استعد للمنافسة</small></div></div></div><div className="rail-help"><Globe2 size={18}/><div><b>مجتمع CR7</b><span>العالم يجمع عشاق الكرة</span></div></div></aside>
    </div>
  </main>;
}
