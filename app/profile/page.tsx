"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Save, ShieldCheck, UserRound } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

type Account = { id: string; full_name?: string; username?: string; phone?: string; avatar_path?: string | null };

export default function ProfilePage() {
  const [account,setAccount] = useState<Account|null>(null);
  const [name,setName] = useState("");
  const [username,setUsername] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  useEffect(()=>{ try { const raw=localStorage.getItem("lelo.profile"); if(raw){ const p=JSON.parse(raw) as Account; setAccount(p); setName(p.full_name||""); setUsername(p.username||""); } } catch {} },[]);
  async function save(){
    if(!account) return;
    if(!name.trim() || !/^[a-zA-Z0-9_]{3,24}$/.test(username)){ setMessage("اكتب الاسم واسم مستخدم صحيحًا من 3 إلى 24 حرفًا."); return; }
    setBusy(true); setMessage("");
    try{
      const supabase=getSupabase();
      if(!supabase) throw new Error("الاتصال بقاعدة البيانات غير متاح.");
      const {error}=await supabase.from("profiles").update({full_name:name.trim(),nickname:name.trim(),username:username.trim()}).eq("id",account.id);
      if(error) throw error;
      const next={...account,full_name:name.trim(),username:username.trim()};
      localStorage.setItem("lelo.profile",JSON.stringify(next)); setAccount(next); setMessage("تم حفظ بيانات الملف الشخصي.");
    }catch(e){ setMessage(e instanceof Error ? e.message : "تعذر حفظ التغييرات."); }
    finally{setBusy(false);}
  }
  return <main className="app-shell"><header className="topbar"><Link className="back-link" href="/settings"><ArrowRight size={17}/> الإعدادات</Link><strong>الملف الشخصي · LELO</strong></header><section className="content-page" style={{maxWidth:680,margin:"0 auto"}}><div className="section-head"><div><span className="eyebrow">هويتك على LELO</span><h1>ملفي الشخصي</h1></div><UserRound size={24}/></div><div className="settings-profile" style={{marginBottom:20}}><div className="user-avatar large">{account?.avatar_path ? <img src={account.avatar_path} alt="صورة البروفايل" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : (name||"L").slice(0,1)}</div><div><strong>{name||"مستخدم LELO"}</strong><small>@{username||"lelo_member"}</small><small>{account?.phone||""}</small></div></div><div className="field-stack"><label>الاسم الظاهر<input value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/></label><label>اسم المستخدم<input value={username} onChange={e=>setUsername(e.target.value)} dir="ltr" placeholder="username"/></label><label>رقم الهاتف<input value={account?.phone||""} readOnly dir="ltr"/></label></div><p className="muted-note">تعديل رقم الهاتف أو كلمة المرور غير متاح من هذه الصفحة حاليًا. لا يتم تغيير بيانات الدخول هنا.</p>{message&&<div className="privacy-banner" role="status">{message}</div>}<button className="primary-btn full" onClick={()=>void save()} disabled={busy||!account}><Save size={17}/>{busy?"جارٍ الحفظ...":"حفظ التغييرات"}</button><Link className="settings-row" href="/privacy" style={{marginTop:18,textDecoration:"none"}}><ShieldCheck size={19}/><span>إعدادات الخصوصية والظهور</span><ArrowRight size={17}/></Link></section></main>;
}
