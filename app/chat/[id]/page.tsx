"use client";

import { useParams } from "next/navigation";
import HomePage from "@/app/page";

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  return <HomePage initialTab="chats" initialConversationId={params.id} />;
}
