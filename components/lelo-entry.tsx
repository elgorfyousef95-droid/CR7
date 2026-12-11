"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LeloHomePage from "@/components/lelo-home-page";
import { getSupabase } from "@/lib/supabase";
export default function LeloEntry() {
 const router=useRouter(); const [checked,setChecked]=useState(false);
 useEffect(()=>{let alive=true;void(async()=>{const client=getSupabase();if(client){const {data:{session}}=await client.auth.getSession();if(alive&&session?.user?.id){router.replace("/home");return;}}if(alive)setChecked(true)})();return()=>{alive=false}},[router]);
 if(!checked)return <main className="v2-loading"><div className="v2-mark">L</div><strong>LELO CHAT</strong><span>جارٍ التحقق من جلستك...</span></main>;
 return <LeloHomePage/>;
}
