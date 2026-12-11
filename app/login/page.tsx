"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck, Smartphone, UserRound, AtSign } from "lucide-react";

const digits=(v:string)=>v.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
function normalizePhone(raw:string){
  let p=digits(raw).replace(/[\\s().-]/g,"");
  if(/^01[0125]\\d{8}$/.test(p)) p="+2"+p;
  else if(/^201[0125]\\d{8}$/.test(p)) p="+"+p;
  return /^\\+201[0125]\\d{8}$/.test(p)?p:null;
}
export default function LoginPage(){
 const router=useRouter();
 const [mode,setMode]=useState<"login"|"register">("login");
 const [phone,setPhone]=useState("");
 const [name,setName]=useState("");
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [visible,setVisible]=useState(false);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 async function submit(e:FormEvent){
  e.preventDefault(); setError(""); setSuccess("");
  const normalized=normalizePhone(phone);
  if(!normalized){setError("اكتب رقم هاتف مصري صحيح يبدأ بـ 01.");return;}
  if(mode==="register"&&(!name.trim()||!username.trim())){setError("اكتب الاسم واسم المستخدم.");return;}
  if(password.length<8){setError("كلمة المرور لازم تكون 8 أحرف على الأقل.");return;}
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!base||!key){setError("خدمة الحسابات غير متصلة بالمعاينة حاليًا.");return;}
  setLoading(true);
  try{
   if(mode==="register"){
    const created=await fetch(base+"/functions/v1/phone-password-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":key},body:JSON.stringify({phone:normalized,password,name:name.trim(),username:username.trim()})});
    const result=await created.json().catch(()=>({}));
    if(!created.ok){setError(result.message||"تعذر إنشاء الحساب. راجع البيانات وحاول مرة أخرى.");return;}
    setSuccess(result.message||"تم إنشاء الحساب. جارٍ تسجيل الدخول...");
   }
   const internalEmail=normalized.slice(1)+"@phone.joker.invalid";
   const response=await fetch(base+"/auth/v1/token?grant_type=password",{method:"POST",headers:{"Content-Type":"application/json","apikey":key},body:JSON.stringify({email:internalEmail,password})});
   const session=await response.json().catch(()=>({}));
   if(!response.ok){setError(mode==="register"?"الحساب اتعمل، لكن تعذر تسجيل الدخول تلقائيًا. ارجع وسجّل دخولك.":(session.msg||session.message||"رقم الهاتف أو كلمة المرور غير صحيحة."));return;}
   sessionStorage.setItem("cr7-auth-session",JSON.stringify(session));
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
    <span className="login-kicker">{mode==="login"?"WELCOME BACK, PLAYER":"JOIN THE CLUB"}</span>
    <h2>{mode==="login"?"تسجيل الدخول":"إنشاء حساب جديد"}</h2>
    <p className="login-subtitle">{mode==="login"?"استخدم رقم هاتفك وكلمة المرور للمتابعة.":"أنشئ حسابك وابدأ رحلتك في عالم CR7."}</p>
    <form onSubmit={submit}>
     {mode==="register"&&<>
      <label htmlFor="cr7-name">الاسم</label><div className="login-input"><UserRound size={18}/><input id="cr7-name" value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك داخل اللعبة" autoComplete="name"/></div>
      <label htmlFor="cr7-username">اسم المستخدم</label><div className="login-input"><AtSign size={18}/><input id="cr7-username" value={username} onChange={e=>setUsername(e.target.value.replace(/\\s/g,""))} placeholder="username" autoComplete="username"/></div>
     </>}
     <label htmlFor="cr7-phone">رقم الهاتف</label><div className="login-input"><Smartphone size={18}/><input id="cr7-phone" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01xxxxxxxxx" autoComplete="tel" inputMode="tel"/></div>
     <label htmlFor="cr7-password">كلمة المرور</label><div className="login-input"><LockKeyhole size={18}/><input id="cr7-password" type={visible?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="8 أحرف على الأقل" autoComplete={mode==="login"?"current-password":"new-password"}/><button type="button" onClick={()=>setVisible(!visible)} aria-label="إظهار كلمة المرور">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
     {error&&<div className="login-error">{error}</div>}{success&&<div className="login-success">{success}</div>}
     <button className="login-submit" type="submit" disabled={loading}>{loading?"جارٍ التحقق...":mode==="login"?"دخول إلى عالم CR7":"إنشاء الحساب والمتابعة"} <ArrowLeft size={18}/></button>
    </form>
    <div className="login-mode-switch"><span>{mode==="login"?"ليس لديك حساب؟":"لديك حساب بالفعل؟"}</span><button type="button" onClick={()=>{setMode(mode==="login"?"register":"login");setError("");setSuccess("");}}> {mode==="login"?"إنشاء حساب جديد":"تسجيل الدخول"}</button></div>
    <div className="login-divider"><span/><small>PLAYER AUTHENTICATION</small><span/></div>
    <div className="login-security"><ShieldCheck size={16}/><span>لا توجد رسائل تأكيد أو رموز OTP. الدخول برقم الهاتف وكلمة المرور.</span></div>
   </div>
   <div className="login-panel-bottom"><button type="button" onClick={()=>router.replace("/")}>العودة إلى شاشة البداية</button><span>CR7 FOOTBALL UNIVERSE © 2026</span></div>
  </section>
 </main>;
}
