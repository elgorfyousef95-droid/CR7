"use client";
import { useParams } from "next/navigation";
import { LeloConversationPage } from "@/components/lelo-v2";
export default function ConversationPage() { const params=useParams<{id:string}>(); return <LeloConversationPage conversationId={params.id}/>; }
