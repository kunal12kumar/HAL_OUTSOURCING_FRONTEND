"use client";

import { useParams } from "next/navigation";
import { ScreeningPanel } from "@/cer/features/workflow/ScreeningPanel";

export default function ScreeningPage() {
  const { id } = useParams();
  return <ScreeningPanel evaluationId={id}/>;
}
