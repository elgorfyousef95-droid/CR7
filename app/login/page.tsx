"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";

export default function LoginPage(){
 const router=useRouter();
 const [account,setAccount]=useState("");
 const [password,setPassword]=useState("");
 const [visible,setVisible]=useState(false);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 async function submit(e:FormEvent){
  e.preventDefault(); setError("");
  if(!account.trim()||!password){setError("اكتب رقم الحساب وكلمة المرور أولاً.");return;}
  setLoading(true);
  try{
   const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
   const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
   if(!base||!key){setError("خدمة الحسابات لم تُربط بعد. لم يتم إنشاء حساب تجريبي أو تجاوز تسجيل الدخول.");return;}
   const value=account.trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
   const phone=value.startsWith("+")?value:(value.startsWith("0")?"+20"+value.slice(1):value);
   const response=await fetch(base+"/auth/v1/token?grant_type=password",{method:"POST",headers:{"Content-Type":"application/json","apikey":key},body:JSON.stringify({phone,password})});
   const data=await response.json();
   if(!response.ok){setError(data?.msg||data?.message||"تعذر تسجيل الدخول. راجع رقم الحساب وكلمة المرور.");return;}
   sessionStorage.setItem("cr7-auth-session",JSON.stringify(data));
   router.replace("/hub");
  }catch{setError("تعذر الاتصال بخدمة الحسابات. حاول مرة أخرى.");}
  finally{setLoading(false);}
 }
 return <main className="cr7-login" dir="rtl">
  <div className="login-backdrop"/>
  <div className="login-side">
   <div className="login-brand"><span>CR</span><b>7</b><small>FOOTBALL UNIVERSE</small></div>
   <div className="login-art-copy"><span className="login-kicker">YOUR CLUB. YOUR STORY.</span><h1>الملعب<br/><em>ينتظرك.</em></h1><p>ادخل إلى عالم المنافسة، ابنِ فريقك، واصنع إرثك الكروي.</p></div>
   <div className="login-side-foot"><span>EST. 2026</span><span>THE NEXT CHAPTER STARTS HERE</span></div>
  </div>
  <section className="login-panel">
   <div className="login-panel-top"><span className="secure-label"><ShieldCheck size={15}/> اتصال آمن</span><span>01 / ACCOUNT ACCESS</span></div>
   <div className="login-form-wrap">
    <div className="login-emblem"><Fingerprint size={27}/></div>
    <span className="login-kicker">WELCOME BACK, PLAYER</span>
    <h2>تسجيل الدخول</h2>
    <p className="login-subtitle">استخدم رقم حسابك وكلمة المرور للمتابعة.</p>
    <form onSubmit={submit}>
     <label htmlFor="cr7-account">رقم الحساب</label>
     <div className="login-input"><Smartphone size={18}/><input id="cr7-account" value={account} onChange={e=>setAccount(e.target.value)} placeholder="أدخل رقم الحساب أو الهاتف" autoComplete="username" inputMode="tel"/></div>
     <label htmlFor="cr7-password">كلمة المرور</label>
     <div className="login-input"><LockKeyhole size={18}/><input id="cr7-password" type={visible?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="أدخل كلمة المرور" autoComplete="current-password"/><button type="button" onClick={()=>setVisible(!visible)} aria-label="إظهار كلمة المرور">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
     {error&&<div className="login-error">{error}</div>}
     <button className="login-submit" type="submit" disabled={loading}>{loading?"جارٍ التحقق...":"دخول إلى عالم CR7"} <ArrowLeft size={18}/></button>
    </form>
    <div className="login-divider"><span/> <small>PLAYER AUTHENTICATION</small> <span/></div>
    <div className="login-security"><ShieldCheck size={16}/><span>بيانات حسابك محمية. لا تشارك كلمة المرور مع أي شخص.</span></div>
   </div>
   <div className="login-panel-bottom"><button type="button" onClick={()=>router.replace("/")}>العودة إلى شاشة البداية</button><span>CR7 FOOTBALL UNIVERSE © 2026</span></div>
  </section>
 </main>;
}
