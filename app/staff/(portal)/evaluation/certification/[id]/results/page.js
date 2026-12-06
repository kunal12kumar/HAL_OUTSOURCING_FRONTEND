"use client";

import { useParams } from "next/navigation";
import { ResultsPanel } from "@/cer/features/reports/ResultsPanel";

export default function ResultsPage() {
  const { id } = useParams();
  return <ResultsPanel evaluationId={id}/>;
}
