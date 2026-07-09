"use client";

import { use } from "react";
import { CookingMode } from "@/components/cooking";

interface CookingPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function CookingPage({ params }: CookingPageProps) {
  const { sessionId } = use(params);

  return <CookingMode sessionId={Number(sessionId)} />;
}
