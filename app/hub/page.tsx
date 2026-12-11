"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowLeft, Award, Bell, CalendarDays, ChevronLeft, CircleHelp, Coins, Crown, Gamepad2, Gift, Globe2, Home, Menu, Package, Play, Search, Settings, Shield, ShoppingBag, Swords, Trophy, Users, Wallet, X, Zap } from "lucide-react";

const nav = [
  { id: "home", label: "الرئيسية", icon: Home },
  { id: "events", label: "الأحداث", icon: CalendarDays },
  { id: "play", label: "العب الآن", icon: Gamepad2 },
  { id: "club", label: "فريقي", icon: Shield },
  { id: "players", label: "اللاعبون", icon: Users },
  { id: "packs", label: "باكات اللاعبين", icon: Package },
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

const sectionData: Record<string, { kicker: string; title: string; intro: string; items: [string,string,string][] }> = {
play:{kicker:"CHOOSE YOUR EXPERIENCE",title:"اختر طريقة اللعب",intro:"أنماط اللعب التي ستشكل قلب تجربة CR7.",items:[["مباراة سريعة","ادخل مباراة فردية وابدأ رحلتك نحو الفوز.","متاح للتصميم"],["مباراة ودية","حدد الفرق والمدة وقواعد المباراة.","قيد التطوير"],["مباراة أونلاين","نافس أصدقاءك ولاعبين من العالم.","تحتاج قاعدة البيانات"],["تدريب المهارات","تدرّب على التمرير والتسديد والمراوغة.","قيد التطوير"],["ركلات الترجيح","اختبر دقتك في التسديد والتصدي.","قيد التطوير"],["طور Rush","مباريات قصيرة بإيقاع سريع وهوية CR7.","قيد التطوير"]]},
club:{kicker:"SQUAD MANAGEMENT",title:"إدارة النادي والتشكيلة",intro:"خطط لفريقك، واختر مراكز اللاعبين وطريقة اللعب.",items:[["التشكيلة الأساسية","توزيع اللاعبين على المراكز والخطة المناسبة.","4-3-3"],["التكتيكات","أسلوب الضغط والبناء والدفاع والتحولات.","قريبًا"],["المدرب","اختر فلسفة التدريب وأسلوب الفريق.","قريبًا"],["الملعب والنادي","خصص هوية النادي والألوان والملعب.","قريبًا"]]},
players:{kicker:"PLAYER DATABASE",title:"قاعدة اللاعبين",intro:"اكتشف المراكز والتقييمات والخصائص والبطاقات.",items:[["المهاجم الذهبي","ST · سرعة 94 · تسديد 93 · بطاقة نموذجية.","92"],["صانع الألعاب","CAM · تمرير 95 · رؤية 92 · بطاقة نموذجية.","90"],["قلب الدفاع","CB · دفاع 91 · قوة 90 · بطاقة نموذجية.","89"],["الجناح السريع","RW · سرعة 96 · مراوغة 92 · بطاقة نموذجية.","91"]]},
market:{kicker:"TRANSFER MARKET",title:"سوق الانتقالات",intro:"منظومة شراء وبيع ومزايدات مع سجل معاملات آمن.",items:[["قائمة الانتقالات","تصفح اللاعبين المعروضين للبيع.","قريبًا"],["المزايدات","قدّم عروضك وتابع المنافسة.","قريبًا"],["قائمة المراقبة","احفظ اللاعبين لمتابعة تحركاتهم.","قريبًا"],["سجل الصفقات","راجع كل عمليات الشراء والبيع.","قريبًا"]]},
competitions:{kicker:"TOURNAMENT CENTER",title:"البطولات والمنافسات",intro:"مواسم ودوريات وكؤوس وترتيب ومكافآت.",items:[["دوري CR7","نظام دوري بالنقاط ومباريات ذهاب وإياب.","قيد الإعداد"],["كأس النخبة","بطولة خروج مغلوب حتى النهائي.","قيد الإعداد"],["بطولة القارات","مجموعات ثم أدوار إقصائية.","قيد الإعداد"],["تحدي نهاية الأسبوع","منافسة قصيرة ومكافآت خاصة.","قيد الإعداد"]]},
events:{kicker:"LIVE EVENTS",title:"الأحداث والمهام",intro:"تحديات يومية وأسبوعية وأحداث موسمية متجددة.",items:[["التحديات اليومية","مهام قصيرة لاكتساب الخبرة والمكافآت.","0 / 3"],["الأهداف الأسبوعية","أهداف متدرجة ومهام خاصة.","قريبًا"],["الأحداث الموسمية","محتوى محدود المدة طوال الموسم.","قريبًا"],["اللحظات الكروية","سيناريوهات لعب خاصة وتحديات مهارية.","قريبًا"]]},
store:{kicker:"CR7 STORE",title:"المتجر والمكافآت",intro:"حزم وعناصر وتخصيص ومخزون مع سجل عمليات واضح.",items:[["حزم اللاعبين","حزم بعناصر ودرجات ندرة مختلفة.","قريبًا"],["مكافآت الموسم","جوائز التقدم والإنجازات.","قريبًا"],["تخصيص النادي","أطقم وألوان وشعارات أصلية.","قريبًا"],["المخزون","إدارة العناصر التي تمتلكها.","قريبًا"]]},
profile:{kicker:"PLAYER IDENTITY",title:"ملفك الكروي",intro:"هويتك وإحصائياتك وإنجازاتك وسجل مبارياتك.",items:[["المستوى","مستوى اللاعب والخبرة المكتسبة.","01"],["الإنجازات","أوسمة وتحديات تم إكمالها.","0"],["المباريات","سجل المباريات والنتائج.","0"],["الانتصارات","إجمالي الفوز ونسبة الأداء.","0%"]]},
settings:{kicker:"GAME PREFERENCES",title:"إعدادات التجربة",intro:"تحكم في العرض والصوت والأداء والخصوصية.",items:[["الصوت والمؤثرات","إعدادات صوت اللعبة والمؤثرات.","قريبًا"],["الرسومات والأداء","جودة العرض ومعدل الإطارات.","قريبًا"],["اللغة","العربية مع دعم RTL.","العربية"],["اتجاه الشاشة","يتبع اتجاه الجهاز تلقائيًا.","تلقائي"],["الخصوصية","إدارة الحساب والجلسات.","قريبًا"]]},
community:{kicker:"ONLINE COMMUNITY",title:"مجتمع CR7",intro:"الأصدقاء والأندية والغرف والمنافسات الخاصة.",items:[["الأصدقاء","إضافة الأصدقاء وإدارة الدعوات.","قريبًا"],["الغرف الخاصة","أنشئ غرفة وادعُ منافسيك.","قريبًا"],["أندية اللاعبين","انضم إلى نادٍ أو أنشئ ناديك.","قريبًا"],["لوحة الصدارة","تابع أفضل اللاعبين والمنافسين.","قريبًا"]]}
};
export default function HomePage() {
  const [active, setActive] = useState("home");
  const [splash, setSplash] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);


  async function enterGame() {
    try {
      if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    } catch { /* Fullscreen is optional and browser-dependent. */ }
    window.location.assign("/play");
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
        {nav.map(item => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? "selected" : ""}`} onClick={() => { if (item.id === "packs") { window.location.assign("/packs"); return; } setActive(item.id); setMenuOpen(false); }}>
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
            <button className="mode-card mode-squad" onClick={() => window.location.assign("/packs")}><div className="mode-icon"><Package size={22}/></div><div><b>افتح باك لاعبين</b><span>اكتشف نجومًا جددًا</span></div><ChevronLeft/></button>
            <button className="mode-card mode-squad" onClick={() => setActive("club")}><div className="mode-icon"><Shield size={22}/></div><div><b>بناء التشكيلة</b><span>اصنع فريق أحلامك</span></div><ChevronLeft/></button>
            <button className="mode-card mode-tourney" onClick={() => setActive("competitions")}><div className="mode-icon"><Trophy size={22}/></div><div><b>البطولات</b><span>نافس على الكأس</span></div><ChevronLeft/></button>
          </div>
          <div className="section-heading players-heading"><div><span className="eyebrow">PLAYER SPOTLIGHT</span><h2>نجوم الأسبوع</h2></div><button className="text-link" onClick={() => setActive("players")}>اكتشف اللاعبين <ChevronLeft size={16}/></button></div>
          <div className="players-grid">{players.map((p) => <article className={`player-card ${p.color}`} key={p.name}><div className="player-top"><span>{p.pos}</span><b>{p.rating}</b></div><div className="player-silhouette"><Users size={54}/></div><div className="player-info"><small>{p.country} · SPECIAL EDITION</small><b>{p.name}</b><span>{p.stats}</span></div></article>)}</div>
        </>}

        {active !== "home" && <section className="workspace"><div className="workspace-banner"><div><span className="eyebrow">CR7 FOOTBALL UNIVERSE</span><h2>{sectionData[active]?.title || "عالم CR7"}</h2><p>{sectionData[active]?.intro || "تابع رحلتك الكروية."}</p></div><div className="workspace-mark">CR<span>7</span></div></div><div className="workspace-title"><div><span className="eyebrow">{sectionData[active]?.kicker}</span><h3>استكشف القسم</h3></div><span className="demo-tag">بيانات تأسيسية</span></div><div className="feature-grid">{(sectionData[active]?.items || []).map((item,i)=><article className="feature-card" key={item[0]}><div className="feature-top"><span>0{i+1}</span><b>{item[2]}</b></div><h4>{item[0]}</h4><p>{item[1]}</p><button onClick={()=>setActive(active==="play"?"club":active==="club"?"players":active==="market"?"players":active==="competitions"?"events":active==="events"?"play":active==="store"?"profile":active==="profile"?"settings":"home")}>استكشف المزيد <ArrowLeft size={14}/></button></article>)}</div>{active === "club" && <div className="club-preview"><div className="club-pitch"><span className="pitch-badge striker">ST</span><span className="pitch-badge left-wing">LW</span><span className="pitch-badge right-wing">RW</span><span className="pitch-badge mid-one">CM</span><span className="pitch-badge mid-two">CDM</span><span className="pitch-badge mid-three">CM</span><span className="pitch-badge back-one">LB</span><span className="pitch-badge back-two">CB</span><span className="pitch-badge back-three">CB</span><span className="pitch-badge back-four">RB</span><span className="pitch-badge keeper">GK</span></div><div className="pitch-caption"><b>4 — 3 — 3</b><span>معاينة تشكيل توضيحية · قابلة للتعديل عند تفعيل النادي</span></div></div>}<div className="workspace-note"><Shield size={16}/> تنبيه: هذه واجهة تأسيسية وبيانات تجريبية. لا توجد حسابات أو عملات أو نتائج محفوظة قبل إنشاء قاعدة CR7 وربطها بأمان.</div></section>}

        <footer className="footer"><span>© 2026 CR7 FOOTBALL UNIVERSE</span><span>BUILT FOR THE LOVE OF FOOTBALL</span></footer>
      </section>
      <aside className="right-rail"><div className="rail-title"><b>مركز اللاعب</b><span>PLAYER HUB</span></div><div className="level-panel"><div className="level-ring"><b>01</b><small>LVL</small></div><div><b>رحلتك بدأت</b><span>0 / 1,000 XP</span></div></div><div className="rail-block"><div className="rail-head">التحديات اليومية <span>0/3</span></div>{["العب مباراة واحدة","سجّل 3 أهداف","افتح مكافأة"].map((x,i)=><div className="challenge" key={x}><div className="challenge-icon">{i===0?<Gamepad2/>:i===1?<Swords/>:<Gift/>}</div><div><b>{x}</b><small>+ 100 XP</small></div><span className="challenge-check">○</span></div>)}</div><div className="rail-block"><div className="rail-head">آخر الأخبار <span>LIVE</span></div><div className="news-item"><i/><div><b>انطلاق الموسم الأول</b><small>مرحباً بك في CR7</small></div></div><div className="news-item"><i/><div><b>قريباً: أول بطولة</b><small>استعد للمنافسة</small></div></div></div><div className="rail-help"><Globe2 size={18}/><div><b>مجتمع CR7</b><span>العالم يجمع عشاق الكرة</span></div></div></aside>
    </div>
  </main>;
}
