"use client";

import { useParams } from "next/navigation";
import HomePage from "@/components/lelo-home-page";

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  return <HomePage initialTab="chats" initialConversationId={params.id} />;
}
