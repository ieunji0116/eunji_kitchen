"use client";

import { use } from "react";
import { CookingMode } from "@/components/cooking";

interface CookingPageProps {
  params: { sessionId: string } | Promise<{ sessionId: string }>;
}

export default function CookingPage({ params }: CookingPageProps) {
  const resolvedParams = params instanceof Promise ? use(params) : params;
  const { sessionId } = resolvedParams;

  return <CookingMode sessionId={Number(sessionId)} />;
}
