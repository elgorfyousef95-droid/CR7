"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpLeft, Boxes, Check, CircleHelp, Coins, Gift, PackageOpen, RotateCcw, Sparkles, Star, Trophy, X } from "lucide-react";
import "./packs.css";

type Player = { id:string; name:string; role:string; rating:number; rarity:"common"|"rare"|"elite"|"legend"; club:string; country:string; };
const pool:Player[] = [
 {id:"p01",name:"آدم الشناوي",role:"GK",rating:82,rarity:"rare",club:"نجوم القاهرة",country:"EG"},
 {id:"p02",name:"يوسف مراد",role:"ST",rating:88,rarity:"elite",club:"الصقور",country:"EG"},
 {id:"p03",name:"كريم ناصر",role:"CM",rating:84,rarity:"rare",club:"اتحاد العاصمة",country:"EG"},
 {id:"p04",name:"ليو مارتين",role:"RW",rating:91,rarity:"elite",club:"أتلتيكو الساحل",country:"ES"},
 {id:"p05",name:"مالك فؤاد",role:"CB",rating:79,rarity:"common",club:"النسور",country:"EG"},
 {id:"p06",name:"ريان كمال",role:"LW",rating:86,rarity:"rare",club:"نجوم القاهرة",country:"EG"},
 {id:"p07",name:"نوح سامي",role:"CDM",rating:80,rarity:"common",club:"الصقور",country:"EG"},
 {id:"p08",name:"إلياس رامي",role:"CAM",rating:93,rarity:"legend",club:"أبطال أوروبا",country:"FR"},
 {id:"p09",name:"سيف عادل",role:"RB",rating:78,rarity:"common",club:"اتحاد العاصمة",country:"EG"},
 {id:"p10",name:"ماتيو روسي",role:"ST",rating:89,rarity:"elite",club:"فيكتوريا",country:"IT"},
 {id:"p11",name:"عمر حازم",role:"LB",rating:81,rarity:"rare",club:"النسور",country:"EG"},
 {id:"p12",name:"آدم ياسين",role:"CB",rating:77,rarity:"common",club:"الصقور",country:"EG"},
 {id:"p13",name:"دانيال كروز",role:"CM",rating:90,rarity:"elite",club:"أتلتيكو الساحل",country:"PT"},
 {id:"p14",name:"حمزة طارق",role:"GK",rating:75,rarity:"common",club:"نجوم القاهرة",country:"EG"},
 {id:"p15",name:"نادر شريف",role:"RW",rating:83,rarity:"rare",club:"النسور",country:"EG"},
 {id:"p16",name:"أليكس مور",role:"CAM",rating:95,rarity:"legend",club:"أبطال أوروبا",country:"BR"}
];
const rarityLabel:Record<Player["rarity"],string>={common:"عادي",rare:"نادر",elite:"نخبة",legend:"أسطوري"};
const rarityWeight:Record<Player["rarity"],number>={common:54,rare:29,elite:14,legend:3};
function pick():Player{
 const roll=Math.random()*100; const rarity=roll<3?"legend":roll<17?"elite":roll<46?"rare":"common";
 const choices=pool.filter(p=>p.rarity===rarity); return choices[Math.floor(Math.random()*choices.length)];
}
export default function PacksPage(){
 const [revealed,setRevealed]=useState<Player[]>([]);
 const [opening,setOpening]=useState(false);
 const [inventory,setInventory]=useState<Player[]>([]);
 const [lastOpened,setLastOpened]=useState("");
 const [showOdds,setShowOdds]=useState(false);
 useEffect(()=>{try{setInventory(JSON.parse(localStorage.getItem("cr7-pack-inventory")||"[]"));}catch{setInventory([]);}},[]);
 const counts=useMemo(()=>({total:inventory.length,elite:inventory.filter(p=>p.rarity==="elite"||p.rarity==="legend").length}),[inventory]);
 function openPack(){
  if(opening)return;
  setOpening(true);setRevealed([]);
  window.setTimeout(()=>{
   const cards=Array.from({length:3},()=>pick());
   setRevealed(cards);setInventory(old=>{const next=[...cards,...old];localStorage.setItem("cr7-pack-inventory",JSON.stringify(next));return next;});
   setLastOpened(new Date().toLocaleDateString("ar-EG"));setOpening(false);
  },950);
 }
 function resetReveal(){setRevealed([]);}
 return <main className="packs-page" dir="rtl">
  <header className="packs-top"><a className="packs-brand" href="/hub"><span>CR</span><b>7</b><small>FOOTBALL UNIVERSE</small></a><div className="packs-user"><span className="packs-online"/> وضع محلي · الحفظ على هذا الجهاز</div><a className="packs-back" href="/hub"><ArrowRight size={17}/> العودة للمركز</a></header>
  <section className="packs-hero"><div className="packs-hero-bg"/><div className="packs-hero-copy"><span className="packs-kicker"><Sparkles size={14}/> CR7 PLAYER COLLECTION</span><h1>افتح <em>الباكات</em></h1><p>كل باك فرصة لاكتشاف نجم جديد. اجمع البطاقات وابنِ مجموعتك الخاصة.</p><div className="packs-stats"><div><b>{counts.total}</b><span>بطاقة في مجموعتك</span></div><div><b>{counts.elite}</b><span>بطاقات النخبة والأساطير</span></div></div></div><div className="packs-hero-art"><div className="pack-orbit orbit-a"/><div className="pack-orbit orbit-b"/><div className="pack-box"><div className="pack-box-shine"/><span>CR7</span><b>PLAYER<br/>PACK</b><small>SEASON 01</small><Sparkles/></div></div></section>
  <section className="packs-content"><div className="packs-section-head"><div><span className="packs-kicker">AVAILABLE PACKS</span><h2>اختر باكك</h2></div><button className="odds-button" onClick={()=>setShowOdds(true)}><CircleHelp size={16}/> نسب الندرة</button></div>
   <article className="pack-offer"><div className="offer-visual"><div className="mini-pack"><span>CR7</span><b>STARTER<br/>PACK</b><small>3 PLAYERS</small></div><div className="offer-glow"/></div><div className="offer-info"><span className="free-tag"><Gift size={14}/> هدية البداية</span><h3>باك البداية</h3><p>ثلاث بطاقات لاعبين عشوائية لتبدأ تكوين مجموعتك. البطاقات تُحفظ على جهازك.</p><div className="offer-details"><span><Boxes size={15}/> 3 لاعبين</span><span><Star size={15}/> فرصة بطاقة نادرة أو أفضل</span><span><Coins size={15}/> مجاني</span></div><button className="open-pack-btn" onClick={openPack} disabled={opening}>{opening?<><span className="opening-spinner"/> جاري فتح الباك...</>:<><PackageOpen size={18}/> افتح الباك الآن</>}</button></div><div className="offer-index">01 <span>/ 01</span></div></article>
   {opening&&<div className="opening-state"><div className="opening-ring"><PackageOpen size={34}/></div><b>الباك بيتفتح...</b><span>استعد لاكتشاف لاعبيك الجدد</span></div>}
   {revealed.length>0&&<section className="reveal-section"><div className="reveal-title"><div><span className="packs-kicker">YOUR NEW SIGNINGS</span><h2>مبروك! دول لاعبيك الجدد</h2></div><button className="close-reveal" onClick={resetReveal}><X size={17}/></button></div><div className="revealed-grid">{revealed.map((p,i)=><PlayerCard key={p.id+"-"+i} player={p} index={i}/>)}</div><div className="reveal-actions"><span><Check size={16}/> تم حفظ البطاقات في مجموعتك</span><button onClick={()=>{resetReveal();window.scrollTo({top:0,behavior:"smooth"});}}>افتح باك جديد <RotateCcw size={15}/></button></div></section>}
   <section className="collection-section"><div className="reveal-title"><div><span className="packs-kicker">YOUR COLLECTION</span><h2>مجموعتك</h2></div><span className="collection-count">{inventory.length} بطاقة</span></div>{inventory.length===0?<div className="empty-collection"><Boxes size={27}/><b>مجموعتك لسه فاضية</b><span>افتح أول باك علشان تبدأ تجمع اللاعبين.</span></div>:<div className="collection-grid">{inventory.map((p,i)=><PlayerCard key={p.id+"-"+i} player={p} index={i}/>)}</div>}</section>
  </section>
  {showOdds&&<div className="odds-overlay" onClick={()=>setShowOdds(false)}><section className="odds-modal" onClick={e=>e.stopPropagation()}><button onClick={()=>setShowOdds(false)}><X/></button><span className="packs-kicker">PACK PROBABILITIES</span><h3>نسب ظهور البطاقات</h3>{Object.entries(rarityWeight).map(([key,value])=><div className="odds-row" key={key}><span>{rarityLabel[key as Player["rarity"]]}</span><b>{value}%</b><i><em style={{width:value+"%"}}/></i></div>)}<p>النسب توضيحية لهذا الباك التجريبي، وكل فتح مستقل وعشوائي.</p></section></div>}
 </main>;
}
function PlayerCard({player,index}:{player:Player;index:number}){
 return <article className={"revealed-card rarity-"+player.rarity} style={{animationDelay:(index*130)+"ms"}}><div className="card-glow"/><div className="card-top"><span>{player.role}</span><b>{player.rating}</b></div><div className="card-portrait"><div className="portrait-aura"/><div className="portrait-shape"/></div><div className="card-bottom"><small>{player.country} · {player.club}</small><b>{player.name}</b><span>{rarityLabel[player.rarity]}</span></div><div className="card-seal"><Star size={12}/></div></article>;
}
