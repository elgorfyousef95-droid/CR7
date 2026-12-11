"use client";
import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, CircleDot, Shield, Trophy, Zap } from "lucide-react";
import { useRouter } from "next/navigation";

export default function IntroPage() {
  const router = useRouter();
  const [seconds,setSeconds] = useState(7);
  useEffect(() => {
    const started = Date.now();
    const tick = () => {
      const left = Math.max(0, 7 - Math.floor((Date.now()-started)/1000));
      setSeconds(left);
      if (left === 0) router.replace("/login");
    };
    tick();
    const timer = window.setInterval(tick,150);
    return () => window.clearInterval(timer);
  },[router]);
  return <main className="cr7-intro" dir="rtl">
    <div className="intro-image"/>
    <div className="intro-vignette"/>
    <div className="intro-top"><div className="intro-brand"><span>CR</span><b>7</b></div><span className="intro-edition">FOOTBALL UNIVERSE <i/> 2027</span></div>
    <div className="intro-ball" aria-hidden="true"><span/></div>
    <div className="intro-center">
      <div className="intro-overline"><span/> THE GAME IS YOURS <span/></div>
      <div className="intro-title">اكتب <em>تاريخك</em></div>
      <p>كل مباراة بداية حكاية. وكل هدف خطوة نحو الأسطورة.</p>
      <div className="intro-loader"><i style={{width:`${((7-seconds)/7)*100}%`}}/></div>
      <div className="intro-loadrow"><span>جاري تجهيز عالم CR7</span><b>00:0{seconds}</b></div>
    </div>
    <div className="intro-bottom">
      <div><Shield/><span>COMPETE</span></div><div><Trophy/><span>CONQUER</span></div><div><Zap/><span>CREATE LEGACY</span></div>
      <button onClick={()=>router.replace("/login")}>تخطي المقدمة <ArrowUpRight size={16}/></button>
    </div>
    <div className="intro-orbit"><CircleDot/><span>BUILT FOR THE LOVE OF FOOTBALL</span></div>
  </main>;
}
