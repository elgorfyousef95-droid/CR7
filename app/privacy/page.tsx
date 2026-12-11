"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";

type Privacy = { showOnline:boolean; showLastSeen:boolean; showProfile:boolean; showReadReceipts:boolean; allowSearch:boolean };
const defaults:Privacy={showOnline:true,showLastSeen:true,showProfile:true,showReadReceipts:true,allowSearch:true};

export default function PrivacyPage(){
 const [prefs,setPrefs]=useState<Privacy>(defaults);
 const [saved,setSaved]=useState(false);
 useEffect(()=>{try{const raw=localStorage.getItem("lelo.privacy");if(raw)setPrefs({...defaults,...JSON.parse(raw)});}catch{}},[]);
 function toggle(key:keyof Privacy){setPrefs(old=>{const next={...old,[key]:!old[key]};localStorage.setItem("lelo.privacy",JSON.stringify(next));setSaved(true);return next;});}
 const rows:[keyof Privacy,string,string][]=[
  ["showOnline","إظهار حالة الاتصال","السماح للأصدقاء برؤية أنك متصل الآن."],
  ["showLastSeen","إظهار آخر ظهور","إظهار آخر وقت كنت فيه نشطًا."],
  ["showProfile","إظهار الملف الشخصي","السماح للآخرين برؤية بيانات ملفك الشخصي."],
  ["showReadReceipts","إيصالات قراءة الرسائل","إظهار علامة قراءة الرسائل."],
  ["allowSearch","السماح بالعثور عليّ","السماح بالعثور على حسابك من خلال البحث."],
 ];
 return <main className="app-shell"><header className="topbar"><Link className="back-link" href="/settings"><ArrowRight size={17}/> الإعدادات</Link><strong>الخصوصية والأمان · LELO</strong></header><section className="content-page" style={{maxWidth:720,margin:"0 auto"}}><div className="section-head"><div><span className="eyebrow">أنت المتحكم في ظهورك</span><h1>الخصوصية والظهور</h1></div><ShieldCheck size={24}/></div><div className="privacy-banner"><ShieldCheck size={19}/><span>هذه التفضيلات تُحفظ على هذا الجهاز حاليًا. ربطها بإعدادات الحساب على الخادم لم يُفعّل بعد.</span></div><div className="settings-group">{rows.map(([key,title,desc])=><button className="settings-row privacy-setting" key={key} onClick={()=>toggle(key)}><span className="privacy-copy"><b>{title}</b><small>{desc}</small></span>{prefs[key]?<Eye size={19}/>:<EyeOff size={19}/>}<span className={prefs[key]?"privacy-state on":"privacy-state"}>{prefs[key]?"ظاهر":"مخفي"}</span></button>)}</div>{saved&&<p className="muted-note" role="status">تم حفظ اختيارك على هذا الجهاز.</p>}<Link className="settings-row" href="/profile" style={{marginTop:18,textDecoration:"none"}}><Eye size={19}/><span>العودة إلى الملف الشخصي</span><ArrowRight size={17}/></Link></section></main>;
}
