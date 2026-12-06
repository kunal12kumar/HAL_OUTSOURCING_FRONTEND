"use client";

import { useApi } from "@/cer/hooks/useApi";

export function ServiceStatus() {
  const health = useApi("/health", 30000);
  if (!health.error) return null;
  return <p role="alert" className="text-sm text-red-700">The screening service is not reachable.</p>;
}
